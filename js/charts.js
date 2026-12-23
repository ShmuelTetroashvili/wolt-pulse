// WoltPulse v9.0 — Interactive Charts, Month Compare, Price Inflation & Wolt+ ROI Renderer

    // ==================== CHARTS & SPECIFIC PAYMENTS RENDERER ====================
    function setTimeChartMode(mode) {
      appState.timeChartMode = mode;
      const bDay = document.getElementById('btn-time-mode-day');
      const bHour = document.getElementById('btn-time-mode-hour');
      if (mode === 'weekday') {
        bDay.className = 'px-2.5 py-1 rounded-lg text-xs font-bold bg-[#009DE0] text-white';
        bHour.className = 'px-2.5 py-1 rounded-lg text-xs font-bold text-slate-600';
      } else {
        bHour.className = 'px-2.5 py-1 rounded-lg text-xs font-bold bg-[#009DE0] text-white';
        bDay.className = 'px-2.5 py-1 rounded-lg text-xs font-bold text-slate-600';
      }
      renderChartsAndStats(computeFullAnalytics());
    }

    function renderChartsAndStats(stats) {
      const isHe = appState.lang === 'he';
      const hasData = stats.totalDocs > 0;
      const emptyBox = document.getElementById('charts-empty-state');
      const contentWrap = document.getElementById('charts-content-wrapper');
      if (emptyBox && contentWrap) {
        emptyBox.classList.toggle('hidden', hasData);
        contentWrap.classList.toggle('hidden', !hasData);
      }
      if (!hasData) return;
      renderMonthCompareCard(stats);
      renderPriceInflationCard(stats);
      if (!window.Chart) return;

      const isDark = Boolean(appState.darkMode);
      const gridColor = isDark ? '#334155' : '#E2E8F0';
      const tickColor = isDark ? '#CBD5E1' : '#475569';
      const donutBorder = isDark ? '#1E293B' : '#FFFFFF';

      // 1. Specific Categories Bar Chart (Only net > 0)
      const catEntries = Object.entries(stats.byCategory)
        .map(([k, v]) => ({ key: k, net: Number((v.gross - v.credits).toFixed(2)) }))
        .filter(x => x.net > 0)
        .sort((a, b) => b.net - a.net);

      const catLabels = catEntries.map(x => translateCategory(x.key));
      const catData = catEntries.map(x => x.net);
      const catColors = catEntries.map(x => safeCssColor(getCategoryMeta(x.key).color));

      const ctxCat = document.getElementById('canvas-categories');
      if (ctxCat) {
        if (appState.charts.categories) appState.charts.categories.destroy();
        appState.charts.categories = new Chart(ctxCat, {
          type: 'bar',
          data: {
            labels: catLabels,
            datasets: [{
              label: isHe ? 'הוצאה נטו (₪)' : 'Net Spend (₪)',
              data: catData,
              backgroundColor: catColors,
              borderRadius: 8
            }]
          },
          options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            onClick: (_ev, elements) => {
              if (elements && elements.length > 0) {
                const idx = elements[0].index;
                if (catEntries[idx]) filterInvoicesByCategory(catEntries[idx].key);
              }
            },
            onHover: (ev, els) => { if (ev?.native?.target) ev.native.target.style.cursor = els.length ? 'pointer' : 'default'; },
            plugins: { legend: { display: false } },
            scales: {
              x: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: tickColor } },
              y: { ticks: { color: tickColor, font: { family: 'Heebo, Inter, sans-serif', weight: 'bold', size: 11 } } }
            }
          }
        });
      }

      // 2. Monthly Timeline Chart
      const monthKeys = Object.keys(stats.byMonth).sort();
      const monthLabels = monthKeys.map(ym => {
        const [y, m] = ym.split('-');
        return `${m}/${y.slice(2)}`;
      });
      const monthSpend = monthKeys.map(ym => Number((stats.byMonth[ym].netSpend || 0).toFixed(2)));
      const monthGift = monthKeys.map(ym => Number((stats.byMonth[ym].giftCardNet || 0).toFixed(2)));

      const datasetsMonthly = [
        {
          label: isHe ? 'צריכה בפועל נטו (₪)' : 'Actual Net Spend (₪)',
          data: monthSpend,
          borderColor: '#009DE0',
          backgroundColor: 'rgba(0, 157, 224, 0.15)',
          fill: true,
          tension: 0.35,
          borderWidth: 3,
          pointRadius: 4
        }
      ];
      if (stats.giftCardDocs > 0) {
        datasetsMonthly.push({
          label: isHe ? 'טעינת גיפט קארד נטו (₪)' : 'Net Gift Card Top-Ups (₪)',
          data: monthGift,
          borderColor: '#FF3008',
          backgroundColor: 'rgba(255, 48, 8, 0.1)',
          borderDash: [5, 4],
          fill: false,
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: 3.5
        });
      }

      const ctxMonth = document.getElementById('canvas-monthly');
      if (ctxMonth) {
        if (appState.charts.monthly) appState.charts.monthly.destroy();
        appState.charts.monthly = new Chart(ctxMonth, {
          type: 'line',
          data: { labels: monthLabels, datasets: datasetsMonthly },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            onClick: (_ev, elements) => {
              if (elements && elements.length > 0) {
                const idx = elements[0].index;
                if (monthKeys[idx]) filterByMonthKey(monthKeys[idx]);
              }
            },
            onHover: (ev, els) => { if (ev?.native?.target) ev.native.target.style.cursor = els.length ? 'pointer' : 'default'; },
            plugins: {
              legend: { position: 'top', labels: { color: tickColor, font: { family: 'Heebo, Inter, sans-serif', size: 11, weight: 'bold' } } }
            },
            scales: {
              x: { ticks: { color: tickColor }, grid: { color: gridColor } },
              y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: tickColor } }
            }
          }
        });
      }

      // 3. Specific Payment Methods Doughnut Chart + Detailed List
      const payEntries = Object.entries(stats.bySpecificPayment)
        .map(([label, obj]) => ({ label, sum: obj.sum, count: obj.count }))
        .filter(x => x.sum > 0)
        .sort((a, b) => b.sum - a.sum);

      const palette = ['#009DE0', '#FF3008', '#10B981', '#8B5CF6', '#F59E0B', '#38BDF8', '#EC4899', '#14B8A6', '#6366F1', '#EF4444'];
      const ctxPay = document.getElementById('canvas-payments');
      if (ctxPay) {
        if (appState.charts.payments) appState.charts.payments.destroy();
        appState.charts.payments = new Chart(ctxPay, {
          type: 'doughnut',
          data: {
            labels: payEntries.map(x => x.label),
            datasets: [{
              data: payEntries.map(x => Number(x.sum.toFixed(2))),
              backgroundColor: payEntries.map((_, i) => palette[i % palette.length]),
              borderWidth: 2,
              borderColor: donutBorder
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            onClick: (_ev, elements) => {
              if (elements && elements.length > 0) {
                const idx = elements[0].index;
                if (payEntries[idx]) filterInvoicesBySearch(payEntries[idx].label);
              }
            },
            onHover: (ev, els) => { if (ev?.native?.target) ev.native.target.style.cursor = els.length ? 'pointer' : 'default'; },
            plugins: {
              legend: { position: 'bottom', labels: { color: tickColor, font: { family: 'Heebo, Inter, sans-serif', size: 11, weight: 'bold' }, padding: 10 } }
            }
          }
        });
      }

      const totalPaySum = payEntries.reduce((a, b) => a + b.sum, 0);
      const specPayEl = document.getElementById('specific-payments-breakdown');
      if (specPayEl) {
        specPayEl.innerHTML = payEntries.map((item, idx) => {
          const pct = totalPaySum > 0 ? ((item.sum / totalPaySum) * 100).toFixed(1) : '0.0';
          const color = palette[idx % palette.length];
          return `
            <button type="button" data-filter-search="${escapeHtml(item.label)}" class="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200/80 hover:border-[#009DE0] flex items-center justify-between gap-2 text-xs transition text-start">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-3 h-3 rounded-full shrink-0" style="background:${color}"></span>
                <span class="font-bold text-slate-900 truncate">${escapeHtml(item.label)}</span>
                <span class="text-[10px] text-slate-500 shrink-0">(${item.count} ${isHe ? 'עסקאות' : 'txns'})</span>
              </div>
              <div class="font-black text-slate-900 shrink-0">
                ${fmtILS(item.sum)} <span class="text-[#009DE0] text-[10px] ltr-num">(${pct}%)</span>
              </div>
            </button>
          `;
        }).join('');
      }

      // 4. Day of Week / Hourly Rush Chart
      const ctxTime = document.getElementById('canvas-timing');
      if (ctxTime) {
        if (appState.charts.timing) appState.charts.timing.destroy();
        let tLabels = [];
        let tData = [];
        let barColor = '#009DE0';

        if (appState.timeChartMode === 'weekday') {
          tLabels = isHe
            ? ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']
            : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
          tData = stats.byWeekday.map(v => Number(v.toFixed(2)));
          barColor = '#009DE0';
        } else {
          tLabels = isHe
            ? ['בוקר (06-10)', 'צהריים (11-16)', 'ערב (17-21)', 'לילה (22-05)']
            : ['Morning (06-10)', 'Lunch (11-16)', 'Evening (17-21)', 'Late Night (22-05)'];
          tData = [
            Number(stats.byHourBucket.morning.sum.toFixed(2)),
            Number(stats.byHourBucket.lunch.sum.toFixed(2)),
            Number(stats.byHourBucket.evening.sum.toFixed(2)),
            Number(stats.byHourBucket.night.sum.toFixed(2))
          ];
          barColor = '#FF3008';
        }

        appState.charts.timing = new Chart(ctxTime, {
          type: 'bar',
          data: {
            labels: tLabels,
            datasets: [{
              label: isHe ? 'סך הוצאה (₪)' : 'Total Spend (₪)',
              data: tData,
              backgroundColor: barColor,
              borderRadius: 10
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: tickColor }, grid: { display: false } },
              y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: tickColor } }
            }
          }
        });
      }

      // 5. Verified Official Cities List Only (Requirement 7)
      const cityList = Object.values(stats.byCity)
        .map(c => ({ ...c, net: Number((c.gross - c.credits).toFixed(2)) }))
        .filter(c => c.net > 0)
        .sort((a, b) => b.net - a.net);

      const totalVerifiedCitySpend = cityList.reduce((acc, c) => acc + c.net, 0);
      const geoEl = document.getElementById('geo-breakdown-list');
      if (geoEl) {
        geoEl.innerHTML = cityList.map(c => {
          const pct = totalVerifiedCitySpend > 0 ? ((c.net / totalVerifiedCitySpend) * 100).toFixed(1) : '0.0';
          const cityDisp = isHe ? c.he : c.en;
          return `
            <button type="button" data-filter-search="${escapeHtml(c.he)}" class="w-full p-3 rounded-2xl bg-slate-50 hover:bg-sky-50 border border-slate-200/80 hover:border-[#009DE0] space-y-1.5 transition text-start">
              <div class="flex items-center justify-between text-xs gap-2">
                <span class="font-extrabold text-slate-900">🏙️ ${escapeHtml(cityDisp)} <span class="text-slate-400 font-normal">(${c.orders.size} ${isHe ? 'הזמנות' : 'orders'})</span></span>
                <span class="font-black text-slate-900 shrink-0">${fmtILS(c.net)} <span class="text-[#009DE0] ltr-num">(${pct}%)</span></span>
              </div>
              <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div class="h-full bg-[#009DE0] rounded-full" style="width:${Math.min(100, pct)}%"></div>
              </div>
            </button>
          `;
        }).join('');
      }

      // 6. Fees & Wolt+ Free-Delivery Savings + Net ROI & Break-Even Calculator
      const feesEl = document.getElementById('fees-breakdown-list');
      if (feesEl) {
        const netDelivPaid = Math.max(0, stats.totalDelivBase - stats.totalDelivDisc);
        const wpNetRoi = Number((stats.totalWoltPlusSaved - stats.woltPlusGross).toFixed(2));
        const avgSavePerWpOrder = stats.woltPlusFreeDeliveryOrdersCount > 0
          ? (stats.totalWoltPlusSaved / stats.woltPlusFreeDeliveryOrdersCount)
          : 0;
        const avgMonthlySub = stats.woltPlusPaidDocs > 0
          ? (stats.woltPlusGross / stats.woltPlusPaidDocs)
          : 39;
        const breakEvenOrders = avgSavePerWpOrder > 0 ? Math.ceil(avgMonthlySub / avgSavePerWpOrder) : null;
        const roiPositive = wpNetRoi >= 0;

        const feeItems = [];
        if (stats.totalWoltPlusSaved > 0 || stats.woltPlusGross > 0) {
          feeItems.push({
            label: isHe ? 'רווח נטו ממינוי Wolt+ (ROI ונקודת איזון)' : 'Wolt+ Net ROI & Break-Even Calculator',
            val: fmtILS(wpNetRoi, true),
            sub: isHe
              ? `חיסכון משלוחים ${fmtILS(stats.totalWoltPlusSaved)} פחות עלות מינוי ${fmtILS(stats.woltPlusGross)}${breakEvenOrders ? ` • ממוצע חיסכון ${fmtILS(avgSavePerWpOrder)} להזמנה • נקודת איזון: ~${breakEvenOrders} הזמנות בחודש` : ''}`
              : `Delivery saved ${fmtILS(stats.totalWoltPlusSaved)} minus sub cost ${fmtILS(stats.woltPlusGross)}${breakEvenOrders ? ` • Avg ${fmtILS(avgSavePerWpOrder)}/order • Break-even: ~${breakEvenOrders} orders/mo` : ''}`,
            badge: roiPositive
              ? 'text-emerald-800 bg-emerald-100 border-emerald-300 font-black'
              : 'text-rose-800 bg-rose-100 border-rose-300 font-black'
          });
        }
        feeItems.push(
          {
            label: isHe ? 'חיסכון מצטבר ממשלוחי חינם בזכות מינוי Wolt+' : 'Cumulative Wolt+ Free Delivery Savings',
            val: fmtILS(stats.totalWoltPlusSaved, true),
            sub: isHe
              ? `נחסך ב-${stats.woltPlusFreeDeliveryOrdersCount} הזמנות שבהן דמי המשלוח היו חינם בזכות Wolt+`
              : `Saved across ${stats.woltPlusFreeDeliveryOrdersCount} orders where delivery was free via Wolt+`,
            badge: 'text-emerald-800 bg-emerald-100 border-emerald-300 font-black'
          },
          {
            label: isHe ? 'דמי משלוח ששולמו בפועל (בהזמנות ללא משלוח חינם)' : 'Net Delivery Fees Paid Out-of-Pocket',
            val: fmtILS(netDelivPaid),
            sub: isHe
              ? `דמי משלוח בסיס לפני הנחת Wolt+: ${fmtILS(stats.totalDelivBase)} | הנחות משלוח: ${fmtILS(-stats.totalDelivDisc)}`
              : `Base delivery fees before Wolt+ waiver: ${fmtILS(stats.totalDelivBase)} | Discounts: ${fmtILS(-stats.totalDelivDisc)}`,
            badge: 'text-sky-700 bg-sky-50 border-sky-200'
          },
          {
            label: isHe ? 'דמי תפעול מצטברים ששולמו ל-Wolt' : 'Cumulative Service Fees Paid to Wolt',
            val: fmtILS(stats.totalServiceFee),
            sub: isHe ? 'עמלת דמי תפעול בחשבוניות שהועלו' : 'Platform service fees across uploaded invoices',
            badge: 'text-rose-700 bg-rose-50 border-rose-200'
          },
          {
            label: isHe ? 'טיפים לשליחים' : 'Courier Tips Paid',
            val: fmtILS(stats.totalTip),
            sub: isHe ? `ניתן ב-${stats.tippedOrdersCount} מתוך ${stats.actualOrdersDocs} הזמנות` : `Given on ${stats.tippedOrdersCount} of ${stats.actualOrdersDocs} orders`,
            badge: 'text-amber-700 bg-amber-50 border-amber-200'
          }
        );

        feesEl.innerHTML = feeItems.map(item => `
          <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
            <div class="min-w-0 flex-1">
              <div class="font-extrabold text-xs sm:text-sm text-slate-900">${item.label}</div>
              <div class="text-[11px] text-slate-500">${item.sub}</div>
            </div>
            <span class="px-2.5 py-1 rounded-xl border text-xs font-extrabold shrink-0 ${item.badge}">${item.val}</span>
          </div>
        `).join('');
      }

      // 7. Top Ordered Items List
      const topItemsTitle = document.getElementById('top-items-title');
      const topItemsSub = document.getElementById('top-items-sub');
      const topItemsEl = document.getElementById('top-items-list');
      if (topItemsTitle) topItemsTitle.textContent = isHe ? '🍽️ הפריטים והמנות המוזמנים ביותר' : '🍽️ Most Frequently Ordered Items';
      if (topItemsSub) topItemsSub.textContent = isHe ? 'מדורג לפי תדירות הופעה בחשבוניות שהועלו' : 'Ranked by occurrence count across your invoices';
      if (topItemsEl) {
        const sortedItems = Object.values(stats.byItem || {})
          .sort((a, b) => b.count - a.count)
          .slice(0, 8);
        if (sortedItems.length === 0) {
          topItemsEl.innerHTML = `<div class="text-xs text-slate-500 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">${isHe ? 'לא חולצו שמות פריטים בודדים בחשבוניות שהועלו.' : 'No individual line items extracted from the uploaded invoices.'}</div>`;
        } else {
          const maxCount = sortedItems[0].count || 1;
          topItemsEl.innerHTML = sortedItems.map((it, idx) => {
            const pct = Math.round((it.count / maxCount) * 100);
            const sampleMerch = Array.from(it.merchants).slice(0, 2).join(', ');
            return `
              <button type="button" data-filter-search="${escapeHtml(it.name)}" class="w-full p-2.5 rounded-2xl bg-slate-50 hover:bg-sky-50 border border-slate-200/80 hover:border-[#009DE0] space-y-1 transition text-start">
                <div class="flex items-center justify-between gap-2 text-xs">
                  <div class="min-w-0 flex-1">
                    <span class="font-extrabold text-slate-900 truncate block">#${idx + 1} ${escapeHtml(it.name)}</span>
                    ${sampleMerch ? `<span class="text-[10px] text-slate-500 truncate block">${escapeHtml(sampleMerch)}</span>` : ''}
                  </div>
                  <span class="px-2 py-0.5 rounded-full bg-sky-100 text-[#009DE0] font-extrabold text-[10px] shrink-0">${it.count}×</span>
                </div>
                <div class="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div class="h-full bg-[#FF3008] rounded-full" style="width:${pct}%"></div>
                </div>
              </button>`;
          }).join('');
        }
      }

      // 8. Monthly Fees & Delivery Trend Chart (Fee Inflation Tracker)
      const feeTrendTitle = document.getElementById('chart-fees-trend-title');
      const feeTrendSub = document.getElementById('chart-fees-trend-sub');
      if (feeTrendTitle) feeTrendTitle.textContent = isHe ? '📈 מגמת דמי משלוח, עמלות וטיפים' : '📈 Delivery, Service Fees & Tips Trend';
      if (feeTrendSub) feeTrendSub.textContent = isHe ? 'מעקב חודשי אחר ממוצע עמלות התפעול והמשלוחים להזמנה' : 'Monthly average service fee & delivery cost per order';

      const ctxFees = document.getElementById('canvas-fees-trend');
      if (ctxFees) {
        if (appState.charts.feesTrend) appState.charts.feesTrend.destroy();
        const avgServicePerMonth = monthKeys.map(ym => {
          const mo = stats.byMonth[ym];
          return mo.ordersCount > 0 ? Number((mo.serviceFeeSum / mo.ordersCount).toFixed(2)) : 0;
        });
        const avgDelivPerMonth = monthKeys.map(ym => {
          const mo = stats.byMonth[ym];
          return mo.ordersCount > 0 ? Number((mo.delivPaidSum / mo.ordersCount).toFixed(2)) : 0;
        });
        const avgTipPerMonth = monthKeys.map(ym => {
          const mo = stats.byMonth[ym];
          return mo.ordersCount > 0 ? Number((mo.tipSum / mo.ordersCount).toFixed(2)) : 0;
        });

        appState.charts.feesTrend = new Chart(ctxFees, {
          type: 'line',
          data: {
            labels: monthLabels,
            datasets: [
              {
                label: isHe ? 'ממוצע דמי תפעול (₪)' : 'Avg Service Fee (₪)',
                data: avgServicePerMonth,
                borderColor: '#FF3008',
                backgroundColor: 'rgba(255,48,8,0.1)',
                tension: 0.3,
                borderWidth: 2.5
              },
              {
                label: isHe ? 'ממוצע משלוח ששולם (₪)' : 'Avg Delivery Paid (₪)',
                data: avgDelivPerMonth,
                borderColor: '#009DE0',
                backgroundColor: 'rgba(0,157,224,0.1)',
                tension: 0.3,
                borderWidth: 2.5
              },
              {
                label: isHe ? 'ממוצע טיפ (₪)' : 'Avg Tip (₪)',
                data: avgTipPerMonth,
                borderColor: '#F59E0B',
                backgroundColor: 'rgba(245,158,11,0.1)',
                borderDash: [4, 4],
                tension: 0.3,
                borderWidth: 2
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: 'top', labels: { color: tickColor, font: { family: 'Heebo, Inter, sans-serif', size: 11, weight: 'bold' } } }
            },
            scales: {
              x: { ticks: { color: tickColor }, grid: { color: gridColor } },
              y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: tickColor } }
            }
          }
        });
      }
    }

    function onCompareMonthsChanged() {
      const selA = document.getElementById('compare-month-a');
      const selB = document.getElementById('compare-month-b');
      if (selA) appState.compareMonthA = selA.value;
      if (selB) appState.compareMonthB = selB.value;
      renderMonthCompareCard(computeFullAnalytics());
    }

    function renderMonthCompareCard(stats) {
      const isHe = appState.lang === 'he';
      const titleEl = document.getElementById('month-compare-title');
      const subEl = document.getElementById('month-compare-sub');
      const selA = document.getElementById('compare-month-a');
      const selB = document.getElementById('compare-month-b');
      const bodyEl = document.getElementById('month-compare-body');
      if (titleEl) titleEl.textContent = isHe ? '⚖️ השוואת חודש מול חודש' : '⚖️ Month-over-Month Comparison';
      if (subEl) subEl.textContent = isHe ? 'השווה הוצאה, הזמנות, סל ממוצע ושינויים בקטגוריות' : 'Compare spend, orders, basket & category shifts';
      if (!bodyEl || !selA || !selB) return;

      const monthKeys = Object.keys(stats.byMonth || {}).sort();
      if (monthKeys.length < 2) {
        selA.innerHTML = '';
        selB.innerHTML = '';
        bodyEl.innerHTML = `<div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-slate-500">${isHe ? 'נדרשים לפחות 2 חודשים שונים בטווח הפעיל כדי לבצע השוואה חודשית.' : 'At least 2 distinct months in the active range are needed for comparison.'}</div>`;
        return;
      }

      const fmtYm = ym => {
        const [y, m] = ym.split('-');
        return `${m}/${y}`;
      };
      if (!monthKeys.includes(appState.compareMonthA)) appState.compareMonthA = monthKeys[monthKeys.length - 2];
      if (!monthKeys.includes(appState.compareMonthB)) appState.compareMonthB = monthKeys[monthKeys.length - 1];

      const optsHtml = monthKeys.map(ym => `<option value="${escapeHtml(ym)}">${escapeHtml(fmtYm(ym))}</option>`).join('');
      selA.innerHTML = optsHtml;
      selB.innerHTML = optsHtml;
      selA.value = appState.compareMonthA;
      selB.value = appState.compareMonthB;

      const mA = stats.byMonth[appState.compareMonthA] || { netSpend: 0, ordersCount: 0, serviceFeeSum: 0, delivPaidSum: 0, byCategory: {} };
      const mB = stats.byMonth[appState.compareMonthB] || { netSpend: 0, ordersCount: 0, serviceFeeSum: 0, delivPaidSum: 0, byCategory: {} };

      const avgA = mA.ordersCount > 0 ? (mA.netSpend / mA.ordersCount) : 0;
      const avgB = mB.ordersCount > 0 ? (mB.netSpend / mB.ordersCount) : 0;
      const feesA = (mA.serviceFeeSum || 0) + (mA.delivPaidSum || 0);
      const feesB = (mB.serviceFeeSum || 0) + (mB.delivPaidSum || 0);

      const makeDeltaBadge = (a, b, isMoney = true) => {
        const diff = b - a;
        const pct = a > 0 ? Math.round((diff / a) * 100) : (b > 0 ? 100 : 0);
        const cls = diff > 0.01 ? 'bg-rose-100 text-rose-700' : (diff < -0.01 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600');
        const arrow = diff > 0.01 ? '▲' : (diff < -0.01 ? '▼' : '•');
        const diffStr = isMoney ? fmtILS(diff, true) : `${diff > 0 ? '+' : ''}${diff}`;
        return `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ltr-num ${cls}">${arrow} ${diffStr} (${pct > 0 ? '+' : ''}${pct}%)</span>`;
      };

      const rows = [
        { lbl: isHe ? 'צריכה נטו' : 'Net Spend', a: fmtILS(mA.netSpend), b: fmtILS(mB.netSpend), delta: makeDeltaBadge(mA.netSpend, mB.netSpend, true) },
        { lbl: isHe ? 'מספר הזמנות' : 'Orders', a: `${mA.ordersCount}`, b: `${mB.ordersCount}`, delta: makeDeltaBadge(mA.ordersCount, mB.ordersCount, false) },
        { lbl: isHe ? 'סל ממוצע' : 'Avg Basket', a: fmtILS(avgA), b: fmtILS(avgB), delta: makeDeltaBadge(avgA, avgB, true) },
        { lbl: isHe ? 'עמלות ומשלוח' : 'Fees & Delivery', a: fmtILS(feesA), b: fmtILS(feesB), delta: makeDeltaBadge(feesA, feesB, true) }
      ];

      // Top category changes between Month A and Month B
      const allCatKeys = new Set([...Object.keys(mA.byCategory || {}), ...Object.keys(mB.byCategory || {})]);
      const catDeltas = Array.from(allCatKeys).map(cat => {
        const valA = Number((mA.byCategory && mA.byCategory[cat]) || 0);
        const valB = Number((mB.byCategory && mB.byCategory[cat]) || 0);
        return { cat, valA, valB, diff: Number((valB - valA).toFixed(2)) };
      }).filter(x => Math.abs(x.diff) >= 1).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).slice(0, 3);

      const catChangesHtml = catDeltas.length > 0 ? `
        <div class="pt-2 border-t border-slate-200/80 space-y-1.5">
          <div class="font-extrabold text-[11px] text-slate-600">${isHe ? 'שינויים בולטים לפי קטגוריה:' : 'Biggest Category Shifts:'}</div>
          ${catDeltas.map(cd => `
            <div class="flex items-center justify-between gap-2 text-[11px]">
              <span class="font-bold text-slate-800 truncate">${escapeHtml(getCategoryMeta(cd.cat).icon)} ${escapeHtml(translateCategory(cd.cat))}</span>
              <span class="font-extrabold shrink-0 ${cd.diff > 0 ? 'text-rose-600' : 'text-emerald-600'}">${fmtILS(cd.diff, true)}</span>
            </div>
          `).join('')}
        </div>
      ` : '';

      bodyEl.innerHTML = `
        <div class="space-y-1.5">
          ${rows.map(r => `
            <div class="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
              <span class="font-extrabold text-slate-800">${r.lbl}</span>
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-slate-500 ltr-num">${r.a} → <strong class="text-slate-900">${r.b}</strong></span>
                ${r.delta}
              </div>
            </div>
          `).join('')}
        </div>
        ${catChangesHtml}
      `;
    }

    function renderPriceInflationCard(stats) {
      const isHe = appState.lang === 'he';
      const titleEl = document.getElementById('price-inflation-title');
      const subEl = document.getElementById('price-inflation-sub');
      const bodyEl = document.getElementById('price-inflation-body');
      if (titleEl) titleEl.textContent = isHe ? '📊 מדד התייקרות מנות לאורך זמן' : '📊 Dish Price Inflation Tracker';
      if (subEl) subEl.textContent = isHe ? 'שינויי מחיר ליחידה של מנות שהזמנת במספר תאריכים שונים' : 'Unit price changes on dishes ordered across multiple dates';
      if (!bodyEl) return;

      const list = Array.isArray(stats.priceInflationList) ? stats.priceInflationList.slice(0, 8) : [];
      if (list.length === 0) {
        bodyEl.innerHTML = `<div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-slate-500 leading-relaxed">${isHe ? 'טרם זוהו מנות שהוזמנו במספר תאריכים שונים עם מחיר ליחידה להשוואה. העלה חשבוניות מתקופות שונות כדי לעקוב אחר עליות מחירים.' : 'No dishes with unit prices across multiple dates detected yet. Upload invoices spanning multiple dates to track price changes.'}</div>`;
        return;
      }

      bodyEl.innerHTML = list.map(item => {
        const up = item.diff > 0.01;
        const down = item.diff < -0.01;
        const badgeCls = up
          ? 'bg-rose-100 text-rose-700 border-rose-200'
          : (down ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200');
        const arrow = up ? '📈 +' : (down ? '📉 ' : '➖ ');
        const dishName = item.dish || item.name || '';
        const samples = item.samples || item.count || 2;
        const fmtShortDate = (d) => {
          const s = String(d || '');
          if (/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return `${s.slice(3, 5)}/${s.slice(8, 10)}`;
          if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s.slice(5, 7)}/${s.slice(2, 4)}`;
          return s;
        };
        const dateSpan = `${fmtShortDate(item.firstDate)} → ${fmtShortDate(item.lastDate)}`;
        return `
          <button type="button" data-filter-search="${escapeHtml(dishName)}" class="w-full p-2.5 rounded-2xl bg-slate-50 hover:bg-sky-50 border border-slate-200/80 hover:border-[#009DE0] flex items-center justify-between gap-2 transition text-start">
            <div class="min-w-0 flex-1">
              <div class="font-extrabold text-slate-900 truncate">${escapeHtml(dishName)}</div>
              <div class="text-[10px] text-slate-500 truncate">${escapeHtml(translateMerchant(item.merchant || ''))} • <span class="ltr-num">${escapeHtml(dateSpan)}</span> (${samples}×)</div>
            </div>
            <div class="text-end shrink-0 space-y-0.5">
              <div class="text-[11px] font-bold text-slate-700 ltr-num">${fmtILS(item.firstPrice)} → <strong class="text-slate-900">${fmtILS(item.lastPrice)}</strong></div>
              <span class="inline-block px-2 py-0.5 rounded-full border text-[10px] font-extrabold ltr-num ${badgeCls}">${arrow}${item.pct}%</span>
            </div>
          </button>
        `;
      }).join('');
    }

