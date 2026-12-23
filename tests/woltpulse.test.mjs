import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const htmlPath = path.resolve('index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const jsModuleFiles = [
  'js/constants.js',
  'js/storage.js',
  'js/analytics.js',
  'js/parser.js',
  'js/insights_engine.js',
  'js/charts.js',
  'js/ui.js'
];
const combinedScript = jsModuleFiles.map(f => fs.readFileSync(path.resolve(f), 'utf8')).join('\n;\n');
assert.ok(combinedScript.length > 10000, 'Modular js/ scripts must exist');

// Lightweight DOM stub to evaluate core pure functions in Node
const noop = () => {};
const sandbox = {
  console,
  Math,
  Date,
  JSON,
  Set,
  Map,
  Array,
  Object,
  Number,
  String,
  Boolean,
  RegExp,
  Error,
  Promise,
  setTimeout,
  clearTimeout,
  encodeURIComponent,
  URL,
  location: { protocol: 'file:', hostname: '' },
  navigator: { userAgent: 'NodeTest' },
  window: {
    innerWidth: 390,
    innerHeight: 844,
    addEventListener: noop,
    matchMedia: () => ({ matches: false })
  },
  document: {
    documentElement: { classList: { toggle: noop }, setAttribute: noop },
    getElementById: () => null,
    querySelector: () => null,
    addEventListener: noop
  }
};
sandbox.window.document = sandbox.document;
vm.createContext(sandbox);
vm.runInContext(combinedScript, sandbox);

// 1. XSS Escaping
assert.equal(
  sandbox.escapeHtml(`<img src=x onerror="alert('xss')">`),
  '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;',
  'escapeHtml must neutralize HTML and quotes'
);
assert.equal(sandbox.safeCssColor('#009DE0'), '#009DE0');
assert.equal(sandbox.safeCssColor('red; background:url(javascript:alert(1))'), '#009DE0');

// 2. Deterministic Hash & Dedup Key
const h1 = sandbox.fnv1aHash('test-invoice-123');
const h2 = sandbox.fnv1aHash('test-invoice-123');
assert.equal(h1, h2, 'fnv1aHash must be deterministic');

const noNumText = `חשבונית מס / קבלה
מקום פיצה סטורי | חיפה
תאריך ההזמנה 19:30 14.11.2026
פריט
פיצה מרגריטה 18.00% 72.00
סה"כ בש"ח (כולל מע"מ) 72.00`;
const parsedA = sandbox.parseSingleDocumentBlock({ text: noNumText });
const parsedB = sandbox.parseSingleDocumentBlock({ text: noNumText });
assert.equal(parsedA.doc_num, parsedB.doc_num, 'Missing doc_num must generate deterministic hash');
assert.equal(sandbox.buildRecordDedupKey(parsedA), sandbox.buildRecordDedupKey(parsedB), 'Dedup key must match for identical re-uploads');

// 3. Missing date must NOT default to 01.01.2026
const noDateText = `חשבונית מס / קבלה מספר 1234567
מקום מאפיית לחמים | תל אביב
פריט
לחם מחמצת 18.00% 28.00
סה"כ בש"ח (כולל מע"מ) 28.00`;
const parsedNoDate = sandbox.parseSingleDocumentBlock({ text: noDateText });
assert.equal(parsedNoDate.date, '', 'Missing date must remain empty');
assert.equal(parsedNoDate.date_missing, true, 'date_missing flag must be true');

// 4. English Wolt & DoorDash receipt parsing
const enReceipt = `DoorDash Order Summary #8841209
Merchant: Shake Shack
Order Type: DoorDash DashPass
Date: Nov 14, 2026 19:45
Payment Method: Apple Pay
Items
1x ShackBurger Double 48.00
1x Crinkle Cut Fries 18.00
Subtotal 66.00
Delivery Fee 12.00
DashPass Delivery Discount -12.00
Service Fee 5.50
Dasher Tip 10.00
DashPass Savings: 12.00
Total: 81.50`;
const parsedEn = sandbox.parseSingleDocumentBlock({ text: enReceipt });
assert.equal(parsedEn.place, 'Shake Shack');
assert.equal(parsedEn.date, '14.11.2026');
assert.equal(parsedEn.time, '19:45');
assert.equal(parsedEn.total, 81.5);
assert.equal(parsedEn.service_fee, 5.5);
assert.equal(parsedEn.tip, 10);
assert.equal(parsedEn.wolt_plus_saving, 12);
assert.ok(parsedEn.items.some(i => i.includes('ShackBurger')), 'English items should be extracted');

// 5. Custom Category Rules & Reconciliation
vm.runInContext(`appState.customCategoryRules = { 'Shake Shack': 'בילויים ומסעדות יוקרה' };`, sandbox);
const enriched = sandbox.reconcileAndEnrichDataset([parsedEn, parsedNoDate]);
assert.equal(enriched[0].category, 'בילויים ומסעדות יוקרה', 'Custom merchant rule must override automatic category');
assert.equal(enriched[0].isoDate, '2026-11-14');
assert.equal(enriched[1].isoDate, '', 'Missing date must not produce fake isoDate');

// 6. PDF.js Item Stream Grouping (Two-column + Split Hebrew + Bold Y-offset)
const mockPdfItems = [
  { str: 'חשבונית מס / קבלה מקור מספר 99112233', transform: [1, 0, 0, 1, 300, 780] },
  { str: 'מקום', transform: [1, 0, 0, 1, 460, 740] },
  { str: 'מקדונלד׳ס | חיפה', transform: [1, 0, 0, 1, 320, 740] },
  { str: '', transform: [1, 0, 0, 1, 0, 0] }, // empty dummy item must not break line grouping
  { str: 'תאריך ההזמנה 13:15 03.11.2026', transform: [1, 0, 0, 1, 300, 710] },
  // Left column vendor block at y=140
  { str: 'עבור רכישה ב:', transform: [1, 0, 0, 1, 100, 160] },
  { str: 'כתובת: דרך חיפה 30', transform: [1, 0, 0, 1, 100, 140] },
  // Right column totals block emitted sequentially in PDF stream at same y=140
  { str: 'סה"כ לפני מע"מ', transform: [1, 0, 0, 1, 420, 160] },
  { str: '79.66', transform: [1, 0, 0, 1, 310, 160] },
  { str: 'סה"כ ב', transform: [1, 0, 0, 1, 460, 140] },
  { str: 'ש"ח', transform: [1, 0, 0, 1, 435, 140] },
  { str: '(כולל מע"מ)', transform: [1, 0, 0, 1, 370, 140] },
  { str: '94.00', transform: [1, 0, 0, 1, 310, 132] } // 8px Y offset due to bold font
];
const pdfLines = sandbox.buildPdfPageLinesFromItems(mockPdfItems);
const parsedPdf = sandbox.parseSingleDocumentBlock({ text: pdfLines.join('\n'), lines: pdfLines });
assert.equal(parsedPdf.total, 94.0, 'Split Hebrew PDF.js items with bold Y-offset and pre-VAT line must parse 94.00');

// 7. RTL, Scrambled, Bidi-marked, Currency-symbol, Multiline, and Credit Note Totals
const totalCases = [
  ['RTL amount before label', 'חשבונית מס / קבלה\n94.00 (כולל מע"מ) סה"כ בש"ח', 94.0],
  ['RTL with shekel sign', 'חשבונית מס / קבלה\n₪ 149.90 סה"כ לתשלום', 149.9],
  ['Scrambled Wolt PDF pattern 1', 'חשבונית מס / קבלה\nש"חסה"כ ב 185.50', 185.5],
  ['Scrambled Wolt PDF pattern 2', 'חשבונית מס / קבלה\n(סה"כ בש"ח )כולל מע"מ 120.00', 120.0],
  ['Reversed inner VAT + bidi marks + gershayim', 'חשבונית מס / קבלה\n\u200fסה״כ בש״ח ) מע״מ כולל ( ₪ 215.00\u200e', 215.0],
  ['Multiline 2 lines down', 'חשבונית מס / קבלה\nסה"כ בש"ח\n(כולל מע"מ)\n1,250.50', 1250.5],
  ['Amount on line above label', 'חשבונית מס / קבלה\n67.80\nסה"כ בש"ח (כולל מע"מ)', 67.8],
  ['Pre-VAT ignored in favor of final', 'חשבונית מס / קבלה\nסה"כ לפני מע"מ 100.00\nמע"מ 18.00% 18.00\nסה"כ בש"ח (כולל מע"מ) 118.00', 118.0],
  ['Credit note negative total', 'הודעת זיכוי מקור מספר 555444\nסה"כ בש"ח (כולל מע"מ) -64.50', 64.5],
  ['Character-reversed Hebrew PDF', 'חשבונית מס / קבלה\n92.40 (מ"עמ ללוכ) ח"שב כ"הס', 92.4],
  ['Payments fallback when total line missing', 'אישור הזמנה מספר 887766\nמקום וולט מרקט\nאמצעי תשלום\nVisa 4481 ₪ 52.00\nWolt Gift Card 30.00 ₪', 82.0],
  ['Genuine 0.00 free order', 'חשבונית מס / קבלה\nסה"כ בש"ח (כולל מע"מ) 0.00', 0.0]
];
for (const [label, sampleText, expected] of totalCases) {
  const rec = sandbox.parseSingleDocumentBlock({ text: sampleText });
  assert.equal(rec.total, expected, `Total case failed [${label}]: got ${rec.total}, expected ${expected}`);
}

// 8. Merge-mode self-healing of previously zero-total records
vm.runInContext(`
  appState.records = [{
    doc_type: 'חשבונית מס / קבלה',
    doc_num: '99810011',
    order_id: '6f912a88bc1209ef4412a101',
    place: 'מקדונלדס',
    norm_place: 'מקדונלדס',
    date: '03.11.2026',
    time: '13:15',
    total: 0
  }];
  appState.uploadMode = 'merge';
`, sandbox);
sandbox.applyUploadedRecords([{
  doc_type: 'חשבונית מס / קבלה',
  doc_num: '99810011',
  order_id: '6f912a88bc1209ef4412a101',
  place: 'מקדונלדס',
  norm_place: 'מקדונלדס',
  date: '03.11.2026',
  time: '13:15',
  total: 94.00,
  payments: [['Visa 4481', 94.00]]
}]);
const healedRecords = vm.runInContext('appState.records', sandbox);
assert.equal(healedRecords.length, 1, 'Self-healing must replace stale zero-total record without duplicating');
assert.equal(healedRecords[0].total, 94.0, 'Healed record must carry the newly extracted non-zero total');

// 9. Item Extraction: Filter Modifiers/Add-ons/Cutlery, Strip VAT %, Keep Dairy Fat %, Suppress Parent+Child Duplicate
const realWoltInvoiceText = `1 / 2
חשבונית מס / קבלה (מקור) מספר 999111222
פרטי ההזמנה
שם לקוח לקוח לדוגמה
מס' הזמנה 6a90300fae7a03a400000001
מקום מקדונלד׳ס קניון שער הצפון הכשר
סוג הזמנה משלוח Wolt+
תאריך הפקה 16:27 27.08.2026
אמצעי תשלום
Wolt Gift Card ABCD1234 77.45
פריט מע"מ % כמות מחיר יחידה מחיר
ארוחת קראנצ׳י קראנץ׳ רויאל 71.00
ארוחת קראנצ׳י קראנץ׳ רויאל 18% 1 71.00 71.00
שינוי תוספת: צ'יפס ענק 18% 1 0.00 0.00
מ״ל 520 שינוי משקה: קוקה-קולה זירו בכוס גדולה 18% 1 0.00 0.00
התאמה אישית מגה קראנצ׳י קראנץ׳: ללא עגבניה 18% 1 0.00 0.00
מלח על הצ'יפס: עם מלח על הצ'יפס 18% 1 0.00 0.00
תוספות: ללא 18% 1 0.00 0.00
תוספות אפשריות בתשלום: להגדיל למנה וחצי 18% 1 10.00 10.00
בחרו רטבים: רוטב חרדל דבש 18% 1 0.00 0.00
סכו"ם חד"פ 18% 1 0.00 0.00
2 / 2
סלט קיסר 18% 1 39.00 39.00
חלב תנובה מהדרין 3% 1 ליטר - מחיר מפוקח 18% 1 7.27 7.27
גבינה צהובה עמק 28% - 200 גרם 18% 1 19.90 19.90
הנחה 18% 1 -37.00 -37.00
דמי משלוח 0.00
דמי תפעול 18% 1 5.45 5.45
( כולל מע״מ ) סה"כ בש"ח 77.45`;

const parsedItemsRec = sandbox.parseSingleDocumentBlock({ text: realWoltInvoiceText });
assert.deepEqual(
  Array.from(parsedItemsRec.items),
  [
    'ארוחת קראנצ׳י קראנץ׳ רויאל',
    'סלט קיסר',
    'חלב תנובה מהדרין 3% 1 ליטר - מחיר מפוקח',
    'גבינה צהובה עמק 28% - 200 גרם'
  ],
  'Items must exclude all modifiers/VAT/cutlery/discounts/duplicates while preserving real dish names and dairy fat %'
);
assert.equal(parsedItemsRec.total, 77.45);

// 10. Fullscreen Button & Controller Presence
assert.ok(html.includes('id="btn-fullscreen-util"'), 'Top utility bar must include Fullscreen button');
assert.ok(html.includes('id="btn-fullscreen-toggle"'), 'Sticky header must include Fullscreen toggle button');
assert.equal(typeof sandbox.toggleBrowserFullscreen, 'function', 'toggleBrowserFullscreen function must be defined');

// 11. PDF.js RTL Merchant Name Reconstruction & Smart Normalization (including legacy cache self-healing)
const rtlPlaceCases = [
  [
    'Schnitzel 20 Taamim Herzliya (split RTL + number)',
    [
      { str: 'מקום', width: 24, transform: [1, 0, 0, 1, 537, 516] },
      { str: 'טעמים | הרצליה', width: 75, transform: [1, 0, 0, 1, 52, 516] },
      { str: '20', width: 13, transform: [1, 0, 0, 1, 131, 516] },
      { str: 'שניצל', width: 27, transform: [1, 0, 0, 1, 148, 516] }
    ],
    'שניצל 20 טעמים | הרצליה'
  ],
  [
    'Player1 Hebrew branch (split LTR brand + RTL pipe)',
    [
      { str: 'מקום', width: 24, transform: [1, 0, 0, 1, 537, 516] },
      { str: '| מהמחסן אליכם', width: 77, transform: [1, 0, 0, 1, 52, 516] },
      { str: 'Player1', width: 41, transform: [1, 0, 0, 1, 132, 516] }
    ],
    'Player1 | מהמחסן אליכם'
  ],
  [
    'SACARA Haifa (split LTR brand + RTL pipe)',
    [
      { str: 'מקום', width: 24, transform: [1, 0, 0, 1, 537, 606] },
      { str: '| חיפה', width: 30, transform: [1, 0, 0, 1, 52, 606] },
      { str: 'SACARA', width: 49, transform: [1, 0, 0, 1, 86, 606] }
    ],
    'SACARA | חיפה'
  ],
  [
    'Dynamica Nahariya (emoji + Latin + Hebrew pipe)',
    [
      { str: 'מקום', width: 24, transform: [1, 0, 0, 1, 537, 606] },
      { str: '📲', width: 15, transform: [1, 0, 0, 1, 52, 606] },
      { str: 'Dynamica', width: 53, transform: [1, 0, 0, 1, 70, 606] },
      { str: 'דינמיקה נהריה |', width: 75, transform: [1, 0, 0, 1, 127, 606] }
    ],
    'דינמיקה (Dynamica) | נהריה'
  ],
  [
    'Unknown multi-word English brand + Hebrew branch',
    [
      { str: 'מקום', width: 24, transform: [1, 0, 0, 1, 537, 606] },
      { str: '| תל אביב', width: 45, transform: [1, 0, 0, 1, 52, 606] },
      { str: 'Burger', width: 35, transform: [1, 0, 0, 1, 102, 606] },
      { str: 'King', width: 25, transform: [1, 0, 0, 1, 140, 606] }
    ],
    'Burger King | תל אביב'
  ]
];
for (const [label, runs, expectedNorm] of rtlPlaceCases) {
  const lines = sandbox.buildPdfPageLinesFromItems([
    { str: 'חשבונית מס / קבלה מספר 777111', width: 120, transform: [1, 0, 0, 1, 300, 750] },
    ...runs,
    { str: 'סה"כ בש"ח (כולל מע"מ) 55.00', width: 100, transform: [1, 0, 0, 1, 300, 120] }
  ]);
  const rec = sandbox.parseSingleDocumentBlock({ text: lines.join('\n'), lines });
  assert.equal(rec.norm_place, expectedNorm, `RTL place failed [${label}]: got "${rec.norm_place}", expected "${expectedNorm}"`);
}

// Smart location-aware normalization & legacy cached IndexedDB healing
const normPlaceCases = [
  ['Short brand + longer branch must NOT flip', 'אניפט | קניון חיפה', 'אניפט | קניון חיפה'],
  ['Legacy reversed branch | brand MUST flip', 'קניון חיפה | אניפט', 'אניפט | קניון חיפה'],
  ['Pasta Basta Kiryat Motzkin', 'פסטה בסטה | קרית מוצקין כשר', 'פסטה בסטה | קריית מוצקין כשר'],
  ['Victory Kiryat Ata', 'ויקטורי | קריית אתא', 'ויקטורי | קריית אתא'],
  ['Wolt Market Netanya Center', 'וולט מרקט | נתניה סנטר', 'וולט מרקט | נתניה סנטר'],
  ['Sabon Kiryon', 'סבון | קריון', 'סבון (SABON) | קריון'],
  ['Legacy cached scrambled Schnitzel 1', 'טעמים | הרצליה 20 שניצל', 'שניצל 20 טעמים | הרצליה'],
  ['Legacy cached scrambled Schnitzel 2', 'חיפה 20 שניצל | טעמים', 'שניצל 20 טעמים | חיפה'],
  ['Legacy cached scrambled Player1', '| מהמחסן אליכם Player1', 'Player1 | מהמחסן אליכם'],
  ['Legacy cached scrambled Dynamica', '📲 Dynamica דינמיקה נהריה |', 'דינמיקה (Dynamica) | נהריה']
];
for (const [label, raw, expected] of normPlaceCases) {
  const got = sandbox.normalizePlaceName(raw);
  assert.equal(got, expected, `normalizePlaceName failed [${label}]: got "${got}", expected "${expected}"`);
}

console.log('✅ Suites 1-11 passed — running Suites 12-16 (Audit P0-P3 Regressions)...');

// 12. Two-stage Categorization: Merchant identity must NEVER be overridden by item keywords
const catConflictCases = [
  ['SABON with rose scent -> Cosmetics (not Flowers)', 'סבון (SABON) | קריון', ['קרם ידיים בניחוח ורדים ופרח לוטוס'], 'קוסמטיקה, בישום וטיפוח'],
  ['SACARA with flower item -> Cosmetics (not Flowers)', 'SACARA | חיפה', ['בושם פרח יסמין'], 'קוסמטיקה, בישום וטיפוח'],
  ['Hummus Eliyahu with black beer -> Hummus (not Alcohol)', 'חומוס אליהו | קריית אתא', ['חומוס פול', 'בירה שחורה מאלט'], 'חומוסיות, מעדניות ואוכל ביתי'],
  ['Mexicanis with entrecote tortilla -> Mexican (not Butcher)', 'מקסיקניז | חיפה מרכז זיו', ['טורטיה אנטריקוט'], 'אוכל מקסיקני וטורטיות'],
  ['Japanika with schnitzelonim -> Sushi (not Schnitzel)', "ג'פניקה כשר | חיפה", ['רול סלמון', 'שניצל יפני'], 'סושי ומטבח אסייתי'],
  ['Wolt Market with Sano Sushi sponge -> Supermarket (not Sushi)', 'וולט מרקט | נתניה סנטר', ['כריות ניקוי סנו סושי 6 יחידות'], 'סופרמרקט ומכולת']
];
for (const [label, place, items, expectedCat] of catConflictCases) {
  const recs = [{ doc_type: 'חשבונית מס / קבלה', doc_num: '1001', order_id: 'a'.repeat(24), place, norm_place: place, items, total: 80, date: '01.08.2026' }];
  sandbox.reconcileAndEnrichDataset(recs);
  assert.equal(recs[0].category, expectedCat, `Category conflict failed [${label}]: got "${recs[0].category}", expected "${expectedCat}"`);
}

// 13. Branch-first Official City Extraction (ignore corporate HQ address when branch city is known)
const cityPriorityCases = [
  ['Victory Kiryat Ata (HQ Yavne)', 'ויקטורי | קריית אתא', 'יבנה, ישראל 8122117', 'קריית אתא'],
  ['SABON Kiryon (HQ Tel Aviv)', 'סבון (SABON) | קריון', 'תל אביב, ישראל 21 שינקין', 'קריית ביאליק'],
  ['Burger King Netanya (HQ Ramat Gan)', 'ברגר קינג כשר | נתניה', 'רמת גן, ישראל 2 דרך בן גוריון', 'נתניה'],
  ['SACARA Haifa (HQ Tel Aviv)', 'SACARA | חיפה', 'תל אביב, ישראל 50 דיזינגוף', 'חיפה']
];
for (const [label, norm_place, vendor_addr, expectedCity] of cityPriorityCases) {
  const c = sandbox.verifyAndExtractOfficialCity({ norm_place, place: norm_place, vendor_addr });
  assert.equal(c && c.he, expectedCity, `City priority failed [${label}]: got "${c && c.he}", expected "${expectedCity}"`);
}

// 14. Real Legal Invoice Number Extraction when line 0 is page counter "1 / 2"
const pagedInvoiceText = `1 / 2
275335707 מספר ( מקור ) חשבונית מס / קבלה
פרטי ההזמנה
שם לקוח לקוח בדיקה
מס' הזמנה 6a623343b57708e7e9015deb
מקום פסטה בסטה | קרית מוצקין כשר
תאריך הפקה 20:09 23.07.2026
סה"כ בש"ח (כולל מע"מ) 114.73`;
const parsedPaged = sandbox.parseSingleDocumentBlock({ text: pagedInvoiceText });
assert.equal(parsedPaged.doc_type, 'חשבונית מס / קבלה');
assert.equal(parsedPaged.doc_num, '275335707', 'Must extract real legal invoice number from line 1 instead of hashing line 0');

// 15. Automatic Group-Order Friend Filtering, Two-Pass Credit Notes & Consolidated Payment Methods
assert.equal(sandbox.classifySpecificPaymentMethod('Invoice: Wolt Enterprises Israel Ltd', 'he'), 'חיוב מינוי Wolt+');
assert.equal(sandbox.classifySpecificPaymentMethod('Wolt Benefits: Wolt Enterprises Israel Ltd', 'he'), 'Wolt Benefits (Wolt Enterprises Israel Ltd)');
assert.equal(sandbox.classifySpecificPaymentMethod('GDJKGBRM קופונים', 'he'), 'קופוני Wolt');

const groupAndCreditRecs = [
  // Credit note appears BEFORE original order (reverse-chronological Wolt PDF export!)
  { doc_type: 'הודעת זיכוי', doc_num: '51980902', order_id: 'b'.repeat(24), cust_name: 'משתמש ראשי', place: 'אושי אושי | נתניה', total: 108, date: '09.04.2026', time: '13:50' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '100001', order_id: 'b'.repeat(24), cust_name: 'משתמש ראשי', place: 'אושי אושי | נתניה', total: 162.9, date: '06.04.2026', time: '22:50' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '100002', order_id: 'c'.repeat(24), cust_name: 'משתמש ראשי', place: 'פיצה סטורי | חיפה', total: 70, date: '07.04.2026', time: '19:00' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '100003', order_id: 'd'.repeat(24), cust_name: 'משתמש ראשי', place: 'אואזיס | נתניה', total: 80, date: '08.04.2026', time: '20:00' },
  // Friend order in a Group Order
  { doc_type: 'חשבונית מס / קבלה', doc_num: '100004', order_id: 'd'.repeat(24), cust_name: 'חבר קבוצתי', place: 'אואזיס | נתניה', total: 95, date: '08.04.2026', time: '20:00' }
];
sandbox.__testRecs = groupAndCreditRecs;
vm.runInContext(`appState.excludeFriendsExpenses = true; appState.dateFrom = ''; appState.dateTo = ''; appState.records = reconcileAndEnrichDataset(__testRecs);`, sandbox);
const testRecsAfter = vm.runInContext('appState.records', sandbox);
assert.equal(testRecsAfter[4].is_friend_expense, true, 'Group-order friend must be flagged automatically');
assert.equal(testRecsAfter[1].is_friend_expense, false, 'Primary owner must NOT be flagged as friend');
const statsNoFriends = sandbox.computeFullAnalytics();
assert.equal(Number(statsNoFriends.actualOrdersGross.toFixed(2)), 312.9, 'Friend expense must be excluded by default');
assert.equal(statsNoFriends.byMerchant['אושי אושי | נתניה'].credits, 108, 'Two-pass credit accounting must apply credit note appearing before original order');

// 16. Supermarket Item RTL Reconstruction + Quantity + CSV Formula Sanitization + JSON Backup Settings + Production Static CSS
const marketRuns = [
  { str: 'חשבונית מס / קבלה מספר 888999', width: 120, transform: [1, 0, 0, 1, 300, 750] },
  { str: 'מקום', width: 24, transform: [1, 0, 0, 1, 537, 700] },
  { str: 'וולט מרקט | נתניה סנטר', width: 110, transform: [1, 0, 0, 1, 52, 700] },
  { str: 'פריט מע"מ % כמות מחיר יחידה מחיר', width: 200, transform: [1, 0, 0, 1, 300, 620] },
  { str: 'ליטר - מחיר מפוקח', width: 90, transform: [1, 0, 0, 1, 350, 580] },
  { str: '1 3%', width: 27, transform: [1, 0, 0, 1, 443, 580] },
  { str: 'חלב תנובה מהדרין', width: 87, transform: [1, 0, 0, 1, 474, 580] },
  { str: '18%', width: 24, transform: [1, 0, 0, 1, 235, 580] },
  { str: '3', width: 7, transform: [1, 0, 0, 1, 191, 580] },
  { str: '7.27', width: 23, transform: [1, 0, 0, 1, 111, 580] },
  { str: '21.81', width: 23, transform: [1, 0, 0, 1, 52, 580] },
  { str: 'סה"כ בש"ח (כולל מע"מ) 21.81', width: 100, transform: [1, 0, 0, 1, 300, 120] }
];
const marketLines = sandbox.buildPdfPageLinesFromItems(marketRuns);
const marketRec = sandbox.parseSingleDocumentBlock({ text: marketLines.join('\n'), lines: marketLines });
assert.equal(marketRec.items[0], 'חלב תנובה מהדרין 3% 1 ליטר - מחיר מפוקח', 'Supermarket RTL item must be reconstructed in logical Hebrew order');
assert.equal(marketRec.item_qtys['חלב תנובה מהדרין 3% 1 ליטר - מחיר מפוקח'], 3, 'Item quantity (3) must be extracted');

assert.equal(sandbox.sanitizeCsvCell('=HYPERLINK("http://evil")'), '"\'=HYPERLINK(""http://evil"")"', 'CSV formula injection must be neutralized');
assert.ok(!html.includes('cdn.tailwindcss.com'), 'Production HTML must use compiled styles.css instead of runtime Tailwind CDN');
assert.ok(!html.includes('user-scalable=no'), 'Viewport meta must allow pinch-to-zoom (WCAG 2.1 AA)');
assert.ok(!html.includes('wolt_pulse_android_apk_v7.zip'), 'Stale non-existent APK zip reference must be removed');

const restoredBackup = sandbox.extractRecordsFromJsonString(JSON.stringify({
  version: '7.1',
  settings: { monthlyBudget: 2500, customCategoryRules: { 'Test Cafe': 'קפה מיוחד' }, excludeFriendsExpenses: false },
  records: [{ place: 'Test Cafe', total: 45, date: '10.10.2026' }]
}), 0);
assert.equal(restoredBackup.length, 1);
assert.equal(vm.runInContext('appState.monthlyBudget', sandbox), 2500, 'JSON backup import must restore monthlyBudget');
assert.equal(vm.runInContext('appState.customCategoryRules["Test Cafe"]', sandbox), 'קפה מיוחד', 'JSON backup import must restore customCategoryRules');

console.log('✅ All 16 legacy & P0-P3 suites passed — running Suites 17-18 (v8.0 Upgrades)...');

// 17. Section 1 & 3: Grocery RTL Unit Repair, ₪0 Item Exclusion, Wolt+ Paid Sub Tracking, Manual Exclude & Month Cross-Filter
assert.equal(
  sandbox.cleanItemLineText('ליטר 1.5 פרוט ווטר אבטיח 7.90'),
  'פרוט ווטר אבטיח 1.5 ליטר',
  'Leading RTL unit+quantity grocery item must be reordered cleanly'
);
assert.equal(
  sandbox.cleanItemLineText('XL עסקית שניצל בבגט 68.00'),
  'עסקית שניצל בבגט XL',
  'Visually-leading standalone size token (XL) must move to natural suffix after Hebrew dish name'
);

sandbox.__v8Recs = [
  { doc_type: 'אישור הזמנה (מינוי Wolt+)', doc_num: '90001', order_id: 'e'.repeat(24), place: 'Wolt+', total: 0, date: '01.01.2026' },
  { doc_type: 'אישור הזמנה (מינוי Wolt+)', doc_num: '90002', order_id: 'f'.repeat(24), place: 'Wolt+', total: 39, date: '01.02.2026' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '90003', order_id: '1'.repeat(24), place: 'לתת לחגים', items: ['מארז מזון ₪50'], total: 0, date: '10.02.2026' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '90004', order_id: '2'.repeat(24), place: 'פיצה סטורי | חיפה', items: ['פיצה מרגריטה'], total: 72, date: '15.02.2026', tags: ['עבודה'], note: 'ארוחת צוות' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '90005', order_id: '3'.repeat(24), place: 'פיצה סטורי | חיפה', items: ['פיצה פפרוני'], total: 85, date: '16.02.2026', manual_exclude: true }
];
vm.runInContext(`appState.excludeFriendsExpenses = true; appState.dateFrom = ''; appState.dateTo = ''; appState.records = reconcileAndEnrichDataset(__v8Recs);`, sandbox);
const v8Stats = sandbox.computeFullAnalytics();
assert.equal(v8Stats.woltPlusDocs, 2, 'Total Wolt+ docs should include free trial');
assert.equal(v8Stats.woltPlusPaidDocs, 1, 'woltPlusPaidDocs must exclude ₪0 free trials for accurate break-even math');
assert.equal(v8Stats.actualOrdersGross, 72, 'Manually excluded record (₪85) must be excluded from personal totals');
assert.equal(v8Stats.byItem['מארז מזון ₪50'], undefined, '₪0 donation items must be excluded from top dishes');
assert.equal(v8Stats.byItem['פיצה מרגריטה'].count, 1);

sandbox.filterByMonthKey('2026-02');
assert.equal(vm.runInContext('appState.dateFrom', sandbox), '2026-02-01');
assert.equal(vm.runInContext('appState.dateTo', sandbox), '2026-02-28');

// 18. Section 4: 100% Offline Vendor Assets, Modular JS & Global Drag-Drop Presence
for (const vf of ['vendor/chart.umd.min.js', 'vendor/pdf.min.js', 'vendor/pdf.worker.min.js', 'vendor/jszip.min.js']) {
  assert.ok(fs.existsSync(path.resolve(vf)), `Offline vendor file must exist: ${vf}`);
}
assert.ok(!html.includes('cdn.jsdelivr.net') && !html.includes('cdnjs.cloudflare.com'), 'index.html must load JS libraries locally from ./vendor/ with zero external JS CDNs');
assert.ok(html.includes('id="global-drop-overlay"'), 'Global drag-and-drop overlay must exist in index.html');
assert.equal(typeof sandbox.initGlobalDragAndDrop, 'function', 'initGlobalDragAndDrop must be defined');
assert.equal(typeof sandbox.saveReceiptMetadata, 'function', 'saveReceiptMetadata must be defined');
assert.ok(html.includes('WoltPulse v10.0'), 'Version badge must be synced to v10.0');

// 19. v9.0 Analytics: Dish Unit Price Extraction, Price Inflation Tracker, Food-Only Budget & Merchant Drilldown Stats
assert.equal(marketRec.item_prices['חלב תנובה מהדרין 3% 1 ליטר - מחיר מפוקח'], 7.27, 'Must extract unit price (7.27) for 3x supermarket item');

sandbox.__v9Recs = [
  { doc_type: 'חשבונית מס / קבלה', doc_num: '91001', order_id: 'a1'.repeat(12), place: 'טעמים | שניצל 20 חיפה', items: ['עסקית שניצל בבגט XL'], item_prices: { 'עסקית שניצל בבגט XL': 62 }, total: 62, date: '05.01.2026', time: '12:30' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '91002', order_id: 'a2'.repeat(12), place: 'טעמים | שניצל 20 חיפה', items: ['עסקית שניצל בבגט XL'], item_prices: { 'עסקית שניצל בבגט XL': 68.2 }, total: 68.2, date: '15.02.2026', time: '13:00' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '91003', order_id: 'a3'.repeat(12), place: 'וולט מרקט | נתניה', items: ['חלב תנובה'], item_prices: { 'חלב תנובה': 7.5 }, total: 210, date: '18.02.2026', time: '18:00' }
];
vm.runInContext(`appState.excludeFriendsExpenses = true; appState.dateFrom = ''; appState.dateTo = ''; appState.records = reconcileAndEnrichDataset(__v9Recs);`, sandbox);
const v9Stats = sandbox.computeFullAnalytics();
assert.equal(v9Stats.latestMonthKey, '2026-02');
assert.equal(Number(v9Stats.latestMonthSpend.toFixed(2)), 278.2, 'Latest month total spend must include both food and supermarket');
assert.equal(Number(v9Stats.latestMonthFoodSpend.toFixed(2)), 68.2, 'Latest month food-only spend must exclude supermarket');
assert.ok(Array.isArray(v9Stats.priceInflationList) && v9Stats.priceInflationList.length === 1, 'Must detect 1 dish with multi-date price history');
assert.equal(v9Stats.priceInflationList[0].firstPrice, 62);
assert.equal(v9Stats.priceInflationList[0].lastPrice, 68.2);
assert.equal(v9Stats.priceInflationList[0].pct, 10, 'Price inflation from 62 -> 68.2 must be +10%');
const mDrill = v9Stats.byMerchant['טעמים | שניצל 20 חיפה'];
assert.ok(mDrill && mDrill.dates.length === 2 && mDrill.items['עסקית שניצל בבגט XL'] === 2, 'Merchant drilldown stats must collect dates and item counts');

// 20. v9.0 UX Features: Undo Delete, Bulk Actions, Compact Header & All v9.0 UI Shells
assert.equal(vm.runInContext('appState.records.length', sandbox), 3);
sandbox.deleteSingleRecord(1);
assert.equal(vm.runInContext('appState.records.length', sandbox), 2, 'deleteSingleRecord must remove record immediately without confirm dialog');
sandbox.triggerToastUndo();
assert.equal(vm.runInContext('appState.records.length', sandbox), 3, 'triggerToastUndo must restore deleted record cleanly');

vm.runInContext(`appState.selectedDocIdxs = [1, 2];`, sandbox);
sandbox.applyBulkTag('עבודה');
assert.ok(vm.runInContext('appState.records[0].tags.includes("עבודה") && appState.records[1].tags.includes("עבודה")', sandbox), 'applyBulkTag must tag selected records');
sandbox.applyBulkExcludeToggle();
assert.ok(vm.runInContext('appState.records[0].manual_exclude && appState.records[1].manual_exclude', sandbox), 'applyBulkExcludeToggle must exclude selected records');
sandbox.applyBulkDelete();
assert.equal(vm.runInContext('appState.records.length', sandbox), 1, 'applyBulkDelete must remove selected records');
sandbox.triggerToastUndo();
assert.equal(vm.runInContext('appState.records.length', sandbox), 3, 'Undo after applyBulkDelete must restore all deleted records');

for (const reqId of ['settings-menu', 'overview-hero-banner', 'active-filter-chips-bar', 'inv-quick-tag-chips', 'inv-bulk-bar', 'merchant-modal', 'wrapped-modal', 'month-compare-card', 'price-inflation-card', 'wolt-export-guide', 'toast-undo-btn', 'btn-budget-food-only']) {
  assert.ok(html.includes(`id="${reqId}"`), `v9.0 element #${reqId} must exist in index.html`);
}
const manifestStr = fs.readFileSync(path.resolve('manifest.json'), 'utf8');
const swStr = fs.readFileSync(path.resolve('sw.js'), 'utf8');
assert.ok(manifestStr.includes('v10.0'), 'manifest.json must be synced to v10.0');
assert.ok(swStr.includes('woltpulse-v10-cache-v1'), 'sw.js cache version must be bumped for v10.0');

// 21. v10.0 Zero-Template Behavioral Signal Engine: Two Different Users Receive Unique Personas & Signals
sandbox.__userA = [
  // User A: Late-night pizza/burger loyalist with abandoned favorite + price hike
  { doc_type: 'חשבונית מס / קבלה', doc_num: '81001', order_id: 'c1'.repeat(12), place: 'פיצה סטורי | חיפה', items: ['פיצה מרגריטה'], item_prices: { 'פיצה מרגריטה': 60 }, total: 60, date: '02.01.2026', time: '23:15' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '81002', order_id: 'c2'.repeat(12), place: 'פיצה סטורי | חיפה', items: ['פיצה מרגריטה'], item_prices: { 'פיצה מרגריטה': 75 }, total: 75, date: '05.01.2026', time: '23:30' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '81003', order_id: 'c3'.repeat(12), place: 'מקדונלדס | חיפה', items: ['ארוחת ביג מק'], total: 65, date: '10.04.2026', time: '22:45' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '81004', order_id: 'c4'.repeat(12), place: 'מקדונלדס | חיפה', items: ['ארוחת ביג מק'], total: 65, date: '12.04.2026', time: '23:10' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '81005', order_id: 'c5'.repeat(12), place: 'מקדונלדס | חיפה', items: ['ארוחת ביג מק'], total: 65, date: '15.04.2026', time: '23:20' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '81006', order_id: 'c6'.repeat(12), place: 'מקדונלדס | חיפה', items: ['ארוחת ביג מק'], total: 65, date: '18.04.2026', time: '22:30' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '81007', order_id: 'c7'.repeat(12), place: 'מקדונלדס | חיפה', items: ['ארוחת ביג מק'], total: 65, date: '20.04.2026', time: '23:40' },
  { doc_type: 'חשבונית מס / קבלה', doc_num: '81008', order_id: 'c8'.repeat(12), place: 'אואזיס | חיפה', items: ['גלידה'], total: 45, date: '22.04.2026', time: '22:15' }
];
vm.runInContext(`appState.excludeFriendsExpenses = true; appState.dateFrom = ''; appState.dateTo = ''; appState.records = reconcileAndEnrichDataset(__userA);`, sandbox);
const resA = sandbox.runUniversalBehavioralInsightsEngine(sandbox.getDateFilteredRecords(), sandbox.computeFullAnalytics(), 'he');
assert.ok(resA.persona && resA.persona.title.includes('לילה'), `User A should get late-night persona, got "${resA.persona && resA.persona.title}"`);
assert.ok(resA.allSignals.some(s => s.id.startsWith('abandoned_fav_')), 'User A must detect abandoned favorite (Pizza Story)');
assert.ok(resA.allSignals.some(s => s.id.startsWith('price_hike_')), 'User A must detect +25% pizza price inflation');
assert.ok(resA.allSignals.some(s => s.id === 'chrono_night_owl'), 'User A must detect late-night chronotype');
assert.ok(!resA.allSignals.some(s => s.id === 'geo_multi_city'), 'Single-city User A must NOT get multi-city insight');
assert.ok(resA.allSignals.every(s => !s.title.includes('<span') && !s.body.includes('<span')), 'Insights text must be pure plain text without raw HTML spans');

// 22. v10.0 Interactivity (Dismiss, Restore, Focus, Diverse Selection) & Universal Schema Normalization
const normTx = sandbox.normalizeToUniversalTransactions([{ place: 'Netflix', total: 55, is_recurring: true, provider: 'Credit Card', currency: 'ILS' }])[0];
assert.equal(normTx.provider, 'Credit Card');
assert.equal(normTx.isRecurring, true);
assert.equal(normTx.currency, 'ILS');

const firstSigId = resA.allSignals[0].id;
sandbox.dismissInsight(firstSigId);
assert.ok(vm.runInContext(`appState.dismissedInsightIds.includes("${firstSigId}")`, sandbox), 'dismissInsight must store signal ID');
sandbox.restoreDismissedInsights();
assert.equal(vm.runInContext('appState.dismissedInsightIds.length', sandbox), 0, 'restoreDismissedInsights must clear dismissed IDs');

for (const reqId of ['insights-persona-card', 'insights-focus-bar', 'insights-more-wrapper']) {
  assert.ok(html.includes(`id="${reqId}"`), `v10.0 insights element #${reqId} must exist in index.html`);
}

console.log('✅ All 22 WoltPulse v10.0 unit & regression test suites passed!');
