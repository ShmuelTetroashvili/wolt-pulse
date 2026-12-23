// WoltPulse v10.0 — Universal Provider-Agnostic Behavioral Signal-Discovery & Surprise-Scoring Engine
// 100% Local • Zero Templates • Zero API Key • Ready for Multi-Provider Invoices (Wolt, Credit Cards, Retail, Utilities)

    function fmtPlainILS(val, showSign = false) {
      const n = Number(val || 0);
      const sign = n < 0 ? '-' : (showSign && n > 0 ? '+' : '');
      const abs = Math.abs(n);
      const formatted = abs % 1 === 0
        ? abs.toLocaleString('en-US', { maximumFractionDigits: 0 })
        : abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return `${sign}₪${formatted}`;
    }

    // ==================== 1. UNIVERSAL EXPENSE NORMALIZATION LAYER ====================
    function normalizeToUniversalTransactions(records) {
      const list = Array.isArray(records) ? records : [];
      return list.map(r => {
        const provider = r.provider
          ? String(r.provider)
          : ((String(r.order_type || '').toLowerCase().includes('wolt')
              || String(r.doc_type || '').includes('Wolt')
              || String(r.legal_vendor || '').toLowerCase().includes('wolt')
              || String(r.norm_place || '').includes('Wolt'))
              ? 'Wolt'
              : 'Universal');
        const netDeliv = Math.max(0, Math.abs(Number(r.deliv_fee_base || 0)) - Math.abs(Number(r.deliv_fee_discount || 0)));
        const serviceFee = Number(r.service_fee || 0);
        const tip = Number(r.tip || 0);
        return {
          doc_idx: r.doc_idx,
          provider,
          currency: r.currency || 'ILS',
          acct_group: r.acct_group || 'actual_order',
          doc_type: r.doc_type || '',
          isCredit: r.acct_group === 'credit_or_cancel' && r.doc_type === 'הודעת זיכוי',
          isRecurring: Boolean(r.is_recurring || r.acct_group === 'wolt_plus_sub'),
          isoDate: r.isoDate || '',
          date: r.date || '',
          ym: r.ym || '',
          jsDay: r.jsDay,
          hour: r.hour,
          merchant: r.norm_place || r.place || '',
          category: r.category || '',
          total: Number(r.total || 0),
          deliveryPaid: netDeliv,
          serviceFee,
          tip,
          feesTotal: netDeliv + serviceFee + tip,
          subscriptionSaved: Number(r.computed_wolt_plus_saving || 0),
          cityObj: r.cityObj || null,
          items: Array.isArray(r.items) ? r.items : [],
          itemPrices: (r.item_prices && typeof r.item_prices === 'object') ? r.item_prices : {},
          payments: Array.isArray(r.payments) ? r.payments : []
        };
      });
    }

    // ==================== 2. BEHAVIORAL SIGNAL EXTRACTION & 21 INDEPENDENT DETECTORS ====================
    function runUniversalBehavioralInsightsEngine(records, stats, lang = 'he') {
      const isHe = lang === 'he';
      const txns = normalizeToUniversalTransactions(records);
      const actualOrders = txns.filter(t => t.acct_group === 'actual_order' && t.total > 0);
      const datedOrders = actualOrders.filter(t => t.isoDate).slice().sort((a, b) => a.isoDate.localeCompare(b.isoDate));

      if (txns.length === 0 || (actualOrders.length === 0 && stats.woltPlusDocs === 0)) {
        return { persona: null, allSignals: [], actionPlan: [], metrics: {} };
      }

      const signals = [];
      const pushSig = (sig) => {
        if (!sig || !sig.id) return;
        sig.surpriseScore = Math.max(15, Math.min(99, Math.round(Number(sig.surpriseScore || 50))));
        signals.push(sig);
      };

      const monthKeys = Object.keys(stats.byMonth || {}).sort();
      const baskets = actualOrders.map(t => t.total);
      const meanBasket = baskets.length ? (baskets.reduce((a, b) => a + b, 0) / baskets.length) : 0;
      const medianBasket = Number(stats.medianBasket || meanBasket || 0);
      const firstDate = datedOrders.length ? datedOrders[0].isoDate : '';
      const lastDate = datedOrders.length ? datedOrders[datedOrders.length - 1].isoDate : '';

      const fmtYmShort = (ym) => {
        if (!ym || !ym.includes('-')) return ym || '';
        const [y, m] = ym.split('-');
        return `${m}/${y}`;
      };
      const fmtIsoDisplay = (iso) => {
        if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
        const [y, m, d] = iso.split('-');
        return `${d}.${m}.${y}`;
      };

      // ---------- DOMAIN A: ANOMALIES & SHIFTS (7 Detectors) ----------

      // 1. Monthly Spend Spike (Z-score >= 1.35 across >= 3 months)
      if (monthKeys.length >= 3) {
        const vals = monthKeys.map(ym => Math.max(0, Number(stats.byMonth[ym].netSpend || 0)));
        const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
        const std = Math.sqrt(vals.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / vals.length);
        if (std > 10 && mean > 0) {
          let bestIdx = 0;
          let bestZ = -Infinity;
          vals.forEach((v, i) => {
            const z = (v - mean) / std;
            if (z > bestZ) { bestZ = z; bestIdx = i; }
          });
          if (bestZ >= 1.25 && vals[bestIdx] > mean * 1.45) {
            const ym = monthKeys[bestIdx];
            const ratio = (vals[bestIdx] / mean).toFixed(1);
            const mo = stats.byMonth[ym];
            pushSig({
              id: `monthly_spike_${ym}`,
              domain: 'anomalies',
              icon: '📈',
              accent: '#FF3008',
              tag: isHe ? 'חריגת הוצאה חודשית' : 'Monthly Spend Spike',
              surpriseScore: Math.min(97, 68 + bestZ * 14),
              title: isHe
                ? `חודש ${fmtYmShort(ym)} קפץ פי ${ratio} מהממוצע החודשי שלך`
                : `${fmtYmShort(ym)} Spiked ${ratio}× Above Your Monthly Average`,
              body: isHe
                ? `בחודש ${fmtYmShort(ym)} הוצאת ${fmtPlainILS(vals[bestIdx])} (${mo.ordersCount} הזמנות), לעומת ממוצע חודשי של ${fmtPlainILS(mean)}. כדאי לבדוק אם זו הייתה רכישה חד-פעמית גדולה או שינוי קצב.`
                : `In ${fmtYmShort(ym)} you spent ${fmtPlainILS(vals[bestIdx])} (${mo.ordersCount} orders) vs. your ${fmtPlainILS(mean)} monthly average. Check if this was a one-off purchase or a surge in order frequency.`,
              metricLabel: isHe ? `הוצאה ב-${fmtYmShort(ym)}` : `Spend in ${fmtYmShort(ym)}`,
              metricVal: fmtPlainILS(vals[bestIdx]),
              drilldown: { type: 'month', value: ym, label: isHe ? `צפה בחשבוניות של ${fmtYmShort(ym)}` : `View ${fmtYmShort(ym)} Invoices` }
            });
          }
        }
      }

      // 2. Outlier Single Transaction (>= 2.5x median & >= 200 ILS)
      if (actualOrders.length >= 5 && medianBasket > 0) {
        const biggest = actualOrders.slice().sort((a, b) => b.total - a.total)[0];
        const ratio = biggest.total / medianBasket;
        if (ratio >= 2.5 && biggest.total >= 200) {
          const merchDisp = translateMerchant(biggest.merchant);
          pushSig({
            id: `outlier_order_${biggest.doc_idx}`,
            domain: 'anomalies',
            icon: '💥',
            accent: '#F59E0B',
            tag: isHe ? 'עסקה חריגה במיוחד' : 'Outlier Purchase',
            surpriseScore: Math.min(95, 62 + Math.min(30, ratio * 4.5)),
            title: isHe
              ? `רכישה אחת ב-"${merchDisp}" הייתה פי ${ratio.toFixed(1)} מהסל החציוני שלך`
              : `One Order at "${merchDisp}" Was ${ratio.toFixed(1)}× Your Typical Basket`,
            body: isHe
              ? `בתאריך ${fmtIsoDisplay(biggest.isoDate) || biggest.date} ביצעת עסקה בסך ${fmtPlainILS(biggest.total)} — בזמן שחצי מההזמנות שלך עומדות על ${fmtPlainILS(medianBasket)} ומטה. עסקאות חריגות כאלה מושכות למעלה את הממוצע הכללי.`
              : `On ${fmtIsoDisplay(biggest.isoDate) || biggest.date}, a single ${fmtPlainILS(biggest.total)} purchase towered over your ${fmtPlainILS(medianBasket)} median basket. Outliers like this skew your monthly averages.`,
            metricLabel: isHe ? 'סכום העסקה החריגה' : 'Outlier Order Amount',
            metricVal: fmtPlainILS(biggest.total),
            drilldown: { type: 'merchant', value: biggest.merchant, label: isHe ? `פתח כרטיס "${merchDisp}"` : `Inspect "${merchDisp}"` }
          });
        }
      }

      // 3. Habit Pivot (First Half vs Second Half category share shift >= 10%)
      let topHabitPivot = null;
      if (datedOrders.length >= 8) {
        const mid = Math.floor(datedOrders.length / 2);
        const sumHalf = (arr) => {
          const m = {};
          let tot = 0;
          arr.forEach(t => {
            m[t.category] = (m[t.category] || 0) + t.total;
            tot += t.total;
          });
          return { m, tot };
        };
        const h1 = sumHalf(datedOrders.slice(0, mid));
        const h2 = sumHalf(datedOrders.slice(mid));
        const shifts = [];
        new Set([...Object.keys(h1.m), ...Object.keys(h2.m)]).forEach(cat => {
          const p1 = h1.tot > 0 ? ((h1.m[cat] || 0) / h1.tot) * 100 : 0;
          const p2 = h2.tot > 0 ? ((h2.m[cat] || 0) / h2.tot) * 100 : 0;
          const delta = p2 - p1;
          if (Math.abs(delta) >= 10) {
            shifts.push({ cat, p1: Number(p1.toFixed(1)), p2: Number(p2.toFixed(1)), delta: Number(delta.toFixed(1)), s2: h2.m[cat] || 0 });
          }
        });
        shifts.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
        if (shifts.length > 0) {
          topHabitPivot = shifts[0];
          const catDisp = translateCategory(topHabitPivot.cat);
          const rising = topHabitPivot.delta > 0;
          pushSig({
            id: `habit_pivot_${fnv1aHash(topHabitPivot.cat)}`,
            domain: 'anomalies',
            icon: rising ? '🔄' : '📉',
            accent: '#8B5CF6',
            tag: isHe ? 'שינוי הרגלים לאורך זמן' : 'Lifestyle Habit Shift',
            surpriseScore: Math.min(94, 66 + Math.abs(topHabitPivot.delta) * 1.1),
            title: isHe
              ? (rising ? `מעבר חד לכיוון "${catDisp}" (+${topHabitPivot.delta}% בחצי השני)` : `חתכת משמעותית את "${catDisp}" (${topHabitPivot.delta}% בחצי השני)`)
              : (rising ? `Sharp Shift Toward "${catDisp}" (+${topHabitPivot.delta}% in 2nd Half)` : `Major Cutback in "${catDisp}" (${topHabitPivot.delta}% in 2nd Half)`),
            body: isHe
              ? `בחצי הראשון של התקופה "${catDisp}" תפסה ${topHabitPivot.p1}% מההוצאה שלך, ובחצי השני ${rising ? 'זינקה' : 'ירדה'} ל-${topHabitPivot.p2}%. זה אחד השינויים ההתנהגותיים הכי מובהקים בדפוסי הצריכה שלך.`
              : `In the first half of your history, "${catDisp}" made up ${topHabitPivot.p1}% of your spend; in the second half it ${rising ? 'jumped' : 'dropped'} to ${topHabitPivot.p2}%. That is your clearest behavioral pivot.`,
            metricLabel: isHe ? 'שינוי נתח הוצאה' : 'Spend Share Shift',
            metricVal: `${rising ? '+' : ''}${topHabitPivot.delta}%`,
            drilldown: { type: 'category', value: topHabitPivot.cat, label: isHe ? `צפה בהוצאות "${catDisp}"` : `View "${catDisp}" Invoices` }
          });
        }
      }

      // 4. Abandoned Favorite (Merchant ordered >= 2 times, total >= 120, silent >= 60 days)
      let topAbandoned = null;
      if (lastDate) {
        const refMs = new Date(lastDate + 'T12:00:00').getTime();
        const abandoned = [];
        Object.entries(stats.byMerchant || {}).forEach(([mName, m]) => {
          const net = Number((m.gross - m.credits).toFixed(2));
          const uDates = Array.from(new Set(m.dates || [])).sort();
          if (m.orders.size >= 2 && uDates.length >= 2 && net >= 120) {
            const lastOrdIso = uDates[uDates.length - 1];
            const gapDays = Math.round((refMs - new Date(lastOrdIso + 'T12:00:00').getTime()) / 86400000);
            if (gapDays >= 60) {
              abandoned.push({ mName, orders: m.orders.size, net, lastOrdIso, gapDays });
            }
          }
        });
        abandoned.sort((a, b) => (b.orders * b.gapDays) - (a.orders * a.gapDays));
        if (abandoned.length > 0) {
          topAbandoned = abandoned[0];
          const mDisp = translateMerchant(topAbandoned.mName);
          const extraText = abandoned.length > 1
            ? (isHe ? ` (זוהו עוד ${abandoned.length - 1} עסקים קבועים נוספים שננטשו).` : ` (${abandoned.length - 1} other former regulars also went quiet).`)
            : '.';
          pushSig({
            id: `abandoned_fav_${fnv1aHash(topAbandoned.mName)}`,
            domain: 'anomalies',
            icon: '👻',
            accent: '#6366F1',
            tag: isHe ? 'מועדף שננטש' : 'Abandoned Favorite',
            surpriseScore: Math.min(93, 64 + Math.min(28, topAbandoned.orders * 4 + topAbandoned.gapDays / 20)),
            title: isHe
              ? `היית לקוח קבוע ב-"${mDisp}" (${topAbandoned.orders} פעמים) — ונעלמת ל-${topAbandoned.gapDays} יום`
              : `You Ordered ${topAbandoned.orders}× from "${mDisp}" — Then Stopped for ${topAbandoned.gapDays} Days`,
            body: isHe
              ? `הוצאת שם ${fmtPlainILS(topAbandoned.net)} בסך הכל, אבל מאז ${fmtIsoDisplay(topAbandoned.lastOrdIso)} לא חזרת להזמין משם${extraText} שינוי בטעם, שירות מאכזב או עליית מחיר?`
              : `You spent ${fmtPlainILS(topAbandoned.net)} there overall, yet haven't placed a single order since ${fmtIsoDisplay(topAbandoned.lastOrdIso)}${extraText} Taste shift, bad experience, or price hike?`,
            metricLabel: isHe ? 'ימים ללא הזמנה' : 'Days Silent',
            metricVal: isHe ? `${topAbandoned.gapDays} יום` : `${topAbandoned.gapDays}d`,
            drilldown: { type: 'merchant', value: topAbandoned.mName, label: isHe ? `פתח היסטוריית "${mDisp}"` : `Inspect "${mDisp}"` }
          });
        }
      }

      // 5. Recurring Item Personal Price Inflation (>= +8%)
      const inflationList = Array.isArray(stats.priceInflationList) ? stats.priceInflationList : [];
      const topHike = inflationList.filter(x => x.pct >= 8 && x.diff >= 2).sort((a, b) => b.pct - a.pct)[0];
      if (topHike) {
        const mDisp = translateMerchant(topHike.merchant || '');
        pushSig({
          id: `price_hike_${fnv1aHash(topHike.dish)}`,
          domain: 'anomalies',
          icon: '🔥',
          accent: '#EF4444',
          tag: isHe ? 'אינפלציית מחיר אישית' : 'Personal Price Inflation',
          surpriseScore: Math.min(98, 72 + Math.min(26, topHike.pct * 1.1)),
          title: isHe
            ? `"${topHike.dish}" התייקרה אצלך ב-+${topHike.pct}% (${fmtPlainILS(topHike.firstPrice)} ← ${fmtPlainILS(topHike.lastPrice)})`
            : `"${topHike.dish}" Jumped +${topHike.pct}% (${fmtPlainILS(topHike.firstPrice)} → ${fmtPlainILS(topHike.lastPrice)})`,
          body: isHe
            ? `ב-${topHike.samples} הזמנות מ-"${mDisp}" בין ${topHike.firstDate} ל-${topHike.lastDate}, המחיר ליחידה עלה ב-${fmtPlainILS(topHike.diff)}. מעקב כזה חושף התייקרויות שקטות שבדרך כלל עוברות מתחת לרדאר.`
            : `Across ${topHike.samples} orders at "${mDisp}" (${topHike.firstDate} → ${topHike.lastDate}), the unit price rose by ${fmtPlainILS(topHike.diff)}. Quiet menu hikes add up fast on repeat favorites.`,
          metricLabel: isHe ? 'שינוי מחיר ליחידה' : 'Unit Price Jump',
          metricVal: `+${topHike.pct}%`,
          drilldown: { type: 'search', value: topHike.dish, label: isHe ? `צפה בהזמנות "${topHike.dish}"` : `View "${topHike.dish}" Orders` }
        });
      }

      // 6. Recurring Item Price Drop (<= -7%)
      const topDrop = inflationList.filter(x => x.pct <= -7 && x.diff <= -2).sort((a, b) => a.pct - b.pct)[0];
      if (topDrop) {
        const mDisp = translateMerchant(topDrop.merchant || '');
        pushSig({
          id: `price_drop_${fnv1aHash(topDrop.dish)}`,
          domain: 'anomalies',
          icon: '🏷️',
          accent: '#10B981',
          tag: isHe ? 'ירידת מחיר במוצר חוזר' : 'Recurring Price Drop',
          surpriseScore: Math.min(82, 55 + Math.abs(topDrop.pct)),
          title: isHe
            ? `"${topDrop.dish}" דווקא הוזלה אצלך ב-${topDrop.pct}%`
            : `"${topDrop.dish}" Actually Dropped ${topDrop.pct}%`,
          body: isHe
            ? `המחיר ליחידה ב-"${mDisp}" ירד מ-${fmtPlainILS(topDrop.firstPrice)} ל-${fmtPlainILS(topDrop.lastPrice)} בין ${topDrop.firstDate} ל-${topDrop.lastDate}.`
            : `The unit price at "${mDisp}" went down from ${fmtPlainILS(topDrop.firstPrice)} to ${fmtPlainILS(topDrop.lastPrice)} between ${topDrop.firstDate} and ${topDrop.lastDate}.`,
          metricLabel: isHe ? 'ירידת מחיר' : 'Price Drop',
          metricVal: `${topDrop.pct}%`,
          drilldown: { type: 'search', value: topDrop.dish, label: isHe ? `צפה בהזמנות "${topDrop.dish}"` : `View "${topDrop.dish}" Orders` }
        });
      }

      // 7. Universal Recurring Charges / Subscription Creep Detector (Wolt+ today, Netflix/Utilities tomorrow)
      const recurringTxns = txns.filter(t => t.isRecurring && t.total > 0);
      if (recurringTxns.length >= 3) {
        const recSorted = recurringTxns.slice().sort((a, b) => a.isoDate.localeCompare(b.isoDate));
        const recTotal = recurringTxns.reduce((a, t) => a + t.total, 0);
        const firstRec = recSorted[0].total;
        const lastRec = recSorted[recSorted.length - 1].total;
        const recCreepPct = firstRec > 0 ? Number((((lastRec - firstRec) / firstRec) * 100).toFixed(1)) : 0;
        const avgMonthlyRec = recTotal / recurringTxns.length;
        const annualRunRate = avgMonthlyRec * 12;
        if (recCreepPct >= 5) {
          pushSig({
            id: 'recurring_price_creep',
            domain: 'anomalies',
            icon: '🔁',
            accent: '#F59E0B',
            tag: isHe ? 'זחילת מחיר בחיוב קבוע' : 'Subscription Price Creep',
            surpriseScore: 86,
            title: isHe
              ? `החיוב החודשי הקבוע שלך עלה ב-+${recCreepPct}% (${fmtPlainILS(firstRec)} ← ${fmtPlainILS(lastRec)})`
              : `Your Recurring Charge Crept Up +${recCreepPct}% (${fmtPlainILS(firstRec)} → ${fmtPlainILS(lastRec)})`,
            body: isHe
              ? `ב-${recurringTxns.length} חיובים חודשיים קבועים שילמת ${fmtPlainILS(recTotal)} (קצב שנתי של ${fmtPlainILS(annualRunRate)}). עלייה קטנה בחיוב חודשי קבוע מצטברת לסכום משמעותי בשנה.`
              : `Across ${recurringTxns.length} recurring charges you paid ${fmtPlainILS(recTotal)} (${fmtPlainILS(annualRunRate)}/yr run-rate). Small monthly hikes quietly compound every year.`,
            metricLabel: isHe ? 'קצב שנתי לחיוב קבוע' : 'Annual Run-Rate',
            metricVal: fmtPlainILS(annualRunRate),
            drilldown: { type: 'group', value: 'wolt_plus_sub', label: isHe ? 'צפה בכל החיובים הקבועים' : 'View Recurring Charges' }
          });
        }
      }

      // ---------- DOMAIN B: TIME, RHYTHMS & MOBILITY (7 Detectors) ----------

      // 8. Payday / Monthly Cycle Surge (Days 1-10 vs 11-20 vs 21-31)
      const payday = [
        { key: 'start', he: 'תחילת חודש (1–10)', en: 'Start of Month (1–10)', orders: 0, spend: 0 },
        { key: 'mid', he: 'אמצע חודש (11–20)', en: 'Mid-Month (11–20)', orders: 0, spend: 0 },
        { key: 'end', he: 'סוף חודש (21–31)', en: 'End of Month (21–31)', orders: 0, spend: 0 }
      ];
      const ordersByDate = {};
      let weekendSpend = 0, weekendOrders = 0, weekdaySpend = 0, weekdayOrders = 0;

      datedOrders.forEach(t => {
        const d = parseInt(t.isoDate.slice(8, 10), 10);
        const bucket = d <= 10 ? payday[0] : (d <= 20 ? payday[1] : payday[2]);
        bucket.orders++;
        bucket.spend += t.total;
        ordersByDate[t.isoDate] = (ordersByDate[t.isoDate] || 0) + 1;
        if (t.jsDay === 5 || t.jsDay === 6) {
          weekendSpend += t.total;
          weekendOrders++;
        } else {
          weekdaySpend += t.total;
          weekdayOrders++;
        }
      });

      let paydayLeader = null;
      if (datedOrders.length >= 12) {
        const sortedPay = payday.slice().sort((a, b) => b.spend - a.spend);
        const topP = sortedPay[0];
        const lowP = sortedPay[2];
        const ratio = lowP.spend > 0 ? (topP.spend / lowP.spend) : (topP.spend > 0 ? 3 : 1);
        if (ratio >= 1.65 && topP.orders >= 5) {
          paydayLeader = topP;
          const topAvg = topP.spend / Math.max(1, topP.orders);
          const lowAvg = lowP.spend / Math.max(1, lowP.orders);
          pushSig({
            id: `payday_cycle_${topP.key}`,
            domain: 'rhythms',
            icon: '📆',
            accent: '#009DE0',
            tag: isHe ? 'דפוס מחזור חודשי' : 'Monthly Payday Rhythm',
            surpriseScore: Math.min(96, 65 + Math.min(31, (ratio - 1) * 11)),
            title: isHe
              ? `ב${topP.he} אתה מוציא פי ${ratio.toFixed(1)} מאשר ב${lowP.he}`
              : `You Spend ${ratio.toFixed(1)}× More in ${topP.en} vs. ${lowP.en}`,
            body: isHe
              ? `סך ההוצאה ב${topP.he} מגיע ל-${fmtPlainILS(topP.spend)} (${topP.orders} הזמנות, ממוצע ${fmtPlainILS(topAvg)}), לעומת ${fmtPlainILS(lowP.spend)} בלבד ב${lowP.he} (ממוצע ${fmtPlainILS(lowAvg)}). זיהוי חלון השיא החודשי מאפשר לשים "מעצור" בדיוק בימים החמים.`
              : `Your ${topP.en} total hits ${fmtPlainILS(topP.spend)} (${topP.orders} orders, avg ${fmtPlainILS(topAvg)}) compared to just ${fmtPlainILS(lowP.spend)} in ${lowP.en} (avg ${fmtPlainILS(lowAvg)}). Pinpointing your monthly peak window is the easiest lever for budget control.`,
            metricLabel: isHe ? `הוצאה ב${topP.he}` : `Spend in ${topP.en}`,
            metricVal: fmtPlainILS(topP.spend),
            drilldown: { type: 'none', value: '', label: '' }
          });
        }
      }

      // 9. Weekend vs Weekday Spending Rhythm
      if (datedOrders.length >= 10 && weekendOrders >= 3 && weekdayOrders >= 3) {
        const wkndPerDay = weekendSpend / 2;
        const wkdyPerDay = weekdaySpend / 5;
        const wkndRatio = wkdyPerDay > 0 ? (wkndPerDay / wkdyPerDay) : 1;
        const wkndBasket = weekendSpend / weekendOrders;
        const wkdyBasket = weekdaySpend / weekdayOrders;
        if (wkndRatio >= 1.45 || wkndRatio <= 0.55) {
          const isWeekendHeavy = wkndRatio >= 1.45;
          const factor = isWeekendHeavy ? wkndRatio : (1 / Math.max(0.1, wkndRatio));
          pushSig({
            id: isWeekendHeavy ? 'rhythm_weekend_heavy' : 'rhythm_weekday_heavy',
            domain: 'rhythms',
            icon: isWeekendHeavy ? '🎉' : '💼',
            accent: '#8B5CF6',
            tag: isHe ? 'סופ"ש מול אמצע שבוע' : 'Weekend vs. Weekday',
            surpriseScore: Math.min(90, 58 + Math.min(30, (factor - 1) * 18)),
            title: isHe
              ? (isWeekendHeavy ? `בסופי שבוע הקצב היומי שלך גבוה פי ${factor.toFixed(1)} מאמצע השבוע` : `אתה "צרכן אמצע-שבוע" מובהק — פי ${factor.toFixed(1)} ליום מסופ"ש`)
              : (isWeekendHeavy ? `Your Weekend Daily Spend Runs ${factor.toFixed(1)}× Higher Than Weekdays` : `Weekday Power-User — ${factor.toFixed(1)}× Higher Daily Rate Than Weekends`),
            body: isHe
              ? `בימי א'-ה' ביצעת ${weekdayOrders} הזמנות (${fmtPlainILS(weekdaySpend)}, סל ממוצע ${fmtPlainILS(wkdyBasket)}), לעומת ${weekendOrders} הזמנות בשישי-שבת (${fmtPlainILS(weekendSpend)}, סל ממוצע ${fmtPlainILS(wkndBasket)}).`
              : `Sun–Thu accounts for ${weekdayOrders} orders (${fmtPlainILS(weekdaySpend)}, avg ${fmtPlainILS(wkdyBasket)}), vs. ${weekendOrders} orders on Fri–Sat (${fmtPlainILS(weekendSpend)}, avg ${fmtPlainILS(wkndBasket)}).`,
            metricLabel: isHe ? (isWeekendHeavy ? 'סל ממוצע בסופ"ש' : 'סל ממוצע אמצע שבוע') : (isWeekendHeavy ? 'Weekend Avg Basket' : 'Weekday Avg Basket'),
            metricVal: fmtPlainILS(isWeekendHeavy ? wkndBasket : wkdyBasket),
            drilldown: { type: 'none', value: '', label: '' }
          });
        }
      }

      // 10. Chronotype (Late-Night / Lunch / Evening concentration)
      const timedTotal = stats.byHourBucket.morning.count + stats.byHourBucket.lunch.count + stats.byHourBucket.evening.count + stats.byHourBucket.night.count;
      let dominantChrono = null;
      if (timedTotal >= 8) {
        const nightPct = (stats.byHourBucket.night.count / timedTotal) * 100;
        const lunchPct = (stats.byHourBucket.lunch.count / timedTotal) * 100;
        const evePct = (stats.byHourBucket.evening.count / timedTotal) * 100;
        if (nightPct >= 18) {
          dominantChrono = 'night';
          pushSig({
            id: 'chrono_night_owl',
            domain: 'rhythms',
            icon: '🦉',
            accent: '#4F46E5',
            tag: isHe ? 'כרונוטיפ לילה' : 'Late-Night Chronotype',
            surpriseScore: Math.min(91, 64 + nightPct),
            title: isHe
              ? `${nightPct.toFixed(0)}% מההזמנות שלך קורות בלילה (22:00–05:59)`
              : `${nightPct.toFixed(0)}% of Your Orders Happen Late at Night (22:00–05:59)`,
            body: isHe
              ? `הזמנת ${stats.byHourBucket.night.count} פעמים בשעות הלילה בסך ${fmtPlainILS(stats.byHourBucket.night.sum)}. הזמנות לילה הן לרוב אימפולסיביות יותר — הכנת נשנוש זמין בבית יכולה לחסוך כאן לא מעט.`
              : `You placed ${stats.byHourBucket.night.count} late-night orders totaling ${fmtPlainILS(stats.byHourBucket.night.sum)}. Late-night orders tend to be impulse-driven — keeping quick snacks stocked can trim this sharply.`,
            metricLabel: isHe ? 'הוצאה בשעות הלילה' : 'Late-Night Spend',
            metricVal: fmtPlainILS(stats.byHourBucket.night.sum),
            drilldown: { type: 'none', value: '', label: '' }
          });
        } else if (lunchPct >= 48) {
          dominantChrono = 'lunch';
          pushSig({
            id: 'chrono_lunch_pro',
            domain: 'rhythms',
            icon: '☀️',
            accent: '#0EA5E9',
            tag: isHe ? 'שגרת צהריים' : 'Lunchtime Routine',
            surpriseScore: Math.min(84, 52 + (lunchPct - 40)),
            title: isHe
              ? `כמעט חצי מהפעילות שלך (${lunchPct.toFixed(0)}%) מרוכזת בצהריים`
              : `${lunchPct.toFixed(0)}% of Your Orders Are Locked Into Lunch Hours`,
            body: isHe
              ? `${stats.byHourBucket.lunch.count} הזמנות בין 11:00 ל-16:59 בסך ${fmtPlainILS(stats.byHourBucket.lunch.sum)}. הדפוס מצביע על תלות חזקה בהזמנות בזמן העבודה או הלימודים.`
              : `${stats.byHourBucket.lunch.count} orders between 11:00–16:59 totaling ${fmtPlainILS(stats.byHourBucket.lunch.sum)}, pointing to a strong workday lunch routine.`,
            metricLabel: isHe ? 'הוצאה בצהריים' : 'Lunch Spend',
            metricVal: fmtPlainILS(stats.byHourBucket.lunch.sum),
            drilldown: { type: 'none', value: '', label: '' }
          });
        } else if (evePct >= 52) {
          dominantChrono = 'evening';
          pushSig({
            id: 'chrono_evening_unwind',
            domain: 'rhythms',
            icon: '🌆',
            accent: '#6366F1',
            tag: isHe ? 'שגרת ערב' : 'Evening Unwind',
            surpriseScore: Math.min(82, 50 + (evePct - 42)),
            title: isHe
              ? `${evePct.toFixed(0)}% מההזמנות שלך מגיעות בשעות הערב (17:00–21:59)`
              : `${evePct.toFixed(0)}% of Your Orders Land in the Evening (17:00–21:59)`,
            body: isHe
              ? `ביצעת ${stats.byHourBucket.evening.count} הזמנות ערב בסך ${fmtPlainILS(stats.byHourBucket.evening.sum)} — שעות סיום היום הן נקודת ההחלטה המרכזית בתקציב שלך.`
              : `You placed ${stats.byHourBucket.evening.count} evening orders totaling ${fmtPlainILS(stats.byHourBucket.evening.sum)} — post-work hours drive most of your spending.`,
            metricLabel: isHe ? 'הוצאה בשעות הערב' : 'Evening Spend',
            metricVal: fmtPlainILS(stats.byHourBucket.evening.sum),
            drilldown: { type: 'none', value: '', label: '' }
          });
        }
      }

      // 11. Multi-Order Days (Ordering >= 2 times on the exact same day)
      const uniqueDates = Object.keys(ordersByDate).sort();
      const multiDays = uniqueDates.filter(d => ordersByDate[d] >= 2);
      if (multiDays.length >= 2) {
        let peakDay = multiDays[0];
        multiDays.forEach(d => {
          if (ordersByDate[d] > ordersByDate[peakDay]) peakDay = d;
        });
        const peakSum = datedOrders.filter(t => t.isoDate === peakDay).reduce((a, t) => a + t.total, 0);
        const peakYm = peakDay.slice(0, 7);
        pushSig({
          id: 'multi_order_days',
          domain: 'rhythms',
          icon: '⚡',
          accent: '#FF3008',
          tag: isHe ? 'ימי הזמנה כפולה' : 'Multi-Order Days',
          surpriseScore: Math.min(92, 62 + Math.min(28, multiDays.length * 3)),
          title: isHe
            ? `ב-${multiDays.length} ימים שונים הזמנת פעמיים או יותר באותו יום`
            : `You Ordered 2+ Times on the Same Day Across ${multiDays.length} Days`,
          body: isHe
            ? `יום השיא היה ${fmtIsoDisplay(peakDay)} עם ${ordersByDate[peakDay]} הזמנות בסך ${fmtPlainILS(peakSum)}. בימים של הזמנה כפולה אתה משלם עמלות תפעול כפולות — איחוד סל מוקדם חוסך מיידית.`
            : `Your peak single day was ${fmtIsoDisplay(peakDay)} with ${ordersByDate[peakDay]} orders (${fmtPlainILS(peakSum)}). Double-order days double your service fees — combining items earlier saves right away.`,
          metricLabel: isHe ? 'ימים עם 2+ הזמנות' : 'Multi-Order Days',
          metricVal: `${multiDays.length}`,
          drilldown: { type: 'month', value: peakYm, label: isHe ? `צפה בחודש השיא (${fmtYmShort(peakYm)})` : `View Peak Month (${fmtYmShort(peakYm)})` }
        });
      }

      // 12. Longest Dry Spell & Consecutive Streak
      let longestDry = { days: 0, from: '', to: '' };
      let longestStreak = uniqueDates.length ? 1 : 0;
      let curStreak = 1;
      for (let i = 1; i < uniqueDates.length; i++) {
        const gap = Math.round((new Date(uniqueDates[i] + 'T12:00:00') - new Date(uniqueDates[i - 1] + 'T12:00:00')) / 86400000);
        if (gap === 1) {
          curStreak++;
          if (curStreak > longestStreak) longestStreak = curStreak;
        } else {
          curStreak = 1;
        }
        if (gap > longestDry.days) {
          longestDry = { days: gap, from: uniqueDates[i - 1], to: uniqueDates[i] };
        }
      }
      if (longestDry.days >= 25 && uniqueDates.length >= 8) {
        pushSig({
          id: 'longest_dry_spell',
          domain: 'rhythms',
          icon: '🧘',
          accent: '#10B981',
          tag: isHe ? 'שיא הפסקה מהזמנות' : 'Longest Order-Free Streak',
          surpriseScore: Math.min(86, 56 + Math.min(28, longestDry.days / 10)),
          title: isHe
            ? `החזקת ${longestDry.days} ימים רצופים בלי אף הזמנה`
            : `You Went ${longestDry.days} Consecutive Days Without Ordering`,
          body: isHe
            ? `ההפסקה הארוכה ביותר שלך הייתה מ-${fmtIsoDisplay(longestDry.from)} עד ${fmtIsoDisplay(longestDry.to)}${longestStreak >= 3 ? ` (לעומת רצף הזמנות יומי של ${longestStreak} ימים ברצף)` : ''}. זה מוכיח שברגע שאתה נכנס לשגרה אחרת — ההרגל נעצר בקלות.`
            : `Your longest break ran from ${fmtIsoDisplay(longestDry.from)} to ${fmtIsoDisplay(longestDry.to)}${longestStreak >= 3 ? ` (vs. a ${longestStreak}-day ordering streak)` : ''}. That proves your habit responds immediately when you switch routines.`,
          metricLabel: isHe ? 'ההפסקה הארוכה ביותר' : 'Longest Dry Spell',
          metricVal: isHe ? `${longestDry.days} יום` : `${longestDry.days}d`,
          drilldown: { type: 'none', value: '', label: '' }
        });
      }

      // 13. Geographic Mobility (Multi-City Explorer vs Hyper-Local)
      const cities = Object.values(stats.byCity || {})
        .map(c => ({ he: c.he, en: c.en, orders: c.orders.size, net: Number((c.gross - c.credits).toFixed(2)) }))
        .filter(c => c.net > 0)
        .sort((a, b) => b.net - a.net);
      const totalCityNet = cities.reduce((a, c) => a + c.net, 0);
      if (cities.length >= 4 && totalCityNet > 0) {
        const topCity = cities[0];
        const secondCity = cities[1];
        const topCityPct = ((topCity.net / totalCityNet) * 100).toFixed(0);
        pushSig({
          id: 'geo_multi_city',
          domain: 'rhythms',
          icon: '🗺️',
          accent: '#009DE0',
          tag: isHe ? 'ניידות רב-עירונית' : 'Multi-City Mobility',
          surpriseScore: Math.min(93, 60 + Math.min(32, cities.length * 2.5)),
          title: isHe
            ? `הזמנת ב-${cities.length} ערים שונות — ניידות גבוהה במיוחד`
            : `Active Across ${cities.length} Distinct Cities — High Mobility`,
          body: isHe
            ? `המוקד המרכזי הוא ${topCity.he} (${topCityPct}%, ${fmtPlainILS(topCity.net)}), ומיד אחריה ${secondCity.he} (${fmtPlainILS(secondCity.net)}) ועוד ${cities.length - 2} ערים נוספות. דפוס קלאסי של נסיעות עבודה, לימודים או בילויים מחוץ לבית.`
            : `Your hub is ${topCity.en} (${topCityPct}%, ${fmtPlainILS(topCity.net)}), followed by ${secondCity.en} (${fmtPlainILS(secondCity.net)}) and ${cities.length - 2} other cities — classic commute, study, or travel footprint.`,
          metricLabel: isHe ? 'ערים מאומתות' : 'Verified Cities',
          metricVal: `${cities.length}`,
          drilldown: { type: 'search', value: secondCity.he, label: isHe ? `צפה בהזמנות ב-${secondCity.he}` : `View ${secondCity.en} Orders` }
        });
      }

      // ---------- DOMAIN C: CONSUMER PROFILE & EFFICIENCY (7 Detectors) ----------

      // 14. Pareto 80/20 Concentration (Hyper-Loyalist vs Wide Explorer)
      const merchEntries = Object.entries(stats.byMerchant || {})
        .map(([name, m]) => ({ name, net: Number((m.gross - m.credits).toFixed(2)), orders: m.orders.size }))
        .filter(x => x.net > 0)
        .sort((a, b) => b.net - a.net);
      const totalMerchNet = merchEntries.reduce((a, x) => a + x.net, 0);
      const top3Net = merchEntries.slice(0, 3).reduce((a, x) => a + x.net, 0);
      const top3Pct = totalMerchNet > 0 ? Number(((top3Net / totalMerchNet) * 100).toFixed(1)) : 0;
      let loyaltyProfile = 'balanced';

      if (merchEntries.length >= 6 && totalMerchNet > 0) {
        if (top3Pct >= 55) {
          loyaltyProfile = 'loyalist';
          const top3Names = merchEntries.slice(0, 3).map(m => translateMerchant(m.name)).join(' • ');
          pushSig({
            id: 'pareto_loyalist',
            domain: 'efficiency',
            icon: '🎯',
            accent: '#009DE0',
            tag: isHe ? 'אפקט פארטו 80/20' : 'Pareto 80/20 Concentration',
            surpriseScore: Math.min(91, 60 + (top3Pct - 45)),
            title: isHe
              ? `רק 3 עסקים בולעים ${top3Pct}% מכל ההוצאה שלך`
              : `Just 3 Merchants Drive ${top3Pct}% of Your Entire Spend`,
            body: isHe
              ? `למרות שהזמנת מ-${merchEntries.length} מקומות שונים, הרוב המכריע מרוכז ב-${top3Names} (${fmtPlainILS(top3Net)}). התמקדות במועדוני לקוחות או הטבות אצל שלושתם בלבד תיתן את ההחזר הכי גדול.`
              : `Out of ${merchEntries.length} merchants, ${top3Names} capture ${fmtPlainILS(top3Net)} (${top3Pct}%). Optimizing deals or loyalty perks at just those 3 spots gives you maximum leverage.`,
            metricLabel: isHe ? 'נתח 3 המובילים' : 'Top 3 Share',
            metricVal: `${top3Pct}%`,
            drilldown: { type: 'merchant', value: merchEntries[0].name, label: isHe ? `פתח כרטיס "${translateMerchant(merchEntries[0].name)}"` : `Inspect "${translateMerchant(merchEntries[0].name)}"` }
          });
        } else if (merchEntries.length >= 18 && top3Pct <= 45) {
          loyaltyProfile = 'explorer';
          pushSig({
            id: 'pareto_explorer',
            domain: 'efficiency',
            icon: '🧭',
            accent: '#10B981',
            tag: isHe ? 'חוקר מקומות רחב' : 'Wide Variety Explorer',
            surpriseScore: Math.min(89, 58 + Math.min(30, merchEntries.length * 0.7)),
            title: isHe
              ? `גיוון נדיר: ${merchEntries.length} בתי עסק שונים (3 המובילים רק ${top3Pct}%)`
              : `High Variety Explorer: ${merchEntries.length} Merchants (Top 3 Only ${top3Pct}%)`,
            body: isHe
              ? `בניגוד לרוב הצרכנים שנתקעים על 3 מקומות קבועים, ההוצאות שלך מפוזרות על פני ${merchEntries.length} בתי עסק. המקום המוביל ביותר ("${translateMerchant(merchEntries[0].name)}") תופס רק ${((merchEntries[0].net / totalMerchNet) * 100).toFixed(1)}% מהסך.`
              : `Unlike typical users stuck on 3 regulars, you explored ${merchEntries.length} different businesses — even your #1 spot ("${translateMerchant(merchEntries[0].name)}") is only ${((merchEntries[0].net / totalMerchNet) * 100).toFixed(1)}% of total spend.`,
            metricLabel: isHe ? 'בתי עסק שונים' : 'Unique Merchants',
            metricVal: `${merchEntries.length}`,
            drilldown: { type: 'merchant', value: merchEntries[0].name, label: isHe ? `פתח כרטיס "${translateMerchant(merchEntries[0].name)}"` : `Inspect "${translateMerchant(merchEntries[0].name)}"` }
          });
        }
      }

      // 15. Signature Dish / Product Obsession (>= 4 repeat orders)
      const topDish = Object.values(stats.byItem || {}).sort((a, b) => b.count - a.count)[0];
      if (topDish && topDish.count >= 4) {
        const sampleM = Array.from(topDish.merchants || []).slice(0, 2).map(translateMerchant).join(', ');
        pushSig({
          id: `dish_obsession_${fnv1aHash(topDish.name)}`,
          domain: 'efficiency',
          icon: '🍽️',
          accent: '#FF3008',
          tag: isHe ? 'מנת הדגל החוזרת' : 'Signature Repeat Item',
          surpriseScore: Math.min(88, 56 + Math.min(30, topDish.count * 2.5)),
          title: isHe
            ? `מנת הדגל שלך: "${topDish.name}" הוזמנה ${topDish.count} פעמים`
            : `Your Signature Pick: "${topDish.name}" Ordered ${topDish.count}×`,
          body: isHe
            ? `מתוך כל הפריטים בחשבוניות, "${topDish.name}"${sampleM ? ` (${sampleM})` : ''} חוזרת אצלך שוב ושוב יותר מכל דבר אחר.`
            : `Out of every item across your invoices, "${topDish.name}"${sampleM ? ` (${sampleM})` : ''} keeps winning your vote again and again.`,
          metricLabel: isHe ? 'כמות הזמנות' : 'Times Ordered',
          metricVal: `${topDish.count}×`,
          drilldown: { type: 'search', value: topDish.name, label: isHe ? `סנן לפי "${topDish.name}"` : `Filter "${topDish.name}"` }
        });
      }

      // 16. Small-Order Fee Trap (Hidden fees + delivery + tips overhead)
      const netDelivTotal = Math.max(0, (stats.totalDelivBase || 0) - (stats.totalDelivDisc || 0));
      const overheadTotal = netDelivTotal + (stats.totalServiceFee || 0) + (stats.totalTip || 0);
      const overheadPct = stats.actualOrdersNet > 0 ? ((overheadTotal / stats.actualOrdersNet) * 100) : 0;
      const smallOrders = baskets.filter(v => v < 80).length;
      const smallOrdersPct = baskets.length > 0 ? ((smallOrders / baskets.length) * 100) : 0;
      if (overheadTotal >= 80 && (overheadPct >= 6 || smallOrdersPct >= 25)) {
        pushSig({
          id: 'small_order_fee_trap',
          domain: 'efficiency',
          icon: '💸',
          accent: '#F59E0B',
          tag: isHe ? 'שחיקת עמלות ומשלוחים' : 'Fee & Small-Basket Drag',
          surpriseScore: Math.min(93, 60 + overheadPct * 2 + smallOrdersPct * 0.35),
          title: isHe
            ? `${fmtPlainILS(overheadTotal)} הלכו על משלוחים, עמלות וטיפים (${overheadPct.toFixed(1)}% מההוצאה)`
            : `${fmtPlainILS(overheadTotal)} Went to Fees, Delivery & Tips (${overheadPct.toFixed(1)}% Overhead)`,
          body: isHe
            ? `מתוך ${baskets.length} הזמנות, ${smallOrders} (${smallOrdersPct.toFixed(0)}%) היו סלים קטנים מתחת ל-₪80 — שם עמלת התפעול (${fmtPlainILS(stats.totalServiceFee)}) שוחקת אחוז גבוה מהקנייה. איחוד של כל 2 הזמנות קטנות חוסך משמעותית.`
            : `Out of ${baskets.length} orders, ${smallOrders} (${smallOrdersPct.toFixed(0)}%) were small baskets under ₪80 where service fees (${fmtPlainILS(stats.totalServiceFee)}) take a disproportionate bite. Bundling small orders cuts overhead fast.`,
          metricLabel: isHe ? 'סה"כ עמלות + משלוח + טיפ' : 'Total Fees & Tips',
          metricVal: fmtPlainILS(overheadTotal),
          drilldown: { type: 'group', value: 'actual_order', label: isHe ? 'צפה בכל ההזמנות בפועל' : 'Inspect Actual Orders' }
        });
      }

      // 17. Refund / Credit Note Friction by Merchant
      const refundMap = {};
      txns.filter(t => t.isCredit && t.total > 0).forEach(t => {
        const m = t.merchant || 'Unknown';
        if (!refundMap[m]) refundMap[m] = { merchant: m, count: 0, sum: 0 };
        refundMap[m].count++;
        refundMap[m].sum += t.total;
      });
      const topRefund = Object.values(refundMap).sort((a, b) => b.sum - a.sum)[0];
      if (topRefund && (topRefund.sum >= 40 || stats.creditsDocs >= 2)) {
        const mDisp = translateMerchant(topRefund.merchant);
        pushSig({
          id: 'refund_friction',
          domain: 'efficiency',
          icon: '🛡️',
          accent: '#EF4444',
          tag: isHe ? 'חיכוך זיכויים והחזרים' : 'Refund & Credit Friction',
          surpriseScore: Math.min(89, 62 + Math.min(25, stats.creditsDocs * 6 + topRefund.sum / 25)),
          title: isHe
            ? `קיבלת ${stats.creditsDocs} זיכויים בסך ${fmtPlainILS(stats.creditsOnOrders)} — השיא ב-"${mDisp}"`
            : `${stats.creditsDocs} Refunds Totaling ${fmtPlainILS(stats.creditsOnOrders)} — Most at "${mDisp}"`,
          body: isHe
            ? `בית העסק עם הכי הרבה זיכויים אצלך הוא "${mDisp}" (${topRefund.count} זיכויים בסך ${fmtPlainILS(topRefund.sum)}). המערכת כבר קיזזה את כל הזיכויים מההוצאה נטו שלך.`
            : `"${mDisp}" accounted for your highest refund amount (${topRefund.count} credits totaling ${fmtPlainILS(topRefund.sum)}). All credits are automatically deducted from your net spend.`,
          metricLabel: isHe ? 'סה"כ זיכויים שהוחזרו' : 'Total Refunded',
          metricVal: fmtPlainILS(stats.creditsOnOrders),
          drilldown: { type: 'group', value: 'credit_or_cancel', label: isHe ? 'צפה בכל הזיכויים והביטולים' : 'View All Refunds & Cancellations' }
        });
      }

      // 18. Subscription ROI & Break-Even (Conditional: only if Wolt+ / recurring savings exist)
      if (stats.totalWoltPlusSaved > 0 || stats.woltPlusGross > 0) {
        const netRoi = Number((stats.totalWoltPlusSaved - stats.woltPlusGross).toFixed(2));
        const avgSave = stats.woltPlusFreeDeliveryOrdersCount > 0 ? (stats.totalWoltPlusSaved / stats.woltPlusFreeDeliveryOrdersCount) : 0;
        const avgSub = stats.woltPlusPaidDocs > 0 ? (stats.woltPlusGross / stats.woltPlusPaidDocs) : 39;
        const breakEven = avgSave > 0 ? Math.ceil(avgSub / avgSave) : null;
        const profit = netRoi >= 0;
        pushSig({
          id: 'subscription_roi',
          domain: 'efficiency',
          icon: profit ? '⚡' : '⚠️',
          accent: profit ? '#10B981' : '#EF4444',
          tag: isHe ? 'כדאיות מינוי (ROI)' : 'Subscription Net ROI',
          surpriseScore: profit ? Math.min(88, 62 + Math.min(25, netRoi / 15)) : 91,
          title: isHe
            ? (profit ? `מינוי Wolt+ החזיר את עצמו ברווח נקי של ${fmtPlainILS(netRoi, true)}` : `מינוי Wolt+ בהפסד נקי של ${fmtPlainILS(netRoi)} — כדאי לשקול הקפאה`)
            : (profit ? `Wolt+ Delivered a Net Profit of ${fmtPlainILS(netRoi, true)}` : `Wolt+ Is Losing ${fmtPlainILS(netRoi)} Net — Consider Pausing`),
          body: isHe
            ? `חסכת ${fmtPlainILS(stats.totalWoltPlusSaved)} ב-${stats.woltPlusFreeDeliveryOrdersCount} משלוחי חינם מול עלות מינוי מצטברת של ${fmtPlainILS(stats.woltPlusGross)}.${breakEven ? ` נקודת האיזון שלך היא ${breakEven} הזמנות בחודש.` : ''}`
            : `You saved ${fmtPlainILS(stats.totalWoltPlusSaved)} across ${stats.woltPlusFreeDeliveryOrdersCount} free deliveries vs. ${fmtPlainILS(stats.woltPlusGross)} in subscription fees.${breakEven ? ` Your break-even point is ${breakEven} orders/month.` : ''}`,
          metricLabel: isHe ? 'רווח / הפסד נטו' : 'Net Subscription ROI',
          metricVal: fmtPlainILS(netRoi, true),
          drilldown: { type: 'group', value: 'wolt_plus_sub', label: isHe ? 'צפה בחיובי המינוי' : 'View Subscription Bills' }
        });
      }

      // 19. Employer Meal Benefits Leverage (Conditional)
      const totalBenefits = (stats.employerBenefitTotalInOrders || 0) + (stats.giftCardFromBenefits || 0);
      if (totalBenefits > 0 && stats.totalConsumptionNet > 0) {
        const benPct = Math.min(100, (totalBenefits / (stats.totalConsumptionNet + stats.giftCardNet)) * 100);
        const methods = (stats.employerBenefitMethods || []).join(', ');
        pushSig({
          id: 'employer_benefits_leverage',
          domain: 'efficiency',
          icon: '🏢',
          accent: '#14B8A6',
          tag: isHe ? 'מינוף תקציב מעסיק' : 'Employer Benefit Leverage',
          surpriseScore: Math.min(87, 60 + benPct * 0.5),
          title: isHe
            ? `המעסיק מימן לך ${fmtPlainILS(totalBenefits)} מההזמנות (${methods})`
            : `Employer Benefits Funded ${fmtPlainILS(totalBenefits)} (${methods})`,
          body: isHe
            ? `${fmtPlainILS(stats.employerBenefitTotalInOrders)} שולמו ישירות בהזמנות${stats.giftCardFromBenefits > 0 ? ` ועוד ${fmtPlainILS(stats.giftCardFromBenefits)} נטענו ל-Gift Card` : ''}. הפרדת המימון הזה מראה כמה באמת יצא מכיסך הפרטי.`
            : `${fmtPlainILS(stats.employerBenefitTotalInOrders)} applied directly to orders${stats.giftCardFromBenefits > 0 ? ` plus ${fmtPlainILS(stats.giftCardFromBenefits)} loaded to Gift Cards` : ''}, sharply reducing your true out-of-pocket cost.`,
          metricLabel: isHe ? 'סה"כ מתקציב מעסיק' : 'Employer Funded',
          metricVal: fmtPlainILS(totalBenefits),
          drilldown: { type: 'search', value: (stats.employerBenefitMethods && stats.employerBenefitMethods[0]) || 'Benefits', label: isHe ? 'סנן עסקאות תקציב מעסיק' : 'View Benefit Transactions' }
        });
      }

      // Sort all fired signals descending by surpriseScore
      signals.sort((a, b) => b.surpriseScore - a.surpriseScore);

      // ==================== 3. DYNAMIC CONSUMER PERSONA SYNTHESIZER ====================
      const traits = [];
      let pEmoji = '🧭';
      let pTitleHe = 'הצרכן המאוזן';
      let pTitleEn = 'The Balanced Consumer';

      if (cities.length >= 4 && loyaltyProfile === 'explorer') {
        pEmoji = '🗺️';
        pTitleHe = 'החוקר הבין-עירוני';
        pTitleEn = 'The Inter-City Explorer';
      } else if (loyaltyProfile === 'loyalist' && dominantChrono === 'lunch') {
        pEmoji = '🎯';
        pTitleHe = 'נאמן הצהריים הממוקד';
        pTitleEn = 'The Focused Lunch Loyalist';
      } else if (dominantChrono === 'night') {
        pEmoji = '🦉';
        pTitleHe = 'צרכן הלילה הספונטני';
        pTitleEn = 'The Late-Night Spontaneous';
      } else if (loyaltyProfile === 'explorer') {
        pEmoji = '🧭';
        pTitleHe = 'צייד הטעמים והמגוון';
        pTitleEn = 'The Variety Hunter';
      } else if (loyaltyProfile === 'loyalist') {
        pEmoji = '🏆';
        pTitleHe = 'נאמן המותגים הקבועים';
        pTitleEn = 'The Brand Loyalist';
      } else if (paydayLeader && paydayLeader.key === 'end') {
        pEmoji = '📆';
        pTitleHe = 'מאיץ סוף-החודש';
        pTitleEn = 'The End-of-Month Sprinter';
      } else if (cities.length >= 4) {
        pEmoji = '🚆';
        pTitleHe = 'הצרכן הנייד';
        pTitleEn = 'The Mobile Consumer';
      }

      if (cities.length >= 4) traits.push(isHe ? `ניידות ב-${cities.length} ערים` : `${cities.length}-City Mobility`);
      if (loyaltyProfile === 'explorer') traits.push(isHe ? `גיוון גבוה (${merchEntries.length} עסקים)` : `High Variety (${merchEntries.length} spots)`);
      else if (loyaltyProfile === 'loyalist') traits.push(isHe ? `ריכוזיות 80/20 (${top3Pct}%)` : `80/20 Loyal (${top3Pct}%)`);
      if (paydayLeader) traits.push(isHe ? `שיא ב${paydayLeader.he}` : `Peak: ${paydayLeader.en}`);
      if (topHike) traits.push(isHe ? `חשוף להתייקרות (+${topHike.pct}%)` : `Price Inflation (+${topHike.pct}%)`);
      if (stats.totalWoltPlusSaved > stats.woltPlusGross && stats.totalWoltPlusSaved > 0) traits.push(isHe ? 'מנצח Wolt+ ברווח' : 'Wolt+ Net Winner');
      if (multiDays.length >= 2) traits.push(isHe ? `${multiDays.length} ימי הזמנה כפולה` : `${multiDays.length} Multi-Order Days`);

      const topSigTitle = signals[0] ? signals[0].title : '';
      const persona = {
        emoji: pEmoji,
        title: isHe ? pTitleHe : pTitleEn,
        subtitle: isHe
          ? `מבוסס על ${signals.length} דפוסים מובהקים שזוהו מתוך ${stats.totalDocs} מסמכים`
          : `Synthesized from ${signals.length} statistically significant patterns across ${stats.totalDocs} docs`,
        narrative: isHe
          ? `ההוצאה שלך משתרעת על פני ${merchEntries.length} בתי עסק עם סל חציוני של ${fmtPlainILS(medianBasket)}${cities.length > 1 ? ` ב-${cities.length} ערים` : ''}. הממצא הבולט ביותר אצלך כרגע: ${topSigTitle}.`
          : `Your activity spans ${merchEntries.length} businesses with a ${fmtPlainILS(medianBasket)} median basket${cities.length > 1 ? ` across ${cities.length} cities` : ''}. Your standout signal right now: ${topSigTitle}.`,
        traits: traits.slice(0, 4)
      };

      // ==================== 4. QUANTIFIED COACH ACTION PLAN ====================
      const actionPlan = [];
      if (smallOrders >= 3 && stats.totalServiceFee > 0) {
        const estSave = Math.round((stats.totalServiceFee * 0.35) + (multiDays.length * 6));
        actionPlan.push({
          icon: '🧺',
          title: isHe ? 'איחוד הזמנות קטנות וימי הזמנה כפולה' : 'Bundle Small Baskets & Double-Order Days',
          desc: isHe
            ? `זוהו אצלך ${smallOrders} הזמנות מתחת ל-₪80${multiDays.length ? ` ו-${multiDays.length} ימים עם 2+ הזמנות באותו יום` : ''}. איחוד מראש של פריטים לסל אחד יחתוך משמעותית את עמלות התפעול.`
            : `You had ${smallOrders} orders under ₪80${multiDays.length ? ` and ${multiDays.length} multi-order days` : ''}. Combining items upfront directly slashes duplicate service fees.`,
          impact: isHe ? `חיסכון משוער ~${fmtPlainILS(estSave)}` : `Est. saving ~${fmtPlainILS(estSave)}`
        });
      }
      if (paydayLeader) {
        const capTarget = Math.round((paydayLeader.spend / Math.max(1, monthKeys.length)) * 0.8);
        actionPlan.push({
          icon: '🎯',
          title: isHe ? `הגדרת "מעצור תקציב" ב${paydayLeader.he}` : `Set a Spending Guardrail for ${paydayLeader.en}`,
          desc: isHe
            ? `רוב ההוצאה שלך מתנקזת דווקא ל${paydayLeader.he}. שימוש בתקציב "אוכל בלבד" במסך הבית ומעקב סביב הימים האלו ימנעו חריגה בסוף החודש.`
            : `Your spending concentrates heavily in ${paydayLeader.en}. Enable the "Food Only" budget tracker on Overview to keep this peak window in check.`,
          impact: isHe ? `יעד מומלץ: ~${fmtPlainILS(capTarget)} לתקופה` : `Target guardrail: ~${fmtPlainILS(capTarget)}`
        });
      }
      if (topHike) {
        actionPlan.push({
          icon: '🔍',
          title: isHe ? `בדיקת חלופות למנות שהתייקרו (+${topHike.pct}%)` : `Review Alternatives for Inflated Repeat Items (+${topHike.pct}%)`,
          desc: isHe
            ? `"${topHike.dish}" עלתה ב-${fmtPlainILS(topHike.diff)} ליחידה לאורך התקופה. בדוק בלשונית הגרפים את מדד התייקרות המנות כדי לזהות עסקים שהעלו מחירים בשקט.`
            : `"${topHike.dish}" climbed ${fmtPlainILS(topHike.diff)} per unit over time. Check the Dish Price Inflation card in Charts to spot quiet menu hikes.`,
          impact: isHe ? `עד ${fmtPlainILS(topHike.diff * topHike.samples)} בהזמנות חוזרות` : `Up to ${fmtPlainILS(topHike.diff * topHike.samples)} on repeats`
        });
      }
      if (stats.totalWoltPlusSaved > 0 || stats.woltPlusGross > 0) {
        const netRoi = stats.totalWoltPlusSaved - stats.woltPlusGross;
        actionPlan.push({
          icon: '⚡',
          title: isHe ? (netRoi >= 0 ? 'המשך למנף את מינוי Wolt+' : 'שקול להקפיא את מינוי Wolt+') : (netRoi >= 0 ? 'Keep Leveraging Wolt+' : 'Consider Pausing Wolt+'),
          desc: isHe
            ? (netRoi >= 0 ? `המינוי שלך ברווח נקי של ${fmtPlainILS(netRoi, true)} — המשך להעדיף עסקים הכלולים במינוי.` : `המינוי עלה ${fmtPlainILS(stats.woltPlusGross)} וחסך רק ${fmtPlainILS(stats.totalWoltPlusSaved)} — הקפאה תחסוך לך את ההפרש.`)
            : (netRoi >= 0 ? `Your membership is ${fmtPlainILS(netRoi, true)} net positive — keep prioritizing eligible venues.` : `Membership cost ${fmtPlainILS(stats.woltPlusGross)} vs. ${fmtPlainILS(stats.totalWoltPlusSaved)} saved — pausing saves the difference.`),
          impact: isHe ? `השפעה: ${fmtPlainILS(netRoi, true)}` : `Impact: ${fmtPlainILS(netRoi, true)}`
        });
      }

      return {
        persona,
        allSignals: signals,
        actionPlan: actionPlan.slice(0, 3),
        metrics: {
          citiesCount: cities.length,
          uniqueMerchants: merchEntries.length,
          top3Pct,
          multiOrderDaysCount: multiDays.length,
          longestDryDays: longestDry.days,
          payday
        }
      };
    }

    // ==================== 3. INSIGHTS INTERACTIVITY HELPERS ====================
    function setInsightsFocus(focus) {
      appState.insightsFocus = focus || 'all';
      appState.insightsShowAll = false;
      renderInsights(computeFullAnalytics());
    }

    function toggleShowMoreInsights() {
      appState.insightsShowAll = !appState.insightsShowAll;
      renderInsights(computeFullAnalytics());
    }

    function dismissInsight(insightId) {
      if (!insightId) return;
      if (!Array.isArray(appState.dismissedInsightIds)) appState.dismissedInsightIds = [];
      if (!appState.dismissedInsightIds.includes(insightId)) {
        appState.dismissedInsightIds.push(insightId);
      }
      persistStateToLocal();
      renderInsights(computeFullAnalytics());
      showToast(
        appState.lang === 'he' ? 'התובנה הוסתרה — התגלית הבאה קודמה למעלה' : 'Insight dismissed — promoted next discovery',
        '👍'
      );
    }

    function restoreDismissedInsights() {
      appState.dismissedInsightIds = [];
      persistStateToLocal();
      renderInsights(computeFullAnalytics());
      showToast(
        appState.lang === 'he' ? 'כל התובנות שדולגו שוחזרו!' : 'All dismissed insights restored!',
        '↩️'
      );
    }

    function executeInsightDrilldown(type, value) {
      const val = String(value || '').trim();
      if (!type || type === 'none' || !val) return;
      if (type === 'merchant') {
        if (typeof openMerchantModal === 'function') openMerchantModal(val);
        else filterInvoicesByMerchant(val);
        return;
      }
      if (type === 'category') {
        filterInvoicesByCategory(val);
        return;
      }
      if (type === 'month' && /^\d{4}-\d{2}$/.test(val)) {
        filterByMonthKey(val);
        switchTab('invoices');
        return;
      }
      if (type === 'group') {
        switchTab('invoices');
        const grpSel = document.getElementById('inv-group-filter');
        const catSel = document.getElementById('inv-cat-filter');
        const searchIn = document.getElementById('inv-search-input');
        if (catSel) catSel.value = 'ALL';
        if (searchIn) searchIn.value = '';
        if (grpSel) grpSel.value = val;
        if (typeof renderInvoicesList === 'function') renderInvoicesList();
        return;
      }
      filterInvoicesBySearch(val);
    }
