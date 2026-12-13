import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const htmlPath = path.resolve('woltpulse_v7_0_wolt_doordash_edition.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>\s*<\/body>/);
assert.ok(scriptMatch, 'Main inline <script> block must exist');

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
vm.runInContext(scriptMatch[1], sandbox);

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

console.log('✅ All 11 WoltPulse v7.0 unit & regression test suites passed!');
