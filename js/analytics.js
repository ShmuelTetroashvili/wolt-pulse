// WoltPulse v9.0 — Reconciliation, Friend Auto-Filter & Analytics Aggregation Engine

    // ==================== REQUIREMENT 6: ACCURATE WOLT+ FREE DELIVERY SAVINGS CALCULATION ====================
    function computeWoltPlusFreeDeliverySavingForRecord(r) {
      const isWoltPlusOrder = String(r.order_type || '').toLowerCase().includes('wolt+') || Boolean(r._mentions_wolt_plus);
      const baseDeliv = Math.abs(Number(r.deliv_fee_base || 0));
      const discDeliv = Math.abs(Number(r.deliv_fee_discount || 0));
      const explicitSave = Math.abs(Number(r.wolt_plus_saving || 0));

      if (isWoltPlusOrder) {
        if (discDeliv > 0) return discDeliv;
        if (baseDeliv > 0 && explicitSave > 0) return Math.max(baseDeliv, explicitSave);
        if (explicitSave > 0) return explicitSave;
      }
      return explicitSave;
    }

    function normalizePersonKey(name) {
      return String(name || '')
        .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
        .replace(/["'׳״.,\-_]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
    }

    function isCorporateOrGenericPersonName(name) {
      const k = normalizePersonKey(name);
      if (!k || k.length < 2) return true;
      return /^(?:wolt\s+enterprises|wolt\s+operations|wolt\s+israel|לקוח\s+wolt|wolt\s+customer|לקוח\s+בדיקת|לקוח\s+לדוגמה|customer|guest)/.test(k)
        || /\bltd\b|\binc\b|בע"?מ/.test(k);
    }

    function resolveRecordPersonName(r) {
      if (r.user_name && !isCorporateOrGenericPersonName(r.user_name)) return String(r.user_name).trim();
      if (r.cust_name && !isCorporateOrGenericPersonName(r.cust_name)) return String(r.cust_name).trim();
      return '';
    }

    function reconcileAndEnrichDataset(recordsList) {
      const byOrderId = {};
      const personCounts = new Map();
      const personDisplay = new Map();
      let totalNamed = 0;

      recordsList.forEach(r => {
        r.norm_place = normalizePlaceName(r.place || r.norm_place);
        r.person_name = resolveRecordPersonName(r);
        if (r.person_name) {
          const pk = normalizePersonKey(r.person_name);
          personCounts.set(pk, (personCounts.get(pk) || 0) + 1);
          if (!personDisplay.has(pk)) personDisplay.set(pk, r.person_name);
          totalNamed++;
        }
        if (r.order_id) {
          if (!byOrderId[r.order_id]) byOrderId[r.order_id] = [];
          byOrderId[r.order_id].push(r);
        }
      });

      // Automatically detect primary account owner when a clear majority exists (>=3 docs and >=50% of named docs)
      let topOwnerKey = '';
      let topOwnerCount = 0;
      personCounts.forEach((cnt, pk) => {
        if (cnt > topOwnerCount) {
          topOwnerCount = cnt;
          topOwnerKey = pk;
        }
      });
      if (topOwnerCount >= 3 && totalNamed > 0 && (topOwnerCount / totalNamed) >= 0.5) {
        appState.primaryOwnerName = personDisplay.get(topOwnerKey) || '';
      } else {
        appState.primaryOwnerName = '';
        topOwnerKey = '';
      }

      const dupDocNums = new Set();
      Object.values(byOrderId).forEach(group => {
        if (group.length > 1) {
          const confs = group.filter(x => x.doc_type === 'אישור הזמנה');
          const invs = group.filter(x => x.doc_type === 'חשבונית מס / קבלה');
          if (confs.length > 0 && invs.length > 0) {
            const conf = confs[0];
            const benefitAmt = (conf.payments || []).reduce((acc, p) => {
              const mStr = String(p[0] || '');
              return acc + ((mStr.includes('Wolt Benefits') || mStr.includes('Cibus') || mStr.includes('סיבוס') || mStr.includes('10bis') || mStr.includes('תן ביס')) ? Number(p[1] || 0) : 0);
            }, 0);
            invs.forEach(inv => {
              if ((benefitAmt > 0 && Math.abs((inv.total + benefitAmt) - conf.total) < 0.1) || inv._has_huzman_me) {
                if (inv.doc_num) dupDocNums.add(String(inv.doc_num));
                inv._is_auto_dup = true;
              }
            });
          }
        }
      });

      const woltPlusSavingClaimedOrders = new Set();
      recordsList.forEach((r, idx) => {
        r.doc_idx = idx + 1;
        const pk = r.person_name ? normalizePersonKey(r.person_name) : '';
        r.is_friend_expense = Boolean(topOwnerKey && pk && pk !== topOwnerKey);

        if (dupDocNums.has(String(r.doc_num)) || r._is_auto_dup || r.acct_group === 'duplicate_partial_invoice') {
          r.acct_group = 'duplicate_partial_invoice';
        } else if (r.doc_type === 'הודעת זיכוי' || r.doc_type === 'ביטול הזמנה') {
          r.acct_group = 'credit_or_cancel';
        } else if (r.place === 'Wolt Gift Card' || (r.norm_place && r.norm_place.includes('Wolt Gift Card'))) {
          r.acct_group = 'gift_card_purchase';
        } else if (r.doc_type === 'אישור הזמנה (מינוי Wolt+)' || (r.place && r.place.includes('Wolt+'))) {
          r.acct_group = 'wolt_plus_sub';
        } else {
          r.acct_group = 'actual_order';
        }

        r.cityObj = verifyAndExtractOfficialCity(r);
        let wpSave = computeWoltPlusFreeDeliverySavingForRecord(r);
        // Prevent double-counting Wolt+ delivery savings when an order also has a separate tip receipt with the same order_id
        if (wpSave > 0 && r.order_id && r.acct_group === 'actual_order' && !r.is_friend_expense) {
          const isPureTipDoc = Number(r.tip || 0) > 0 && Math.abs(Number(r.total || 0) - Number(r.tip || 0)) < 0.05;
          if (isPureTipDoc || woltPlusSavingClaimedOrders.has(r.order_id)) {
            wpSave = 0;
          } else {
            woltPlusSavingClaimedOrders.add(r.order_id);
          }
        }
        r.computed_wolt_plus_saving = wpSave;

        r.isoDate = '';
        r.ym = '';
        r.jsDay = null;
        r.date_missing = true;
        if (r.date && String(r.date).includes('.')) {
          const parts = String(r.date).split('.');
          if (parts.length === 3) {
            const d = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10);
            const y = parseInt(parts[2], 10);
            if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 2000 && y <= 2100) {
              r.isoDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
              r.ym = `${y}-${String(m).padStart(2, '0')}`;
              r.jsDay = new Date(y, m - 1, d).getDay();
              r.date_missing = false;
            }
          }
        } else if (r.date && /^\d{4}-\d{2}-\d{2}$/.test(String(r.date))) {
          const [y, m, d] = String(r.date).split('-').map(n => parseInt(n, 10));
          if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 2000 && y <= 2100) {
            r.isoDate = String(r.date);
            r.date = `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
            r.ym = `${y}-${String(m).padStart(2, '0')}`;
            r.jsDay = new Date(y, m - 1, d).getDay();
            r.date_missing = false;
          }
        }
        r.hour = (r.time && String(r.time).includes(':')) ? parseInt(String(r.time).split(':')[0], 10) : null;
      });

      rebuildDynamicCategoriesForDataset(recordsList);
      return recordsList;
    }


    // ==================== GLOBAL DATE RANGE FILTER ====================
    function isRecordExcludedFromPersonal(r) {
      return Boolean(r && (r.is_friend_expense || r.manual_exclude));
    }

    function getDateFilteredRecords() {
      const all = appState.records;
      if (!all.length) return [];
      const scoped = appState.excludeFriendsExpenses
        ? all.filter(r => !isRecordExcludedFromPersonal(r))
        : all;
      const from = appState.dateFrom || '';
      const to = appState.dateTo || '';
      if (!from && !to) return scoped;
      return scoped.filter(r => {
        if (!r.isoDate) return false;
        if (from && r.isoDate < from) return false;
        if (to && r.isoDate > to) return false;
        return true;
      });
    }

    function filterByMonthKey(ym) {
      if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return;
      const [y, m] = ym.split('-').map(n => parseInt(n, 10));
      const lastDay = new Date(y, m, 0).getDate();
      appState.dateFrom = `${ym}-01`;
      appState.dateTo = `${ym}-${String(lastDay).padStart(2, '0')}`;
      appState.dateRangePreset = 'custom';
      if (typeof renderAll === 'function' && document.getElementById('view-overview')) renderAll();
      if (typeof showToast === 'function') {
        showToast(
          appState.lang === 'he' ? `מסונן לחודש ${String(m).padStart(2, '0')}/${y}` : `Filtered to ${String(m).padStart(2, '0')}/${y}`,
          '📅'
        );
      }
    }

    function toggleFriendsExpensesFilter() {
      appState.excludeFriendsExpenses = !appState.excludeFriendsExpenses;
      persistStateToLocal();
      renderAll();
      showToast(
        appState.excludeFriendsExpenses
          ? (appState.lang === 'he' ? 'מוצגות הוצאות שלך בלבד (הוצאות חברים בהזמנות קבוצתיות סוננו)' : 'Showing your expenses only (group-order friends filtered out)')
          : (appState.lang === 'he' ? 'מוצגות כל החשבוניות כולל משתתפים בהזמנות קבוצתיות' : 'Showing all invoices including group-order participants'),
        '👥'
      );
    }

    function setDateRangePreset(preset) {
      appState.dateRangePreset = preset;
      const dated = appState.records.map(r => r.isoDate).filter(Boolean).sort();
      const maxIso = dated.length ? dated[dated.length - 1] : new Date().toISOString().slice(0, 10);
      const maxDt = new Date(maxIso + 'T12:00:00');

      if (preset === 'all') {
        appState.dateFrom = '';
        appState.dateTo = '';
      } else {
        const d = new Date(maxDt.getTime());
        if (preset === '30d') d.setDate(d.getDate() - 30);
        else if (preset === '90d') d.setDate(d.getDate() - 90);
        else if (preset === '1y') d.setFullYear(d.getFullYear() - 1);
        appState.dateFrom = d.toISOString().slice(0, 10);
        appState.dateTo = maxIso;
      }
      renderAll();
    }

    function onCustomDateRangeChanged() {
      const fromEl = document.getElementById('global-date-from');
      const toEl = document.getElementById('global-date-to');
      appState.dateFrom = fromEl ? fromEl.value : '';
      appState.dateTo = toEl ? toEl.value : '';
      appState.dateRangePreset = (appState.dateFrom || appState.dateTo) ? 'custom' : 'all';
      renderAll();
    }

    function renderDateFilterBar() {
      const bar = document.getElementById('global-date-filter-bar');
      if (!bar) return;
      const hasAny = appState.records.length > 0;
      bar.classList.toggle('hidden', !hasAny);
      if (!hasAny) return;

      const isHe = appState.lang === 'he';
      const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setTxt('lbl-date-filter-title', isHe ? '📅 סינון תקופה:' : '📅 Date Range:');
      setTxt('btn-range-all', isHe ? 'הכל' : 'All');
      setTxt('btn-range-30d', isHe ? '30 יום' : '30 Days');
      setTxt('btn-range-90d', isHe ? '3 חודשים' : '90 Days');
      setTxt('btn-range-1y', isHe ? 'שנה' : '1 Year');
      setTxt('lbl-date-from', isHe ? 'מתאריך:' : 'From:');
      setTxt('lbl-date-to', isHe ? 'עד תאריך:' : 'To:');

      ['all', '30d', '90d', '1y'].forEach(p => {
        const btn = document.getElementById(`btn-range-${p}`);
        if (!btn) return;
        btn.className = appState.dateRangePreset === p
          ? 'px-2.5 py-1 rounded-lg text-[11px] font-bold transition wolt-pill-active'
          : 'px-2.5 py-1 rounded-lg text-[11px] font-bold transition bg-slate-100 text-slate-700 hover:bg-slate-200';
      });

      const fromEl = document.getElementById('global-date-from');
      const toEl = document.getElementById('global-date-to');
      if (fromEl && fromEl.value !== appState.dateFrom) fromEl.value = appState.dateFrom;
      if (toEl && toEl.value !== appState.dateTo) toEl.value = appState.dateTo;

      const filtered = getDateFilteredRecords();
      const friendsDocs = appState.records.filter(isRecordExcludedFromPersonal);
      const friendsCount = friendsDocs.length;
      const friendsSum = friendsDocs.reduce((acc, r) => acc + Number(r.total || 0), 0);
      const friendsBtn = document.getElementById('btn-toggle-friends-filter');
      if (friendsBtn) {
        if (friendsCount > 0) {
          friendsBtn.classList.remove('hidden');
          if (appState.excludeFriendsExpenses) {
            friendsBtn.className = 'px-2.5 py-1 rounded-xl text-[11px] font-extrabold border border-sky-300 bg-sky-50 text-[#0077AC] hover:bg-sky-100 transition flex items-center gap-1.5';
            friendsBtn.textContent = isHe
              ? `👤 הוצאות שלי בלבד (${friendsCount} של חברים סוננו • ₪${friendsSum.toFixed(0)})`
              : `👤 My Expenses Only (${friendsCount} friend docs hidden • ₪${friendsSum.toFixed(0)})`;
          } else {
            friendsBtn.className = 'px-2.5 py-1 rounded-xl text-[11px] font-extrabold border border-purple-300 bg-purple-50 text-purple-700 hover:bg-purple-100 transition flex items-center gap-1.5';
            friendsBtn.textContent = isHe
              ? `👥 כולל הוצאות חברים (${friendsCount} הזמנות קבוצתיות)`
              : `👥 Including Friends (${friendsCount} group-order docs)`;
          }
        } else {
          friendsBtn.classList.add('hidden');
        }
      }

      const statusEl = document.getElementById('date-filter-status');
      if (statusEl) {
        const activeBaseCount = appState.excludeFriendsExpenses ? (appState.records.length - friendsCount) : appState.records.length;
        statusEl.textContent = (appState.dateFrom || appState.dateTo)
          ? (isHe ? `מציג ${filtered.length} מתוך ${activeBaseCount} מסמכים בתקופה` : `Showing ${filtered.length} of ${activeBaseCount} docs in range`)
          : (isHe ? `כל התקופה (${filtered.length} מסמכים)` : `Full History (${filtered.length} docs)`);
      }
      renderActiveFilterChips();
    }

    function renderActiveFilterChips() {
      const bar = document.getElementById('active-filter-chips-bar');
      if (!bar) return;
      const isHe = appState.lang === 'he';
      const chips = [];

      if (appState.dateFrom || appState.dateTo) {
        const lbl = isHe
          ? `📅 ${appState.dateFrom || '...'} ← ${appState.dateTo || '...'}`
          : `📅 ${appState.dateFrom || '...'} → ${appState.dateTo || '...'}`;
        chips.push(`<button type="button" onclick="setDateRangePreset('all')" class="px-2.5 py-0.5 rounded-full bg-sky-100 text-[#0077AC] border border-sky-200 text-[11px] font-bold hover:bg-sky-200 transition">${escapeHtml(lbl)} ✕</button>`);
      }

      const grpVal = document.getElementById('inv-group-filter')?.value || 'ALL';
      if (grpVal !== 'ALL') {
        const grpLabel = document.getElementById('inv-group-filter')?.selectedOptions?.[0]?.textContent || grpVal;
        chips.push(`<button type="button" onclick="clearSingleInvoiceFilter('group')" class="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-bold hover:bg-indigo-200 transition">📂 ${escapeHtml(grpLabel)} ✕</button>`);
      }

      const catVal = document.getElementById('inv-cat-filter')?.value || 'ALL';
      if (catVal !== 'ALL') {
        chips.push(`<button type="button" onclick="clearSingleInvoiceFilter('cat')" class="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold hover:bg-amber-200 transition">🏷️ ${escapeHtml(translateCategory(catVal))} ✕</button>`);
      }

      if (appState.activeTagFilter) {
        chips.push(`<button type="button" onclick="setQuickTagFilter('')" class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold hover:bg-emerald-200 transition">🔖 ${escapeHtml(appState.activeTagFilter)} ✕</button>`);
      }

      const qVal = (document.getElementById('inv-search-input')?.value || '').trim();
      if (qVal) {
        chips.push(`<button type="button" onclick="clearInvoiceSearch()" class="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-800 border border-slate-300 text-[11px] font-bold hover:bg-slate-300 transition">🔍 "${escapeHtml(qVal)}" ✕</button>`);
      }

      if (chips.length === 0) {
        bar.classList.add('hidden');
        bar.innerHTML = '';
        return;
      }

      bar.classList.remove('hidden');
      bar.innerHTML = `
        <span class="text-[11px] font-extrabold text-slate-500">${isHe ? 'סינונים פעילים:' : 'Active Filters:'}</span>
        ${chips.join('')}
        <button type="button" onclick="resetAllActiveFilters()" class="px-2.5 py-0.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-extrabold transition">${isHe ? 'איפוס הכל' : 'Reset All'}</button>
      `;
    }

    function clearSingleInvoiceFilter(kind) {
      if (kind === 'group') {
        const el = document.getElementById('inv-group-filter');
        if (el) el.value = 'ALL';
      } else if (kind === 'cat') {
        const el = document.getElementById('inv-cat-filter');
        if (el) el.value = 'ALL';
      }
      if (typeof renderInvoicesList === 'function') renderInvoicesList();
      renderActiveFilterChips();
    }

    function resetAllActiveFilters() {
      appState.dateFrom = '';
      appState.dateTo = '';
      appState.dateRangePreset = 'all';
      appState.activeTagFilter = '';
      const grpSel = document.getElementById('inv-group-filter');
      const catSel = document.getElementById('inv-cat-filter');
      const searchIn = document.getElementById('inv-search-input');
      const sortSel = document.getElementById('inv-sort-select');
      if (grpSel) grpSel.value = 'ALL';
      if (catSel) catSel.value = 'ALL';
      if (searchIn) searchIn.value = '';
      if (sortSel) sortSel.value = 'date_desc';
      if (typeof updateSearchClearBtn === 'function') updateSearchClearBtn();
      if (typeof renderAll === 'function') renderAll();
    }

    function toggleBudgetFoodOnlyMode() {
      appState.budgetFoodOnly = !appState.budgetFoodOnly;
      persistStateToLocal();
      renderOverview(computeFullAnalytics());
      showToast(
        appState.budgetFoodOnly
          ? (appState.lang === 'he' ? 'התקציב מחושב על אוכל ומסעדות בלבד' : 'Budget scoped to Food & Dining only')
          : (appState.lang === 'he' ? 'התקציב מחושב על כל ההוצאות' : 'Budget scoped to All Spending'),
        '🎯'
      );
    }

    function onMonthlyBudgetChanged() {
      const inp = document.getElementById('monthly-budget-input');
      const val = inp ? Math.max(0, Number(inp.value) || 0) : 0;
      appState.monthlyBudget = val;
      persistStateToLocal();
      renderOverview(computeFullAnalytics());
      showToast(
        val > 0
          ? (appState.lang === 'he' ? `יעד תקציב חודשי עודכן ל-₪${val.toLocaleString()}` : `Monthly budget set to ₪${val.toLocaleString()}`)
          : (appState.lang === 'he' ? 'יעד התקציב החודשי אופס' : 'Monthly budget cleared'),
        '🎯'
      );
    }

    // ==================== STATISTICAL AGGREGATION ENGINE ====================
    function computeFullAnalytics() {
      const recs = getDateFilteredRecords();
      const isHe = appState.lang === 'he';
      let rawTotal = 0;
      let actualOrdersGross = 0;
      let actualOrdersDocs = 0;
      const actualOrderIds = new Set();
      const orderBaskets = [];
      let largestOrder = null;
      let smallestOrder = null;

      let woltPlusGross = 0;
      let woltPlusDocs = 0;
      let woltPlusPaidDocs = 0;

      let creditsOnOrders = 0;
      let creditsDocs = 0;

      let giftCardGross = 0;
      let giftCardDocs = 0;
      let giftCardCancel = 0;
      let giftCardCancelDocs = 0;
      let giftCardFromBenefits = 0;
      let giftCardRedeemedInOrders = 0;

      let dupInvoicesGross = 0;
      let dupInvoicesDocs = 0;

      let totalWoltPlusSaved = 0;
      let woltPlusFreeDeliveryOrdersCount = 0;
      let totalServiceFee = 0;
      let totalTip = 0;
      let tippedOrdersCount = 0;
      let totalDelivBase = 0;
      let totalDelivDisc = 0;
      let missingDateDocs = 0;

      let employerBenefitTotalInOrders = 0;
      const employerBenefitMethodsSet = new Set();

      const byCategory = {};
      const byMerchant = {};
      const byMonth = {};
      const byItem = {};
      const byItemPriceHistory = {};
      const bySpecificPayment = {};
      const byCity = {};
      const byWeekday = [0, 0, 0, 0, 0, 0, 0];
      const byWeekdayCount = [0, 0, 0, 0, 0, 0, 0];
      const byHourBucket = {
        morning: { sum: 0, count: 0 },
        lunch: { sum: 0, count: 0 },
        evening: { sum: 0, count: 0 },
        night: { sum: 0, count: 0 }
      };

      const ensureMonth = (ym) => {
        if (!byMonth[ym]) {
          byMonth[ym] = { netSpend: 0, foodSpend: 0, giftCardNet: 0, ordersCount: 0, serviceFeeSum: 0, delivPaidSum: 0, tipSum: 0, byCategory: {} };
        }
        return byMonth[ym];
      };

      const addPaymentStat = (specLabel, rawName, val) => {
        if (val <= 0) return;
        if (!bySpecificPayment[specLabel]) {
          bySpecificPayment[specLabel] = { sum: 0, count: 0, rawNames: new Set() };
        }
        bySpecificPayment[specLabel].sum += val;
        bySpecificPayment[specLabel].count += 1;
        if (rawName) bySpecificPayment[specLabel].rawNames.add(rawName);
      };

      recs.forEach(r => {
        const amt = Number(r.total || 0);
        rawTotal += amt;
        if (r.date_missing || !r.isoDate) missingDateDocs++;

        if (r.acct_group === 'actual_order') {
          actualOrdersGross += amt;
          actualOrdersDocs++;
          if (r.order_id) actualOrderIds.add(r.order_id);
          if (amt > 0) {
            orderBaskets.push(amt);
            if (!largestOrder || amt > largestOrder.total) largestOrder = r;
            if (!smallestOrder || amt < smallestOrder.total) smallestOrder = r;
          }

          const wpSave = Number(r.computed_wolt_plus_saving || 0);
          if (wpSave > 0) {
            totalWoltPlusSaved += wpSave;
            woltPlusFreeDeliveryOrdersCount++;
          }

          const sFee = Number(r.service_fee || 0);
          const tipVal = Number(r.tip || 0);
          const dBase = Number(r.deliv_fee_base || 0);
          const dDisc = Math.abs(Number(r.deliv_fee_discount || 0));
          totalServiceFee += sFee;
          totalTip += tipVal;
          if (tipVal > 0) tippedOrdersCount++;
          totalDelivBase += dBase;
          totalDelivDisc += dDisc;

          // Aggregate extracted items frequency (skip ₪0 free donations/vouchers; clean legacy cached IndexedDB items)
          if (amt > 0 && Array.isArray(r.items)) {
            let prevCleanNorm = '';
            r.items.forEach(rawItem => {
              const cleanItem = cleanItemLineText(String(rawItem || ''));
              if (isOrderModifierOrNoiseItem(cleanItem, String(rawItem || ''), false)) return;
              const normKey = cleanItem.toLowerCase().replace(/[\s"'׳״`]/g, '');
              // Collapse adjacent parent+child duplicate from legacy cached IndexedDB entries
              if (prevCleanNorm && normKey === prevCleanNorm && /(?:0|17|18|20)(?:\.\d{1,2})?%/.test(String(rawItem || ''))) {
                prevCleanNorm = '';
                return;
              }
              prevCleanNorm = normKey;
              if (!byItem[cleanItem]) byItem[cleanItem] = { name: cleanItem, count: 0, merchants: new Set() };
              const itemQty = (r.item_qtys && Number(r.item_qtys[cleanItem]) > 0) ? Number(r.item_qtys[cleanItem]) : 1;
              byItem[cleanItem].count += itemQty;
              if (r.norm_place) byItem[cleanItem].merchants.add(r.norm_place);

              const uPrice = r.item_prices && Number(r.item_prices[cleanItem]) > 0 ? Number(r.item_prices[cleanItem]) : 0;
              if (uPrice > 0 && r.isoDate) {
                if (!byItemPriceHistory[cleanItem]) byItemPriceHistory[cleanItem] = [];
                byItemPriceHistory[cleanItem].push({ isoDate: r.isoDate, date: r.date, price: uPrice, merchant: r.norm_place || '' });
              }
            });
          }

          const cat = r.category;
          if (!byCategory[cat]) byCategory[cat] = { gross: 0, credits: 0, docs: 0, orders: new Set(), merchants: new Set() };
          byCategory[cat].gross += amt;
          byCategory[cat].docs++;
          if (r.order_id) byCategory[cat].orders.add(r.order_id);
          if (r.norm_place) byCategory[cat].merchants.add(r.norm_place);

          const merch = r.norm_place || r.place;
          if (!byMerchant[merch]) byMerchant[merch] = { gross: 0, credits: 0, docs: 0, orders: new Set(), cat, cityObj: r.cityObj, dates: [], items: {}, byMonth: {} };
          byMerchant[merch].gross += amt;
          byMerchant[merch].docs++;
          if (r.order_id) byMerchant[merch].orders.add(r.order_id);
          if (r.isoDate) byMerchant[merch].dates.push(r.isoDate);
          if (r.ym) byMerchant[merch].byMonth[r.ym] = (byMerchant[merch].byMonth[r.ym] || 0) + amt;
          if (amt > 0 && Array.isArray(r.items)) {
            r.items.forEach(rawItem => {
              const ci = cleanItemLineText(String(rawItem || ''));
              if (isOrderModifierOrNoiseItem(ci, String(rawItem || ''), false)) return;
              const iq = (r.item_qtys && Number(r.item_qtys[ci]) > 0) ? Number(r.item_qtys[ci]) : 1;
              byMerchant[merch].items[ci] = (byMerchant[merch].items[ci] || 0) + iq;
            });
          }

          if (r.cityObj && r.cityObj.verified) {
            const cKey = r.cityObj.he;
            if (!byCity[cKey]) byCity[cKey] = { he: r.cityObj.he, en: r.cityObj.en, gross: 0, credits: 0, orders: new Set() };
            byCity[cKey].gross += amt;
            if (r.order_id) byCity[cKey].orders.add(r.order_id);
          }

          if (r.ym) {
            const mo = ensureMonth(r.ym);
            mo.netSpend += amt;
            if (isFoodOrDiningCategory(cat)) mo.foodSpend += amt;
            mo.ordersCount += 1;
            mo.serviceFeeSum += sFee;
            mo.delivPaidSum += Math.max(0, dBase - dDisc);
            mo.tipSum += tipVal;
            if (cat) mo.byCategory[cat] = (mo.byCategory[cat] || 0) + amt;
          }

          if (typeof r.jsDay === 'number') {
            byWeekday[r.jsDay] += amt;
            byWeekdayCount[r.jsDay]++;
          }

          if (typeof r.hour === 'number') {
            if (r.hour >= 6 && r.hour <= 10) { byHourBucket.morning.sum += amt; byHourBucket.morning.count++; }
            else if (r.hour >= 11 && r.hour <= 16) { byHourBucket.lunch.sum += amt; byHourBucket.lunch.count++; }
            else if (r.hour >= 17 && r.hour <= 21) { byHourBucket.evening.sum += amt; byHourBucket.evening.count++; }
            else { byHourBucket.night.sum += amt; byHourBucket.night.count++; }
          }

          if (r.payments && r.payments.length > 0) {
            r.payments.forEach(p => {
              const rawName = String(p[0] || '').trim();
              const pVal = Number(p[1] || 0);
              const specLabel = classifySpecificPaymentMethod(rawName, appState.lang);
              addPaymentStat(specLabel, rawName, pVal);

              const low = rawName.toLowerCase();
              if (low.includes('wolt benefits') || low.includes('cibus') || low.includes('pluxee') || rawName.includes('סיבוס') || low.includes('10bis') || rawName.includes('תן ביס') || low.includes('goodi') || rawName.includes('גודי')) {
                employerBenefitTotalInOrders += pVal;
                employerBenefitMethodsSet.add(specLabel);
              }
              if (low.includes('gift card') || rawName.includes('גיפט קארד') || low.includes('buyme')) {
                giftCardRedeemedInOrders += pVal;
              }
            });
          } else if (amt > 0) {
            const fallbackLbl = isHe ? 'אחר (ללא פירוט אמצעי תשלום בחשבונית)' : 'Other (No payment method listed on invoice)';
            addPaymentStat(fallbackLbl, '', amt);
          }
        } else if (r.acct_group === 'wolt_plus_sub') {
          woltPlusGross += amt;
          woltPlusDocs++;
          if (amt > 0) woltPlusPaidDocs++;

          const cat = 'מינוי Wolt+';
          if (amt > 0) {
            if (!byCategory[cat]) byCategory[cat] = { gross: 0, credits: 0, docs: 0, orders: new Set(), merchants: new Set(['Wolt+']) };
            byCategory[cat].gross += amt;
            byCategory[cat].docs++;
            if (r.order_id) byCategory[cat].orders.add(r.order_id);
          }

          if (r.ym) {
            ensureMonth(r.ym).netSpend += amt;
          }
          if (r.payments && r.payments.length > 0) {
            r.payments.forEach(p => {
              const rawName = String(p[0] || '').trim();
              const pVal = Number(p[1] || 0);
              const specLabel = classifySpecificPaymentMethod(rawName, appState.lang);
              addPaymentStat(specLabel, rawName, pVal);
            });
          } else if (amt > 0) {
            const subLbl = isHe ? 'חיוב מינוי Wolt+' : 'Wolt+ Subscription Invoice';
            addPaymentStat(subLbl, 'Wolt+ Subscription', amt);
          }
        } else if (r.acct_group === 'credit_or_cancel') {
          // Deferred to Pass 2 below so credit notes appearing on earlier PDF pages than their original order are never dropped!
        } else if (r.acct_group === 'gift_card_purchase') {
          giftCardGross += amt;
          giftCardDocs++;
          if (r.ym) {
            ensureMonth(r.ym).giftCardNet += amt;
          }
          if (r.payments) {
            r.payments.forEach(p => {
              const rawName = String(p[0] || '');
              const pVal = Number(p[1] || 0);
              const low = rawName.toLowerCase();
              if (low.includes('wolt benefits') || low.includes('cibus') || low.includes('pluxee') || rawName.includes('סיבוס') || low.includes('10bis') || rawName.includes('תן ביס')) {
                giftCardFromBenefits += pVal;
                employerBenefitMethodsSet.add(classifySpecificPaymentMethod(rawName, appState.lang));
              }
            });
          }
        } else if (r.acct_group === 'duplicate_partial_invoice') {
          dupInvoicesGross += amt;
          dupInvoicesDocs++;
        }
      });

      // Pass 2: Apply all credit notes & cancellations after all orders/merchants/categories/cities are populated
      recs.forEach(r => {
        if (r.acct_group !== 'credit_or_cancel') return;
        const amt = Number(r.total || 0);
        if (r.doc_type === 'הודעת זיכוי') {
          creditsOnOrders += amt;
          creditsDocs++;
          if (r.category) {
            if (!byCategory[r.category]) byCategory[r.category] = { gross: 0, credits: 0, docs: 0, orders: new Set(), merchants: new Set() };
            byCategory[r.category].credits += amt;
          }
          const merch = r.norm_place || r.place;
          if (merch) {
            if (!byMerchant[merch]) byMerchant[merch] = { gross: 0, credits: 0, docs: 0, orders: new Set(), cat: r.category, cityObj: r.cityObj, dates: [], items: {}, byMonth: {} };
            byMerchant[merch].credits += amt;
            if (r.ym) byMerchant[merch].byMonth[r.ym] = (byMerchant[merch].byMonth[r.ym] || 0) - amt;
          }
          if (r.cityObj && r.cityObj.verified) {
            const cKey = r.cityObj.he;
            if (!byCity[cKey]) byCity[cKey] = { he: r.cityObj.he, en: r.cityObj.en, gross: 0, credits: 0, orders: new Set() };
            byCity[cKey].credits += amt;
          }
          if (r.ym) {
            const mo = ensureMonth(r.ym);
            mo.netSpend -= amt;
            if (isFoodOrDiningCategory(r.category)) mo.foodSpend -= amt;
            if (r.category) mo.byCategory[r.category] = (mo.byCategory[r.category] || 0) - amt;
          }
        } else if (r.doc_type === 'ביטול הזמנה') {
          giftCardCancel += amt;
          giftCardCancelDocs++;
          if (r.ym) {
            ensureMonth(r.ym).giftCardNet -= amt;
          }
        }
      });

      const actualOrdersNet = actualOrdersGross - creditsOnOrders;
      const totalConsumptionGross = actualOrdersGross + woltPlusGross;
      const totalConsumptionNet = actualOrdersNet + woltPlusGross;
      const giftCardNet = giftCardGross - giftCardCancel;

      orderBaskets.sort((a, b) => a - b);
      const medianBasket = orderBaskets.length > 0
        ? (orderBaskets.length % 2 === 1
            ? orderBaskets[(orderBaskets.length - 1) / 2]
            : (orderBaskets[orderBaskets.length / 2 - 1] + orderBaskets[orderBaskets.length / 2]) / 2)
        : 0;

      // Month-over-month comparison & latest month spend for Budget tracker
      const sortedMonths = Object.keys(byMonth).sort();
      const latestMonthKey = sortedMonths.length ? sortedMonths[sortedMonths.length - 1] : '';
      const prevMonthKey = sortedMonths.length >= 2 ? sortedMonths[sortedMonths.length - 2] : '';
      const latestMonthSpend = latestMonthKey ? Math.max(0, Number(byMonth[latestMonthKey].netSpend || 0)) : 0;
      const latestMonthFoodSpend = latestMonthKey ? Math.max(0, Number(byMonth[latestMonthKey].foodSpend || 0)) : 0;
      const prevMonthSpend = prevMonthKey ? Math.max(0, Number(byMonth[prevMonthKey].netSpend || 0)) : 0;
      const momChangePct = (prevMonthKey && prevMonthSpend > 0)
        ? Number((((latestMonthSpend - prevMonthSpend) / prevMonthSpend) * 100).toFixed(1))
        : null;

      // Personal Dish Price Inflation Tracker (earliest vs latest unit price across >= 2 distinct dates)
      const priceInflationList = [];
      Object.entries(byItemPriceHistory).forEach(([dish, entries]) => {
        const sorted = entries.slice().sort((a, b) => a.isoDate.localeCompare(b.isoDate));
        const first = sorted[0];
        const last = sorted[sorted.length - 1];
        if (first && last && first.isoDate !== last.isoDate && first.price >= 10) {
          const diff = Number((last.price - first.price).toFixed(2));
          const pct = Number(((diff / first.price) * 100).toFixed(1));
          priceInflationList.push({
            dish,
            firstPrice: first.price,
            lastPrice: last.price,
            firstDate: first.date || first.isoDate,
            lastDate: last.date || last.isoDate,
            diff,
            pct,
            samples: sorted.length,
            merchant: last.merchant || first.merchant
          });
        }
      });
      priceInflationList.sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct) || b.samples - a.samples);

      return {
        totalDocs: recs.length,
        totalAllDocs: appState.records.length,
        missingDateDocs,
        rawTotal,
        actualOrdersGross,
        actualOrdersNet,
        actualOrdersDocs,
        uniqueConsumptionOrders: actualOrderIds.size,
        orderBaskets,
        medianBasket,
        largestOrder,
        smallestOrder,
        woltPlusGross,
        woltPlusDocs,
        woltPlusPaidDocs,
        creditsOnOrders,
        creditsDocs,
        totalConsumptionGross,
        totalConsumptionNet,
        giftCardGross,
        giftCardNet,
        giftCardDocs,
        giftCardCancel,
        giftCardCancelDocs,
        giftCardFromBenefits,
        giftCardRedeemedInOrders,
        employerBenefitTotalInOrders,
        employerBenefitMethods: Array.from(employerBenefitMethodsSet),
        dupInvoicesGross,
        dupInvoicesDocs,
        totalWoltPlusSaved,
        woltPlusFreeDeliveryOrdersCount,
        totalServiceFee,
        totalTip,
        tippedOrdersCount,
        totalDelivBase,
        totalDelivDisc,
        latestMonthKey,
        prevMonthKey,
        latestMonthSpend,
        latestMonthFoodSpend,
        prevMonthSpend,
        momChangePct,
        priceInflationList,
        byCategory,
        byMerchant,
        byMonth,
        byItem,
        bySpecificPayment,
        byCity,
        byWeekday,
        byWeekdayCount,
        byHourBucket
      };
    }

    function fmtILS(val, showSign = false) {
      const num = Number(val || 0);
      const absStr = Math.abs(num).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      if (num < 0) return `<span class="ltr-num">-₪${absStr}</span>`;
      if (showSign && num > 0) return `<span class="ltr-num">+₪${absStr}</span>`;
      return `<span class="ltr-num">₪${absStr}</span>`;
    }

    function translateMerchant(merchHe) {
      return merchHe || '';
    }

    function translateDocType(dtHe) {
      if (appState.lang === 'he') return dtHe;
      return DOC_TYPE_EN_MAP[dtHe] || dtHe;
    }

