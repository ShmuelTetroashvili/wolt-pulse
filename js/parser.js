// WoltPulse v8.0 — PDF.js, ZIP, JSON, CSV & Raw Text Extraction Engine

    // ==================== PDF.JS & RAW TEXT EXTRACTION ENGINE (HEBREW + ENGLISH WOLT & DOORDASH) ====================
    const DOC_HEADER_PATTERNS = [
      /חשבונית מס \/ קבלה/,
      /אישור הזמנה/,
      /מידע אודות הזמנה/,
      /קבלה\s*[\(\)]מקור[\(\)]/,
      /הודעת זיכוי מקור/,
      /ביטול הזמנה מספר/,
      /\bTax Invoice(?:\s*\/\s*Receipt)?\b/i,
      /\bOrder Confirmation\b/i,
      /\bOrder Receipt\b/i,
      /\bCredit Note\b/i,
      /\bOrder Cancell?ed\b/i,
      /\bDoorDash\s+(?:Receipt|Order Summary)\b/i
    ];

    function parseFlexibleDateFromText(text) {
      let date_str = '';
      let time_str = '';
      let billing_period = '';

      const mHe = text.match(/(\d{2}:\d{2})\s+(\d{2}\.\d{2}\.\d{4})/) || text.match(/(\d{2}\.\d{2}\.\d{4})\s+(\d{2}:\d{2})/);
      if (mHe) {
        if (mHe[1].includes(':')) { time_str = mHe[1]; date_str = mHe[2]; }
        else { date_str = mHe[1]; time_str = mHe[2]; }
        return { date_str, time_str, billing_period };
      }
      const mPeriod = text.match(/תקופת החיוב\s*(\d{2}\.\d{2}\.\d{4})\s*-\s*(\d{2}\.\d{2}\.\d{4})/);
      if (mPeriod) {
        return { date_str: mPeriod[2], time_str: '', billing_period: `${mPeriod[2]} - ${mPeriod[1]}` };
      }
      const mIso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})(?:[T\s]+(\d{2}:\d{2}))?/);
      if (mIso) {
        return { date_str: `${mIso[3]}.${mIso[2]}.${mIso[1]}`, time_str: mIso[4] || '', billing_period };
      }
      const mSlash = text.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})(?:\s+(\d{1,2}:\d{2}))?/);
      if (mSlash) {
        const a = parseInt(mSlash[1], 10);
        const b = parseInt(mSlash[2], 10);
        const isDmy = a > 12 || text.includes('₪') || text.includes('ILS');
        const d = isDmy ? a : b;
        const m = isDmy ? b : a;
        return {
          date_str: `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${mSlash[3]}`,
          time_str: mSlash[4] ? mSlash[4].padStart(5, '0') : '',
          billing_period
        };
      }
      const monthNames = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
      const mEnWord = text.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2}),?\s+(20\d{2})(?:[,\s]+(\d{1,2}:\d{2}))?/i);
      if (mEnWord) {
        const mo = monthNames[mEnWord[1].slice(0, 3).toLowerCase()] || 1;
        const dy = parseInt(mEnWord[2], 10);
        return {
          date_str: `${String(dy).padStart(2, '0')}.${String(mo).padStart(2, '0')}.${mEnWord[3]}`,
          time_str: mEnWord[4] ? mEnWord[4].padStart(5, '0') : '',
          billing_period
        };
      }
      const mDotOnly = text.match(/\b(\d{2}\.\d{2}\.20\d{2})\b/);
      if (mDotOnly) {
        const mTimeOnly = text.match(/\b([01]\d|2[0-3]):([0-5]\d)\b/);
        return { date_str: mDotOnly[1], time_str: mTimeOnly ? mTimeOnly[0] : '', billing_period };
      }
      return { date_str: '', time_str: '', billing_period: '' };
    }

    function isNewDocumentPage(lines) {
      for (const line of lines.slice(0, 6)) {
        for (const pat of DOC_HEADER_PATTERNS) {
          if (pat.test(line)) return true;
        }
      }
      return false;
    }

    const BIDI_MARKS_RE = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

    function normalizeInvoiceLineForParsing(str) {
      return String(str || '')
        .replace(BIDI_MARKS_RE, '')
        .replace(/[״”‟“]/g, '"')
        .replace(/''/g, '"')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function extractMoneyAmountsFromLine(line) {
      const cleaned = normalizeInvoiceLineForParsing(line)
        .replace(/\b\d{1,2}\.\d{1,2}\.\d{2,4}\b/g, ' ')
        .replace(/-?\d+(?:\.\d+)?\s*%/g, ' ');
      const amounts = [];
      const decRe = /(?:^|[^\d.])(-?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2})(?![\d.])/g;
      let m;
      while ((m = decRe.exec(cleaned)) !== null) {
        const val = Math.abs(parseFloat(m[1].replace(/,/g, '')));
        if (Number.isFinite(val)) amounts.push(val);
      }
      if (amounts.length > 0) return amounts;
      const curIntRe = /(?:(?:₪|ש"ח|ILS|\$|€|£)\s*(-?(?:\d{1,3}(?:,\d{3})+|\d+))(?![\d.])|(-?(?:\d{1,3}(?:,\d{3})+|\d+))\s*(?:₪|ש"ח|ILS)(?![\d.]))/gi;
      while ((m = curIntRe.exec(cleaned)) !== null) {
        const raw = m[1] || m[2];
        const val = Math.abs(parseFloat(raw.replace(/,/g, '')));
        if (Number.isFinite(val)) amounts.push(val);
      }
      return amounts;
    }

    function isStandaloneMoneyLine(line) {
      const stripped = normalizeInvoiceLineForParsing(line)
        .replace(/[₪$€£:\-()]/g, ' ')
        .replace(/(?:ש"ח|ILS|NIS|USD|EUR|כולל\s*מע"מ|מע"מ\s*כולל)/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (!stripped) return false;
      return /^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?$/.test(stripped);
    }

    function isExcludedTotalLine(normLine) {
      const hasExplicitFinal = /כולל\s*מע"מ|מע"מ\s*כולל|לתשלום|\bgrand\s+total\b|\btotal\s+charged\b|\btotal\s+paid\b|\bamount\s+paid\b|incl\.?\s*(?:vat|tax)/i.test(normLine);
      if (hasExplicitFinal) return false;
      return /לפני\s*מע"מ|ללא\s*מע"מ|לא\s*כולל\s*מע"מ|חייב\s*במע"מ|פטור\s*ממע"מ|סה"כ\s*מע"מ|סך\s*מע"מ|לפני\s*הנחה|ביניים|סך\s*החי?סכון|חי?סכון|הנחות|אמצעי\s*תשלום|\bsub-?total\b|\btotal\s+(?:before|excl|vat|tax|discount|savings?|fees?)\b|\bsavings?\b/i.test(normLine);
    }

    function extractInvoiceTotalFromLines(rawLines, payments) {
      const cleanLines = (rawLines || []).map(normalizeInvoiceLineForParsing).filter(Boolean);
      const tierCandidates = { 1: [], 2: [], 3: [] };

      const strongFinalRe = /(?:(?:סה"כ|סך\s*הכ?ול).*(?:כולל\s*מע"מ|מע"מ\s*כולל|לתשלום)|(?:כולל\s*מע"מ|מע"מ\s*כולל|לתשלום).*(?:סה"כ|סך\s*הכ?ול)|(?:כ"הס|לכה\s*ךס).*(?:מ"עמ\s*ללוכ|םולשתל)|(?:מ"עמ\s*ללוכ|םולשתל).*(?:כ"הס|לכה\s*ךס)|\b(?:grand\s+total|total\s+charged|total\s+paid|amount\s+paid)\b|\btotal\b[^\n]{0,20}incl\.?\s*(?:vat|tax))/i;
      const strongShRe = /(?:סה"כ\s*ב\s*ש"ח|ש"ח\s*סה"כ|ש"חסה"כ|סה"כ[^\n]{0,12}ש"ח|סך\s*הכ?ול|ח"שב\s*כ"הס|כ"הס[^\n]{0,12}ח"ש|לכה\s*ךס)/;
      const mediumTotalRe = /(?:סה"כ|כ"הס|סכום\s*לתשלום|סך\s*לתשלום|םולשתל|\btotal\b)/i;

      for (let i = 0; i < cleanLines.length; i++) {
        const l = cleanLines[i];
        if (isExcludedTotalLine(l)) continue;

        let tier = 0;
        if (strongFinalRe.test(l)) tier = 1;
        else if (strongShRe.test(l)) tier = 2;
        else if (mediumTotalRe.test(l)) tier = 3;
        if (!tier) continue;

        const sameLineAmts = extractMoneyAmountsFromLine(l);
        if (sameLineAmts.length > 0) {
          const nonZeroAmts = sameLineAmts.filter(v => v > 0);
          const picked = nonZeroAmts.length > 0 ? nonZeroAmts[nonZeroAmts.length - 1] : sameLineAmts[0];
          tierCandidates[tier].push(picked);
          continue;
        }

        // Multiline fallback: amount on next line (or 2 lines down if next line is label continuation), or previous standalone line
        let foundAdj = null;
        if (i + 1 < cleanLines.length) {
          const nextLine = cleanLines[i + 1];
          const nextAmts = extractMoneyAmountsFromLine(nextLine);
          if (nextAmts.length === 1 && (isStandaloneMoneyLine(nextLine) || nextLine.length <= 32)) {
            foundAdj = nextAmts[0];
          } else if (nextAmts.length === 0 && /(?:כולל\s*מע"מ|מע"מ\s*כולל|בש"ח|ש"ח|לתשלום|incl\.?\s*vat)/i.test(nextLine) && i + 2 < cleanLines.length) {
            const next2Line = cleanLines[i + 2];
            const next2Amts = extractMoneyAmountsFromLine(next2Line);
            if (next2Amts.length === 1 && (isStandaloneMoneyLine(next2Line) || next2Line.length <= 24)) {
              foundAdj = next2Amts[0];
            }
          }
        }
        if (foundAdj === null && i - 1 >= 0) {
          const prevLine = cleanLines[i - 1];
          if (isStandaloneMoneyLine(prevLine)) {
            const prevAmts = extractMoneyAmountsFromLine(prevLine);
            if (prevAmts.length === 1) foundAdj = prevAmts[0];
          }
        }
        if (foundAdj !== null) {
          tierCandidates[tier].push(foundAdj);
        }
      }

      for (const t of [1, 2, 3]) {
        const list = tierCandidates[t];
        if (list.length > 0) {
          const nonZero = list.filter(v => v > 0);
          if (nonZero.length > 0) return Number(nonZero[nonZero.length - 1].toFixed(2));
        }
      }

      // Safety fallback: sum parsed payment method amounts if total label could not be matched
      if (Array.isArray(payments) && payments.length > 0) {
        const paySum = payments.reduce((acc, p) => {
          const v = Math.abs(Number(p && p[1] ? p[1] : 0));
          return acc + (Number.isFinite(v) ? v : 0);
        }, 0);
        if (paySum > 0) return Number(paySum.toFixed(2));
      }

      return 0.0;
    }

    function cleanItemLineText(rawLine) {
      let s = normalizeInvoiceLineForParsing(rawLine);
      // 1a. Trailing Wolt columns with VAT% + qty + 1-2 prices (e.g. "18% 1 59.00 59.00")
      s = s.replace(/\s+(?:0|17|18|20)(?:\.\d{1,2})?%\s+\d+(?:\.\d{1,2})?(?:\s+[$₪€£]?\s*-?[\d,]+\.\d{2}){1,2}\s*$/i, '');
      // 1b. Trailing raw-text columns with VAT% + 1-2 prices (e.g. "18.00% 94.00")
      s = s.replace(/\s+(?:0|17|18|20)(?:\.\d{1,2})?%(?:\s+[$₪€£]?\s*-?[\d,]+\.\d{2}){1,2}\s*$/i, '');
      // 1c. Trailing qty + 2 prices without VAT% (e.g. "1 29.00 29.00")
      s = s.replace(/\s+\d+(?:\.\d{1,2})?\s+[$₪€£]?\s*-?[\d,]+\.\d{2}\s+[$₪€£]?\s*-?[\d,]+\.\d{2}\s*$/i, '');
      // 1d. Trailing single price on parent/simple rows WITHOUT eating trailing dish numbers like "מק נאגטס 9" or "מקלוני תירס 6"
      s = s.replace(/\s+[$₪€£]?\s*-?[\d,]+\.\d{2}\s*$/i, '');
      // 2. Leading reversed table columns: [totalPrice] [unitPrice] [qty] [VAT%]
      s = s.replace(/^\s*(?:[$₪€£]?\s*-?[\d,]+\.\d{2}\s+){1,3}(?:\d+(?:\.\d{1,2})?\s+)?(?:(?:0|17|18|20)(?:\.\d{1,2})?%\s+)?/i, '');
      // 3. Residual trailing VAT% (+ optional qty & stray minuses) without touching dairy fat % (3%, 5%, 28%)
      s = s.replace(/\s+(?:0|17|18|20)(?:\.\d{1,2})?%(?:\s+\d+(?:\.\d{1,2})?)?(?:\s*-\s*)*\s*$/i, '');
      // 4. Strip leading English "1x " / "2x "
      s = s.replace(/^\d+\s*x\s+/i, '');
      // 5. Strip replacement glyphs and stray outer punctuation
      s = s.replace(/\uFFFD/g, '').replace(/^[\s\-–—:•|]+|[\s\-–—:•]+$/g, '').replace(/\s+/g, ' ').trim();
      // 6. Repair remaining RTL-leading unit+quantity prefix on Hebrew grocery items (e.g. "ליטר 1.5 פרוט ווטר אבטיח" -> "פרוט ווטר אבטיח 1.5 ליטר")
      const mLeadUnit = s.match(/^(ליטר|גרם|מ["״]?ל|ק["״]?ג|יח['׳]?|יחידות)\s+(\d+(?:\.\d+)?)\s+(.+)$/);
      if (mLeadUnit && /[\u0590-\u05FF]/.test(mLeadUnit[3])) {
        s = `${mLeadUnit[3].trim()} ${mLeadUnit[2]} ${mLeadUnit[1]}`.replace(/\s+/g, ' ').trim();
      }
      // 7. Move visually-leading standalone size token (XL / XXL / L / M / S) to natural suffix after Hebrew dish name
      const mLeadSize = s.match(/^(XX?L|[SML])\s+([\u0590-\u05FF].+)$/);
      if (mLeadSize) {
        s = `${mLeadSize[2].trim()} ${mLeadSize[1]}`.replace(/\s+/g, ' ').trim();
      }
      return s;
    }

    function isOrderModifierOrNoiseItem(cleanName, rawLine = '', hasZeroPrice = false) {
      const name = normalizeInvoiceLineForParsing(cleanName);
      if (!name || name.length < 2) return true;
      // Must contain at least 2 Hebrew or Latin letters (filters emojis, numbers, page counters like "2 / 2")
      if (!/[A-Za-z\u0590-\u05FF]{2}/.test(name)) return true;
      if (/^\d+\s*\/\s*\d+$/.test(name)) return true;

      // Table headers, totals, fees, discounts, credits, legal/metadata & non-dish lines
      if (/^(?:פריט|כמות|מחיר|מחיר יחידה|מע"מ|%|הנחה|משלוח|זיכוי|items?|qty|quantity|unit price|price|vat|tax|tip|discount|subtotal|total|delivery fee|service fee|paid|payment)$/i.test(name)) {
        return true;
      }
      if (/(?:כולל\s*מע"מ|לפני\s*מע"מ|מע"מ|סה"כ|סך\s*נטו|סך\s*הכ?ול|סכום\s*ביניים|דמי\s*משלוח|דמי\s*תפעול|טיפ\s*לשליח|הנחת\s|הנחה\s*על|קרדיטים\s*מסוג|סך\s*החי?סכון|עבור\s*רכישה|כתובת:|פרטי\s*המנפיק|פרטי\s*המוכר|מסמך\s*ממוחשב|מדיניות\s*ביטול|איך\s*זה\s*עובד|מינוי\s*בתשלום|free\s+trial|gift\s*card|גיפט\s*קארד|הוזמן\s*מ)/i.test(name)) {
        return true;
      }

      // Cutlery & disposables
      if (/(?:סכו"ם|סכו''ם|צ['׳]ופסטיקס|כוס\s*וכפית|חד"פ|חד\s*פעמי|מפיות|\bcutlery\b|\butensils\b|\bnapkins\b|\bchopsticks\b)/i.test(name)) {
        return true;
      }

      // Unmatched closing parenthesis fragment from wrapped modifier line (e.g. "מיונז)", "חיטה)")
      if (name.includes(')') && !name.includes('(') && name.length <= 24) return true;

      // Order modifiers / customizations / add-ons / option selections (anywhere in line for RTL-reordered PDFs)
      if (/\?\s*:/.test(name)) return true;
      const unconditionalModifierRe = /(?:בחירת\s+(?:ירק|דג|רטבים|עריכה|בסיס)|בחרו\s+(?:רטבים|רוטב|סלטים|ממרחים|שתייה|שתיה|תוספת|תוספות|סוג|גודל|שווארמה|יוגורט|פיתות|מרכיבים|אופן|חלוקת|טעמים|ירק)|בחר\s+(?:תוספת|שתייה|שתיה|רוטב|סלט)|שינוי\s+(?:תוספת|משקה|שתייה|שתיה)|שינויים\s+(?:אפשריים|בבאן|-)|התאמה\s+אישית|תוספות?\s+(?:אפשריות|בתשלום|לבחירה|לילדים|מיוחדת|רוטב|ירק|פיתות)|מלח\s+על\s+הצ['׳]יפס|רטבים\s+(?:לבחירה|בתוספת)|רוטב\s+בצד\s+לבחירה|מטבלים\s+לבחירה|וואסא?בי|צעצוע\s+ארוחת|אקסטרה\s+רטבים|תרצו\s+(?:לבצע|כפיות|תוספות|להסיר)|ginger\s*&\s*wasabi)/i;
      if (unconditionalModifierRe.test(name)) return true;

      const hasColon = name.includes(':');
      const modifierKeywordRe = /(?:שינוי|שינויים|תוספת|תוספות|בחרו|בחר\s|בחירת\s|התאמה\s*אישית|מלח\s*על|רטבים|רוטב\s*בצד|מטבלים|תרצו|אקסטרה|למרוח|וואסבי|וואסאבי|קימצ|צעצוע\s*ארוחת|עוד\s*קציצה|כריך\s*:|בצד\s*:|להגדיל|גודל|שתייה\s*:|שתיה\s*:|ממרחים|סלטים|סוג\s*שניצל|סוג\s*הפסטה|סוג\s*:|עריכה\s*:|חלוקת\s*תוספות|מרכיבים\s*:|אופן\s*הגשה|בסיס\s*ל|טעמים\s*ל|רוטב\s*ליוגורט|ירק\s*\/?\s*פרי|\bsauces?\b|\bwasabi\b|\bginger\b|\badd-?ons?\b|\bextras?\b|\bchoose\b|\bselect\b|\bchoice\s+of\b|\bside\s*:|\bdrink\s*:|\bsize\s*:|\bupgrade\b|\bmodif(?:y|ication)\b|\bcustomiz|\boptions?\s*:)/i;
      if (hasColon && (hasZeroPrice || modifierKeywordRe.test(name))) return true;
      if (/^(?:שינוי\s|שינויים|תוספת\s|תוספות|בחרו\b|בחר\s|בחירת\s|התאמה\s*אישית|מלח\s*על|רטבים\s+לבחירה|רטבים\s+בתוספת|רוטב\s+בצד|מטבלים\s+לבחירה|תרצו\s|וואסבי|וואסאבי|קימצ|צעצוע\s+ארוחת|אקסטרה\s+רטבים|למרוח\s|ללא\s|עם\s+תוספת|ginger\s*&\s*wasabi|sauces\b)/i.test(name)) {
        return true;
      }

      // Free 0.00 sub-options with leading/trailing "ללא" or "עם"
      if (hasZeroPrice && /(?:^|\s)(?:ללא|בלי|עם|לא\s*תודה|כן!)(?:\s|$)/.test(name)) return true;

      return false;
    }

    function extractQuantityFromItemLine(rawLine) {
      const s = normalizeInvoiceLineForParsing(rawLine);
      // Wolt Hebrew table row: "... 18% <qty> <unitPrice> <linePrice>"
      let m = s.match(/(?:^|\s)(?:0|17|18|20)(?:\.\d{1,2})?%\s+(\d+)\s+[$₪€£]?\s*-?[\d,]+\.\d{2}(?:\s+[$₪€£]?\s*-?[\d,]+\.\d{2})?\s*$/i);
      if (m) {
        const q = parseInt(m[1], 10);
        if (q >= 1 && q <= 99) return q;
      }
      // English leading "2x Item Name"
      m = s.match(/^\s*(\d+)\s*x\s+/i);
      if (m) {
        const q = parseInt(m[1], 10);
        if (q >= 1 && q <= 99) return q;
      }
      return 1;
    }

    function extractUnitPriceFromItemLine(rawLine, qty = 1) {
      const amts = extractMoneyAmountsFromLine(rawLine).filter(v => v > 0);
      if (amts.length === 0) return 0;
      // Wolt table row has [unitPrice, lineTotal] -> unitPrice is amts[amts.length - 2] when 2 prices exist
      if (amts.length >= 2) return amts[amts.length - 2];
      return qty > 1 ? Number((amts[0] / qty).toFixed(2)) : amts[0];
    }

    function extractOrderItemsWithQtyFromLines(rawLines) {
      const cleanLines = (rawLines || []).map(normalizeInvoiceLineForParsing).filter(Boolean);
      let startIdx = -1;
      for (let i = 0; i < cleanLines.length; i++) {
        if (cleanLines[i].includes('פריט') || /\bItems?\b/i.test(cleanLines[i])) {
          startIdx = i + 1;
          break;
        }
      }
      if (startIdx === -1) return { items: [], itemQtys: {}, itemPrices: {} };

      const items = [];
      const itemQtys = {};
      const itemPrices = {};
      let lastParentNorm = '';
      let lastParentName = '';
      const stopSectionRe = /(?:סה"כ|סך\s*הכ?ול|סך\s*נטו|פרטי\s*המנפיק|פרטי\s*המוכר|עבור\s*רכישה|סך\s*החי?סכון|\b(?:subtotal|grand\s+total|total\s+charged|total\s*\(incl|total\s*:)\b)/i;

      for (let i = startIdx; i < cleanLines.length; i++) {
        const l = cleanLines[i];
        if (stopSectionRe.test(l)) break;

        // Every genuine item row in Wolt/DoorDash receipts carries a decimal price
        if (!/-?[\d,]+\.\d{2}/.test(l)) continue;

        const hasVatCol = /(?:^|\s)(?:0|17|18|20)(?:\.\d{1,2})?%(?:\s|$)/.test(l);
        const amts = extractMoneyAmountsFromLine(l);
        const hasZeroPrice = amts.length > 0 && amts.every(v => v === 0);
        const qty = extractQuantityFromItemLine(l);
        const unitPrice = extractUnitPriceFromItemLine(l, qty);

        const cleanName = cleanItemLineText(l);
        if (isOrderModifierOrNoiseItem(cleanName, l, hasZeroPrice)) {
          continue;
        }

        const normKey = cleanName.toLowerCase().replace(/[\s"'׳״`]/g, '');
        if (!hasVatCol) {
          // Bold parent dish header row (e.g. "ארוחת צ'יקן רויאל 59.00")
          lastParentNorm = normKey;
          lastParentName = cleanName;
          items.push(cleanName);
          itemQtys[cleanName] = (itemQtys[cleanName] || 0) + qty;
          if (unitPrice > 0 && !itemPrices[cleanName]) itemPrices[cleanName] = unitPrice;
        } else {
          // Indented grey child repeat immediately below the bold parent row -> carry its qty & exact unit price to parent & skip duplicate!
          if (lastParentNorm && normKey === lastParentNorm) {
            if (qty > 1 && lastParentName) {
              itemQtys[lastParentName] = (itemQtys[lastParentName] || 1) + (qty - 1);
            }
            if (unitPrice > 0 && lastParentName) {
              itemPrices[lastParentName] = unitPrice;
            }
            lastParentNorm = '';
            lastParentName = '';
            continue;
          }
          lastParentNorm = '';
          lastParentName = '';
          items.push(cleanName);
          itemQtys[cleanName] = (itemQtys[cleanName] || 0) + qty;
          if (unitPrice > 0) itemPrices[cleanName] = unitPrice;
        }
      }

      return { items, itemQtys, itemPrices };
    }

    function extractOrderItemsFromLines(rawLines) {
      return extractOrderItemsWithQtyFromLines(rawLines).items;
    }

    function reconstructRtlFieldRuns(valueRuns) {
      if (!Array.isArray(valueRuns) || valueRuns.length === 0) return '';
      if (valueRuns.length === 1 || valueRuns.some(r => r.x === null)) {
        return valueRuns.map(r => r.str).join(' ').replace(/\s+/g, ' ').trim();
      }
      const hasHebrew = valueRuns.some(r => /[\u0590-\u05ff]/.test(r.str));
      if (!hasHebrew) {
        return [...valueRuns]
          .sort((a, b) => a.x - b.x)
          .map(r => r.str)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
      }
      // Sort visually left-to-right first, merge adjacent pure Latin/digit word runs
      // so multi-word English brand names keep natural LTR word order,
      // then sort spans visually right-to-left (descending X) for Hebrew RTL reading order.
      const ltrSorted = [...valueRuns].sort((a, b) => a.x - b.x);
      const isLtrWord = (s) => /[A-Za-z]/.test(s) && !/[\u0590-\u05ff]/.test(s);
      const spans = [];
      for (const run of ltrSorted) {
        // Fix visually-reversed numeric+percent pair emitted in one LTR run inside Hebrew RTL text (e.g. "1 3%" -> "3% 1")
        let runText = run.str;
        const mNumPct = runText.match(/^(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?%)$/);
        if (mNumPct) runText = `${mNumPct[2]} ${mNumPct[1]}`;

        const prev = spans[spans.length - 1];
        if (prev && prev.isLtrWord && isLtrWord(runText)) {
          prev.text = (prev.text + ' ' + runText).replace(/\s+/g, ' ').trim();
          prev.maxX = Math.max(prev.maxX, run.x + run.w);
        } else {
          spans.push({
            text: runText,
            minX: run.x,
            maxX: run.x + run.w,
            isLtrWord: isLtrWord(runText)
          });
        }
      }
      spans.sort((a, b) => b.minX - a.minX);
      return spans.map(s => s.text).join(' ').replace(/\s+/g, ' ').trim();
    }

    function formatPdfLineRuns(runs) {
      if (!runs || runs.length === 0) return '';
      if (runs.length >= 3) {
        // 1. Header merchant/service row ("מקום" / "שירות")
        const labelIdx = runs.findIndex(r => r.str === 'מקום' || r.str === 'שירות');
        if (labelIdx === 0 || (labelIdx !== -1 && runs[labelIdx].x !== null && runs[labelIdx].x > 400)) {
          const label = runs[labelIdx].str;
          const valueRuns = runs.filter((_, idx) => idx !== labelIdx);
          const valueStr = reconstructRtlFieldRuns(valueRuns);
          return `${label} ${valueStr}`.replace(/\s+/g, ' ').trim();
        }

        // 2. Hebrew item table row with VAT % column (x around 190..275) and multi-run RTL item name to its right
        const vatIdx = runs.findIndex(r => r.x !== null && r.x >= 190 && r.x <= 275 && /^(?:0|17|18|20)(?:\.\d{1,2})?%$/.test(r.str));
        if (vatIdx >= 2) {
          const vatX = runs[vatIdx].x;
          const nameRuns = runs.filter(r => r.x !== null && r.x > vatX + 15);
          const colRuns = runs.filter(r => r.x === null || r.x <= vatX + 15);
          if (nameRuns.length >= 2 && nameRuns.some(r => /[\u0590-\u05ff]/.test(r.str))) {
            const nameStr = reconstructRtlFieldRuns(nameRuns);
            const colStr = colRuns.map(r => r.str).join(' ');
            return `${nameStr} ${colStr}`.replace(/\s+/g, ' ').trim();
          }
        }

        // 3. Bold parent item row (multi-run Hebrew item name on right x >= 260 + single decimal price on far left x <= 115)
        const priceRun = runs.find(r => r.x !== null && r.x <= 115 && /^-?[\d,]+\.\d{2}$/.test(r.str));
        if (priceRun && vatIdx === -1) {
          const nameRuns = runs.filter(r => r.x !== null && r.x >= 260);
          const otherRuns = runs.filter(r => r.x === null || r.x < 260);
          if (nameRuns.length >= 2 && otherRuns.length === 1 && nameRuns.some(r => /[\u0590-\u05ff]/.test(r.str)) && !nameRuns.some(r => /סה["״]כ|מע["״]מ|חסכון/.test(r.str))) {
            const nameStr = reconstructRtlFieldRuns(nameRuns);
            return `${nameStr} ${priceRun.str}`.replace(/\s+/g, ' ').trim();
          }
        }
      }
      return runs.map(r => r.str).join(' ').replace(/\s+/g, ' ').trim();
    }

    function buildPdfPageLinesFromItems(items) {
      const pageLines = [];
      let currentLine = [];
      let lastY = null;
      for (let k = 0; k < (items || []).length; k++) {
        const item = items[k];
        if (!item || typeof item.str !== 'string') continue;
        const cleanStr = item.str.replace(BIDI_MARKS_RE, '');
        if (!cleanStr.trim()) continue;
        const hasTransform = Array.isArray(item.transform) && item.transform.length >= 6;
        const y = hasTransform ? Math.round(item.transform[5]) : (lastY !== null ? lastY : 0);
        const x = hasTransform ? Math.round(item.transform[4]) : null;
        const w = Math.round(Number(item.width || 0));
        const run = { str: cleanStr.trim(), x, w };
        if (lastY !== null && Math.abs(y - lastY) > 4) {
          const joined = formatPdfLineRuns(currentLine);
          if (joined) pageLines.push(joined);
          currentLine = [run];
        } else {
          currentLine.push(run);
        }
        lastY = y;
      }
      if (currentLine.length > 0) {
        const joined = formatPdfLineRuns(currentLine);
        if (joined) pageLines.push(joined);
      }
      return pageLines;
    }

    function parseSingleDocumentBlock(docObj) {
      const text = String(docObj.text || '').replace(BIDI_MARKS_RE, '');
      const lines = (docObj.lines && docObj.lines.length
        ? docObj.lines.map(l => String(l || '').replace(BIDI_MARKS_RE, '').trim())
        : text.split('\n').map(l => l.trim())
      ).filter(Boolean);

      let doc_type = 'אישור הזמנה';
      let doc_num = '';

      for (const l of lines.slice(0, 8)) {
        if (l.includes('חשבונית מס / קבלה') || /\bTax Invoice\b/i.test(l)) {
          doc_type = 'חשבונית מס / קבלה';
          const m = l.match(/#?(\d{5,})/);
          if (m) doc_num = m[1];
          break;
        } else if (l.includes('מידע אודות הזמנה')) {
          doc_type = 'מידע אודות הזמנה';
          const m = l.match(/(\d{6,})/);
          if (m) doc_num = m[1];
          break;
        } else if (l.includes('הודעת זיכוי מקור') || /\bCredit Note\b/i.test(l) || /\bRefund Receipt\b/i.test(l)) {
          doc_type = 'הודעת זיכוי';
          const m = l.match(/#?(\d{5,})/);
          if (m) doc_num = m[1];
          break;
        } else if (l.includes('ביטול הזמנה מספר') || /\bOrder Cancell?ed\b/i.test(l)) {
          doc_type = 'ביטול הזמנה';
          const m = l.match(/#?(\d{5,})/);
          if (m) doc_num = m[1];
          break;
        } else if (l.includes('קבלה )מקור( מספר') || l.includes('קבלה (מקור) מספר') || /\b(?:Order|DoorDash)\s+Receipt\b/i.test(l)) {
          doc_type = 'קבלה';
          const m = l.match(/#?(\d{5,})/);
          if (m) doc_num = m[1];
          break;
        } else if (l.includes('אישור הזמנה') || /\bOrder Confirmation\b/i.test(l) || /\bDoorDash\s+Order Summary\b/i.test(l)) {
          doc_type = (l.includes('#') && /Wolt\+|DashPass/i.test(text)) ? 'אישור הזמנה (מינוי Wolt+)' : 'אישור הזמנה';
          const m = l.match(/#?(\d{5,})/);
          if (m) doc_num = m[1];
          break;
        }
      }
      if (!doc_num) {
        const hdrSlice = lines.slice(0, 6).join(' ');
        if (hdrSlice.includes('חשבונית מס / קבלה')) doc_type = 'חשבונית מס / קבלה';
        const mFallbackNum = hdrSlice.match(/(?:מספר|#)\s*(\d{5,})|(\d{6,})\s*מספר/);
        if (mFallbackNum) doc_num = mFallbackNum[1] || mFallbackNum[2] || '';
      }

      let cust_name = '', user_name = '', place = '', order_type = '';

      for (let i = 0; i < lines.length; i++) {
        const l = lines[i];
        if (l.startsWith('שם לקוח')) {
          let val = l.replace('שם לקוח', '').trim();
          if (!val && i + 1 < lines.length) val = lines[i + 1];
          if (val) cust_name = val;
        } else if (l.endsWith('לקוח שם')) {
          cust_name = l.replace('לקוח שם', '').trim();
        } else if (/^(?:Customer|Name)\s*:/i.test(l)) {
          cust_name = l.replace(/^(?:Customer|Name)\s*:/i, '').trim();
        } else if (l.startsWith('שם המשתמש') || l.startsWith('משתמש')) {
          let val = l.replace(/^(שם המשתמש|משתמש)/, '').trim();
          if (!val && i + 1 < lines.length) val = lines[i + 1];
          user_name = val;
        } else if (l.startsWith('מקום')) {
          place = l.replace('מקום', '').trim();
        } else if (l.startsWith('שירות')) {
          place = l.replace('שירות', '').trim();
        } else if (/^(?:Venue|Merchant|Restaurant|Store|Order from|From)\s*:/i.test(l)) {
          place = l.replace(/^(?:Venue|Merchant|Restaurant|Store|Order from|From)\s*:/i, '').trim();
        } else if (l.startsWith('סוג הזמנה')) {
          order_type = l.replace('סוג הזמנה', '').trim();
        } else if (/^(?:Order Type|Delivery Method)\s*:/i.test(l)) {
          order_type = l.replace(/^(?:Order Type|Delivery Method)\s*:/i, '').trim();
        } else if (l === 'הזמנה' && i > 0 && lines[i - 1] === 'סוג' && i + 1 < lines.length) {
          order_type = lines[i + 1];
        }
      }

      if (!place && doc_type === 'אישור הזמנה (מינוי Wolt+)') {
        place = 'Wolt+';
      }

      const { items: extractedItems, itemQtys: extractedItemQtys, itemPrices: extractedItemPrices } = extractOrderItemsWithQtyFromLines(lines);

      const { date_str, time_str, billing_period } = parseFlexibleDateFromText(text);

      const payments = [];
      if (text.includes('אמצעי תשלום')) {
        let pBlock = text.split('אמצעי תשלום').slice(1).join('\n');
        const stopIdx = pBlock.search(/(?:^|\n)\s*(?:פריט|פרטי\s+חיוב|עבור\s+רכישה|סה["״]כ|סך\s+החי?סכון|סך\s+הכ?ול)/);
        if (stopIdx !== -1) pBlock = pBlock.slice(0, stopIdx);
        const pLines = pBlock.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 10);
        for (let pi = 0; pi < pLines.length; pi++) {
          const clean = pLines[pi]
            .replace(/[״”‟“]/g, '"')
            .replace(/(?:₪|ש"ח|ILS)/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          if (!clean) continue;
          let mp = clean.match(/^(.*?)\s+(-?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2})$/);
          if (mp && mp[1].trim()) {
            payments.push([mp[1].trim(), Math.abs(parseFloat(mp[2].replace(/,/g, '')))]);
            continue;
          }
          mp = clean.match(/^(-?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2})\s+(.*)$/);
          if (mp && mp[2].trim()) {
            payments.push([mp[2].trim(), Math.abs(parseFloat(mp[1].replace(/,/g, '')))]);
            continue;
          }
          if (pi + 1 < pLines.length && isStandaloneMoneyLine(pLines[pi + 1]) && !isStandaloneMoneyLine(clean)) {
            const nextAmts = extractMoneyAmountsFromLine(pLines[pi + 1]);
            if (nextAmts.length === 1) {
              payments.push([clean, nextAmts[0]]);
              pi++;
            }
          }
        }
      }

      const total = extractInvoiceTotalFromLines(lines, payments);

      if (payments.length === 0) {
        const mEnPay = text.match(/\b(?:Payment Method|Paid with|Payment)\s*:\s*([^\n]+)/i);
        if (mEnPay) {
          const rawPay = mEnPay[1].replace(/[$₪€£]?\s*[\d,]+\.\d{2}/g, '').trim();
          if (rawPay) payments.push([rawPay, total]);
        }
      }

      let wolt_plus_saving = 0.0;
      const mSave = text.match(/סך החי?סכון\s*\+?Wolt\+?\s*:\s*(-?[\d,]+\.\d{2})/) ||
                    text.match(/ש["״]ח\s*(-?[\d,]+\.\d{2})\s*:\s*Wolt\+?\s*סך החי?סכון\s*\+?/) ||
                    text.match(/\b(?:Wolt\+|DashPass)\s+Savings?\s*[:\-]?\s*[$₪€£]?\s*(-?[\d,]+\.\d{2})/i);
      if (mSave) {
        wolt_plus_saving = parseFloat(mSave[1].replace(/,/g, '')) || 0.0;
      }

      let deliv_fee_base = 0.0, deliv_fee_discount = 0.0, service_fee = 0.0, tip = 0.0, credits_discount = 0.0, item_discount = 0.0;
      lines.forEach(l => {
        const nums = l.match(/-?[\d,]+\.\d{2}/g);
        const lastNum = nums ? parseFloat(nums[nums.length - 1].replace(/,/g, '')) : 0.0;
        if ((l.includes('דמי תפעול') || /\bService Fee\b/i.test(l)) && nums) service_fee = lastNum;
        else if ((l.includes('טיפ לשליח') || /\b(?:Courier\s+)?Tip\b/i.test(l) || /\bDasher Tip\b/i.test(l)) && nums) tip = lastNum;
        else if ((((l.includes('דמי משלוח') || l.startsWith('משלוח')) && l.includes('%') && !l.includes('הנחת')) || (/\bDelivery Fee\b/i.test(l) && !/discount|waived|saving/i.test(l))) && nums) deliv_fee_base = lastNum;
        else if ((((l.includes('הנחת') && l.includes('משלוח')) || l.includes('הנחה על משלוח מתוזמן') || (l.includes('Wolt+') && l.includes('משלוח') && lastNum < 0)) || /\b(?:Delivery\s+Discount|DashPass\s+Delivery\s+Discount|Wolt\+\s+Delivery\s+Discount)\b/i.test(l)) && nums) deliv_fee_discount += lastNum;
        else if (l.includes('קרדיטים מסוג הנחות והחזרים') && l.includes('%') && nums) credits_discount += lastNum;
        else if (l.startsWith('הנחה') && l.includes('%') && nums) item_discount += lastNum;
      });

      let legal_vendor = '', vendor_addr = '';
      if (text.includes('עבור רכישה ב:')) {
        const afterV = text.split('עבור רכישה ב:')[1].trim().split('\n');
        if (afterV.length > 0) legal_vendor = afterV[0].trim();
        afterV.slice(0, 6).forEach(vl => {
          if (vl.includes('כתובת:')) vendor_addr = vl.replace('כתובת:', '').trim();
        });
      } else {
        const mAddr = text.match(/\bAddress\s*:\s*([^\n]+)/i);
        if (mAddr) vendor_addr = mAddr[1].trim();
      }

      const hasHuzmanMe = text.includes('הוזמן מ');
      const mOrder = text.match(/([0-9a-f]{24})/i);
      const detHash = fnv1aHash(`${doc_type}|${place}|${date_str}|${time_str}|${total.toFixed(2)}|${text.slice(0, 200)}`);
      const order_id = mOrder ? mOrder[1].toLowerCase() : ('gen_' + detHash);
      const finalDocNum = doc_num || ('h_' + detHash);

      return {
        doc_idx: docObj.doc_idx || 1,
        pages: `${docObj.start_page || 1}-${docObj.end_page || 1}`,
        doc_type,
        doc_num: finalDocNum,
        order_id,
        cust_name: cust_name || user_name || 'לקוח Wolt',
        user_name,
        place: place || 'Wolt Order',
        norm_place: normalizePlaceName(place || 'Wolt Order'),
        items: extractedItems.slice(0, 30),
        item_qtys: extractedItemQtys,
        item_prices: extractedItemPrices,
        legal_vendor,
        vendor_addr,
        order_type: order_type || (/\bDashPass\b/i.test(text) ? 'DoorDash DashPass' : (/\bWolt\+/i.test(text) ? 'משלוח Wolt+' : 'משלוח')),
        date: date_str,
        time: time_str,
        date_missing: !date_str,
        billing_period,
        total,
        wolt_plus_saving,
        payments,
        deliv_fee_base,
        deliv_fee_discount,
        service_fee,
        tip,
        credits_discount,
        item_discount,
        is_group: text.includes('Group Order') || text.includes('Order Group'),
        _mentions_wolt_plus: text.includes('Wolt+') || text.includes('וולט פלוס') || /\bDashPass\b/i.test(text),
        _has_huzman_me: hasHuzmanMe,
        _is_auto_dup: hasHuzmanMe && doc_type === 'חשבונית מס / קבלה'
      };
    }

    // ==================== REQUIREMENT 2: SMART UPLOAD MODE SWITCHING ====================
    function triggerFileInput() {
      const input = document.getElementById('file-input-pdf');
      if (input) input.click();
    }

    function setUploadMode(mode) {
      appState.uploadMode = mode;
      refreshUploadModeButtonsUI();
    }

    function refreshUploadModeButtonsUI() {
      const isHe = appState.lang === 'he';
      const hasExistingData = appState.records.length > 0;
      const btnMerge = document.getElementById('btn-mode-merge');
      const btnReplace = document.getElementById('btn-mode-replace');
      const badgeReplace = document.getElementById('badge-rec-replace');
      const badgeMerge = document.getElementById('badge-rec-merge');
      const hintEl = document.getElementById('upload-mode-dynamic-hint');

      if (!btnMerge || !btnReplace) return;

      if (badgeReplace && badgeMerge) {
        badgeReplace.textContent = I18N[appState.lang].recBadgeNew;
        badgeMerge.textContent = I18N[appState.lang].recBadgeAppend;
        if (!hasExistingData) {
          badgeReplace.classList.remove('hidden');
          badgeMerge.classList.add('hidden');
          if (hintEl) {
            hintEl.textContent = isHe
              ? 'טרם הועלו קבצים — ברירת מחדל: יצירת ניתוח חדש'
              : 'No files uploaded yet — Default: Start New Analysis';
          }
        } else {
          badgeReplace.classList.add('hidden');
          badgeMerge.classList.remove('hidden');
          if (hintEl) {
            hintEl.textContent = isHe
              ? `קיימים ${appState.records.length} מסמכים — מצב מומלץ: הוספת קבצים נוספים`
              : `${appState.records.length} docs loaded — Recommended: Append Additional Files`;
          }
        }
      }

      if (appState.uploadMode === 'replace') {
        btnReplace.className = 'p-3 rounded-xl border-2 border-[#009DE0] bg-sky-50/70 flex items-start gap-3 transition text-start';
        btnMerge.className = 'p-3 rounded-xl border-2 border-transparent bg-white hover:bg-slate-100 flex items-start gap-3 transition text-start';
      } else {
        btnMerge.className = 'p-3 rounded-xl border-2 border-[#009DE0] bg-sky-50/70 flex items-start gap-3 transition text-start';
        btnReplace.className = 'p-3 rounded-xl border-2 border-transparent bg-white hover:bg-slate-100 flex items-start gap-3 transition text-start';
      }
    }

    // ==================== V6.0: ZERO-TOUCH AUTOMATIC ZIP ARCHIVE + MOBILE-SAFE PDF/JSON/CSV STREAMING ENGINE ====================
    // Supports direct .zip archives (and nested .zip up to 2 levels), multi-page .pdf files, .json files, and .csv/.txt/.html invoice files.

    function isIgnoredZipPath(entryPath) {
      if (!entryPath) return true;
      const norm = String(entryPath).replace(/\\/g, '/');
      if (norm.includes('__MACOSX/')) return true;
      const parts = norm.split('/').filter(Boolean);
      const base = parts[parts.length - 1] || '';
      if (!base || base.startsWith('.') || base.toLowerCase() === 'thumbs.db' || base.toLowerCase() === 'desktop.ini') {
        return true;
      }
      return false;
    }

    function normalizeExternalJsonRecord(item, fallbackIdx) {
      if (!item || typeof item !== 'object') return null;
      // If it's already a WoltPulse record
      if (item.doc_type && (item.total !== undefined || item.norm_place || item.place)) {
        if (typeof item.total === 'string') {
          item = { ...item, total: Math.abs(parseFloat(item.total.replace(/[^0-9.-]/g, '')) || 0) };
        }
        return item;
      }
      // Convert general/Takeout/Wolt JSON invoice or transaction object into WoltPulse record
      const rawPlace = item.norm_place || item.place || item.merchant || item.venue || item.restaurant || item.store || item.title || item.description || 'Wolt Order';
      let rawAmt = item.total !== undefined ? item.total : (item.amount !== undefined ? item.amount : (item.price !== undefined ? item.price : 0));
      if (typeof rawAmt === 'string') {
        rawAmt = parseFloat(rawAmt.replace(/[^0-9.-]/g, '')) || 0;
      }
      const dateRaw = item.date || item.created_at || item.timestamp || '';
      const parsedDt = parseFlexibleDateFromText(String(dateRaw));
      let dateStr = parsedDt.date_str;
      let timeStr = item.time || parsedDt.time_str || '';

      const payArr = Array.isArray(item.payments)
        ? item.payments
        : [[String(item.payment_method || item.card || item.method || 'Visa'), Number(rawAmt || 0)]];

      const itemsArr = Array.isArray(item.items)
        ? item.items.map(x => (typeof x === 'string' ? x : (x.name || x.title || ''))).filter(Boolean)
        : [];

      const orderType = String(item.order_type || item.delivery_method || 'משלוח');
      const isWoltPlus = orderType.toLowerCase().includes('wolt+') || orderType.toLowerCase().includes('dashpass') || Boolean(item.wolt_plus);
      const detHash = fnv1aHash(`${rawPlace}|${dateStr}|${timeStr}|${Number(rawAmt || 0).toFixed(2)}|${fallbackIdx}`);

      return {
        doc_idx: item.doc_idx || fallbackIdx,
        pages: String(item.pages || '1-1'),
        doc_type: item.doc_type || 'חשבונית מס / קבלה',
        doc_num: String(item.doc_num || item.invoice_number || item.id || ('h_' + detHash)),
        order_id: String(item.order_id || ('json_' + detHash)),
        cust_name: item.cust_name || 'לקוח Wolt',
        user_name: item.user_name || '',
        place: String(rawPlace),
        norm_place: normalizePlaceName(String(rawPlace)),
        items: itemsArr,
        legal_vendor: String(item.legal_vendor || ''),
        vendor_addr: String(item.vendor_addr || item.city || item.address || ''),
        order_type: orderType,
        date: dateStr,
        time: timeStr,
        date_missing: !dateStr,
        billing_period: String(item.billing_period || ''),
        total: Number(rawAmt || 0),
        wolt_plus_saving: Number(item.wolt_plus_saving !== undefined ? item.wolt_plus_saving : (isWoltPlus ? 12.0 : 0.0)),
        payments: payArr,
        deliv_fee_base: Number(item.deliv_fee_base !== undefined ? item.deliv_fee_base : (isWoltPlus ? 12.0 : 0.0)),
        deliv_fee_discount: Number(item.deliv_fee_discount !== undefined ? item.deliv_fee_discount : (isWoltPlus ? -12.0 : 0.0)),
        service_fee: Number(item.service_fee || 0),
        tip: Number(item.tip || 0),
        credits_discount: 0,
        item_discount: 0,
        is_group: false,
        _mentions_wolt_plus: isWoltPlus
      };
    }

    function extractRecordsFromJsonString(jsonText, startIdx) {
      const results = [];
      const parsed = JSON.parse(jsonText);
      let candidateArray = null;
      if (Array.isArray(parsed)) {
        candidateArray = parsed;
      } else if (parsed && typeof parsed === 'object') {
        // Restore exported v7.1 settings (budget, custom merchant category rules, friend filter) if present in backup JSON
        if (parsed.settings && typeof parsed.settings === 'object') {
          if (typeof parsed.settings.monthlyBudget === 'number') {
            appState.monthlyBudget = Math.max(0, parsed.settings.monthlyBudget);
          }
          if (parsed.settings.customCategoryRules && typeof parsed.settings.customCategoryRules === 'object') {
            appState.customCategoryRules = { ...appState.customCategoryRules, ...parsed.settings.customCategoryRules };
          }
          if (typeof parsed.settings.excludeFriendsExpenses === 'boolean') {
            appState.excludeFriendsExpenses = parsed.settings.excludeFriendsExpenses;
          }
          if (typeof parsed.settings.budgetFoodOnly === 'boolean') {
            appState.budgetFoodOnly = parsed.settings.budgetFoodOnly;
          }
        }
        for (const key of ['records', 'invoices', 'orders', 'transactions', 'data', 'items', 'receipts']) {
          if (Array.isArray(parsed[key])) {
            candidateArray = parsed[key];
            break;
          }
        }
        if (!candidateArray) candidateArray = [parsed];
      }
      if (candidateArray) {
        for (let i = 0; i < candidateArray.length; i++) {
          const rec = normalizeExternalJsonRecord(candidateArray[i], startIdx + results.length + 1);
          if (rec) results.push(rec);
        }
      }
      return results;
    }

    function splitCsvLine(line) {
      const out = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === ',' && !inQuotes) {
          out.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      out.push(cur.trim());
      return out;
    }

    function extractRecordsFromTextOrCsv(rawText, fileName, startIdx) {
      const results = [];
      if (!rawText || !rawText.trim()) return results;
      let text = String(rawText).replace(/^\uFEFF/, '');

      // If HTML file, strip tags to plain lines while preserving line breaks
      if (fileName.toLowerCase().endsWith('.html') || text.includes('<html') || text.includes('<div')) {
        text = text
          .replace(/<br\s*\/?>/gi, '\n')
          .replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/g, ' ')
          .replace(/&amp;/g, '&');
      }

      // Check if it contains raw Wolt / DoorDash Hebrew or English invoice text
      if (
        text.includes('חשבונית מס') ||
        text.includes('אישור הזמנה') ||
        text.includes('מידע אודות הזמנה') ||
        text.includes('הודעת זיכוי') ||
        text.includes('סה"כ בש"ח') ||
        text.includes('סה״כ בש״ח') ||
        /\b(?:Tax Invoice|Order Confirmation|Order Receipt|DoorDash Receipt|DoorDash Order Summary|Credit Note)\b/i.test(text)
      ) {
        const allLines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        let currentDoc = null;
        for (let i = 0; i < allLines.length; i++) {
          const line = allLines[i];
          const isHeader = DOC_HEADER_PATTERNS.some(pat => pat.test(line));
          if (isHeader) {
            if (currentDoc && currentDoc.lines.length > 2) {
              currentDoc.text = currentDoc.lines.join('\n');
              results.push(parseSingleDocumentBlock(currentDoc));
            }
            currentDoc = {
              doc_idx: startIdx + results.length + 1,
              start_page: 1,
              end_page: 1,
              lines: [line],
              text: ''
            };
          } else {
            if (!currentDoc) {
              currentDoc = {
                doc_idx: startIdx + results.length + 1,
                start_page: 1,
                end_page: 1,
                lines: [],
                text: ''
              };
            }
            currentDoc.lines.push(line);
          }
        }
        if (currentDoc && currentDoc.lines.length > 2) {
          currentDoc.text = currentDoc.lines.join('\n');
          results.push(parseSingleDocumentBlock(currentDoc));
        }
        return results;
      }

      // Otherwise, if CSV with header row, parse CSV rows
      const csvLines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      if (csvLines.length >= 2 && csvLines[0].includes(',')) {
        const headers = splitCsvLine(csvLines[0]).map(h => h.toLowerCase());
        const idxMerchant = headers.findIndex(h => h.includes('merchant') || h.includes('place') || h.includes('מקום') || h.includes('עסק'));
        const idxTotal = headers.findIndex(h => h.includes('total') || h.includes('amount') || h.includes('סכום') || h.includes('סה"כ'));
        const idxDate = headers.findIndex(h => h.includes('date') || h.includes('תאריך'));
        const idxDocNum = headers.findIndex(h => h.includes('doc_num') || h.includes('invoice') || h.includes('מספר'));
        const idxCity = headers.findIndex(h => h.includes('city') || h.includes('עיר'));
        const idxPay = headers.findIndex(h => h.includes('payment') || h.includes('תשלום'));
        const idxSaved = headers.findIndex(h => h.includes('saving') || h.includes('woltplus') || h.includes('חיסכון'));

        if (idxMerchant !== -1 || idxTotal !== -1) {
          for (let r = 1; r < csvLines.length; r++) {
            const cols = splitCsvLine(csvLines[r]);
            if (cols.length < 2) continue;
            const placeVal = idxMerchant !== -1 ? cols[idxMerchant] : 'Wolt Order';
            const totalVal = idxTotal !== -1 ? (parseFloat(String(cols[idxTotal]).replace(/[^0-9.-]/g, '')) || 0) : 0;
            const rawDateCol = idxDate !== -1 && cols[idxDate] ? cols[idxDate] : '';
            const parsedCsvDt = parseFlexibleDateFromText(rawDateCol);
            const dateVal = parsedCsvDt.date_str;
            const csvHash = fnv1aHash(`${placeVal}|${dateVal}|${totalVal.toFixed(2)}|${cols.join('|')}`);
            const docNumVal = idxDocNum !== -1 && cols[idxDocNum] ? cols[idxDocNum] : ('h_' + csvHash);
            const cityVal = idxCity !== -1 && cols[idxCity] ? cols[idxCity] : '';
            const payRaw = idxPay !== -1 && cols[idxPay] ? cols[idxPay].split('|')[0].split(':')[0].trim() : 'Visa';
            const savedVal = idxSaved !== -1 && cols[idxSaved] ? (parseFloat(String(cols[idxSaved]).replace(/[^0-9.-]/g, '')) || 0) : 0;

            results.push({
              doc_idx: startIdx + results.length + 1,
              pages: '1-1',
              doc_type: 'חשבונית מס / קבלה',
              doc_num: docNumVal,
              order_id: 'csv_' + csvHash,
              cust_name: 'לקוח Wolt',
              user_name: '',
              place: placeVal,
              norm_place: normalizePlaceName(placeVal),
              items: [],
              legal_vendor: placeVal,
              vendor_addr: cityVal,
              order_type: savedVal > 0 ? 'משלוח Wolt+' : 'משלוח',
              date: dateVal,
              time: parsedCsvDt.time_str || '',
              date_missing: !dateVal,
              billing_period: '',
              total: totalVal,
              wolt_plus_saving: savedVal,
              payments: [[payRaw, totalVal]],
              deliv_fee_base: savedVal > 0 ? savedVal : 0,
              deliv_fee_discount: savedVal > 0 ? -savedVal : 0,
              service_fee: 0,
              tip: 0,
              credits_discount: 0,
              item_discount: 0,
              is_group: false,
              _mentions_wolt_plus: savedVal > 0
            });
          }
        }
      }
      return results;
    }

    let lastProgressUiUpdate = 0;

    function updateProgressBarSmoothly(uiRefs, pct, statusText, pagesText, foundText, force = false) {
      const now = Date.now();
      if (!force && (now - lastProgressUiUpdate < 180)) {
        return;
      }
      lastProgressUiUpdate = now;
      const clampedPct = Math.max(0, Math.min(100, Math.round(pct)));
      if (uiRefs.bar) uiRefs.bar.style.width = `${clampedPct}%`;
      if (uiRefs.pctLbl) uiRefs.pctLbl.textContent = `${clampedPct}%`;
      if (uiRefs.statusLbl && statusText) uiRefs.statusLbl.textContent = statusText;
      if (uiRefs.detailPages && pagesText) uiRefs.detailPages.textContent = pagesText;
      if (uiRefs.detailFound && foundText) uiRefs.detailFound.textContent = foundText;
    }

    function abortBatchUpload() {
      appState.uploadAborted = true;
      logDiag('User requested batch upload cancellation');
      showToast(appState.lang === 'he' ? 'מבטל עיבוד...' : 'Cancelling upload...', '⏹️');
    }

    // Offload large CSV/TXT splitting to an inline Blob Web Worker when supported
    function splitTextLinesInWorker(rawText) {
      return new Promise((resolve) => {
        if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || rawText.length < 150000) {
          return resolve(rawText);
        }
        try {
          const workerCode = `self.onmessage = (e) => {
            let t = String(e.data || '').replace(/^\\uFEFF/, '');
            if (t.includes('<html') || t.includes('<div')) {
              t = t.replace(/<br\\s*\\/?>/gi, '\\n').replace(/<\\/(p|div|tr|li|h[1-6])>/gi, '\\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
            }
            self.postMessage(t);
          };`;
          const blob = new Blob([workerCode], { type: 'application/javascript' });
          const url = URL.createObjectURL(blob);
          const w = new Worker(url);
          w.onmessage = (ev) => { w.terminate(); URL.revokeObjectURL(url); resolve(ev.data); };
          w.onerror = () => { w.terminate(); URL.revokeObjectURL(url); resolve(rawText); };
          w.postMessage(rawText);
        } catch (_) {
          resolve(rawText);
        }
      });
    }

    async function extractInvoicesFromPdfUint8Array(uint8Data, shortFileName, fileRatioStart, fileRatioSpan, newlyExtracted, uiRefs, batchMeta) {
      if (!window.pdfjsLib) {
        recordDiagError('PDFJS_NOT_LOADED', new Error('PDF.js library not loaded'));
        return;
      }
      let pdfDoc = null;
      try {
        diagState.currentFile = shortFileName;
        diagState.lastStage = 'LOADING_PDF_DOCUMENT';
        pdfDoc = await window.pdfjsLib.getDocument({
          data: uint8Data,
          disableFontFace: true,
          useSystemFonts: true,
          isEvalSupported: false,
          disableAutoFetch: true,
          disableStream: false
        }).promise;

        const numPages = pdfDoc.numPages;
        diagState.totalPages = numPages;
        logDiag(`Loaded PDF ${shortFileName} (${numPages} pages)`);
        let currentDoc = null;

        for (let p = 1; p <= numPages; p++) {
          if (appState.uploadAborted) {
            logDiag(`PDF extraction aborted by user at page ${p}`);
            break;
          }
          diagState.currentPage = p;
          diagState.lastStage = `EXTRACTING_PAGE_${p}`;

          let watchdogId = null;
          const pagePromise = (async () => {
            const page = await pdfDoc.getPage(p);
            const textContent = await page.getTextContent();
            const items = textContent.items || [];
            const pageLines = buildPdfPageLinesFromItems(items);
            try { page.cleanup(); } catch (_) {}
            return pageLines;
          })();

          const timeoutPromise = new Promise((_, reject) => {
            watchdogId = setTimeout(() => reject(new Error(`Watchdog Timeout on page ${p} after 10s`)), 10000);
          });

          const pageLines = await Promise.race([pagePromise, timeoutPromise]);
          if (watchdogId) clearTimeout(watchdogId);

          const pageText = pageLines.join('\n');
          if (isNewDocumentPage(pageLines) || !currentDoc) {
            if (currentDoc) {
              if (newlyExtracted.length < MAX_RECOMMENDED_INVOICES) {
                newlyExtracted.push(parseSingleDocumentBlock(currentDoc));
                diagState.extractedCount = newlyExtracted.length;
              } else if (batchMeta) {
                batchMeta.skippedDueToCap++;
              }
              currentDoc = null;
            }
            currentDoc = {
              doc_idx: newlyExtracted.length + 1,
              start_page: p,
              end_page: p,
              text: pageText,
              lines: pageLines
            };
          } else {
            currentDoc.end_page = p;
            currentDoc.text += '\n' + pageText;
            for (let m = 0; m < pageLines.length; m++) currentDoc.lines.push(pageLines[m]);
          }

          if (p % 15 === 0) {
            try { await pdfDoc.cleanup(); } catch (_) {}
          }

          if (p % 3 === 0 || p === numPages) {
            const pct = (fileRatioStart + (p / numPages) * fileRatioSpan) * 100;
            const statusTxt = appState.lang === 'he' ? `מעבד: ${shortFileName}` : `Processing: ${shortFileName}`;
            const pagesTxt = appState.lang === 'he' ? `עמוד ${p} מתוך ${numPages}` : `Page ${p} of ${numPages}`;
            const foundTxt = appState.lang === 'he'
              ? `${newlyExtracted.length + (currentDoc ? 1 : 0)} חשבוניות זוהו`
              : `${newlyExtracted.length + (currentDoc ? 1 : 0)} invoices found`;
            updateProgressBarSmoothly(uiRefs, pct, statusTxt, pagesTxt, foundTxt, p === numPages);
            await new Promise(r => setTimeout(r, 20));
          }

          if (newlyExtracted.length >= MAX_RECOMMENDED_INVOICES) {
            if (batchMeta) batchMeta.hitCap = true;
            logDiag(`Reached max capacity (${MAX_RECOMMENDED_INVOICES} invoices) at page ${p}`);
            break;
          }
        }

        if (currentDoc && !appState.uploadAborted) {
          if (newlyExtracted.length < MAX_RECOMMENDED_INVOICES) {
            newlyExtracted.push(parseSingleDocumentBlock(currentDoc));
            diagState.extractedCount = newlyExtracted.length;
          } else if (batchMeta) {
            batchMeta.hitCap = true;
            batchMeta.skippedDueToCap++;
          }
          currentDoc = null;
        }
      } catch (err) {
        recordDiagError('PDF_EXTRACTION_LOOP', err);
      } finally {
        if (pdfDoc) {
          try { await pdfDoc.cleanup(); } catch (_) {}
          try { await pdfDoc.destroy(); } catch (_) {}
        }
      }
    }

    async function extractAllFromZipBuffer(arrayBuf, zipDisplayName, ratioStart, ratioSpan, newlyExtracted, uiRefs, depth = 0, batchMeta = null) {
      if (!window.JSZip) {
        recordDiagError('JSZIP_NOT_LOADED', new Error('JSZip library is not loaded'));
        return;
      }
      const shortZipName = String(zipDisplayName || 'archive.zip').split('/').pop();
      diagState.lastStage = `UNPACKING_ZIP_${shortZipName}`;
      logDiag(`Unpacking ZIP archive: ${shortZipName} (depth=${depth})`);

      let zipObj = null;
      try {
        zipObj = await window.JSZip.loadAsync(arrayBuf);
      } catch (err) {
        recordDiagError('ZIP_LOAD_ERROR', err);
        return;
      }

      const validEntries = [];
      zipObj.forEach((relPath, zipEntry) => {
        if (zipEntry.dir || isIgnoredZipPath(relPath)) return;
        const low = relPath.toLowerCase();
        if (
          low.endsWith('.pdf') ||
          low.endsWith('.json') ||
          low.endsWith('.csv') ||
          low.endsWith('.txt') ||
          low.endsWith('.html') ||
          (low.endsWith('.zip') && depth < 2)
        ) {
          validEntries.push({ relPath, zipEntry, low });
        }
      });

      logDiag(`Found ${validEntries.length} supported invoice file(s) inside ZIP ${shortZipName}`);

      if (validEntries.length === 0) {
        showToast(
          appState.lang === 'he'
            ? `לא נמצאו קובצי חשבוניות בתוך ${shortZipName}`
            : `No invoice files found inside ${shortZipName}`,
          '⚠️'
        );
        return;
      }

      for (let eIdx = 0; eIdx < validEntries.length; eIdx++) {
        if (appState.uploadAborted) break;
        if (newlyExtracted.length >= MAX_RECOMMENDED_INVOICES) {
          if (batchMeta) {
            batchMeta.hitCap = true;
            batchMeta.skippedDueToCap += (validEntries.length - eIdx);
          }
          break;
        }
        const { relPath, zipEntry, low } = validEntries[eIdx];
        const shortEntryName = relPath.split('/').pop() || relPath;
        const entryStart = ratioStart + (eIdx / validEntries.length) * ratioSpan;
        const entrySpan = ratioSpan / validEntries.length;

        const statusTxt = appState.lang === 'he'
          ? `מחלץ: ${shortEntryName}`
          : `Extracting: ${shortEntryName}`;
        const pagesTxt = appState.lang === 'he'
          ? `קובץ ${eIdx + 1} מתוך ${validEntries.length}`
          : `File ${eIdx + 1} of ${validEntries.length}`;
        const foundTxt = appState.lang === 'he'
          ? `${newlyExtracted.length} חשבוניות`
          : `${newlyExtracted.length} invoices`;

        updateProgressBarSmoothly(uiRefs, entryStart * 100, statusTxt, pagesTxt, foundTxt, eIdx === 0);

        try {
          if (low.endsWith('.pdf')) {
            let uint8 = await zipEntry.async('uint8array');
            await extractInvoicesFromPdfUint8Array(uint8, shortEntryName, entryStart, entrySpan, newlyExtracted, uiRefs, batchMeta);
            uint8 = null;
          } else if (low.endsWith('.json')) {
            const jsonStr = await zipEntry.async('string');
            const recs = extractRecordsFromJsonString(jsonStr, newlyExtracted.length);
            for (let k = 0; k < recs.length; k++) {
              if (newlyExtracted.length < MAX_RECOMMENDED_INVOICES) newlyExtracted.push(recs[k]);
              else if (batchMeta) { batchMeta.hitCap = true; batchMeta.skippedDueToCap++; }
            }
            diagState.extractedCount = newlyExtracted.length;
          } else if (low.endsWith('.csv') || low.endsWith('.txt') || low.endsWith('.html')) {
            const txtStr = await splitTextLinesInWorker(await zipEntry.async('string'));
            const recs = extractRecordsFromTextOrCsv(txtStr, shortEntryName, newlyExtracted.length);
            for (let k = 0; k < recs.length; k++) {
              if (newlyExtracted.length < MAX_RECOMMENDED_INVOICES) newlyExtracted.push(recs[k]);
              else if (batchMeta) { batchMeta.hitCap = true; batchMeta.skippedDueToCap++; }
            }
            diagState.extractedCount = newlyExtracted.length;
          } else if (low.endsWith('.zip') && depth < 2) {
            let nestedBuf = await zipEntry.async('arraybuffer');
            await extractAllFromZipBuffer(nestedBuf, shortEntryName, entryStart, entrySpan, newlyExtracted, uiRefs, depth + 1, batchMeta);
            nestedBuf = null;
          }
        } catch (entryErr) {
          recordDiagError(`ZIP_ENTRY_${shortEntryName}`, entryErr);
        }

        const endPct = (entryStart + entrySpan) * 100;
        const doneFoundTxt = appState.lang === 'he'
          ? `${newlyExtracted.length} חשבוניות`
          : `${newlyExtracted.length} invoices`;
        updateProgressBarSmoothly(uiRefs, endPct, statusTxt, pagesTxt, doneFoundTxt, eIdx === validEntries.length - 1);

        if (eIdx % 4 === 0 || eIdx === validEntries.length - 1) {
          await new Promise(r => setTimeout(r, 20));
        }
      }
      zipObj = null;
    }

    async function processSelectedFileList(files) {
      if (!files || !files.length) return;

      appState.uploadAborted = false;
      const batchMeta = { hitCap: false, skippedDueToCap: 0 };

      const progressCard = document.getElementById('batch-progress-card');
      const uiRefs = {
        statusLbl: document.getElementById('batch-status-label'),
        pctLbl: document.getElementById('batch-percent-label'),
        bar: document.getElementById('batch-progress-bar'),
        detailPages: document.getElementById('batch-detail-pages'),
        detailFound: document.getElementById('batch-detail-found')
      };

      if (progressCard) progressCard.classList.remove('hidden');
      lastProgressUiUpdate = 0;
      const newlyExtracted = [];
      let hadZipArchive = false;
      diagState.lastStage = 'STARTING_BATCH_UPLOAD';
      logDiag(`Starting ingestion of ${files.length} selected file(s)`);

      for (let fIdx = 0; fIdx < files.length; fIdx++) {
        if (appState.uploadAborted) break;
        if (newlyExtracted.length >= MAX_RECOMMENDED_INVOICES) {
          batchMeta.hitCap = true;
          batchMeta.skippedDueToCap += (files.length - fIdx);
          break;
        }
        const file = files[fIdx];
        const shortName = String(file.name || 'file').split('/').pop();
        const fname = shortName.toLowerCase();
        const ftype = (file.type || '').toLowerCase();
        const ratioStart = fIdx / files.length;
        const ratioSpan = 1 / files.length;

        diagState.currentFile = `${shortName} (${(file.size / 1048576).toFixed(2)} MB)`;

        const isZip = fname.endsWith('.zip') || ftype.includes('zip');
        if (isZip) {
          hadZipArchive = true;
          let zipBuf = await file.arrayBuffer();
          await extractAllFromZipBuffer(zipBuf, shortName, ratioStart, ratioSpan, newlyExtracted, uiRefs, 0, batchMeta);
          zipBuf = null;
          continue;
        }

        if (fname.endsWith('.json') || ftype.includes('json')) {
          try {
            const recs = extractRecordsFromJsonString(await file.text(), newlyExtracted.length);
            for (let i = 0; i < recs.length; i++) {
              if (newlyExtracted.length < MAX_RECOMMENDED_INVOICES) newlyExtracted.push(recs[i]);
              else { batchMeta.hitCap = true; batchMeta.skippedDueToCap++; }
            }
            diagState.extractedCount = newlyExtracted.length;
          } catch (err) {
            recordDiagError('JSON_PARSE', err);
          }
          continue;
        }

        if (fname.endsWith('.csv') || fname.endsWith('.txt') || fname.endsWith('.html')) {
          try {
            const cleanedText = await splitTextLinesInWorker(await file.text());
            const recs = extractRecordsFromTextOrCsv(cleanedText, shortName, newlyExtracted.length);
            for (let i = 0; i < recs.length; i++) {
              if (newlyExtracted.length < MAX_RECOMMENDED_INVOICES) newlyExtracted.push(recs[i]);
              else { batchMeta.hitCap = true; batchMeta.skippedDueToCap++; }
            }
            diagState.extractedCount = newlyExtracted.length;
          } catch (err) {
            recordDiagError('TEXT_CSV_PARSE', err);
          }
          continue;
        }

        if (fname.endsWith('.pdf') || ftype.includes('pdf')) {
          let arrayBuf = await file.arrayBuffer();
          let uint8 = new Uint8Array(arrayBuf);
          await extractInvoicesFromPdfUint8Array(uint8, shortName, ratioStart, ratioSpan, newlyExtracted, uiRefs, batchMeta);
          uint8 = null;
          arrayBuf = null;
        }
      }

      const wasAborted = appState.uploadAborted;
      updateProgressBarSmoothly(
        uiRefs,
        wasAborted ? 0 : 100,
        wasAborted
          ? (appState.lang === 'he' ? 'העיבוד בוטל על ידי המשתמש' : 'Processing cancelled by user')
          : (appState.lang === 'he' ? 'העיבוד הושלם בהצלחה!' : 'Processing complete!'),
        wasAborted ? (appState.lang === 'he' ? 'בוטל' : 'Cancelled') : (appState.lang === 'he' ? 'הושלם' : 'Completed'),
        appState.lang === 'he' ? `${newlyExtracted.length} חשבוניות` : `${newlyExtracted.length} invoices`,
        true
      );

      diagState.lastStage = wasAborted ? 'CANCELLED_BY_USER' : 'COMPLETED_EXTRACTION';
      if (newlyExtracted.length > 0) {
        applyUploadedRecords(newlyExtracted, batchMeta);
        if (!wasAborted && (hadZipArchive || appState.activeTab === 'upload')) {
          switchTab('overview');
        }
      } else if (wasAborted) {
        showToast(appState.lang === 'he' ? 'העלאת הקבצים בוטלה' : 'File upload cancelled', '⏹️');
      }
    }

    function initDragAndDrop() {
      const dropZone = document.getElementById('drop-zone');
      if (!dropZone) return;
      ['dragenter', 'dragover'].forEach(evName => {
        dropZone.addEventListener(evName, (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropZone.classList.add('drop-zone-active');
        });
      });
      ['dragleave', 'dragend'].forEach(evName => {
        dropZone.addEventListener(evName, (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropZone.classList.remove('drop-zone-active');
        });
      });
      dropZone.addEventListener('drop', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.remove('drop-zone-active');
        const dtFiles = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
        if (dtFiles.length > 0) {
          await processSelectedFileList(dtFiles);
        }
      });
    }

    async function handleFilesSelected(event) {
      const files = Array.from(event.target.files || []);
      if (!files.length) return;
      await processSelectedFileList(files);
      event.target.value = '';
    }

    // One-Click Real JSZip Archive Ingestion Test
    async function simulateRealZipArchiveUpload() {
      if (!window.JSZip) {
        showToast(appState.lang === 'he' ? 'ספריית JSZip נטענת, נסה שוב בעוד רגע' : 'JSZip loading, please retry', '⏳');
        return;
      }
      const zip = new window.JSZip();

      const sampleInvoice1 = `חשבונית מס / קבלה מקור מספר 99810011
לכבוד
שם לקוח לקוח בדיקת ZIP
פרטי הזמנה
מזהה הזמנה 6f912a88bc1209ef4412a101
שם המשתמש לקוח בדיקת ZIP
מקום מקדונלד׳ס קניון שער הצפון הכשר
סוג הזמנה משלוח Wolt+
תאריך ההזמנה 13:15 03.11.2026
אמצעי תשלום
Visa 4481 94.00
פריט
ארוחת מק רויאל כפול 18.00% 94.00
דמי משלוח 18.00% 14.00
הנחת דמי משלוח 18.00% -14.00
דמי תפעול 18.00% 5.90
סך החסכון Wolt+: 14.00 ש"ח
עבור רכישה ב:
אלוניאל בע"מ
כתובת: דרך חיפה 30, קריית אתא
סה"כ בש"ח (כולל מע"מ) 94.00`;

      const sampleInvoice2 = `חשבונית מס / קבלה מקור מספר 99810012
לכבוד
שם לקוח לקוח בדיקת ZIP
פרטי הזמנה
מזהה הזמנה 6f912a88bc1209ef4412a102
שם המשתמש לקוח בדיקת ZIP
מקום אניפט | קניון חיפה
סוג הזמנה משלוח Wolt+
תאריך ההזמנה 18:40 05.11.2026
אמצעי תשלום
Apple Pay 215.00
פריט
מזון יבש לכלבים רויאל קנין 18.00% 215.00
דמי משלוח 18.00% 16.00
הנחת דמי משלוח 18.00% -16.00
דמי תפעול 18.00% 5.90
סך החסכון Wolt+: 16.00 ש"ח
עבור רכישה ב:
אניפט בע"מ
כתובת: דרך שמחה גולן 54, חיפה
סה"כ בש"ח (כולל מע"מ) 215.00`;

      const sampleInvoice3 = `חשבונית מס / קבלה מקור מספר 99810013
לכבוד
שם לקוח לקוח בדיקת ZIP
פרטי הזמנה
מזהה הזמנה 6f912a88bc1209ef4412a103
שם המשתמש לקוח בדיקת ZIP
מקום אושי אושי | נתניה
סוג הזמנה משלוח Wolt+
תאריך ההזמנה 20:10 07.11.2026
אמצעי תשלום
Wolt Benefits: Wolt Enterprises Israel Ltd 168.00
פריט
קומבינציית סושי זוגית 18.00% 168.00
דמי משלוח 18.00% 12.00
הנחת דמי משלוח 18.00% -12.00
דמי תפעול 18.00% 5.90
סך החסכון Wolt+: 12.00 ש"ח
עבור רכישה ב:
אושי אושי נתניה בע"מ
כתובת: שדרות בנימין 12, נתניה
סה"כ בש"ח (כולל מע"מ) 168.00`;

      const sampleJsonBatch = [
        {
          doc_type: 'חשבונית מס / קבלה',
          doc_num: '99810014',
          order_id: '6f912a88bc1209ef4412a104',
          place: 'דינמיקה (Dynamica) | לב המפרץ חיפה',
          items: ['אוזניות סמסונג Galaxy Buds 4 Pro'],
          vendor_addr: 'שדרות ההסתדרות 55, חיפה',
          order_type: 'משלוח Wolt+',
          date: '09.11.2026',
          time: '14:22',
          total: 754.90,
          wolt_plus_saving: 20.00,
          deliv_fee_base: 20.00,
          deliv_fee_discount: -20.00,
          service_fee: 5.90,
          payments: [['Google Pay', 404.90], ['Wolt Gift Card', 350.00]]
        },
        {
          doc_type: 'חשבונית מס / קבלה',
          doc_num: '99810015',
          order_id: '6f912a88bc1209ef4412a105',
          place: 'פסטה בסטה | קריית מוצקין כשר',
          items: ['פסטה שמנת פטריות כמהין', 'פוקאצ׳ה איטלקית'],
          vendor_addr: 'שדרות בן גוריון 84, קריית מוצקין',
          order_type: 'משלוח Wolt+',
          date: '11.11.2026',
          time: '19:05',
          total: 118.00,
          wolt_plus_saving: 12.00,
          deliv_fee_base: 12.00,
          deliv_fee_discount: -12.00,
          service_fee: 5.90,
          payments: [['Mastercard 9021', 118.00]]
        }
      ];

      zip.file('invoices_2026/wolt_invoice_mcdonalds.txt', sampleInvoice1);
      zip.file('invoices_2026/wolt_invoice_anipet.txt', sampleInvoice2);
      zip.file('invoices_2026/wolt_invoice_oshioshi.txt', sampleInvoice3);
      zip.file('invoices_2026/wolt_orders_batch.json', JSON.stringify(sampleJsonBatch, null, 2));

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const zipFile = new File([zipBlob], 'wolt_invoices_bundle.zip', { type: 'application/zip' });
      appState.uploadMode = 'replace';
      await processSelectedFileList([zipFile]);
    }
    function applyUploadedRecords(newRecords, batchMeta = null) {
      try {
        diagState.lastStage = 'RECONCILING_RECORDS';
        let capSkipped = batchMeta ? (batchMeta.skippedDueToCap || 0) : 0;
        let hitCap = batchMeta ? Boolean(batchMeta.hitCap) : false;

        if (appState.uploadMode === 'replace' || appState.records.length === 0) {
          const seenKeys = new Set();
          const deduped = [];
          for (let i = 0; i < newRecords.length; i++) {
            const nr = newRecords[i];
            const key = buildRecordDedupKey(nr);
            if (!seenKeys.has(key)) {
              seenKeys.add(key);
              if (deduped.length < MAX_RECOMMENDED_INVOICES) {
                deduped.push(nr);
              } else {
                hitCap = true;
                capSkipped++;
              }
            }
          }
          appState.records = reconcileAndEnrichDataset(deduped);
        } else {
          const existingKeys = new Set(appState.records.map(buildRecordDedupKey));
          let addedCount = 0;
          let healedCount = 0;
          const combined = [...appState.records];
          const buildZeroHealId = (r) => {
            const hasRealOrderId = r.order_id && /^[0-9a-f]{20,}$/i.test(String(r.order_id));
            if (hasRealOrderId && r.doc_type) return `oid:${String(r.order_id).toLowerCase()}_${r.doc_type}`;
            const hasExplicitDocNum = r.doc_num && !String(r.doc_num).startsWith('h_');
            if (hasExplicitDocNum) return `doc:${r.doc_num}_${r.doc_type || ''}`;
            return '';
          };
          const zeroIndexById = new Map();
          combined.forEach((rec, idx) => {
            if (Number(rec.total || 0) === 0) {
              const hid = buildZeroHealId(rec);
              if (hid) zeroIndexById.set(hid, idx);
            }
          });
          for (let i = 0; i < newRecords.length; i++) {
            const nr = newRecords[i];
            const key = buildRecordDedupKey(nr);
            const hid = Number(nr.total || 0) > 0 ? buildZeroHealId(nr) : '';
            if (hid && zeroIndexById.has(hid)) {
              const oldIdx = zeroIndexById.get(hid);
              existingKeys.delete(buildRecordDedupKey(combined[oldIdx]));
              combined[oldIdx] = nr;
              existingKeys.add(key);
              zeroIndexById.delete(hid);
              healedCount++;
              addedCount++;
              continue;
            }
            if (!existingKeys.has(key)) {
              if (combined.length < MAX_RECOMMENDED_INVOICES) {
                existingKeys.add(key);
                combined.push(nr);
                addedCount++;
              } else {
                hitCap = true;
                capSkipped++;
              }
            }
          }
          if (healedCount > 0) logDiag(`Healed ${healedCount} previously zero-total records with extracted totals`);
          if (addedCount === 0 && newRecords.length > 0 && !hitCap) {
            showToast(
              appState.lang === 'he'
                ? `נסרקו ${newRecords.length} חשבוניות — כולן כבר קיימות במסד הפעיל!`
                : `Scanned ${newRecords.length} invoices — all already exist in the active dataset!`,
              '✅'
            );
            renderAll();
            return;
          }
          const prevCount = appState.records.length;
          appState.records = reconcileAndEnrichDataset(combined);
          if (addedCount > 0) {
            showToast(
              appState.lang === 'he'
                ? `נוספו ${addedCount} חשבוניות חדשות (סה"כ ${appState.records.length}, לפני המיזוג: ${prevCount})`
                : `Added ${addedCount} new invoices (total ${appState.records.length}, previously ${prevCount})`,
              '✅'
            );
          }
        }

        if (appState.records.length > 0) {
          appState.uploadMode = 'merge';
        }
        appState.invoicesVisibleLimit = 50;
        diagState.lastStage = 'RENDERING_UI';
        renderAll();
        persistStateToLocal();
        diagState.lastStage = 'READY';
        if (hitCap) {
          showToast(
            appState.lang === 'he'
              ? `נטענו ${appState.records.length} חשבוניות (תקרת הבטיחות ${MAX_RECOMMENDED_INVOICES}; ${capSkipped > 0 ? capSkipped + ' נוספות דולגו' : 'חלק מהמסמכים דולגו'})`
              : `Loaded ${appState.records.length} invoices (safety cap ${MAX_RECOMMENDED_INVOICES} reached; ${capSkipped > 0 ? capSkipped + ' skipped' : 'excess skipped'})`,
            '⚠️'
          );
        } else {
          showToast(
            appState.lang === 'he'
              ? `נותחו בהצלחה ${appState.records.length} חשבוניות ונוצרו ${Object.keys(appState.dynamicCategoriesMap).length} קטגוריות ספציפיות!`
              : `Analyzed ${appState.records.length} invoices across ${Object.keys(appState.dynamicCategoriesMap).length} specific categories!`,
            '🎉'
          );
        }
      } catch (err) {
        recordDiagError('APPLY_RECORDS', err);
      }
    }

    function simulateBulkInvoiceUpload(count) {
      const targetCount = Math.min(count, MAX_RECOMMENDED_INVOICES);
      const diverseSamples = [
        { place: 'אניפט | קניון חיפה', items: ['מזון יבש לכלבים רויאל קנין', 'חטיף עצם לכלב'], addr: 'דרך שמחה גולן, חיפה', type: 'משלוח Wolt+', pay: 'Visa 4481' },
        { place: 'משתלת יגור ופרחי הצפון', items: ['זר ורדים חגיגי', 'עציץ סחלב לבן'], addr: 'קריית אתא', type: 'משלוח רגיל', pay: 'Apple Pay' },
        { place: 'קצביית מיט מרקט | תל אביב', items: ['סטייק אנטריקוט מיושן', 'קבב טלה ביתי'], addr: 'תל אביב', type: 'משלוח Wolt+', pay: 'Mastercard 9021' },
        { place: 'הום סנטר | קריית אתא', items: ['סט מברגים מקצועי', 'נורות לד חסכוניות'], addr: 'קריית אתא', type: 'איסוף עצמי', pay: 'Google Pay' },
        { place: 'פסטה בסטה | קריית מוצקין כשר', items: ['פסטה שמנת פטריות', 'לחם שום'], addr: 'קריית מוצקין', type: 'משלוח Wolt+', pay: 'Visa 4481' },
        { place: 'שילב | גראנד קניון', items: ['מארז טיטולים האגיס', 'בקבוק לתינוק'], addr: 'חיפה', type: 'משלוח Wolt+', pay: 'Wolt Gift Card' },
        { place: 'דקתלון | קריות', items: ['מזרן יוגה מקצועי', 'זוג משקולות יד'], addr: 'קריית ביאליק', type: 'משלוח רגיל', pay: 'PayPal' },
        { place: 'מאפיית לחמים | תל אביב', items: ['לחם מחמצת שיפון', 'קרואסון חמאה שקדים'], addr: 'תל אביב', type: 'משלוח Wolt+', pay: 'Cibus / Pluxee' },
        { place: "מקדונלד'ס | קניון שער הצפון הכשר", items: ['ארוחת מק רויאל כפול', 'נאגטס 9 יחידות'], addr: 'קריית אתא', type: 'משלוח Wolt+', pay: 'Wolt Benefits: Wolt Enterprises Israel Ltd' },
        { place: 'אושי אושי | נתניה', items: ['קומבינציית סושי זוגית', 'ראמן עוף אסייתי'], addr: 'נתניה', type: 'משלוח Wolt+', pay: '10bis' }
      ];

      const generated = [];
      for (let i = 0; i < targetCount; i++) {
        const s = diverseSamples[i % diverseSamples.length];
        const amt = Number((42 + ((i * 19) % 210) + 0.50).toFixed(2));
        const day = String(1 + (i % 28)).padStart(2, '0');
        const month = String(1 + (i % 12)).padStart(2, '0');
        const hour = String(8 + (i % 14)).padStart(2, '0');
        const min = String((i * 11) % 60).padStart(2, '0');
        const isWoltPlus = s.type.includes('Wolt+');

        generated.push({
          doc_idx: i + 1,
          pages: `${i * 2 + 1}-${i * 2 + 2}`,
          doc_type: 'חשבונית מס / קבלה',
          doc_num: String(70000000 + i),
          order_id: 'sim500_' + String(i).padStart(17, '0'),
          cust_name: 'משתמש בדיקה',
          user_name: 'משתמש בדיקה',
          place: s.place,
          norm_place: s.place,
          items: s.items,
          legal_vendor: s.place,
          vendor_addr: s.addr,
          order_type: s.type,
          date: `${day}.${month}.2026`,
          time: `${hour}:${min}`,
          billing_period: '',
          total: amt,
          wolt_plus_saving: isWoltPlus ? 14.00 : 0.00,
          payments: [[s.pay, amt]],
          deliv_fee_base: 14.00,
          deliv_fee_discount: isWoltPlus ? -14.00 : 0.00,
          service_fee: 4.50,
          tip: (i % 4 === 0) ? 10.00 : 0.00,
          credits_discount: 0.00,
          item_discount: 0.00,
          is_group: false,
          _mentions_wolt_plus: isWoltPlus
        });
      }
      appState.uploadMode = 'replace';
      applyUploadedRecords(generated);
      switchTab('overview');
    }

    function onPersistToggleChanged() {
      const chk = document.getElementById('chk-persist-local');
      appState.persistEnabled = chk ? Boolean(chk.checked) : true;
      persistStateToLocal();
      showToast(
        appState.persistEnabled
          ? (appState.lang === 'he' ? 'שמירה מקומית במכשיר מופעלת (IndexedDB)' : 'Local device persistence enabled (IndexedDB)')
          : (appState.lang === 'he' ? 'שמירה מקומית כובתה — הנתונים המקומיים נמחקו' : 'Local persistence disabled — saved device copy cleared'),
        appState.persistEnabled ? '💾' : '🔒'
      );
    }

    function resetToPreloadedData() {
      appState.records = [];
      appState.dynamicCategoriesMap = {};
      appState.uploadMode = 'replace';
      appState.dateRangePreset = 'all';
      appState.dateFrom = '';
      appState.dateTo = '';
      appState.invoicesVisibleLimit = 50;
      const progressCard = document.getElementById('batch-progress-card');
      if (progressCard) progressCard.classList.add('hidden');
      WoltPulseDB.del('records');
      renderAll();
      showToast(
        appState.lang === 'he'
          ? 'כל הנתונים והקטגוריות נוקו מהזיכרון ומהמכשיר'
          : 'All data & categories cleared from memory and device',
        '🧹'
      );
    }

    function toggleRawTextTester() {
      const box = document.getElementById('raw-parser-box');
      if (box) box.classList.toggle('hidden');
    }

    function fillSampleRawInvoice() {
      const ta = document.getElementById('raw-invoice-textarea');
      if (!ta) return;
      ta.value = `חשבונית מס / קבלה מקור מספר 99512044
לכבוד
שם לקוח לקוח לדוגמה
פרטי הזמנה
מזהה הזמנה 7a812b99bc1209ef4412a999
שם המשתמש לקוח לדוגמה
מקום אניפט | קניון חיפה
סוג הזמנה משלוח Wolt+
תאריך ההזמנה 16:40 09.11.2026
אמצעי תשלום
Visa 4481 185.00
פריט
מזון יבש לכלבים רויאל קנין 18.00% 185.00
דמי משלוח 18.00% 14.00
הנחת דמי משלוח 18.00% -14.00
דמי תפעול 18.00% 5.90
סך החסכון Wolt+: 14.00 ש"ח
עבור רכישה ב:
אניפט בע"מ
כתובת: דרך שמחה גולן 54, חיפה
סה"כ בש"ח (כולל מע"מ) 185.00`;
    }

    function parseRawTextareaInvoice() {
      const ta = document.getElementById('raw-invoice-textarea');
      if (!ta || !ta.value.trim()) {
        showToast(appState.lang === 'he' ? 'הדבק תחילה טקסט חשבונית לבדיקה' : 'Please paste invoice text first', '⚠️');
        return;
      }
      const parsed = parseSingleDocumentBlock({
        doc_idx: appState.records.length + 1,
        start_page: 1,
        end_page: 1,
        text: ta.value,
        lines: ta.value.split('\n').map(l => l.trim()).filter(Boolean)
      });
      applyUploadedRecords([parsed]);
      ta.value = '';
    }

