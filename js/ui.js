// WoltPulse v9.0 — UI Rendering, Insights, Invoices Explorer, Merchant & Wrapped Modals, Bulk Actions, Undo & Bootstrap

    let currentMerchantModalName = '';
    let invoiceSearchDebounceTimer = null;
    let lastVisibleInvoiceDocIdxs = [];
    let pendingToastUndoFn = null;

    function toggleSettingsMenu(ev) {
      if (ev) ev.stopPropagation();
      const menu = document.getElementById('settings-menu');
      const btn = document.getElementById('btn-settings-toggle');
      if (!menu) return;
      const willShow = menu.classList.contains('hidden');
      menu.classList.toggle('hidden', !willShow);
      if (btn) btn.setAttribute('aria-expanded', willShow ? 'true' : 'false');
    }

    function hideSettingsMenu() {
      const menu = document.getElementById('settings-menu');
      const btn = document.getElementById('btn-settings-toggle');
      if (menu) menu.classList.add('hidden');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }

    // ==================== RENDER FUNCTIONS ====================
    function renderStaticLabels() {
      const t = I18N[appState.lang];
      const setTxt = (id, val) => {
        const el = document.getElementById(id);
        if (el && val !== undefined) el.textContent = val;
      };

      setTxt('top-util-status', t.topUtilStatus);
      setTxt('lbl-diag-btn', t.diagBtn);
      setTxt('lbl-open-diag-upload', t.diagBtn);
      setTxt('lbl-viewport-mode', t.viewportBtn);
      updateFullscreenButtonsUI();
      setTxt('lbl-apk-guide', t.apkGuideBtn);
      setTxt('lbl-quick-upload', t.quickUploadBtn);

      setTxt('lbl-nav-overview', t.navOverview);
      setTxt('lbl-nav-upload', t.navUpload);
      setTxt('lbl-nav-charts', t.navCharts);
      setTxt('lbl-nav-insights', t.navInsights);
      setTxt('lbl-nav-invoices', t.navInvoices);

      setTxt('lbl-bot-overview', t.botOverview);
      setTxt('lbl-bot-upload', t.botUpload);
      setTxt('lbl-bot-charts', t.botCharts);
      setTxt('lbl-bot-insights', t.botInsights);
      setTxt('lbl-bot-invoices', t.botInvoices);

      setTxt('hero-badge', t.heroBadge);
      setTxt('hero-title', t.heroTitle);
      setTxt('hero-subtitle', t.heroSubtitle);
      setTxt('lbl-hero-upload-btn', t.heroUploadBtn);
      setTxt('lbl-hero-insights-btn', t.heroInsightsBtn);

      setTxt('empty-cta-title', t.emptyCtaTitle);
      setTxt('empty-cta-desc', t.emptyCtaDesc);
      setTxt('lbl-empty-cta-btn', t.emptyCtaBtn);
      setTxt('lbl-empty-cta-options', t.emptyCtaOptions);

      setTxt('sec-carousel-title', t.carouselTitle);
      setTxt('sec-carousel-sub', t.carouselSub);
      setTxt('lbl-carousel-all', t.carouselAll);
      setTxt('recon-title', t.reconTitle);
      setTxt('recon-sub', t.reconSub);
      setTxt('top-merch-title', t.topMerchTitle);
      setTxt('top-merch-sub', t.topMerchSub);
      setTxt('lbl-see-all-orders', t.seeAllOrders);

      setTxt('upload-title', t.uploadTitle);
      setTxt('upload-subtitle', t.uploadSubtitle);
      setTxt('lbl-reset-demo', t.resetDemo);
      setTxt('upload-mode-heading', t.uploadModeHeading);
      setTxt('lbl-mode-merge-title', t.modeMergeTitle);
      setTxt('lbl-mode-merge-desc', t.modeMergeDesc);
      setTxt('lbl-mode-replace-title', t.modeReplaceTitle);
      setTxt('lbl-mode-replace-desc', t.modeReplaceDesc);
      setTxt('drop-zone-main', t.dropMain);
      setTxt('drop-zone-sub', t.dropSub);
      setTxt('stress-test-title', t.stressTitle);
      setTxt('stress-test-desc', t.stressDesc);
      setTxt('lbl-test-zip', t.testZipBtn);
      setTxt('lbl-sim-50', t.sim50Btn);
      setTxt('lbl-raw-tester', t.rawTesterBtn);
      setTxt('export-box-title', t.exportTitle);
      setTxt('export-box-desc', t.exportDesc);
      setTxt('lbl-export-csv', t.exportCsvBtn);
      setTxt('lbl-export-json', t.exportJsonBtn);
      setTxt('lbl-print-report', t.printReportBtn);
      setTxt('algo-steps-title', t.algoStepsTitle);

      setTxt('charts-empty-title', t.chartsEmptyTitle);
      setTxt('charts-empty-desc', t.chartsEmptyDesc);
      setTxt('chart-cat-title', t.chartCatTitle);
      setTxt('chart-cat-sub', t.chartCatSub);
      setTxt('chart-month-title', t.chartMonthTitle);
      setTxt('chart-month-sub', t.chartMonthSub);
      setTxt('chart-pay-title', t.chartPayTitle);
      setTxt('chart-pay-sub', t.chartPaySub);
      setTxt('specific-payments-list-title', t.specificPaymentsTitle);
      setTxt('chart-time-title', t.chartTimeTitle);
      setTxt('chart-time-sub', t.chartTimeSub);
      setTxt('btn-time-mode-day', t.btnByWeekday);
      setTxt('btn-time-mode-hour', t.btnByHour);
      setTxt('geo-table-title', t.geoTableTitle);
      setTxt('geo-table-sub', t.geoTableSub);
      setTxt('fees-card-title', t.feesCardTitle);
      setTxt('fees-card-sub', t.feesCardSub);

      setTxt('insights-main-title', t.insightsMainTitle);
      setTxt('insights-main-sub', t.insightsMainSub);
      setTxt('lbl-recalc-insights', t.recalcInsights);
      setTxt('rec-box-title', t.recBoxTitle);

      setTxt('inv-explorer-title', t.invExplorerTitle);
      setTxt('lbl-clear-filters', t.clearFilters);
      const searchIn = document.getElementById('inv-search-input');
      if (searchIn) searchIn.placeholder = t.searchPlaceholder;

      setTxt('btn-modal-done', t.closeReceipt);
      setTxt('apk-modal-title', t.apkModalTitle);
      setTxt('apk-modal-sub', t.apkModalSub);
      setTxt('apk-way1-title', t.apkWay1Title);
      setTxt('apk-way1-desc', t.apkWay1Desc);
      setTxt('apk-way2-title', t.apkWay2Title);
      setTxt('apk-way2-desc', t.apkWay2Desc);
      setTxt('btn-apk-modal-close2', t.apkModalClose);
      setTxt('btn-load-more-inv', t.loadMoreInvBtn);
      setTxt('btn-show-all-inv', t.showAllInvBtn);
      setTxt('diag-modal-title', t.diagModalTitle);
      setTxt('diag-modal-sub', t.diagModalSub);
      setTxt('btn-copy-diag', t.copyDiagBtn);
      setTxt('btn-download-diag', t.downloadDiagBtn);
      setTxt('lbl-pwa-ready-msg', t.pwaReadyMsg);
      setTxt('lbl-pwa-install-now', t.pwaInstallNowBtn);
      setTxt('lbl-global-drop-title', appState.lang === 'he' ? 'שחרר כאן קובצי PDF, ZIP או JSON' : 'Drop PDF, ZIP, or JSON Files Here');
      setTxt('lbl-global-drop-sub', appState.lang === 'he' ? 'החילוץ והניתוח יתחילו אוטומטית ופרטית במכשיר שלך' : 'Extraction and analysis run automatically & privately on your device');

      // v9.0 static labels (Settings menu, Wrapped, Export Guide, Bulk Actions, Modals, Undo)
      const isHe = appState.lang === 'he';
      setTxt('top-util-status', 'WoltPulse v9.0');
      setTxt('lbl-settings-menu-title', isHe ? 'הגדרות וכלים' : 'Settings & Tools');
      setTxt('lbl-settings-lang', isHe ? 'שפת ממשק' : 'Language');
      setTxt('lbl-wrapped-btn-overview', 'Wolt Wrapped');
      setTxt('lbl-wrapped-btn-insights', isHe ? 'כרטיס סיכום (Wolt Wrapped)' : 'Wolt Wrapped Card');
      setTxt('lbl-export-guide-title', isHe ? '❓ איך מורידים את כל החשבוניות מ-Wolt תוך 30 שניות?' : '❓ How to export all your Wolt invoices in 30 seconds?');
      const guideSteps = document.getElementById('export-guide-steps');
      if (guideSteps) {
        guideSteps.innerHTML = isHe
          ? `<li>חפש בתיבת המייל שלך (Gmail / Outlook) את המילה <strong>Wolt</strong> או <strong>חשבונית</strong>.</li>
             <li>שמור את קובצי ה-PDF המצורפים בתיקייה אחת (או כווץ אותם לקובץ <strong>ZIP</strong> אחד — גם PDF אחד מרובה עמודים עובד מצוין).</li>
             <li>גרור את הקבצים לכל מקום על המסך באפליקציה או לחץ על אזור ההעלאה למעלה — הכל מעובד מקומית במכשיר שלך בפרטיות מלאה!</li>`
          : `<li>Search your email inbox (Gmail / Outlook) for <strong>Wolt</strong> or <strong>receipt / invoice</strong>.</li>
             <li>Save the attached PDF files into a folder (or zip them into one <strong>ZIP</strong> file — a single merged multi-page PDF works great too).</li>
             <li>Drag &amp; drop the files anywhere on this window or tap the upload box below — everything runs 100% locally and privately on your device!</li>`;
      }
      setTxt('lbl-bulk-mode', isHe ? 'בחירה מרובה' : 'Multi-Select');
      setTxt('btn-bulk-select-all', isHe ? 'בחר מוצגות' : 'Select Visible');
      setTxt('btn-bulk-tag', isHe ? '🏷️ תגית' : '🏷️ Tag');
      setTxt('btn-bulk-exclude', isHe ? '🚫 החרגה' : '🚫 Exclude');
      setTxt('btn-bulk-delete', isHe ? '🗑️ מחק' : '🗑️ Delete');
      setTxt('btn-merchant-view-invoices', isHe ? '🧾 צפה בכל החשבוניות' : '🧾 View All Invoices');
      setTxt('btn-merchant-modal-done', isHe ? 'סגור' : 'Close');
      setTxt('wrapped-modal-title', isHe ? '✨ Wolt Wrapped — כרטיס סיכום' : '✨ Wolt Wrapped — Summary Card');
      setTxt('wrapped-modal-sub', isHe ? 'נוצר מקומית בפרטיות מלאה במכשיר שלך — מוכן להורדה או שיתוף' : 'Generated privately on your device — ready to download or share');
      setTxt('lbl-wrapped-download', isHe ? 'הורד תמונה (PNG)' : 'Download PNG');
      setTxt('lbl-wrapped-share', isHe ? 'שתף' : 'Share');
      setTxt('btn-wrapped-done', isHe ? 'סגור' : 'Close');
      setTxt('toast-undo-btn', isHe ? '↩ ביטול' : '↩ Undo');
      const settingsBtn = document.getElementById('btn-settings-toggle');
      if (settingsBtn) settingsBtn.title = isHe ? 'הגדרות וכלים' : 'Settings & Tools';
      const themeBtn = document.getElementById('btn-theme-toggle');
      if (themeBtn) themeBtn.title = isHe ? 'מצב כהה / בהיר' : 'Dark / Light Mode';

      const grpSel = document.getElementById('inv-group-filter');
      if (grpSel) {
        const curVal = grpSel.value;
        grpSel.options[0].textContent = `${t.allDocGroups} (${appState.records.length})`;
        grpSel.options[1].textContent = t.grpActual;
        grpSel.options[2].textContent = t.grpGiftCard;
        grpSel.options[3].textContent = t.grpWoltPlus;
        grpSel.options[4].textContent = t.grpDuplicate;
        grpSel.options[5].textContent = t.grpCredit;
        grpSel.value = curVal;
      }

      const sortSel = document.getElementById('inv-sort-select');
      if (sortSel) {
        const curSort = sortSel.value;
        sortSel.options[0].textContent = t.sortDateDesc;
        sortSel.options[1].textContent = t.sortDateAsc;
        sortSel.options[2].textContent = t.sortTotalDesc;
        sortSel.options[3].textContent = t.sortTotalAsc;
        sortSel.options[4].textContent = t.sortIdxAsc;
        sortSel.value = curSort;
      }

      refreshUploadModeButtonsUI();
    }

    function renderOverview(stats) {
      const isHe = appState.lang === 'he';
      const hasAnyRecords = appState.records.length > 0;
      const hasData = stats.totalDocs > 0;

      // Requirement 1: Strictly hide #overview-analytics-wrapper when 0 records exist;
      // v9.0 UX: Auto-hide marketing Hero Banner once user has data so KPIs start immediately!
      const heroBanner = document.getElementById('overview-hero-banner');
      const emptyCta = document.getElementById('overview-empty-cta');
      const analyticsWrapper = document.getElementById('overview-analytics-wrapper');
      if (heroBanner) {
        heroBanner.style.display = hasAnyRecords ? 'none' : 'block';
        heroBanner.classList.toggle('hidden', hasAnyRecords);
      }
      if (emptyCta) {
        emptyCta.style.display = hasAnyRecords ? 'none' : 'block';
        emptyCta.classList.toggle('hidden', hasAnyRecords);
      }
      if (analyticsWrapper) {
        analyticsWrapper.style.display = hasAnyRecords ? 'block' : 'none';
        analyticsWrapper.classList.toggle('hidden', !hasAnyRecords);
      }

      // Render Process Steps in Upload Tab
      const algoSteps = isHe ? [
        { num: '01', title: 'קריאת קובצי ZIP ו-PDF', desc: 'פתיחה אוטומטית של קובצי ZIP וזיהוי כל החשבוניות והקבלות שבתוכם.' },
        { num: '02', title: 'חילוץ פרטי העסקאות', desc: 'זיהוי שם בית העסק, הפריטים שהוזמנו, התאריך, הסכום ואמצעי התשלום.' },
        { num: '03', title: 'סיווג לתחומי רכישה', desc: 'שיוך אוטומטי של כל הזמנה לקטגוריית ההוצאה המתאימה לה.' },
        { num: '04', title: 'התאמת חיובים וזיכויים', desc: 'הפרדה בין הזמנות בפועל, זיכויים, טעינות גיפט קארד וחשבוניות כפולות.' },
        { num: '05', title: 'הפקת גרפים ותובנות', desc: 'בניית תמונת מצב מלאה על ההוצאות, הערים, זמני ההזמנה והחיסכון במינוי.' }
      ] : [
        { num: '01', title: 'ZIP & PDF Unpacking', desc: 'Automatically opens ZIP archives and reads all invoice files inside.' },
        { num: '02', title: 'Transaction Extraction', desc: 'Extracts merchant names, ordered items, dates, totals, and payment methods.' },
        { num: '03', title: 'Category Assignment', desc: 'Organizes every order into its relevant spending category.' },
        { num: '04', title: 'Billing Reconciliation', desc: 'Separates actual orders, refunds, gift card loads, and duplicate receipts.' },
        { num: '05', title: 'Charts & Insights', desc: 'Generates interactive visualizations, city breakdowns, and savings summaries.' }
      ];
      const algoGrid = document.getElementById('algo-steps-grid');
      if (algoGrid) {
        algoGrid.innerHTML = algoSteps.map(s => `
          <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span class="inline-block px-2 py-0.5 rounded-md bg-[#009DE0] text-white font-black text-[10px]">${s.num}</span>
            <div class="font-extrabold text-slate-900">${s.title}</div>
            <p class="text-[11px] text-slate-500 leading-snug">${s.desc}</p>
          </div>
        `).join('');
      }

      const sortedCats = Object.entries(stats.byCategory)
        .map(([catKey, v]) => ({ catKey, net: Number((v.gross - v.credits).toFixed(2)), orders: v.orders.size, docs: v.docs }))
        .filter(item => item.net > 0)
        .sort((a, b) => b.net - a.net);

      const hdrSum = document.getElementById('header-dataset-summary');
      if (hdrSum) {
        if (!hasAnyRecords) {
          hdrSum.textContent = isHe
            ? 'העלה קובצי חשבוניות (PDF או ZIP) כדי להתחיל'
            : 'Upload invoice files (PDF or ZIP) to start';
        } else {
          hdrSum.textContent = isHe
            ? `${stats.totalDocs} מסמכים מוצגים • ${sortedCats.length} קטגוריות פעילות • לחץ להוספת קבצים`
            : `${stats.totalDocs} Docs Shown • ${sortedCats.length} Active Categories • Tap to Add More`;
        }
      }

      if (!hasAnyRecords) return;

      // 1. Category Carousel (XSS-safe with delegated data-filter-cat)
      const carousel = document.getElementById('category-carousel');
      if (!carousel) return;
      if (!hasData) {
        carousel.innerHTML = `<div class="text-xs text-slate-500 p-2">${isHe ? 'אין חשבוניות בטווח התאריכים שנבחר' : 'No invoices in selected date range'}</div>`;
      } else {
        carousel.innerHTML = sortedCats.map(item => {
          const meta = getCategoryMeta(item.catKey);
          const title = escapeHtml(isHe ? meta.he : meta.en);
          const color = safeCssColor(meta.color);
          const pct = stats.totalConsumptionNet > 0 ? ((item.net / stats.totalConsumptionNet) * 100).toFixed(1) : '0.0';
          return `
            <button data-filter-cat="${escapeHtml(item.catKey)}" class="shrink-0 w-40 sm:w-44 p-3 rounded-2xl bg-slate-50 hover:bg-sky-50 border border-slate-200/80 hover:border-[#009DE0] transition flex flex-col justify-between text-start group">
              <div class="flex items-center justify-between w-full">
                <span class="w-10 h-10 rounded-2xl flex items-center justify-center text-xl shadow-sm" style="background:${color}18; color:${color}">${escapeHtml(meta.icon)}</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-white border border-slate-200 text-slate-600 ltr-num">${pct}%</span>
              </div>
              <div class="mt-2.5">
                <div class="font-extrabold text-xs text-slate-900 group-hover:text-[#009DE0] truncate">${title}</div>
                <div class="text-xs font-black text-slate-800 mt-0.5">${fmtILS(item.net)}</div>
                <div class="text-[10px] text-slate-500">${item.orders} ${isHe ? 'הזמנות' : 'orders'}</div>
              </div>
            </button>
          `;
        }).join('');
      }

      // 2. KPI Cards (Includes MoM delta when >= 2 months exist)
      const kpiGrid = document.getElementById('kpi-grid');
      const avgOrderVal = stats.orderBaskets.length > 0
        ? (stats.actualOrdersNet / stats.orderBaskets.length)
        : 0;
      const benefitsPct = stats.giftCardGross > 0 ? ((stats.giftCardFromBenefits / stats.giftCardGross) * 100).toFixed(1) : '0.0';
      const momStr = stats.momChangePct !== null
        ? (isHe
            ? ` • שינוי חודשי: <span class="ltr-num font-extrabold ${stats.momChangePct > 0 ? 'text-rose-600' : 'text-emerald-600'}">${stats.momChangePct > 0 ? '+' : ''}${stats.momChangePct}%</span>`
            : ` • MoM: <span class="ltr-num font-extrabold ${stats.momChangePct > 0 ? 'text-rose-600' : 'text-emerald-600'}">${stats.momChangePct > 0 ? '+' : ''}${stats.momChangePct}%</span>`)
        : '';

      const candidateKpis = [
        {
          numericVal: stats.totalConsumptionNet,
          icon: '🛍️',
          color: '#009DE0',
          badge: isHe ? `${stats.uniqueConsumptionOrders} הזמנות ייחודיות` : `${stats.uniqueConsumptionOrders} Unique Orders`,
          title: isHe ? 'צריכה בפועל נטו' : 'Total Net Consumption',
          val: fmtILS(stats.totalConsumptionNet),
          sub: (isHe
            ? `ברוטו ${fmtILS(stats.totalConsumptionGross)} בניכוי ${fmtILS(stats.creditsOnOrders)} זיכויים`
            : `Gross ${fmtILS(stats.totalConsumptionGross)} less ${fmtILS(stats.creditsOnOrders)} credits`) + momStr
        },
        {
          numericVal: stats.actualOrdersNet,
          icon: '🍔',
          color: '#FF3008',
          badge: isHe ? `${sortedCats.length} קטגוריות ספציפיות` : `${sortedCats.length} Specific Categories`,
          title: isHe ? 'הזמנות מוצרים ומסעדות נטו' : 'Net Products & Food Orders',
          val: fmtILS(stats.actualOrdersNet),
          sub: isHe
            ? `ממוצע להזמנה: ${fmtILS(avgOrderVal)} (חציון: ${fmtILS(stats.medianBasket)})`
            : `Avg per order: ${fmtILS(avgOrderVal)} (Median: ${fmtILS(stats.medianBasket)})`
        },
        {
          numericVal: stats.totalWoltPlusSaved,
          icon: '⚡',
          color: '#0284C7',
          badge: isHe ? `${stats.woltPlusFreeDeliveryOrdersCount} משלוחי חינם` : `${stats.woltPlusFreeDeliveryOrdersCount} Free Deliveries`,
          title: isHe ? 'חיסכון משלוחי חינם מ-Wolt+' : 'Wolt+ Free Delivery Savings',
          val: fmtILS(stats.totalWoltPlusSaved),
          sub: isHe
            ? `נחסך ב-${stats.woltPlusFreeDeliveryOrdersCount} הזמנות שבהן המשלוח היה חינם בזכות Wolt+`
            : `Saved across ${stats.woltPlusFreeDeliveryOrdersCount} orders with free delivery via Wolt+`
        },
        {
          numericVal: stats.giftCardNet,
          icon: '💳',
          color: '#10B981',
          badge: isHe ? `${stats.giftCardDocs} טעינות` : `${stats.giftCardDocs} Top-Ups`,
          title: isHe ? 'טעינת גיפט קארד נטו' : 'Net Wolt Gift Card Top-Ups',
          val: fmtILS(stats.giftCardNet),
          sub: stats.giftCardFromBenefits > 0
            ? (isHe ? `${benefitsPct}% מומן מתקציב מעסיק` : `${benefitsPct}% employer-funded`)
            : (isHe ? 'מופרד מצריכה למניעת כפל ספירה' : 'Separated to prevent double counting')
        },
        {
          numericVal: stats.dupInvoicesGross,
          icon: '🛡️',
          color: '#8B5CF6',
          badge: isHe ? `${stats.dupInvoicesDocs} חשבוניות חלקיות` : `${stats.dupInvoicesDocs} Partial Invoices`,
          title: isHe ? 'כפילויות שסוננו אוטומטית' : 'Filtered Duplicate Invoices',
          val: fmtILS(stats.dupInvoicesGross),
          sub: isHe
            ? 'חשבוניות מס בגין יתרה שכבר נכללה באישור ההזמנה'
            : 'Partial tax receipts already included in full Order Confirmations'
        },
        {
          numericVal: stats.rawTotal,
          icon: '📑',
          color: '#64748B',
          badge: isHe ? `${stats.totalDocs} מסמכים סה"כ` : `${stats.totalDocs} Total Documents`,
          title: isHe ? 'סכום גולמי של כל המסמכים' : 'Raw Sum Across All Documents',
          val: fmtILS(stats.rawTotal),
          sub: isHe
            ? 'לפני הפרדת גיפט קארד, כפילויות וקיזוז זיכויים'
            : 'Before separating Gift Card loads, duplicates & credits'
        }
      ].filter(k => k.numericVal > 0);

      kpiGrid.innerHTML = candidateKpis.map(k => `
        <div class="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 flex flex-col justify-between">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="w-9 h-9 rounded-2xl flex items-center justify-center text-lg shrink-0" style="background:${k.color}15; color:${k.color}">${k.icon}</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700">${k.badge}</span>
          </div>
          <div class="mt-3">
            <div class="text-xs font-bold text-slate-500">${k.title}</div>
            <div class="text-lg sm:text-xl font-black text-slate-900 mt-0.5">${k.val}</div>
            <div class="text-[11px] text-slate-500 mt-1 leading-snug">${k.sub}</div>
          </div>
        </div>
      `).join('');

      // 2b. Monthly Budget Tracker Card (supports All Spending vs Food & Dining Only)
      const budgetTitle = document.getElementById('budget-card-title');
      const budgetSub = document.getElementById('budget-card-sub');
      const budgetInp = document.getElementById('monthly-budget-input');
      const budgetBody = document.getElementById('budget-card-body');
      const foodBtn = document.getElementById('btn-budget-food-only');
      const isFoodOnly = Boolean(appState.budgetFoodOnly);
      if (budgetTitle) budgetTitle.textContent = isHe ? 'תקציב חודשי ותחזית הוצאה' : 'Monthly Budget & Forecast';
      if (budgetSub) {
        budgetSub.textContent = isFoodOnly
          ? (isHe ? 'אוכל ומסעדות בלבד (ללא סופר, פארם וקניות)' : 'Food & Dining only (excl. grocery & retail)')
          : (isHe ? 'מעקב מול יעד ההוצאה החודשי שהגדרת' : 'Track latest month spend vs. your target');
      }
      if (foodBtn) {
        foodBtn.textContent = isFoodOnly
          ? (isHe ? '🍔 אוכל בלבד' : '🍔 Food Only')
          : (isHe ? 'הכל' : 'All');
        foodBtn.className = isFoodOnly
          ? 'px-2.5 py-1 rounded-xl text-[11px] font-extrabold border border-amber-300 bg-amber-100 text-amber-800 hover:bg-amber-200 transition shrink-0'
          : 'px-2.5 py-1 rounded-xl text-[11px] font-extrabold border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 transition shrink-0';
      }
      if (budgetInp) {
        budgetInp.placeholder = isHe ? '₪ יעד חודשי' : '₪ Target';
        if (document.activeElement !== budgetInp) {
          budgetInp.value = appState.monthlyBudget > 0 ? appState.monthlyBudget : '';
        }
      }
      if (budgetBody) {
        const budget = Number(appState.monthlyBudget || 0);
        const monthLbl = stats.latestMonthKey ? stats.latestMonthKey.split('-').reverse().join('/') : (isHe ? 'חודש אחרון' : 'Latest Month');
        const spent = isFoodOnly ? (stats.latestMonthFoodSpend || 0) : (stats.latestMonthSpend || 0);
        const scopeSuffix = isFoodOnly ? (isHe ? ' (אוכל בלבד)' : ' (Food Only)') : '';
        if (budget <= 0) {
          budgetBody.innerHTML = `
            <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-slate-600 leading-relaxed">
              ${isHe
                ? `הזן סכום יעד חודשי (למשל <strong>1000</strong>) כדי לעקוב אחר ההוצאה ב-<strong>${escapeHtml(monthLbl)}</strong>${scopeSuffix} (${fmtILS(spent)}) ולקבל התראת חריגה.`
                : `Enter a monthly budget target (e.g. <strong>1000</strong>) to track <strong>${escapeHtml(monthLbl)}</strong>${scopeSuffix} spend (${fmtILS(spent)}) and forecast alerts.`}
            </div>`;
        } else {
          const pct = Math.min(100, Math.round((spent / budget) * 100));
          const realPct = ((spent / budget) * 100).toFixed(1);
          const isOver = spent > budget;
          const remaining = budget - spent;
          const barCls = isOver ? 'bg-rose-500' : (pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500');
          // Run-rate projection if latestMonthKey is current calendar month
          const nowYm = new Date().toISOString().slice(0, 7);
          let forecastHtml = '';
          if (stats.latestMonthKey === nowYm) {
            const today = Math.max(1, new Date().getDate());
            const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
            const projected = (spent / today) * daysInMonth;
            forecastHtml = `<div class="text-[11px] text-slate-500">${isHe ? `תחזית לסוף החודש (קצב נוכחי):` : `End-of-month run-rate forecast:`} <strong>${fmtILS(projected)}</strong></div>`;
          }
          budgetBody.innerHTML = `
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-slate-700">${isHe ? `חודש ${escapeHtml(monthLbl)}${scopeSuffix}:` : `Month ${escapeHtml(monthLbl)}${scopeSuffix}:`} ${fmtILS(spent)} / ${fmtILS(budget)}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ltr-num ${isOver ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}">${realPct}%</span>
            </div>
            <div class="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div class="h-full ${barCls} rounded-full transition-all" style="width:${pct}%"></div>
            </div>
            <div class="text-[11px] font-bold ${isOver ? 'text-rose-600' : 'text-emerald-700'}">
              ${isOver
                ? (isHe ? `⚠️ חריגה מהתקציב ב-${fmtILS(Math.abs(remaining))}` : `⚠️ Over budget by ${fmtILS(Math.abs(remaining))}`)
                : (isHe ? `✓ נותרו ${fmtILS(remaining)} במסגרת התקציב` : `✓ ${fmtILS(remaining)} remaining in budget`)}
            </div>
            ${forecastHtml}`;
        }
      }

      // 2c. Wolt+ ROI Calculator Card
      const roiTitle = document.getElementById('roi-card-title');
      const roiSub = document.getElementById('roi-card-sub');
      const roiBadge = document.getElementById('roi-status-badge');
      const roiBody = document.getElementById('roi-card-body');
      if (roiTitle) roiTitle.textContent = isHe ? 'מחשבון כדאיות מינוי Wolt+ (ROI)' : 'Wolt+ Subscription ROI';
      if (roiSub) roiSub.textContent = isHe ? 'השוואת עלות המינוי מול סך החיסכון במשלוחי חינם' : 'Membership cost vs. cumulative free-delivery savings';
      if (roiBody && roiBadge) {
        const activeMonths = Math.max(1, Object.keys(stats.byMonth).length);
        const subCost = stats.woltPlusGross > 0 ? stats.woltPlusGross : (stats.woltPlusFreeDeliveryOrdersCount > 0 ? activeMonths * 49 : 0);
        const isEstimatedCost = stats.woltPlusGross === 0 && subCost > 0;
        const saved = stats.totalWoltPlusSaved || 0;
        const netBenefit = saved - subCost;
        const roiPct = subCost > 0 ? ((netBenefit / subCost) * 100).toFixed(0) : null;

        if (saved === 0 && subCost === 0) {
          roiBadge.textContent = isHe ? 'לא זוהה מינוי' : 'No Wolt+';
          roiBadge.className = 'px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 bg-slate-100 text-slate-600';
          roiBody.innerHTML = `<div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-slate-600">${isHe ? 'לא זוהו חיובי מינוי או משלוחי חינם של Wolt+ בתקופה זו.' : 'No Wolt+ subscriptions or free deliveries detected in this period.'}</div>`;
        } else {
          const profitable = netBenefit >= 0;
          roiBadge.textContent = profitable
            ? (isHe ? `✓ משתלם (${roiPct !== null ? '+' + roiPct + '%' : 'חיובי'})` : `✓ Worth It (${roiPct !== null ? '+' + roiPct + '%' : 'Positive'})`)
            : (isHe ? `⚠️ לא החזיר עלות` : `⚠️ Below Break-Even`);
          roiBadge.className = `px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${profitable ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}`;
          roiBody.innerHTML = `
            <div class="grid grid-cols-3 gap-2 text-center">
              <div class="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                <div class="text-[10px] text-slate-500">${isHe ? 'חיסכון משלוחים' : 'Saved'}</div>
                <div class="font-black text-emerald-600 text-xs sm:text-sm">${fmtILS(saved)}</div>
              </div>
              <div class="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                <div class="text-[10px] text-slate-500">${isHe ? (isEstimatedCost ? 'עלות משוערת' : 'עלות מינוי') : (isEstimatedCost ? 'Est. Cost' : 'Sub Cost')}</div>
                <div class="font-black text-slate-900 text-xs sm:text-sm">${fmtILS(subCost)}</div>
              </div>
              <div class="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                <div class="text-[10px] text-slate-500">${isHe ? 'רווח נטו' : 'Net Gain'}</div>
                <div class="font-black text-xs sm:text-sm ${profitable ? 'text-emerald-600' : 'text-rose-600'}">${fmtILS(netBenefit, true)}</div>
              </div>
            </div>
            <div class="text-[11px] text-slate-500">
              ${isHe
                ? `מבוסס על ${stats.woltPlusFreeDeliveryOrdersCount} משלוחי חינם${isEstimatedCost ? ` (הערכת עלות ₪49 × ${activeMonths} חודשים)` : ''}.`
                : `Based on ${stats.woltPlusFreeDeliveryOrdersCount} free deliveries${isEstimatedCost ? ` (est. ₪49 × ${activeMonths} mo)` : ''}.`}
            </div>`;
        }
      }

      // 3. Accounting Reconciliation Rows (Only non-zero rows + total highlight)
      const reconCandidates = [
        {
          show: stats.actualOrdersGross > 0,
          label: isHe ? 'הזמנות מוצרים, מסעדות ומשלוחים (ברוטו)' : 'Actual Orders of Goods, Food & Delivery (Gross)',
          docs: `${stats.actualOrdersDocs} ${isHe ? 'מסמכים' : 'docs'}`,
          amount: fmtILS(stats.actualOrdersGross),
          note: isHe ? 'רכישות ריאליות של אוכל, קמעונאות ומשלוחים' : 'Real purchases of food, retail, and deliveries',
          pillClass: 'bg-sky-50 text-[#009DE0] border-sky-200'
        },
        {
          show: stats.creditsOnOrders > 0,
          label: isHe ? 'קיזוז הודעות זיכוי בגין הזמנות' : 'Less: Credit Notes (Refunds on Orders)',
          docs: `${stats.creditsDocs} ${isHe ? 'מסמכים' : 'docs'}`,
          amount: fmtILS(-stats.creditsOnOrders),
          note: isHe ? 'החזרים כספיים וזיכויים שהופקו בגין הזמנות' : 'Refunds and credit notes issued against orders',
          pillClass: 'bg-rose-50 text-rose-700 border-rose-200'
        },
        {
          show: stats.woltPlusGross > 0,
          label: isHe ? 'מינוי Wolt+ חודשי' : 'Plus: Wolt+ Monthly Subscriptions',
          docs: `${stats.woltPlusDocs} ${isHe ? 'מסמכים' : 'docs'}`,
          amount: fmtILS(stats.woltPlusGross),
          note: isHe ? 'חיובי דמי חבר חודשיים בתוכנית Wolt+' : 'Monthly Wolt+ membership subscription charges',
          pillClass: 'bg-sky-50 text-sky-700 border-sky-200'
        },
        {
          show: stats.totalConsumptionNet > 0,
          label: isHe ? 'סה"כ צריכה ריאלית נטו' : 'Total Real Net Consumption',
          docs: `${stats.actualOrdersDocs + stats.woltPlusDocs} ${isHe ? 'מסמכי צריכה' : 'active docs'}`,
          amount: fmtILS(stats.totalConsumptionNet),
          note: isHe ? 'הסכום האמיתי שהוצא על מוצרים, אוכל ושירותים' : 'True net expenditure on goods, food, and services',
          pillClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 font-black',
          isHighlight: true
        },
        {
          show: stats.giftCardGross > 0,
          label: isHe ? 'טעינות ארנק Wolt Gift Card (מופרד למניעת כפל ספירה)' : 'Wolt Gift Card Top-Ups (Separated to Prevent Double Counting)',
          docs: `${stats.giftCardDocs} ${isHe ? 'טעינות' : 'loads'}`,
          amount: fmtILS(stats.giftCardGross),
          note: isHe ? `נטו ${fmtILS(stats.giftCardNet)} לאחר ביטולים` : `Net ${fmtILS(stats.giftCardNet)} after cancellations`,
          pillClass: 'bg-teal-50 text-teal-800 border-teal-200'
        },
        {
          show: stats.dupInvoicesGross > 0,
          label: isHe ? 'חשבוניות מס חלקיות כפולות (סוננו אוטומטית)' : 'Duplicate Partial Tax Invoices (Auto-Filtered)',
          docs: `${stats.dupInvoicesDocs} ${isHe ? 'מסמכים' : 'docs'}`,
          amount: fmtILS(stats.dupInvoicesGross),
          note: isHe ? 'חשבוניות מס חלקיות על יתרת תשלום שכבר נכללה באישור ההזמנה המלא' : 'Partial tax receipts for split payments already counted in full Order Confirmations',
          pillClass: 'bg-amber-50 text-amber-800 border-amber-200'
        }
      ].filter(r => r.show);

      document.getElementById('reconciliation-rows').innerHTML = reconCandidates.map(r => `
        <div class="p-3 rounded-2xl border ${r.isHighlight ? 'bg-emerald-50/70 border-emerald-300 shadow-sm' : 'bg-slate-50 border-slate-200/80'} flex flex-wrap items-center justify-between gap-2">
          <div class="space-y-0.5 min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-extrabold text-xs sm:text-sm text-slate-900">${r.label}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${r.pillClass}">${r.docs}</span>
            </div>
            <p class="text-[11px] text-slate-500">${r.note}</p>
          </div>
          <div class="text-sm sm:text-base font-black text-slate-900 shrink-0">${r.amount}</div>
        </div>
      `).join('');

      // 4. Top Merchants Storefront Cards (XSS-safe with delegated data-filter-merchant)
      const topMerchants = Object.entries(stats.byMerchant)
        .map(([mName, v]) => ({
          mName,
          net: Number((v.gross - v.credits).toFixed(2)),
          orders: v.orders.size,
          cat: v.cat,
          cityObj: v.cityObj
        }))
        .filter(m => m.net > 0)
        .sort((a, b) => b.net - a.net)
        .slice(0, 12);

      document.getElementById('top-merchants-grid').innerHTML = topMerchants.map((m, idx) => {
        const meta = getCategoryMeta(m.cat);
        const color = safeCssColor(meta.color);
        const dispName = escapeHtml(translateMerchant(m.mName));
        const dispCat = escapeHtml(isHe ? meta.he : meta.en);
        const dispCity = (m.cityObj && m.cityObj.verified) ? ` • ${escapeHtml(isHe ? m.cityObj.he : m.cityObj.en)}` : '';
        const avgBasket = m.net / Math.max(1, m.orders);
        return `
          <div data-open-merchant="${escapeHtml(m.mName)}" tabindex="0" role="button" class="store-card cursor-pointer rounded-2xl bg-slate-50 hover:bg-white p-3.5 border border-slate-200/90 flex flex-col justify-between">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 shadow-sm" style="background:${color}18; color:${color}">
                  ${escapeHtml(meta.icon)}
                </div>
                <div class="min-w-0">
                  <div class="font-extrabold text-xs sm:text-sm text-slate-900 truncate">${dispName}</div>
                  <div class="text-[11px] text-slate-500 truncate">${dispCat}${dispCity}</div>
                </div>
              </div>
              <span class="px-2 py-0.5 rounded-lg bg-slate-900 text-white text-[10px] font-black shrink-0">#${idx + 1}</span>
            </div>
            <div class="mt-3 pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-1 text-xs">
              <div>
                <span class="text-slate-500">${isHe ? 'סה"כ נטו:' : 'Net Spend:'}</span>
                <span class="font-black text-slate-900 ms-1">${fmtILS(m.net)}</span>
              </div>
              <div class="flex items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-full bg-sky-100 text-[#009DE0] font-bold text-[10px]">
                  ${m.orders} ${isHe ? 'הזמנות' : 'orders'}
                </span>
                <span class="text-[10px] text-slate-400">(${fmtILS(avgBasket)} ${isHe ? 'ממוצע' : 'avg'})</span>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }


    // ==================== REQUIREMENT 8: 100% PERSONALIZED, RELEVANCE-FILTERED INSIGHTS ENGINE ====================
    function renderInsights(stats) {
      const isHe = appState.lang === 'he';
      const gridEl = document.getElementById('insights-cards-grid');
      const recWrap = document.getElementById('recommendations-box-wrapper');
      const recListEl = document.getElementById('recommendations-list');

      if (!gridEl) return;

      if (stats.totalDocs === 0) {
        if (recWrap) recWrap.classList.add('hidden');
        gridEl.innerHTML = `
          <div class="col-span-full bg-white rounded-3xl p-8 text-center border border-slate-200/80 space-y-3">
            <div class="text-4xl">💡</div>
            <h3 class="font-black text-base sm:text-lg text-slate-900">
              ${isHe ? 'העלה את החשבוניות שלך לקבלת תובנות מותאמות אישית' : 'Upload Your Invoices for Personalized Insights'}
            </h3>
            <p class="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto leading-relaxed">
              ${isHe
                ? 'מנוע התובנות אינו משתמש בתבניות קבועות מראש — הוא מנתח את בתי העסק, השעות, הימים, העמלות ואמצעי התשלום שעולים מהחשבוניות שלך ומפיק תובנות הרלוונטיות אך ורק אליך.'
                : 'Our insights engine never uses hardcoded templates — it analyzes the exact merchants, hours, days, fees, and payment methods in your uploaded invoices to generate insights relevant strictly to you.'}
            </p>
            <button onclick="switchTab('upload')" class="px-5 py-2.5 rounded-2xl bg-[#009DE0] text-white font-extrabold text-xs sm:text-sm shadow-sm">
              📤 ${isHe ? 'העלה קובצי חשבוניות כעת' : 'Upload Invoice Files Now'}
            </button>
          </div>
        `;
        return;
      }

      if (recWrap) recWrap.classList.remove('hidden');

      const dynamicCards = [];
      const dynamicRecs = [];

      // 1. Dominant Specific Category Insight
      const sortedCats = Object.entries(stats.byCategory)
        .filter(([k]) => k !== 'מינוי Wolt+')
        .map(([k, v]) => ({ key: k, net: Number((v.gross - v.credits).toFixed(2)), orders: v.orders.size, merchants: Array.from(v.merchants || []) }))
        .filter(x => x.net > 0)
        .sort((a, b) => b.net - a.net);

      if (sortedCats.length > 0) {
        const topCat = sortedCats[0];
        const topCatMeta = getCategoryMeta(topCat.key);
        const topCatName = escapeHtml(translateCategory(topCat.key));
        const topPct = stats.totalConsumptionNet > 0 ? ((topCat.net / stats.totalConsumptionNet) * 100).toFixed(1) : '100.0';
        const sampleMerch = escapeHtml(topCat.merchants.slice(0, 3).join(', '));
        const secondCatText = sortedCats.length > 1
          ? (isHe
              ? ` במקום השני ניצבת קטגוריית "${escapeHtml(translateCategory(sortedCats[1].key))}" עם ${fmtILS(sortedCats[1].net)} (${((sortedCats[1].net / stats.totalConsumptionNet) * 100).toFixed(1)}%).`
              : ` Your second largest category is "${escapeHtml(translateCategory(sortedCats[1].key))}" at ${fmtILS(sortedCats[1].net)} (${((sortedCats[1].net / stats.totalConsumptionNet) * 100).toFixed(1)}%).`)
          : '';

        dynamicCards.push({
          icon: topCatMeta.icon,
          tag: isHe ? 'קטגוריה ספציפית מובילה' : 'Primary Specific Category',
          color: topCatMeta.color,
          title: isHe
            ? `${topCatName} מובילה עם ${topPct}% מסך ההוצאות שלך`
            : `${topCatName} Leads at ${topPct}% of Your Total Spend`,
          body: isHe
            ? `מתוך ${sortedCats.length} קטגוריות ספציפיות שנוצרו מהחשבוניות שהעלית, עיקר ההוצאה שלך מופנה ל"${topCatName}" בסך ${fmtILS(topCat.net)} על פני ${topCat.orders} הזמנות (בתי עסק מובילים: ${sampleMerch}).${secondCatText}`
            : `Across ${sortedCats.length} specific categories generated from your uploaded invoices, your #1 category is "${topCatName}" totaling ${fmtILS(topCat.net)} across ${topCat.orders} orders (key merchants: ${sampleMerch}).${secondCatText}`,
          metricLabel: isHe ? `סה"כ ב-${topCatName}` : `Total in ${topCatName}`,
          metricVal: fmtILS(topCat.net)
        });
      }

      // 2. Merchant Loyalty vs. Variety Insight
      const merchList = Object.entries(stats.byMerchant)
        .map(([name, v]) => ({ name, net: Number((v.gross - v.credits).toFixed(2)), orders: v.orders.size }))
        .filter(x => x.net > 0);

      if (merchList.length > 0) {
        const byFreq = [...merchList].sort((a, b) => b.orders - a.orders || b.net - a.net);
        const bySpend = [...merchList].sort((a, b) => b.net - a.net);
        const fav = byFreq[0];
        const topSpender = bySpend[0];
        const uniqueMerchCount = merchList.length;

        const favName = escapeHtml(fav.name);
        const topSpenderName = escapeHtml(topSpender.name);
        if (fav.orders >= 2) {
          const favShareOrders = stats.actualOrdersDocs > 0 ? ((fav.orders / stats.actualOrdersDocs) * 100).toFixed(1) : '0.0';
          dynamicCards.push({
            icon: '🏪',
            tag: isHe ? 'נאמנות למותגים ובתי עסק' : 'Merchant Loyalty & Habits',
            color: '#FF3008',
            title: isHe
              ? `המקום הקבוע שלך: ${favName} (${fav.orders} הזמנות)`
              : `Your Go-To Spot: ${favName} (${fav.orders} Orders)`,
            body: isHe
              ? `הזמנת מ-${uniqueMerchCount} בתי עסק שונים. המקום שבו הזמנת בתדירות הגבוהה ביותר הוא "${favName}" (${fav.orders} הזמנות המהוות ${favShareOrders}% מסך ההזמנות שלך, בסך ${fmtILS(fav.net)}).`
              : `You ordered from ${uniqueMerchCount} distinct merchants. Your most frequent spot is "${favName}" (${fav.orders} orders, representing ${favShareOrders}% of all orders, totaling ${fmtILS(fav.net)}).`,
            metricLabel: isHe ? `ממוצע להזמנה ב-${favName}` : `Avg Order at ${favName}`,
            metricVal: fmtILS(fav.net / fav.orders)
          });
        } else {
          dynamicCards.push({
            icon: '🧭',
            tag: isHe ? 'גיוון צרכני' : 'High Merchant Variety',
            color: '#FF3008',
            title: isHe
              ? `גיוון מרבי: ${uniqueMerchCount} בתי עסק שונים`
              : `Maximum Variety: ${uniqueMerchCount} Distinct Merchants Explored`,
            body: isHe
              ? `הזמנת מ-${uniqueMerchCount} בתי עסק שונים! בית העסק שבו נרשמה ההוצאה הגבוהה ביותר הוא "${topSpenderName}" בסך ${fmtILS(topSpender.net)}.`
              : `You ordered across ${uniqueMerchCount} different merchants! Your highest-spend merchant is "${topSpenderName}" at ${fmtILS(topSpender.net)}.`,
            metricLabel: isHe ? 'מספר בתי עסק שונים' : 'Unique Merchants',
            metricVal: `${uniqueMerchCount}`
          });
        }
      }

      // 3. Basket Size Profile
      if (stats.orderBaskets.length > 0 && stats.largestOrder) {
        const avgBasket = stats.actualOrdersNet / Math.max(1, stats.orderBaskets.length);
        const smallOrders = stats.orderBaskets.filter(v => v < 75).length;
        const largeOrders = stats.orderBaskets.filter(v => v >= 200).length;

        dynamicCards.push({
          icon: '🧺',
          tag: isHe ? 'ניתוח גודל סל קנייה' : 'Basket Size Profile',
          color: '#0EA5E9',
          title: isHe
            ? `סל ממוצע של ${fmtILS(avgBasket)} (חציון: ${fmtILS(stats.medianBasket)})`
            : `Average Basket of ${fmtILS(avgBasket)} (Median: ${fmtILS(stats.medianBasket)})`,
          body: isHe
            ? `ההזמנה הבודדת הגבוהה ביותר שלך בוצעה ב-"${escapeHtml(stats.largestOrder.norm_place)}" בתאריך ${escapeHtml(stats.largestOrder.date || 'ללא תאריך')} בסך ${fmtILS(stats.largestOrder.total)}. מתוך ${stats.orderBaskets.length} הזמנות, ${smallOrders} היו מתחת ל-₪75 ו-${largeOrders} מעל ₪200.`
            : `Your largest single order was at "${escapeHtml(stats.largestOrder.norm_place)}" on ${escapeHtml(stats.largestOrder.date || 'no date')} for ${fmtILS(stats.largestOrder.total)}. Out of ${stats.orderBaskets.length} orders, ${smallOrders} were under ₪75 and ${largeOrders} were ≥₪200.`,
          metricLabel: isHe ? 'ההזמנה הגדולה ביותר' : 'Largest Single Order',
          metricVal: fmtILS(stats.largestOrder.total)
        });
      }

      // 4. Time-of-Day & Day-of-Week Behavioral Rhythm
      const totalTimedOrders = stats.byHourBucket.morning.count + stats.byHourBucket.lunch.count + stats.byHourBucket.evening.count + stats.byHourBucket.night.count;
      if (totalTimedOrders > 0) {
        const buckets = [
          { key: 'morning', he: 'שעות הבוקר (06:00–10:59)', en: 'Morning Hours (06:00–10:59)', ...stats.byHourBucket.morning },
          { key: 'lunch', he: 'שעות הצהריים (11:00–16:59)', en: 'Lunch Hours (11:00–16:59)', ...stats.byHourBucket.lunch },
          { key: 'evening', he: 'שעות הערב (17:00–21:59)', en: 'Evening Hours (17:00–21:59)', ...stats.byHourBucket.evening },
          { key: 'night', he: 'שעות הלילה (22:00–05:59)', en: 'Late Night (22:00–05:59)', ...stats.byHourBucket.night }
        ].sort((a, b) => b.count - a.count || b.sum - a.sum);

        const topWindow = buckets[0];
        const winPct = ((topWindow.count / totalTimedOrders) * 100).toFixed(1);
        const dayNamesHe = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
        const dayNamesEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        let peakDayIdx = 0;
        for (let d = 1; d < 7; d++) {
          if (stats.byWeekday[d] > stats.byWeekday[peakDayIdx]) peakDayIdx = d;
        }
        const peakDayName = isHe ? `יום ${dayNamesHe[peakDayIdx]}` : dayNamesEn[peakDayIdx];

        dynamicCards.push({
          icon: '⏰',
          tag: isHe ? 'דפוסי ימים ושעות הזמנה' : 'Ordering Timing & Chronotype',
          color: '#8B5CF6',
          title: isHe
            ? `שיא הפעילות ב${topWindow.he} (${winPct}%) ובימי ${dayNamesHe[peakDayIdx]}`
            : `Peak Activity in ${topWindow.en} (${winPct}%) & on ${peakDayName}s`,
          body: isHe
            ? `חלון ההזמנה המועדף עליך הוא ${topWindow.he} עם ${topWindow.count} הזמנות בסך ${fmtILS(topWindow.sum)}. היום הפעיל ביותר בשבוע מבחינת הוצאה הוא ${peakDayName} (${fmtILS(stats.byWeekday[peakDayIdx])}).`
            : `Your primary ordering window is ${topWindow.en} with ${topWindow.count} orders (${fmtILS(topWindow.sum)}). Your highest-spending day of the week is ${peakDayName} (${fmtILS(stats.byWeekday[peakDayIdx])}).`,
          metricLabel: isHe ? `הוצאה ב${peakDayName}` : `Spend on ${peakDayName}`,
          metricVal: fmtILS(stats.byWeekday[peakDayIdx])
        });
      }

      // 5. Specific Payment Methods Profile
      const specPayArr = Object.entries(stats.bySpecificPayment)
        .map(([label, obj]) => ({ label, sum: obj.sum, count: obj.count }))
        .filter(x => x.sum > 0)
        .sort((a, b) => b.sum - a.sum);

      if (specPayArr.length > 0) {
        const topPay = specPayArr[0];
        const totalPay = specPayArr.reduce((a, b) => a + b.sum, 0);
        const topPayPct = totalPay > 0 ? ((topPay.sum / totalPay) * 100).toFixed(1) : '100.0';
        const topPayLbl = escapeHtml(topPay.label);
        const allPayNames = specPayArr.map(p => `${escapeHtml(p.label)} (${fmtILS(p.sum)})`).join(' • ');

        dynamicCards.push({
          icon: '💳',
          tag: isHe ? 'פרופיל אמצעי תשלום ספציפיים' : 'Specific Payment Methods Profile',
          color: '#10B981',
          title: isHe
            ? `אמצעי התשלום העיקרי: ${topPayLbl} (${topPayPct}%)`
            : `Primary Payment Method: ${topPayLbl} (${topPayPct}%)`,
          body: isHe
            ? `זוהו ${specPayArr.length} אמצעי תשלום ספציפיים בחשבוניות שהעלית: ${allPayNames}.`
            : `Detected ${specPayArr.length} specific payment methods across your uploaded invoices: ${allPayNames}.`,
          metricLabel: isHe ? `שולם באמצעות ${topPayLbl}` : `Paid via ${topPayLbl}`,
          metricVal: fmtILS(topPay.sum)
        });
      }

      // 6. STRICTLY CONDITIONAL: Employer Meal Benefits Insight (ONLY if used!)
      const totalBenefitsUsed = stats.employerBenefitTotalInOrders + stats.giftCardFromBenefits;
      if (totalBenefitsUsed > 0) {
        const methodsUsedStr = escapeHtml(stats.employerBenefitMethods.join(', '));
        dynamicCards.push({
          icon: '🏢',
          tag: isHe ? 'ניצול תקציב הסעדה ממעסיק' : 'Employer Meal Benefits Usage',
          color: '#14B8A6',
          title: isHe
            ? `ניצול תקציב מעסיק בסך ${fmtILS(totalBenefitsUsed)} (${methodsUsedStr})`
            : `Utilized ${fmtILS(totalBenefitsUsed)} in Employer Benefits (${methodsUsedStr})`,
          body: isHe
            ? `בחשבוניות שהעלית זוהה שימוש בתקציב מעסיק (${methodsUsedStr}): ${fmtILS(stats.employerBenefitTotalInOrders)} שולמו ישירות בהזמנות שוטפות${stats.giftCardFromBenefits > 0 ? `, ובנוסף ${fmtILS(stats.giftCardFromBenefits)} שימשו לטעינת Wolt Gift Card.` : '.'}`
            : `Your uploaded invoices include employer benefit payments (${methodsUsedStr}): ${fmtILS(stats.employerBenefitTotalInOrders)} applied directly to orders${stats.giftCardFromBenefits > 0 ? `, plus ${fmtILS(stats.giftCardFromBenefits)} used to load Wolt Gift Cards.` : '.'}`,
          metricLabel: isHe ? 'סה"כ מימון מתקציב מעסיק' : 'Total Employer Benefit Funding',
          metricVal: fmtILS(totalBenefitsUsed)
        });
      }

      // 7. STRICTLY CONDITIONAL: Wolt Gift Card Wallet Insight (ONLY if used!)
      if (stats.giftCardDocs > 0 || stats.giftCardRedeemedInOrders > 0) {
        dynamicCards.push({
          icon: '🎁',
          tag: isHe ? 'פעילות ארנק Wolt Gift Card' : 'Wolt Gift Card Wallet Activity',
          color: '#0284C7',
          title: isHe
            ? `טעינות גיפט קארד נטו: ${fmtILS(stats.giftCardNet)} מול מימוש של ${fmtILS(stats.giftCardRedeemedInOrders)}`
            : `Net Gift Card Loads: ${fmtILS(stats.giftCardNet)} vs. Redemptions: ${fmtILS(stats.giftCardRedeemedInOrders)}`,
          body: isHe
            ? `העלית ${stats.giftCardDocs} מסמכי רכישת Wolt Gift Card בסך נטו של ${fmtILS(stats.giftCardNet)}, ומימשת ${fmtILS(stats.giftCardRedeemedInOrders)} באמצעות גיפט קארד בתוך ההזמנות בפועל.`
            : `You uploaded ${stats.giftCardDocs} Wolt Gift Card purchase records totaling ${fmtILS(stats.giftCardNet)} net, and redeemed ${fmtILS(stats.giftCardRedeemedInOrders)} inside actual orders.`,
          metricLabel: isHe ? 'מומש בהזמנות בפועל' : 'Redeemed in Orders',
          metricVal: fmtILS(stats.giftCardRedeemedInOrders)
        });
      }

      // 8. CONDITIONAL: Wolt+ Free-Delivery Savings & Net ROI Insight
      if (stats.totalWoltPlusSaved > 0 || stats.woltPlusDocs > 0) {
        const wpNetRoi = Number((stats.totalWoltPlusSaved - stats.woltPlusGross).toFixed(2));
        const avgSave = stats.woltPlusFreeDeliveryOrdersCount > 0 ? (stats.totalWoltPlusSaved / stats.woltPlusFreeDeliveryOrdersCount) : 0;
        const avgSub = stats.woltPlusPaidDocs > 0 ? (stats.woltPlusGross / stats.woltPlusPaidDocs) : 39;
        const breakEven = avgSave > 0 ? Math.ceil(avgSub / avgSave) : null;
        const isProfit = wpNetRoi >= 0;
        dynamicCards.push({
          icon: isProfit ? '⚡' : '📉',
          tag: isHe ? 'רווחיות וחיסכון Wolt+ (ROI)' : 'Wolt+ Net ROI & Savings',
          color: isProfit ? '#10B981' : '#EF4444',
          title: isHe
            ? (isProfit
                ? `רווח נקי של ${fmtILS(wpNetRoi, true)} ממינוי Wolt+ (${stats.woltPlusFreeDeliveryOrdersCount} משלוחי חינם)`
                : `המינוי בהפסד של ${fmtILS(wpNetRoi)} — חסכת ${fmtILS(stats.totalWoltPlusSaved)} מול ${fmtILS(stats.woltPlusGross)}`)
            : (isProfit
                ? `Net Profit of ${fmtILS(wpNetRoi, true)} on Wolt+ (${stats.woltPlusFreeDeliveryOrdersCount} Free Deliveries)`
                : `Net Loss of ${fmtILS(wpNetRoi)} on Wolt+ (${fmtILS(stats.totalWoltPlusSaved)} saved vs. ${fmtILS(stats.woltPlusGross)})`),
          body: isHe
            ? `חסכת ${fmtILS(stats.totalWoltPlusSaved)} על משלוחים מול עלות מינוי מצטברת של ${fmtILS(stats.woltPlusGross)}.${breakEven ? ` נקודת האיזון שלך היא ~${breakEven} הזמנות בחודש (ממוצע חיסכון ${fmtILS(avgSave)} להזמנה).` : ''}`
            : `You saved ${fmtILS(stats.totalWoltPlusSaved)} on delivery fees vs. ${fmtILS(stats.woltPlusGross)} in subscription fees.${breakEven ? ` Your break-even point is ~${breakEven} orders/month (avg ${fmtILS(avgSave)} saved/order).` : ''}`,
          metricLabel: isHe ? 'רווח / הפסד נטו (Wolt+)' : 'Net Wolt+ ROI',
          metricVal: fmtILS(wpNetRoi, true)
        });
      }

      gridEl.innerHTML = dynamicCards.map(c => `
        <div class="bg-white rounded-3xl p-5 shadow-sm border border-slate-200/80 flex flex-col justify-between space-y-3">
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold" style="background:${c.color}15; color:${c.color}">${c.tag}</span>
              <span class="text-2xl shrink-0">${c.icon}</span>
            </div>
            <h3 class="font-black text-sm sm:text-base text-slate-900 leading-snug">${c.title}</h3>
            <p class="text-xs text-slate-600 leading-relaxed">${c.body}</p>
          </div>
          <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-slate-500">${c.metricLabel}</span>
            <span class="text-sm sm:text-base font-black text-slate-900 shrink-0">${c.metricVal}</span>
          </div>
        </div>
      `).join('');

      if (stats.totalServiceFee > 0) {
        const smallCount = stats.orderBaskets.filter(v => v < 80).length;
        dynamicRecs.push({
          icon: '💡',
          title: isHe ? 'חיסכון בדמי תפעול ואיחוד הזמנות' : 'Cut Service Fees by Bundling Small Orders',
          desc: isHe
            ? `שילמת ${fmtILS(stats.totalServiceFee)} בדמי תפעול (${smallCount} הזמנות היו מתחת ל-₪80). ריכוז קניות להזמנות מרוכזות יפחית את עמלות התפעול.`
            : `You paid ${fmtILS(stats.totalServiceFee)} in service fees (${smallCount} orders under ₪80). Bundling smaller orders reduces platform fees.`
        });
      }
      if (stats.totalWoltPlusSaved > 0) {
        dynamicRecs.push({
          icon: '⚡',
          title: isHe ? 'ניצול משלוחי חינם ב-Wolt+' : 'Maximize Wolt+ Free Deliveries',
          desc: isHe
            ? `חסכת עד כה ${fmtILS(stats.totalWoltPlusSaved)} ב-${stats.woltPlusFreeDeliveryOrdersCount} הזמנות עם משלוח חינם של Wolt+. העדפת בתי עסק הכלולים ב-Wolt+ תגדיל את החיסכון החודשי.`
            : `You saved ${fmtILS(stats.totalWoltPlusSaved)} across ${stats.woltPlusFreeDeliveryOrdersCount} Wolt+ free-delivery orders. Prioritizing Wolt+ venues maximizes your ROI.`
        });
      }
      dynamicRecs.push({
        icon: '📊',
        title: isHe ? 'ייצוא תקופתי למעקב תקציבי' : 'Periodic CSV Export for Budget Tracking',
        desc: isHe
          ? 'ניתן להעלות עד 1,500 חשבוניות במצב "הוספת קבצים נוספים" ולייצא קובץ Excel (CSV) מרוכז הכולל תגיות, הערות, קטגוריות ספציפיות וערים מאומתות.'
          : 'Upload up to 1,500 invoices using "Append Additional Files" mode and export an Excel CSV report with tags, notes, specific categories, and verified cities.'
      });

      if (recListEl) {
        recListEl.innerHTML = dynamicRecs.slice(0, 3).map(r => `
          <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <div class="flex items-center gap-2">
              <span class="text-lg shrink-0">${r.icon}</span>
              <span class="font-extrabold text-xs sm:text-sm text-slate-900">${r.title}</span>
            </div>
            <p class="text-xs text-slate-600 leading-relaxed">${r.desc}</p>
          </div>
        `).join('');
      }
    }

    function recalculateAndToastInsights() {
      const stats = computeFullAnalytics();
      renderInsights(stats);
      showToast(
        appState.lang === 'he' ? 'התובנות חושבו מחדש על בסיס החשבוניות שהועלו!' : 'Insights recalculated from your uploaded invoices!',
        '💡'
      );
    }

    // ==================== INVOICES EXPLORER & FILTERING ====================
    function populateCategoryFilterDropdown(stats) {
      const sel = document.getElementById('inv-cat-filter');
      if (!sel) return;
      const cur = sel.value || 'ALL';
      const allLabel = I18N[appState.lang].allCategories;

      const cats = Object.keys(stats.byCategory).filter(c => (stats.byCategory[c].gross - stats.byCategory[c].credits) > 0);
      if (stats.giftCardDocs > 0 && !cats.includes('טעינת Wolt Gift Card')) {
        cats.push('טעינת Wolt Gift Card');
      }

      sel.innerHTML = `<option value="ALL">${escapeHtml(allLabel)} (${cats.length})</option>` + cats.map(c => {
        const label = translateCategory(c);
        return `<option value="${escapeHtml(c)}">${escapeHtml(label)}</option>`;
      }).join('');
      sel.value = cats.includes(cur) ? cur : 'ALL';
    }

    function updateSearchClearBtn() {
      const searchIn = document.getElementById('inv-search-input');
      const clrBtn = document.getElementById('btn-clear-inv-search');
      if (!clrBtn) return;
      const hasText = Boolean(searchIn && searchIn.value.trim().length > 0);
      clrBtn.classList.toggle('hidden', !hasText);
    }

    function onInvoiceSearchInput() {
      updateSearchClearBtn();
      if (invoiceSearchDebounceTimer) clearTimeout(invoiceSearchDebounceTimer);
      invoiceSearchDebounceTimer = setTimeout(() => {
        appState.invoicesVisibleLimit = 50;
        renderInvoicesList();
      }, 120);
    }

    function clearInvoiceSearch() {
      const searchIn = document.getElementById('inv-search-input');
      if (searchIn) searchIn.value = '';
      updateSearchClearBtn();
      appState.invoicesVisibleLimit = 50;
      renderInvoicesList();
    }

    function setQuickTagFilter(tagVal) {
      appState.activeTagFilter = (appState.activeTagFilter === tagVal) ? '' : (tagVal || '');
      appState.invoicesVisibleLimit = 50;
      renderInvoicesList();
    }

    function renderQuickTagChips() {
      const bar = document.getElementById('inv-quick-tag-chips');
      if (!bar) return;
      const isHe = appState.lang === 'he';
      const tagCounts = new Map();
      let missingDateCount = 0;
      let excludedCount = 0;

      appState.records.forEach(r => {
        if (r.date_missing || !r.date) missingDateCount++;
        if (r.manual_exclude) excludedCount++;
        if (Array.isArray(r.tags)) {
          r.tags.forEach(tg => {
            const clean = String(tg || '').trim();
            if (clean) tagCounts.set(clean, (tagCounts.get(clean) || 0) + 1);
          });
        }
      });

      const items = [];
      tagCounts.forEach((cnt, tg) => {
        items.push({ key: tg, label: `🏷️ ${tg} (${cnt})` });
      });
      if (missingDateCount > 0) {
        items.push({ key: '__missing_date__', label: isHe ? `⚠️ ללא תאריך (${missingDateCount})` : `⚠️ Missing Date (${missingDateCount})` });
      }
      if (excludedCount > 0) {
        items.push({ key: '__excluded__', label: isHe ? `🚫 מוחרגים (${excludedCount})` : `🚫 Excluded (${excludedCount})` });
      }

      if (items.length === 0) {
        bar.classList.add('hidden');
        bar.innerHTML = '';
        return;
      }

      bar.classList.remove('hidden');
      bar.innerHTML = `
        <span class="text-[11px] font-bold text-slate-500">${isHe ? 'סינון מהיר:' : 'Quick Filters:'}</span>
        ${items.map(it => {
          const active = appState.activeTagFilter === it.key;
          const cls = active
            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
            : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200';
          return `<button type="button" data-quick-tag="${escapeHtml(it.key)}" class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition ${cls}">${escapeHtml(it.label)}</button>`;
        }).join('')}
      `;
    }

    function toggleBulkSelectMode() {
      appState.bulkSelectMode = !appState.bulkSelectMode;
      if (!appState.bulkSelectMode) appState.selectedDocIdxs = [];
      updateBulkBarUI();
      renderInvoicesList();
    }

    function toggleInvoiceBulkSelect(docIdx, ev) {
      if (ev) ev.stopPropagation();
      const idx = Number(docIdx);
      const pos = appState.selectedDocIdxs.indexOf(idx);
      if (pos >= 0) appState.selectedDocIdxs.splice(pos, 1);
      else appState.selectedDocIdxs.push(idx);
      updateBulkBarUI();
      renderInvoicesList();
    }

    function toggleSelectAllVisibleInvoices() {
      if (!lastVisibleInvoiceDocIdxs.length) return;
      const allSelected = lastVisibleInvoiceDocIdxs.every(id => appState.selectedDocIdxs.includes(id));
      if (allSelected) {
        appState.selectedDocIdxs = appState.selectedDocIdxs.filter(id => !lastVisibleInvoiceDocIdxs.includes(id));
      } else {
        const set = new Set(appState.selectedDocIdxs);
        lastVisibleInvoiceDocIdxs.forEach(id => set.add(id));
        appState.selectedDocIdxs = Array.from(set);
      }
      updateBulkBarUI();
      renderInvoicesList();
    }

    function updateBulkBarUI() {
      const isHe = appState.lang === 'he';
      const bar = document.getElementById('inv-bulk-bar');
      const toggleBtn = document.getElementById('btn-toggle-bulk-mode');
      const countEl = document.getElementById('bulk-selected-count');
      if (bar) bar.classList.toggle('hidden', !appState.bulkSelectMode);
      if (toggleBtn) {
        toggleBtn.className = appState.bulkSelectMode
          ? 'px-3 py-1 rounded-xl bg-[#009DE0] text-white border border-[#009DE0] text-xs font-extrabold transition shadow-sm'
          : 'px-3 py-1 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0077AC] border border-sky-200 text-xs font-extrabold transition';
      }
      if (countEl) {
        const n = appState.selectedDocIdxs.length;
        countEl.textContent = isHe ? `${n} נבחרו` : `${n} selected`;
      }
    }

    function applyBulkTagPrompt() {
      const isHe = appState.lang === 'he';
      if (!appState.selectedDocIdxs.length) {
        showToast(isHe ? 'בחר לפחות חשבונית אחת תחילה' : 'Select at least one invoice first', 'ℹ️');
        return;
      }
      const tag = typeof window.prompt === 'function'
        ? window.prompt(isHe ? 'הזן שם תגית להוספה לחשבוניות שנבחרו (למשל: עבודה, להחזר מעסיק):' : 'Enter tag to add to selected invoices (e.g. Work, Reimbursable):')
        : '';
      const cleanTag = String(tag || '').trim();
      if (!cleanTag) return;
      applyBulkTag(cleanTag);
    }

    function applyBulkTag(cleanTag) {
      const isHe = appState.lang === 'he';
      const selSet = new Set(appState.selectedDocIdxs);
      let updated = 0;
      appState.records.forEach(r => {
        if (selSet.has(r.doc_idx)) {
          if (!Array.isArray(r.tags)) r.tags = [];
          if (!r.tags.includes(cleanTag)) r.tags.push(cleanTag);
          updated++;
        }
      });
      persistStateToLocal();
      renderAll();
      showToast(
        isHe ? `תגית "${cleanTag}" נוספה ל-${updated} חשבוניות` : `Tag "${cleanTag}" added to ${updated} invoices`,
        '🏷️'
      );
    }

    function applyBulkExcludeToggle() {
      const isHe = appState.lang === 'he';
      if (!appState.selectedDocIdxs.length) {
        showToast(isHe ? 'בחר לפחות חשבונית אחת תחילה' : 'Select at least one invoice first', 'ℹ️');
        return;
      }
      const selSet = new Set(appState.selectedDocIdxs);
      const selectedRecs = appState.records.filter(r => selSet.has(r.doc_idx));
      const allCurrentlyExcluded = selectedRecs.every(r => Boolean(r.manual_exclude));
      const targetVal = !allCurrentlyExcluded;
      selectedRecs.forEach(r => { r.manual_exclude = targetVal; });
      persistStateToLocal();
      renderAll();
      showToast(
        targetVal
          ? (isHe ? `${selectedRecs.length} חשבוניות הוחרגו מחישובי ההוצאות` : `${selectedRecs.length} invoices excluded from totals`)
          : (isHe ? `${selectedRecs.length} חשבוניות הוחזרו לחישובי ההוצאות` : `${selectedRecs.length} invoices restored to totals`),
        '🚫'
      );
    }

    function applyBulkDelete() {
      const isHe = appState.lang === 'he';
      if (!appState.selectedDocIdxs.length) {
        showToast(isHe ? 'בחר לפחות חשבונית אחת תחילה' : 'Select at least one invoice first', 'ℹ️');
        return;
      }
      const selSet = new Set(appState.selectedDocIdxs);
      const snapshot = appState.records.map(r => JSON.parse(JSON.stringify(r)));
      const delCount = appState.records.filter(r => selSet.has(r.doc_idx)).length;
      if (!delCount) return;

      appState.records = reconcileAndEnrichDataset(appState.records.filter(r => !selSet.has(r.doc_idx)));
      appState.selectedDocIdxs = [];
      appState.bulkSelectMode = false;
      persistStateToLocal();
      renderAll();
      showUndoToast(
        isHe ? `נמחקו ${delCount} חשבוניות` : `Deleted ${delCount} invoices`,
        '🗑️',
        () => {
          appState.records = reconcileAndEnrichDataset(snapshot);
          persistStateToLocal();
          renderAll();
          showToast(isHe ? `שוחזרו ${delCount} חשבוניות בהצלחה` : `Restored ${delCount} invoices`, '↩️');
        }
      );
    }

    function onInvoiceFilterChanged() {
      updateSearchClearBtn();
      appState.invoicesVisibleLimit = 50;
      renderInvoicesList();
    }

    function loadMoreInvoicesPage() {
      appState.invoicesVisibleLimit += 50;
      renderInvoicesList();
    }

    function showAllInvoicesAtOnce() {
      appState.invoicesVisibleLimit = MAX_RECOMMENDED_INVOICES + 100;
      renderInvoicesList();
    }

    function filterInvoicesByCategory(catKey) {
      switchTab('invoices');
      const grpSel = document.getElementById('inv-group-filter');
      const catSel = document.getElementById('inv-cat-filter');
      const searchIn = document.getElementById('inv-search-input');
      if (grpSel) grpSel.value = 'ALL';
      if (searchIn) searchIn.value = '';
      if (catSel) catSel.value = catKey || 'ALL';
      appState.invoicesVisibleLimit = 50;
      renderInvoicesList();
    }

    function filterInvoicesByMerchant(merchName) {
      filterInvoicesBySearch(merchName);
    }

    function filterInvoicesBySearch(queryText) {
      switchTab('invoices');
      const grpSel = document.getElementById('inv-group-filter');
      const catSel = document.getElementById('inv-cat-filter');
      const searchIn = document.getElementById('inv-search-input');
      if (grpSel) grpSel.value = 'ALL';
      if (catSel) catSel.value = 'ALL';
      if (searchIn) searchIn.value = queryText || '';
      updateSearchClearBtn();
      appState.invoicesVisibleLimit = 50;
      renderInvoicesList();
    }

    function resetInvoiceFilters() {
      const grpSel = document.getElementById('inv-group-filter');
      const catSel = document.getElementById('inv-cat-filter');
      const searchIn = document.getElementById('inv-search-input');
      const sortSel = document.getElementById('inv-sort-select');
      if (grpSel) grpSel.value = 'ALL';
      if (catSel) catSel.value = 'ALL';
      if (searchIn) searchIn.value = '';
      if (sortSel) sortSel.value = 'date_desc';
      appState.activeTagFilter = '';
      updateSearchClearBtn();
      appState.invoicesVisibleLimit = 50;
      renderInvoicesList();
    }

    function renderInvoicesList() {
      const isHe = appState.lang === 'he';
      const filterCard = document.getElementById('invoices-filter-card');
      const pagBar = document.getElementById('invoices-pagination-bar');
      const container = document.getElementById('invoices-list-container');
      const countEl = document.getElementById('inv-explorer-count');

      if (appState.records.length === 0) {
        filterCard?.classList.add('hidden');
        pagBar?.classList.add('hidden');
        if (container) {
          container.innerHTML = `
            <div class="bg-white rounded-3xl p-8 text-center text-slate-500 border border-slate-200 space-y-3">
              <div class="text-4xl">🧾</div>
              <div class="font-black text-base text-slate-900">${isHe ? 'רשימת החשבוניות ריקה כעת' : 'Invoice List Is Currently Empty'}</div>
              <p class="text-xs text-slate-500 max-w-md mx-auto">${isHe ? 'העלה קובצי PDF של חשבוניות כדי לחפש, לסנן ולצפות בקבלות הדיגיטליות המלאות.' : 'Upload your PDF invoices to search, filter, and inspect full digital receipts.'}</p>
              <button onclick="switchTab('upload')" class="px-5 py-2 rounded-2xl bg-[#009DE0] text-white font-extrabold text-xs shadow-sm">
                📤 ${isHe ? 'העלה חשבוניות' : 'Upload Invoices'}
              </button>
            </div>
          `;
        }
        return;
      }

      filterCard?.classList.remove('hidden');
      renderQuickTagChips();
      updateBulkBarUI();
      updateSearchClearBtn();

      const q = (document.getElementById('inv-search-input')?.value || '').trim().toLowerCase();
      const grp = document.getElementById('inv-group-filter')?.value || 'ALL';
      const cat = document.getElementById('inv-cat-filter')?.value || 'ALL';
      const sortBy = document.getElementById('inv-sort-select')?.value || 'date_desc';
      const activeTag = appState.activeTagFilter || '';

      const baseRecords = activeTag === '__excluded__'
        ? appState.records.filter(r => Boolean(r.manual_exclude))
        : getDateFilteredRecords();
      const dateScopedRecords = baseRecords;
      const filtered = dateScopedRecords.filter(r => {
        if (grp !== 'ALL' && r.acct_group !== grp) return false;
        if (cat !== 'ALL' && r.category !== cat) return false;
        if (activeTag) {
          if (activeTag === '__missing_date__') {
            if (!r.date_missing && r.date) return false;
          } else if (activeTag !== '__excluded__') {
            if (!Array.isArray(r.tags) || !r.tags.includes(activeTag)) return false;
          }
        }
        if (q) {
          const payNames = (r.payments || []).map(p => `${p[0]} ${classifySpecificPaymentMethod(p[0], appState.lang)}`).join(' ');
          const cityStr = (r.cityObj && r.cityObj.verified) ? `${r.cityObj.he} ${r.cityObj.en}` : '';
          const itemsStr = Array.isArray(r.items) ? r.items.join(' ') : '';
          const tagsStr = Array.isArray(r.tags) ? r.tags.join(' ') : '';
          const hay = [
            r.norm_place, r.place, r.category, translateCategory(r.category),
            r.doc_num, r.order_id, r.date, r.legal_vendor, r.vendor_addr,
            r.doc_type, cityStr, itemsStr, payNames, tagsStr, r.note
          ].filter(Boolean).join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      filtered.sort((a, b) => {
        if (sortBy === 'date_desc') return (b.isoDate || '').localeCompare(a.isoDate || '') || (b.doc_idx - a.doc_idx);
        if (sortBy === 'date_asc') return (a.isoDate || '').localeCompare(b.isoDate || '') || (a.doc_idx - b.doc_idx);
        if (sortBy === 'total_desc') return b.total - a.total;
        if (sortBy === 'total_asc') return a.total - b.total;
        return a.doc_idx - b.doc_idx;
      });

      // Accurate filtered sum: when viewing ALL groups, avoid double-counting gift card loads and duplicate partial invoices
      let sumFiltered = 0;
      let excludedNonConsumptionCount = 0;
      if (grp === 'ALL') {
        filtered.forEach(r => {
          if (r.acct_group === 'actual_order' || r.acct_group === 'wolt_plus_sub') {
            sumFiltered += Number(r.total || 0);
          } else if (r.acct_group === 'credit_or_cancel' && r.doc_type === 'הודעת זיכוי') {
            sumFiltered -= Number(r.total || 0);
          } else {
            excludedNonConsumptionCount++;
          }
        });
      } else {
        sumFiltered = filtered.reduce((acc, r) => acc + (r.acct_group === 'credit_or_cancel' ? -Number(r.total || 0) : Number(r.total || 0)), 0);
      }
      if (countEl) {
        const sumLabel = grp === 'ALL'
          ? (isHe ? 'צריכה נטו בסינון:' : 'Net Consumption:')
          : (isHe ? 'סה"כ בסינון:' : 'Filtered Sum:');
        const exclNote = (grp === 'ALL' && excludedNonConsumptionCount > 0)
          ? (isHe ? ` (ללא ${excludedNonConsumptionCount} טעינות/כפילויות)` : ` (excl. ${excludedNonConsumptionCount} loads/dupes)`)
          : '';
        countEl.innerHTML = isHe
          ? `נמצאו <strong>${filtered.length}</strong> מתוך ${dateScopedRecords.length} מסמכים • ${sumLabel} <strong>${fmtILS(sumFiltered)}</strong>${exclNote}`
          : `Found <strong>${filtered.length}</strong> of ${dateScopedRecords.length} documents • ${sumLabel} <strong>${fmtILS(sumFiltered)}</strong>${exclNote}`;
      }

      const grpBadgeMap = {
        actual_order: { he: 'הזמנה בפועל', en: 'Actual Order', cls: 'bg-sky-50 text-[#009DE0] border-sky-200' },
        gift_card_purchase: { he: 'טעינת גיפט קארד', en: 'Gift Card Load', cls: 'bg-teal-50 text-teal-700 border-teal-200' },
        wolt_plus_sub: { he: 'מינוי Wolt+', en: 'Wolt+ Sub', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
        duplicate_partial_invoice: { he: 'כפילות חלקית (מסונן)', en: 'Duplicate Partial (Filtered)', cls: 'bg-amber-50 text-amber-800 border-amber-300' },
        credit_or_cancel: { he: 'זיכוי / ביטול', en: 'Credit / Cancel', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
      };

      if (!container) return;
      if (typeof renderActiveFilterChips === 'function') renderActiveFilterChips();

      if (filtered.length === 0) {
        lastVisibleInvoiceDocIdxs = [];
        pagBar?.classList.add('hidden');
        container.innerHTML = `
          <div class="bg-white rounded-3xl p-8 text-center text-slate-500 border border-slate-200">
            <div class="text-3xl mb-2">🔍</div>
            <div class="font-bold text-sm">${isHe ? 'לא נמצאו חשבוניות התואמות לסינון' : 'No invoices match the current filter'}</div>
          </div>
        `;
        return;
      }

      const visibleSlice = filtered.slice(0, appState.invoicesVisibleLimit);
      lastVisibleInvoiceDocIdxs = visibleSlice.map(r => Number(r.doc_idx));
      if (pagBar) {
        const hasMore = filtered.length > visibleSlice.length;
        pagBar.classList.toggle('hidden', !hasMore);
        const pagTxt = document.getElementById('pagination-status-text');
        if (pagTxt) {
          pagTxt.textContent = isHe
            ? `מציג ${visibleSlice.length} מתוך ${filtered.length} חשבוניות`
            : `Showing ${visibleSlice.length} of ${filtered.length} invoices`;
        }
      }

      container.innerHTML = visibleSlice.map(r => {
        const meta = getCategoryMeta(r.category);
        const color = safeCssColor(meta.color);
        const gBadge = grpBadgeMap[r.acct_group] || grpBadgeMap.actual_order;
        const isNeg = r.acct_group === 'credit_or_cancel';
        const dispPlace = escapeHtml(translateMerchant(r.norm_place || r.place));
        const dispDocType = escapeHtml(translateDocType(r.doc_type));
        const cityStr = (r.cityObj && r.cityObj.verified) ? ` • 📍 ${escapeHtml(isHe ? r.cityObj.he : r.cityObj.en)}` : '';
        const wpSaveStr = r.computed_wolt_plus_saving > 0 ? ` • ⚡ ${isHe ? 'חיסכון משלוח:' : 'Saved:'} ₪${Number(r.computed_wolt_plus_saving).toFixed(2)}` : '';
        const paySummary = (r.payments || []).map(p => `${escapeHtml(classifySpecificPaymentMethod(p[0], appState.lang))} (${fmtILS(p[1])})`).join(' + ') || (isHe ? 'חיוב אוטומטי / ₪0' : 'Auto / ₪0');
        const dateBadge = r.date_missing || !r.date
          ? `<span class="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold text-[10px]">⚠️ ${isHe ? 'ללא תאריך' : 'No Date'}</span>`
          : `📅 <span class="ltr-num">${escapeHtml(r.date)} ${escapeHtml(r.time || '')}</span>`;

        const friendBadge = r.is_friend_expense
          ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">👥 ${escapeHtml(r.person_name || (isHe ? 'חבר' : 'Friend'))}</span>`
          : '';
        const manualExclBadge = r.manual_exclude
          ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">🚫 ${isHe ? 'מוחרג' : 'Excluded'}</span>`
          : '';
        const tagBadges = Array.isArray(r.tags) && r.tags.length > 0
          ? r.tags.map(tg => `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">🏷️ ${escapeHtml(tg)}</span>`).join('')
          : '';
        const noteSnippet = r.note
          ? `<div class="text-[11px] text-sky-700 font-medium truncate">📝 ${escapeHtml(r.note)}</div>`
          : '';

        const isSelected = appState.bulkSelectMode && appState.selectedDocIdxs.includes(Number(r.doc_idx));
        const bulkCheckboxHtml = appState.bulkSelectMode
          ? `<input type="checkbox" ${isSelected ? 'checked' : ''} onclick="toggleInvoiceBulkSelect(${Number(r.doc_idx)}, event)" aria-label="Select invoice" class="w-4 h-4 accent-[#009DE0] shrink-0 cursor-pointer" />`
          : '';
        const cardClickAction = appState.bulkSelectMode
          ? `toggleInvoiceBulkSelect(${Number(r.doc_idx)}, event)`
          : `openReceiptModal(${Number(r.doc_idx)})`;

        return `
          <div tabindex="0" role="button" onclick="${cardClickAction}" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();${cardClickAction};}" class="bg-white hover:bg-sky-50/40 focus:outline-none focus:ring-2 focus:ring-[#009DE0] cursor-pointer rounded-2xl p-3.5 shadow-sm border ${isSelected ? 'border-[#009DE0] ring-2 ring-sky-200' : 'border-slate-200/80'} transition flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0 flex-1">
              ${bulkCheckboxHtml}
              <div class="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0" style="background:${color}18; color:${color}">
                ${escapeHtml(meta.icon)}
              </div>
              <div class="min-w-0 space-y-0.5 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="font-extrabold text-xs sm:text-sm text-slate-900">${dispPlace}</span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${gBadge.cls}">${isHe ? gBadge.he : gBadge.en}</span>
                  ${friendBadge}${manualExclBadge}${tagBadges}
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">${escapeHtml(translateCategory(r.category))}</span>
                </div>
                <div class="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span>📄 ${dispDocType} #${escapeHtml(r.doc_num || '-')}</span>
                  <span>•</span>
                  <span>${dateBadge}${cityStr}${wpSaveStr}</span>
                  <span>•</span>
                  <span>💳 ${paySummary}</span>
                </div>
                ${noteSnippet}
              </div>
            </div>
            <div class="text-end shrink-0">
              <div class="text-sm sm:text-base font-black ${isNeg ? 'text-rose-600' : 'text-slate-900'}">
                ${fmtILS(isNeg ? -r.total : r.total)}
              </div>
              <div class="text-[10px] text-slate-400">
                ${isHe ? `עמ' ${escapeHtml(r.pages)}` : `p. ${escapeHtml(r.pages)}`} • #${Number(r.doc_idx)}
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    // ==================== MANUAL CATEGORY OVERRIDE & PERSISTENT MERCHANT RULES ====================
    function saveManualCategoryForReceipt(docIdx) {
      const rec = appState.records.find(r => r.doc_idx === docIdx);
      if (!rec) return;
      const selEl = document.getElementById('modal-cat-select');
      const customInp = document.getElementById('modal-cat-custom-input');
      const ruleChk = document.getElementById('modal-cat-apply-merchant');
      const chosen = (customInp && customInp.value.trim()) ? customInp.value.trim() : (selEl ? selEl.value : '');
      if (!chosen) return;

      rec.manual_category = chosen;
      const applyAll = ruleChk && ruleChk.checked;
      if (applyAll && rec.norm_place) {
        appState.customCategoryRules[rec.norm_place] = chosen;
        appState.records.forEach(r => {
          if (r.norm_place === rec.norm_place) r.manual_category = chosen;
        });
      }

      reconcileAndEnrichDataset(appState.records);
      persistStateToLocal();
      renderAll();
      openReceiptModal(rec.doc_idx);
      showToast(
        applyAll
          ? (appState.lang === 'he' ? `כלל קבוע נשמר: "${rec.norm_place}" ← ${chosen}` : `Rule saved: "${rec.norm_place}" → ${chosen}`)
          : (appState.lang === 'he' ? `הקטגוריה עודכנה ל-${chosen}` : `Category updated to ${chosen}`),
        '🏷️'
      );
    }

    // ==================== MODALS & NAVIGATION ====================
    function openReceiptModal(docIdx) {
      const rec = appState.records.find(r => r.doc_idx === docIdx);
      if (!rec) return;
      const isHe = appState.lang === 'he';

      document.getElementById('modal-doc-badge').textContent = `${translateDocType(rec.doc_type)} #${rec.doc_num || '-'}`;
      document.getElementById('modal-place-title').textContent = translateMerchant(rec.norm_place || rec.place);
      document.getElementById('modal-vendor-sub').textContent = rec.legal_vendor
        ? `${rec.legal_vendor} ${rec.vendor_addr ? '• ' + rec.vendor_addr : ''}`
        : (rec.billing_period ? `${isHe ? 'תקופת חיוב:' : 'Billing Period:'} ${rec.billing_period}` : '');

      const payLines = (rec.payments || []).map(p => `
        <div class="flex justify-between gap-2 py-1 border-b border-slate-100">
          <span class="text-slate-700 font-medium">${escapeHtml(classifySpecificPaymentMethod(p[0], appState.lang))} <span class="text-slate-400 text-[10px]">(${escapeHtml(p[0])})</span></span>
          <span class="font-bold text-slate-900 shrink-0">${fmtILS(p[1])}</span>
        </div>
      `).join('') || `<div class="text-slate-400">${isHe ? 'ללא פירוט אמצעי תשלום נפרד' : 'No separate payment split'}</div>`;

      const verifiedCityText = (rec.cityObj && rec.cityObj.verified)
        ? escapeHtml(isHe ? rec.cityObj.he : rec.cityObj.en)
        : (isHe ? 'לא צוינה עיר פיזית' : 'No physical city listed');

      const dateDisplay = (rec.date_missing || !rec.date)
        ? `<span class="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-extrabold">⚠️ ${isHe ? 'תאריך לא זוהה בחשבונית' : 'Date not detected'}</span>`
        : `<span class="ltr-num">${escapeHtml(rec.date)} ${escapeHtml(rec.time || '')}</span>`;

      const rows = [
        [isHe ? 'מספר מסמך ב-PDF' : 'Document Index & Pages', `#${Number(rec.doc_idx)} (${isHe ? 'עמודים' : 'pages'} ${escapeHtml(rec.pages)})`],
        [isHe ? 'מזהה הזמנה (Order ID)' : 'Order ID (Hex)', `<span class="font-mono text-[11px]">${escapeHtml(rec.order_id || '-')}</span>`],
        [isHe ? 'תאריך ושעה' : 'Date & Time', dateDisplay],
        [isHe ? 'קטגוריה ספציפית' : 'Specific Category', escapeHtml(translateCategory(rec.category))],
        [isHe ? 'עיר מאומתת' : 'Verified City', verifiedCityText],
        [isHe ? 'סוג הזמנה' : 'Order Type', escapeHtml(rec.order_type || '-')],
        [isHe ? 'דמי משלוח בסיס / הנחה' : 'Base Delivery / Discount', `${fmtILS(rec.deliv_fee_base)} / ${fmtILS(rec.deliv_fee_discount)}`],
        [isHe ? 'חיסכון משלוח חינם ב-Wolt+' : 'Wolt+ Free Delivery Saving', fmtILS(rec.computed_wolt_plus_saving || 0)],
        [isHe ? 'דמי תפעול' : 'Service Fee', fmtILS(rec.service_fee)],
        [isHe ? 'טיפ לשליח' : 'Courier Tip', fmtILS(rec.tip)]
      ];

      // Build extracted items section (filtered, cleaned of modifiers/VAT, deduplicated & showing qty)
      const itemsList = [];
      if (Array.isArray(rec.items)) {
        let prevNorm = '';
        rec.items.forEach(rawIt => {
          const cleanIt = cleanItemLineText(String(rawIt || ''));
          if (isOrderModifierOrNoiseItem(cleanIt, String(rawIt || ''), false)) return;
          const normKey = cleanIt.toLowerCase().replace(/[\s"'׳״`]/g, '');
          if (prevNorm && normKey === prevNorm && /(?:0|17|18|20)(?:\.\d{1,2})?%/.test(String(rawIt || ''))) {
            prevNorm = '';
            return;
          }
          prevNorm = normKey;
          const qty = (rec.item_qtys && Number(rec.item_qtys[cleanIt]) > 1) ? Number(rec.item_qtys[cleanIt]) : 1;
          itemsList.push({ name: cleanIt, qty });
        });
      }
      const itemsHtml = itemsList.length > 0
        ? `<div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <div class="font-extrabold text-slate-900">🍽️ ${isHe ? `פריטים שזוהו בהזמנה (${itemsList.length}):` : `Extracted Order Items (${itemsList.length}):`}</div>
            <ul class="space-y-1 ps-4 list-disc text-slate-700">
              ${itemsList.map(it => `<li>${escapeHtml(it.name)}${it.qty > 1 ? ` <span class="px-1.5 py-0.5 rounded-md bg-sky-100 text-[#0077AC] font-extrabold text-[10px] ltr-num">×${it.qty}</span>` : ''}</li>`).join('')}
            </ul>
          </div>`
        : '';

      // Build manual category override controls
      const allCatChoices = Array.from(new Set([
        ...SPECIFIC_CATEGORY_RULES.map(r => r.he),
        ...Object.keys(appState.dynamicCategoriesMap || {})
      ]));
      const catOptionsHtml = allCatChoices.map(c =>
        `<option value="${escapeHtml(c)}" ${c === rec.category ? 'selected' : ''}>${escapeHtml(translateCategory(c))}</option>`
      ).join('');
      const hasMerchantRule = Boolean(appState.customCategoryRules && rec.norm_place && appState.customCategoryRules[rec.norm_place]);

      const presetTags = isHe ? ['עבודה', 'להחזר מעסיק', 'אירוח', 'אישי'] : ['Work', 'Reimbursable', 'Hosting', 'Personal'];
      const currentTags = Array.isArray(rec.tags) ? rec.tags : [];
      const presetTagButtonsHtml = presetTags.map(tg => {
        const active = currentTags.includes(tg);
        return `<button type="button" onclick="toggleReceiptTag(${Number(rec.doc_idx)}, '${escapeHtml(tg)}')" class="px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${active ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'}">${active ? '✓ ' : '+ '}${escapeHtml(tg)}</button>`;
      }).join('');
      const extraTagsHtml = currentTags.filter(tg => !presetTags.includes(tg)).map(tg =>
        `<button type="button" onclick="toggleReceiptTag(${Number(rec.doc_idx)}, '${escapeHtml(tg)}')" class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-600 text-white border border-emerald-600 transition">✓ ${escapeHtml(tg)} ✕</button>`
      ).join('');

      document.getElementById('modal-receipt-body').innerHTML = `
        <div class="space-y-1.5 bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
          ${rows.map(([k, v]) => `
            <div class="flex items-center justify-between gap-2 py-0.5">
              <span class="text-slate-500">${k}:</span>
              <span class="font-bold text-slate-900 text-end">${v}</span>
            </div>
          `).join('')}
        </div>
        ${itemsHtml}
        <div class="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
          <div class="font-extrabold text-slate-900">📝 ${isHe ? 'תגיות, הערה והחרגה מחישובים:' : 'Tags, Note & Manual Exclude:'}</div>
          <div class="flex flex-wrap gap-1.5">${presetTagButtonsHtml}${extraTagsHtml}</div>
          <div class="flex flex-wrap gap-1.5">
            <input type="text" id="modal-custom-tag-input" placeholder="${isHe ? 'תגית מותאמת (למשל נסיעת עבודה)...' : 'Custom tag...'}" class="flex-1 min-w-[130px] rounded-xl bg-white border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800" />
            <input type="text" id="modal-note-input" value="${escapeHtml(rec.note || '')}" placeholder="${isHe ? 'הערה אישית לחשבונית...' : 'Personal note...'}" class="flex-1 min-w-[140px] rounded-xl bg-white border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800" />
          </div>
          <label class="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
            <input type="checkbox" id="modal-manual-exclude" ${rec.manual_exclude ? 'checked' : ''} class="accent-rose-600" />
            <span>${isHe ? 'החרג חשבונית זו מחישובי ההוצאות (הוצאת חבר / לא אישי)' : 'Exclude this invoice from personal spend totals (friend / non-personal)'}</span>
          </label>
          <button type="button" onclick="saveReceiptMetadata(${Number(rec.doc_idx)})" class="w-full py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition">
            💾 ${isHe ? 'שמור תגיות והערה' : 'Save Tags & Note'}
          </button>
        </div>
        <div class="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2">
          <div class="font-extrabold text-slate-900">🏷️ ${isHe ? 'עריכת קטגוריה וכלל סיווג קבוע:' : 'Edit Category & Merchant Rule:'}</div>
          <div class="flex flex-wrap gap-1.5">
            <select id="modal-cat-select" class="flex-1 min-w-[140px] rounded-xl bg-white border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-800">
              ${catOptionsHtml}
            </select>
            <input type="text" id="modal-cat-custom-input" placeholder="${isHe ? 'או שם קטגוריה חדשה...' : 'Or new category name...'}" class="flex-1 min-w-[140px] rounded-xl bg-white border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800" />
          </div>
          <label class="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
            <input type="checkbox" id="modal-cat-apply-merchant" ${hasMerchantRule ? 'checked' : ''} class="accent-[#009DE0]" />
            <span>${isHe ? `סווג תמיד את "${escapeHtml(rec.norm_place || rec.place)}" תחת קטגוריה זו` : `Always classify "${escapeHtml(rec.norm_place || rec.place)}" under this category`}</span>
          </label>
          <button onclick="saveManualCategoryForReceipt(${Number(rec.doc_idx)})" class="w-full py-1.5 rounded-xl bg-[#009DE0] hover:bg-[#0077AC] text-white font-extrabold text-xs transition">
            💾 ${isHe ? 'שמור ועדכן סיווג' : 'Save Category Update'}
          </button>
        </div>
        <div class="p-3 rounded-2xl bg-sky-50/60 border border-sky-200/80 space-y-1">
          <div class="font-extrabold text-slate-900 mb-1">${isHe ? 'אמצעי תשלום ספציפיים בעסקה:' : 'Specific Payment Methods Used:'}</div>
          ${payLines}
        </div>
        <div class="p-3 rounded-2xl bg-slate-900 text-white flex items-center justify-between">
          <span class="font-bold text-xs">${isHe ? 'סה"כ במסמך (כולל מע"מ):' : 'Document Total (incl. VAT):'}</span>
          <span class="text-base font-black">${fmtILS(rec.total)}</span>
        </div>
        <details class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
          <summary class="font-extrabold text-slate-800 cursor-pointer select-none">✏️ ${isHe ? 'תיקון ידני של תאריך או סכום' : 'Manually Edit Date or Amount'}</summary>
          <div class="grid grid-cols-2 gap-2 pt-2">
            <label class="space-y-1">
              <span class="text-[11px] font-bold text-slate-500">${isHe ? 'תאריך:' : 'Date:'}</span>
              <input type="date" id="modal-edit-date" value="${escapeHtml(rec.isoDate || '')}" class="w-full rounded-xl bg-white border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-900 ltr-num" />
            </label>
            <label class="space-y-1">
              <span class="text-[11px] font-bold text-slate-500">${isHe ? 'סכום (₪):' : 'Total (₪):'}</span>
              <input type="number" step="0.01" min="0" id="modal-edit-total" value="${Number(rec.total || 0).toFixed(2)}" class="w-full rounded-xl bg-white border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-900 ltr-num" />
            </label>
          </div>
          <button type="button" onclick="saveReceiptEdits(${Number(rec.doc_idx)})" class="w-full py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-extrabold text-xs transition">
            💾 ${isHe ? 'שמור תיקון תאריך / סכום' : 'Save Date / Amount Correction'}
          </button>
        </details>
        <div class="pt-1 flex justify-end">
          <button onclick="deleteSingleRecord(${Number(rec.doc_idx)})" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition">
            🗑️ ${isHe ? 'מחק חשבונית זו מהמסד' : 'Delete This Invoice'}
          </button>
        </div>
      `;

      document.getElementById('receipt-modal').classList.remove('hidden');
    }

    function saveReceiptEdits(docIdx) {
      const rec = appState.records.find(r => r.doc_idx === docIdx);
      if (!rec) return;
      const isHe = appState.lang === 'he';
      const dateInp = document.getElementById('modal-edit-date');
      const totalInp = document.getElementById('modal-edit-total');
      if (dateInp && dateInp.value && /^\d{4}-\d{2}-\d{2}$/.test(dateInp.value)) {
        const [y, m, d] = dateInp.value.split('-');
        rec.date = `${d}.${m}.${y}`;
      }
      if (totalInp && totalInp.value !== '') {
        const parsedTot = Number(totalInp.value);
        if (Number.isFinite(parsedTot) && parsedTot >= 0) {
          rec.total = Number(parsedTot.toFixed(2));
        }
      }
      reconcileAndEnrichDataset(appState.records);
      persistStateToLocal();
      renderAll();
      openReceiptModal(rec.doc_idx);
      showToast(isHe ? 'תאריך וסכום החשבונית עודכנו בהצלחה' : 'Invoice date & amount updated', '✏️');
    }

    function toggleReceiptTag(docIdx, tagName) {
      const rec = appState.records.find(r => r.doc_idx === docIdx);
      if (!rec || !tagName) return;
      if (!Array.isArray(rec.tags)) rec.tags = [];
      const idx = rec.tags.indexOf(tagName);
      if (idx >= 0) rec.tags.splice(idx, 1);
      else rec.tags.push(tagName);
      persistStateToLocal();
      renderInvoicesList();
      openReceiptModal(docIdx);
    }

    function saveReceiptMetadata(docIdx) {
      const rec = appState.records.find(r => r.doc_idx === docIdx);
      if (!rec) return;
      const tagInp = document.getElementById('modal-custom-tag-input');
      const noteInp = document.getElementById('modal-note-input');
      const exclChk = document.getElementById('modal-manual-exclude');
      if (!Array.isArray(rec.tags)) rec.tags = [];
      const newTag = tagInp ? tagInp.value.trim() : '';
      if (newTag && !rec.tags.includes(newTag)) rec.tags.push(newTag);
      rec.note = noteInp ? noteInp.value.trim() : (rec.note || '');
      rec.manual_exclude = Boolean(exclChk && exclChk.checked);
      persistStateToLocal();
      renderAll();
      openReceiptModal(docIdx);
      showToast(
        appState.lang === 'he' ? 'התגיות, ההערה וסטטוס ההחרגה נשמרו!' : 'Tags, note & exclusion saved!',
        '📝'
      );
    }

    function deleteSingleRecord(docIdx) {
      const rec = appState.records.find(r => r.doc_idx === docIdx);
      if (!rec) return;
      const isHe = appState.lang === 'he';
      const snapshot = appState.records.map(r => JSON.parse(JSON.stringify(r)));
      const merchLabel = translateMerchant(rec.norm_place || rec.place || '');
      appState.records = reconcileAndEnrichDataset(appState.records.filter(r => r.doc_idx !== docIdx));
      hideReceiptModal();
      persistStateToLocal();
      renderAll();
      showUndoToast(
        isHe ? `החשבונית מ-"${merchLabel}" הוסרה` : `Deleted invoice from "${merchLabel}"`,
        '🗑️',
        () => {
          appState.records = reconcileAndEnrichDataset(snapshot);
          persistStateToLocal();
          renderAll();
          showToast(isHe ? 'החשבונית שוחזרה בהצלחה' : 'Invoice restored', '↩️');
        }
      );
    }

    // ==================== MERCHANT DRILLDOWN MODAL ====================
    function openMerchantModal(merchName) {
      const modal = document.getElementById('merchant-modal');
      if (!modal || !merchName) return;
      const stats = computeFullAnalytics();
      const m = stats.byMerchant && stats.byMerchant[merchName];
      if (!m) {
        filterInvoicesByMerchant(merchName);
        return;
      }
      currentMerchantModalName = merchName;
      const isHe = appState.lang === 'he';
      const meta = getCategoryMeta(m.cat);
      const color = safeCssColor(meta.color);
      const net = Number((m.gross - m.credits).toFixed(2));
      const ordersCount = Math.max(1, m.orders.size);
      const avgBasket = net / ordersCount;

      const iconEl = document.getElementById('merchant-modal-icon');
      const titleEl = document.getElementById('merchant-modal-title');
      const subEl = document.getElementById('merchant-modal-sub');
      const bodyEl = document.getElementById('merchant-modal-body');

      if (iconEl) {
        iconEl.textContent = meta.icon;
        iconEl.style.background = `${color}18`;
        iconEl.style.color = color;
      }
      if (titleEl) titleEl.textContent = translateMerchant(merchName);
      if (subEl) {
        const cityStr = (m.cityObj && m.cityObj.verified) ? ` • 📍 ${isHe ? m.cityObj.he : m.cityObj.en}` : '';
        subEl.textContent = `${isHe ? meta.he : meta.en}${cityStr}`;
      }

      // Compute average ordering frequency in days
      const uniqueDates = Array.from(new Set(m.dates || [])).sort();
      let freqText = isHe ? 'הזמנה בודדת' : 'Single order';
      if (uniqueDates.length >= 2) {
        const firstDt = new Date(uniqueDates[0] + 'T12:00:00');
        const lastDt = new Date(uniqueDates[uniqueDates.length - 1] + 'T12:00:00');
        const spanDays = Math.max(1, Math.round((lastDt - firstDt) / 86400000));
        const avgEvery = Math.max(1, Math.round(spanDays / (uniqueDates.length - 1)));
        freqText = isHe ? `כל ~${avgEvery} ימים` : `Every ~${avgEvery} days`;
      }

      // Top 3 ordered dishes at this merchant
      const topDishes = Object.entries(m.items || {})
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

      const dishesHtml = topDishes.length > 0 ? `
        <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
          <div class="font-extrabold text-slate-900">🍽️ ${isHe ? 'המנות המוזמנות ביותר כאן:' : 'Your Top Dishes Here:'}</div>
          ${topDishes.map(([dish, cnt], i) => `
            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-700 font-semibold truncate">#${i + 1} ${escapeHtml(dish)}</span>
              <span class="px-2 py-0.5 rounded-full bg-sky-100 text-[#0077AC] font-extrabold text-[10px] shrink-0 ltr-num">${cnt}×</span>
            </div>
          `).join('')}
        </div>
      ` : '';

      // Monthly spend bars at this merchant
      const mMonths = Object.entries(m.byMonth || {}).filter(([, val]) => val > 0).sort((a, b) => a[0].localeCompare(b[0])).slice(-6);
      const maxMo = mMonths.length ? Math.max(...mMonths.map(x => x[1])) : 1;
      const monthlyHtml = mMonths.length > 0 ? `
        <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div class="font-extrabold text-slate-900">📅 ${isHe ? 'הוצאה חודשית בבית עסק זה:' : 'Monthly Spend at This Venue:'}</div>
          <div class="space-y-1.5">
            ${mMonths.map(([ym, val]) => {
              const [y, mo] = ym.split('-');
              const pct = Math.max(8, Math.round((val / maxMo) * 100));
              return `
                <div class="flex items-center gap-2 text-[11px]">
                  <span class="w-12 font-bold text-slate-500 ltr-num shrink-0">${mo}/${y.slice(2)}</span>
                  <div class="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div class="h-full bg-[#009DE0] rounded-full" style="width:${pct}%"></div>
                  </div>
                  <span class="font-extrabold text-slate-900 shrink-0">${fmtILS(val)}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : '';

      if (bodyEl) {
        bodyEl.innerHTML = `
          <div class="grid grid-cols-2 gap-2">
            <div class="p-3 rounded-2xl bg-sky-50/70 border border-sky-200/80">
              <div class="text-[10px] font-bold text-slate-500">${isHe ? 'סה"כ נטו' : 'Total Net Spend'}</div>
              <div class="text-base font-black text-slate-900 mt-0.5">${fmtILS(net)}</div>
            </div>
            <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div class="text-[10px] font-bold text-slate-500">${isHe ? 'הזמנות / סל ממוצע' : 'Orders / Avg Basket'}</div>
              <div class="text-sm font-black text-slate-900 mt-0.5">${ordersCount} • ${fmtILS(avgBasket)}</div>
            </div>
            <div class="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div class="text-[10px] font-bold text-slate-500">${isHe ? 'תדירות הזמנה' : 'Order Frequency'}</div>
              <div class="font-extrabold text-slate-800 mt-0.5">${escapeHtml(freqText)}</div>
            </div>
            <div class="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div class="text-[10px] font-bold text-slate-500">${isHe ? 'הזמנה אחרונה' : 'Last Order'}</div>
              <div class="font-extrabold text-slate-800 mt-0.5 ltr-num">${uniqueDates.length ? escapeHtml(uniqueDates[uniqueDates.length - 1].split('-').reverse().join('.')) : '-'}</div>
            </div>
          </div>
          ${dishesHtml}
          ${monthlyHtml}
        `;
      }

      modal.classList.remove('hidden');
    }

    function hideMerchantModal() {
      const m = document.getElementById('merchant-modal');
      if (m) m.classList.add('hidden');
    }

    function closeMerchantModal(e) {
      if (e.target.id === 'merchant-modal') hideMerchantModal();
    }

    function viewCurrentMerchantInvoices() {
      const name = currentMerchantModalName;
      hideMerchantModal();
      if (name) filterInvoicesByMerchant(name);
    }

    // ==================== WOLT WRAPPED SHAREABLE SUMMARY CARD ====================
    function openWrappedModal() {
      const isHe = appState.lang === 'he';
      if (appState.records.length === 0) {
        showToast(isHe ? 'העלה חשבוניות תחילה כדי ליצור Wolt Wrapped' : 'Upload invoices first to generate Wolt Wrapped', 'ℹ️');
        return;
      }
      const modal = document.getElementById('wrapped-modal');
      if (!modal) return;
      modal.classList.remove('hidden');
      renderWrappedCanvas(computeFullAnalytics(), true);
    }

    function hideWrappedModal() {
      const m = document.getElementById('wrapped-modal');
      if (m) m.classList.add('hidden');
    }

    function closeWrappedModal(e) {
      if (e.target.id === 'wrapped-modal') hideWrappedModal();
    }

    function drawWrappedContent(canvas, stats, logoImg) {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const W = canvas.width;
      const H = canvas.height;
      const isHe = appState.lang === 'he';

      // Background gradient
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#0F172A');
      bg.addColorStop(0.5, '#005B8A');
      bg.addColorStop(1, '#009DE0');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Decorative translucent glow orbs
      ctx.save();
      ctx.fillStyle = 'rgba(255, 48, 8, 0.22)';
      ctx.beginPath();
      ctx.arc(W - 110, 140, 220, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.beginPath();
      ctx.arc(120, H - 180, 260, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const drawRoundedRect = (x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
      };

      // Top Header: Yuho Mascot Logo + Title
      ctx.textAlign = 'center';
      if (logoImg) {
        ctx.save();
        drawRoundedRect(W / 2 - 72, 64, 144, 144, 34);
        ctx.clip();
        ctx.drawImage(logoImg, W / 2 - 72, 64, 144, 144);
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 4;
        drawRoundedRect(W / 2 - 72, 64, 144, 144, 34);
        ctx.stroke();
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 54px Heebo, Inter, sans-serif';
      ctx.fillText('WoltPulse Wrapped', W / 2, 272);

      // Date span pill
      const mKeys = Object.keys(stats.byMonth || {}).sort();
      const spanText = mKeys.length >= 2
        ? `${mKeys[0].split('-').reverse().join('/')} – ${mKeys[mKeys.length - 1].split('-').reverse().join('/')}`
        : (mKeys.length === 1 ? mKeys[0].split('-').reverse().join('/') : (isHe ? 'כל התקופה' : 'All Time'));
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      drawRoundedRect(W / 2 - 190, 294, 380, 46, 23);
      ctx.fill();
      ctx.fillStyle = '#E0F2FE';
      ctx.font = '700 24px Heebo, Inter, sans-serif';
      ctx.fillText(spanText, W / 2, 325);

      // Hero Stat Card: Total Net Spend + Orders
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      drawRoundedRect(70, 376, W - 140, 210, 34);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#BAE6FD';
      ctx.font = '700 28px Heebo, Inter, sans-serif';
      ctx.fillText(isHe ? 'סה״כ צריכה נטו' : 'TOTAL NET CONSUMPTION', W / 2, 428);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 76px Heebo, Inter, sans-serif';
      ctx.fillText(`₪${Number(stats.totalConsumptionNet || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`, W / 2, 514);

      const merchCount = Object.keys(stats.byMerchant || {}).length;
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '700 24px Heebo, Inter, sans-serif';
      ctx.fillText(
        isHe
          ? `${stats.uniqueConsumptionOrders} הזמנות • ${merchCount} בתי עסק שונים`
          : `${stats.uniqueConsumptionOrders} Orders • ${merchCount} Distinct Merchants`,
        W / 2,
        560
      );

      // Compute Highlights
      const topMerch = Object.entries(stats.byMerchant || {})
        .map(([n, v]) => ({ name: translateMerchant(n), net: v.gross - v.credits, orders: v.orders.size }))
        .sort((a, b) => b.orders - a.orders || b.net - a.net)[0];
      const topDish = Object.values(stats.byItem || {}).sort((a, b) => b.count - a.count)[0];
      const dayNames = isHe ? ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'] : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      let peakDay = 0;
      for (let d = 1; d < 7; d++) if ((stats.byWeekday[d] || 0) > (stats.byWeekday[peakDay] || 0)) peakDay = d;
      const wpNetRoi = Number(((stats.totalWoltPlusSaved || 0) - (stats.woltPlusGross || 0)).toFixed(0));

      const trunc = (s, n) => {
        const str = String(s || '-');
        return str.length > n ? str.slice(0, n - 1) + '…' : str;
      };

      const cards = [
        {
          icon: '🏆',
          lbl: isHe ? 'המקום הקבוע #1' : '#1 FAVORITE SPOT',
          val: topMerch ? trunc(topMerch.name, 22) : '-',
          sub: topMerch ? (isHe ? `${topMerch.orders} הזמנות • ₪${Math.round(topMerch.net).toLocaleString('en-US')}` : `${topMerch.orders} orders • ₪${Math.round(topMerch.net).toLocaleString('en-US')}`) : ''
        },
        {
          icon: '🍽️',
          lbl: isHe ? 'המנה המוזמנת #1' : '#1 TOP DISH',
          val: topDish ? trunc(topDish.name, 22) : '-',
          sub: topDish ? (isHe ? `הוזמנה ${topDish.count} פעמים` : `Ordered ${topDish.count} times`) : ''
        },
        {
          icon: '📅',
          lbl: isHe ? 'יום השיא שלך' : 'PEAK ORDER DAY',
          val: isHe ? `יום ${dayNames[peakDay]}` : dayNames[peakDay],
          sub: `₪${Math.round(stats.byWeekday[peakDay] || 0).toLocaleString('en-US')}`
        },
        {
          icon: '⚡',
          lbl: isHe ? 'חיסכון Wolt+' : 'WOLT+ SAVINGS',
          val: `₪${Math.round(stats.totalWoltPlusSaved || 0).toLocaleString('en-US')}`,
          sub: isHe
            ? `${stats.woltPlusFreeDeliveryOrdersCount} משלוחי חינם (רווח ${wpNetRoi >= 0 ? '+' : ''}₪${wpNetRoi})`
            : `${stats.woltPlusFreeDeliveryOrdersCount} free deliveries (ROI ${wpNetRoi >= 0 ? '+' : ''}₪${wpNetRoi})`
        }
      ];

      const cardW = 456;
      const cardH = 260;
      const startX = 70;
      const startY = 620;
      const gap = 28;
      cards.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = startX + col * (cardW + gap);
        const y = startY + row * (cardH + gap);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
        drawRoundedRect(x, y, cardW, cardH, 28);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = '44px Heebo, Inter, sans-serif';
        ctx.fillText(c.icon, x + cardW / 2, y + 66);

        ctx.fillStyle = '#BAE6FD';
        ctx.font = '700 22px Heebo, Inter, sans-serif';
        ctx.fillText(c.lbl, x + cardW / 2, y + 114);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 32px Heebo, Inter, sans-serif';
        ctx.fillText(c.val, x + cardW / 2, y + 172);

        ctx.fillStyle = '#E2E8F0';
        ctx.font = '600 21px Heebo, Inter, sans-serif';
        ctx.fillText(c.sub, x + cardW / 2, y + 218);
      });

      // Footer branding
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '700 24px Heebo, Inter, sans-serif';
      ctx.fillText('WoltPulse v9.0 • 100% Private Local Analytics', W / 2, H - 60);
    }

    function renderWrappedCanvas(stats, includeLogo = true) {
      const canvas = document.getElementById('wrapped-canvas');
      if (!canvas) return;
      if (!includeLogo || typeof Image === 'undefined') {
        drawWrappedContent(canvas, stats, null);
        return;
      }
      drawWrappedContent(canvas, stats, null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => drawWrappedContent(canvas, stats, img);
      img.onerror = () => drawWrappedContent(canvas, stats, null);
      img.src = './logo.png?v=2';
    }

    function exportWrappedDataUrlSafe() {
      const canvas = document.getElementById('wrapped-canvas');
      if (!canvas) return '';
      try {
        return canvas.toDataURL('image/png');
      } catch (_) {
        // Fallback if local file:// origin tainted canvas via external logo image
        renderWrappedCanvas(computeFullAnalytics(), false);
        try { return canvas.toDataURL('image/png'); } catch (__) { return ''; }
      }
    }

    function downloadWrappedPng() {
      const isHe = appState.lang === 'he';
      const dataUrl = exportWrappedDataUrlSafe();
      if (!dataUrl) {
        showToast(isHe ? 'לא ניתן לייצא תמונה בדפדפן זה' : 'Could not export image in this browser', '⚠️');
        return;
      }
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `woltpulse_wrapped_${new Date().toISOString().slice(0, 10)}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast(isHe ? 'כרטיס Wolt Wrapped הורד בהצלחה!' : 'Wolt Wrapped PNG downloaded!', '✨');
    }

    async function shareWrappedPng() {
      const isHe = appState.lang === 'he';
      const dataUrl = exportWrappedDataUrlSafe();
      if (!dataUrl) return downloadWrappedPng();
      try {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], 'woltpulse_wrapped.png', { type: 'image/png' });
        if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
          await navigator.share({
            title: 'WoltPulse Wrapped',
            text: isHe ? 'סיכום הוצאות ה-Wolt שלי מ-WoltPulse!' : 'My Wolt spending summary from WoltPulse!',
            files: [file]
          });
          return;
        }
      } catch (_) {
        // Fallback to direct download if Web Share API is unavailable or cancelled
      }
      downloadWrappedPng();
    }

    function hideReceiptModal() {
      const m = document.getElementById('receipt-modal');
      if (m) m.classList.add('hidden');
    }

    function closeReceiptModal(e) {
      if (e.target.id === 'receipt-modal') hideReceiptModal();
    }

    function openApkModal() {
      const m = document.getElementById('apk-modal');
      if (m) m.classList.remove('hidden');
    }

    function hideApkModal() {
      const m = document.getElementById('apk-modal');
      if (m) m.classList.add('hidden');
    }

    function closeApkModal(e) {
      if (e.target.id === 'apk-modal') hideApkModal();
    }

    function switchTab(tabId) {
      appState.activeTab = tabId;
      const tabs = ['overview', 'upload', 'charts', 'insights', 'invoices'];
      tabs.forEach(t => {
        const sec = document.getElementById(`view-${t}`);
        if (sec) sec.classList.toggle('hidden', t !== tabId);

        const topBtn = document.getElementById(`top-tab-${t}`);
        if (topBtn) {
          topBtn.className = t === tabId
            ? 'nav-pill shrink-0 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition wolt-pill-active'
            : 'nav-pill shrink-0 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition bg-slate-100 text-slate-700 hover:bg-slate-200';
        }

        const botBtn = document.getElementById(`bot-tab-${t}`);
        if (botBtn) {
          botBtn.className = t === tabId
            ? 'min-w-0 flex flex-col items-center justify-center py-1 rounded-2xl text-[#009DE0] font-extrabold transition'
            : 'min-w-0 flex flex-col items-center justify-center py-1 rounded-2xl text-slate-500 hover:text-slate-900 font-bold transition';
        }
      });

      if (tabId === 'charts') {
        renderChartsAndStats(computeFullAnalytics());
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function setLanguage(lang) {
      appState.lang = lang;
      const root = document.getElementById('html-root');
      if (lang === 'he') {
        root.setAttribute('dir', 'rtl');
        root.setAttribute('lang', 'he');
        document.getElementById('btn-lang-he').className = 'px-2.5 py-1 rounded-lg text-xs font-extrabold transition bg-[#009DE0] text-white shadow-sm';
        document.getElementById('btn-lang-en').className = 'px-2.5 py-1 rounded-lg text-xs font-extrabold transition text-slate-600 hover:text-slate-900';
      } else {
        root.setAttribute('dir', 'ltr');
        root.setAttribute('lang', 'en');
        document.getElementById('btn-lang-en').className = 'px-2.5 py-1 rounded-lg text-xs font-extrabold transition bg-[#009DE0] text-white shadow-sm';
        document.getElementById('btn-lang-he').className = 'px-2.5 py-1 rounded-lg text-xs font-extrabold transition text-slate-600 hover:text-slate-900';
      }
      renderAll();
      persistStateToLocal();
    }

    function toggleViewportMode() {
      appState.phoneFrameMode = !appState.phoneFrameMode;
      const shell = document.getElementById('app-shell');
      if (appState.phoneFrameMode) {
        shell.className = 'app-shell-phone pb-28';
        showToast(appState.lang === 'he' ? 'מצב תצוגת טלפון ורטיקלי הופעל' : 'Vertical Phone Frame Mode Enabled', '📱');
      } else {
        shell.className = 'app-shell-full pb-28';
        showToast(appState.lang === 'he' ? 'מצב תצוגת מסך מלא הופעל' : 'Full-Screen Responsive Mode Enabled', '🖥️');
      }
      if (appState.activeTab === 'charts') {
        renderChartsAndStats(computeFullAnalytics());
      }
    }

    function isBrowserFullscreen() {
      return Boolean(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
    }

    function updateFullscreenButtonsUI() {
      const fs = isBrowserFullscreen();
      const isHe = appState.lang === 'he';
      const iconEl = document.getElementById('fullscreen-toggle-icon');
      const btnHeader = document.getElementById('btn-fullscreen-toggle');
      const lblUtil = document.getElementById('lbl-fullscreen-btn');
      const icoUtil = document.getElementById('ico-fullscreen-btn');
      if (iconEl) iconEl.textContent = fs ? '🗗' : '⛶';
      if (btnHeader) btnHeader.title = fs ? (isHe ? 'יציאה ממסך מלא' : 'Exit Fullscreen') : (isHe ? 'מסך מלא' : 'Full Screen');
      if (icoUtil) icoUtil.textContent = fs ? '🗗' : '⛶';
      if (lblUtil) lblUtil.textContent = fs ? (isHe ? 'יציאה ממסך מלא' : 'Exit Fullscreen') : (isHe ? 'מסך מלא' : 'Full Screen');
    }

    async function toggleBrowserFullscreen() {
      const isHe = appState.lang === 'he';
      try {
        if (!isBrowserFullscreen()) {
          const el = document.documentElement;
          const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
          if (!req) {
            showToast(
              isHe ? 'הדפדפן במכשיר זה אינו תומך במסך מלא אוטומטי — ניתן להוסיף למסך הבית (PWA)' : 'Fullscreen is not supported on this browser — use Add to Home Screen (PWA)',
              'ℹ️'
            );
            return;
          }
          await req.call(el);
          if (appState.phoneFrameMode) {
            appState.phoneFrameMode = false;
            const shell = document.getElementById('app-shell');
            if (shell) shell.className = 'app-shell-full pb-28';
          }
          showToast(isHe ? 'האפליקציה נפתחה במסך מלא' : 'Opened in fullscreen mode', '⛶');
        } else {
          const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
          if (exit) await exit.call(document);
          showToast(isHe ? 'יצאת ממצב מסך מלא' : 'Exited fullscreen mode', '🗗');
        }
      } catch (_) {
        showToast(
          isHe ? 'לא ניתן להפעיל מסך מלא כרגע (ניתן ללחוץ F11 או להוסיף למסך הבית)' : 'Could not enter fullscreen right now (press F11 or install PWA)',
          '⚠️'
        );
      } finally {
        updateFullscreenButtonsUI();
      }
    }

    // ==================== EXPORT CSV, JSON & PRINT ====================
    function sanitizeCsvCell(val) {
      let s = String(val === null || val === undefined ? '' : val);
      // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    }

    function exportDatasetCSV() {
      const exportRecs = getDateFilteredRecords();
      if (exportRecs.length === 0) {
        showToast(appState.lang === 'he' ? 'אין חשבוניות בטווח הפעיל לייצוא' : 'No invoices in active scope to export', '⚠️');
        return;
      }
      const headers = ['Doc_Idx', 'Pages', 'Doc_Type', 'Doc_Num', 'Order_ID', 'Date', 'Time', 'Customer', 'Is_Friend_Expense', 'Manually_Excluded', 'Merchant', 'Specific_Category', 'Verified_City', 'Specific_Payment_Methods', 'Accounting_Group', 'Tags', 'Note', 'Total_ILS', 'WoltPlus_FreeDelivery_Saving_ILS', 'Service_Fee_ILS', 'Tip_ILS'];
      const rows = exportRecs.map(r => {
        const specPays = (r.payments || []).map(p => `${classifySpecificPaymentMethod(p[0], appState.lang)}: ${p[1]}`).join(' | ');
        const cityStr = (r.cityObj && r.cityObj.verified) ? r.cityObj.he : '';
        const tagsStr = Array.isArray(r.tags) ? r.tags.join(' | ') : '';
        return [
          r.doc_idx,
          sanitizeCsvCell(r.pages),
          sanitizeCsvCell(r.doc_type || ''),
          sanitizeCsvCell(r.doc_num || ''),
          sanitizeCsvCell(r.order_id || ''),
          sanitizeCsvCell(r.date || ''),
          sanitizeCsvCell(r.time || ''),
          sanitizeCsvCell(r.person_name || r.cust_name || ''),
          r.is_friend_expense ? 'TRUE' : 'FALSE',
          r.manual_exclude ? 'TRUE' : 'FALSE',
          sanitizeCsvCell(r.norm_place || ''),
          sanitizeCsvCell(r.category || ''),
          sanitizeCsvCell(cityStr),
          sanitizeCsvCell(specPays),
          sanitizeCsvCell(r.acct_group || ''),
          sanitizeCsvCell(tagsStr),
          sanitizeCsvCell(r.note || ''),
          Number(r.total || 0).toFixed(2),
          Number(r.computed_wolt_plus_saving || 0).toFixed(2),
          Number(r.service_fee || 0).toFixed(2),
          Number(r.tip || 0).toFixed(2)
        ];
      });
      const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wolt_pulse_v9_invoices_${exportRecs.length}_docs.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(appState.lang === 'he' ? `יוצאו ${exportRecs.length} חשבוניות ל-Excel (CSV)!` : `Exported ${exportRecs.length} invoices to CSV!`, '📊');
    }

    function exportDatasetJSON() {
      const exportRecs = getDateFilteredRecords();
      if (exportRecs.length === 0) {
        showToast(appState.lang === 'he' ? 'אין חשבוניות בטווח הפעיל לייצוא' : 'No invoices in active scope to export', '⚠️');
        return;
      }
      const backupPayload = {
        version: '9.0',
        exportedAt: new Date().toISOString(),
        settings: {
          lang: appState.lang,
          darkMode: appState.darkMode,
          monthlyBudget: appState.monthlyBudget,
          budgetFoodOnly: appState.budgetFoodOnly,
          excludeFriendsExpenses: appState.excludeFriendsExpenses,
          customCategoryRules: appState.customCategoryRules
        },
        records: exportRecs
      };
      const jsonStr = JSON.stringify(backupPayload, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wolt_pulse_v9_backup_${exportRecs.length}_docs.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(appState.lang === 'he' ? `גיבוי JSON מלא (${exportRecs.length} חשבוניות + הגדרות) הורד!` : `Full JSON backup (${exportRecs.length} docs + settings) downloaded!`, '📦');
    }

    function printSummaryReport() {
      if (appState.records.length === 0) {
        showToast(appState.lang === 'he' ? 'העלה חשבוניות תחילה לפני הדפסה' : 'Upload invoices first before printing', '⚠️');
        return;
      }
      switchTab('overview');
      setTimeout(() => { window.print(); }, 180);
    }

    let toastTimer = null;
    function showToast(msg, icon = '✅') {
      const box = document.getElementById('toast-box');
      const txt = document.getElementById('toast-text');
      const ic = document.getElementById('toast-icon');
      const undoBtn = document.getElementById('toast-undo-btn');
      if (!box || !txt || !ic) return;
      pendingToastUndoFn = null;
      if (undoBtn) undoBtn.classList.add('hidden');
      ic.textContent = icon;
      txt.textContent = msg;
      box.classList.remove('hidden');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        box.classList.add('hidden');
      }, 3400);
    }

    function showUndoToast(msg, icon = '🗑️', onUndo = null) {
      pendingToastUndoFn = typeof onUndo === 'function' ? onUndo : null;
      const box = document.getElementById('toast-box');
      const txt = document.getElementById('toast-text');
      const ic = document.getElementById('toast-icon');
      const undoBtn = document.getElementById('toast-undo-btn');
      if (!box || !txt || !ic) return;
      if (undoBtn) {
        undoBtn.textContent = appState.lang === 'he' ? '↩ ביטול' : '↩ Undo';
        undoBtn.classList.toggle('hidden', !pendingToastUndoFn);
      }
      ic.textContent = icon;
      txt.textContent = msg;
      box.classList.remove('hidden');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        pendingToastUndoFn = null;
        if (undoBtn) undoBtn.classList.add('hidden');
        box.classList.add('hidden');
      }, 6500);
    }

    function triggerToastUndo() {
      const fn = pendingToastUndoFn;
      pendingToastUndoFn = null;
      const box = document.getElementById('toast-box');
      const undoBtn = document.getElementById('toast-undo-btn');
      if (undoBtn) undoBtn.classList.add('hidden');
      if (box) box.classList.add('hidden');
      if (toastTimer) clearTimeout(toastTimer);
      if (typeof fn === 'function') fn();
    }

    function renderAll() {
      renderStaticLabels();
      const lblPersist = document.getElementById('lbl-persist-local');
      if (lblPersist) lblPersist.textContent = appState.lang === 'he' ? 'שמור מקומית במכשיר' : 'Save Locally on Device';
      const btnAbort = document.getElementById('btn-abort-upload');
      if (btnAbort) btnAbort.textContent = appState.lang === 'he' ? '✕ בטל' : '✕ Cancel';
      renderDateFilterBar();
      const stats = computeFullAnalytics();
      renderOverview(stats);
      populateCategoryFilterDropdown(stats);
      renderChartsAndStats(stats);
      renderInsights(stats);
      renderInvoicesList();
    }

    function initDelegatedClickHandlers() {
      document.addEventListener('click', (e) => {
        if (!e.target.closest('#settings-menu-anchor')) {
          hideSettingsMenu();
        }
        const openMerchBtn = e.target.closest('[data-open-merchant]');
        if (openMerchBtn) {
          openMerchantModal(openMerchBtn.getAttribute('data-open-merchant') || '');
          return;
        }
        const quickTagBtn = e.target.closest('[data-quick-tag]');
        if (quickTagBtn) {
          setQuickTagFilter(quickTagBtn.getAttribute('data-quick-tag') || '');
          return;
        }
        const catBtn = e.target.closest('[data-filter-cat]');
        if (catBtn) {
          filterInvoicesByCategory(catBtn.getAttribute('data-filter-cat') || 'ALL');
          return;
        }
        const merchBtn = e.target.closest('[data-filter-merchant]');
        if (merchBtn) {
          filterInvoicesByMerchant(merchBtn.getAttribute('data-filter-merchant') || '');
          return;
        }
        const searchBtn = e.target.closest('[data-filter-search]');
        if (searchBtn) {
          filterInvoicesBySearch(searchBtn.getAttribute('data-filter-search') || '');
        }
      });
    }

    function initGlobalDragAndDrop() {
      const overlay = document.getElementById('global-drop-overlay');
      if (!overlay) return;
      let dragDepth = 0;
      window.addEventListener('dragenter', (e) => {
        if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
        e.preventDefault();
        dragDepth++;
        overlay.classList.remove('hidden');
      });
      window.addEventListener('dragover', (e) => {
        if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
        e.preventDefault();
      });
      window.addEventListener('dragleave', (e) => {
        if (dragDepth > 0) dragDepth--;
        if (dragDepth === 0) overlay.classList.add('hidden');
      });
      window.addEventListener('drop', async (e) => {
        e.preventDefault();
        dragDepth = 0;
        overlay.classList.add('hidden');
        // Avoid double-processing if dropped directly on #drop-zone (which has its own drop handler)
        if (e.target && e.target.closest && e.target.closest('#drop-zone')) return;
        const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
        if (files.length > 0) {
          switchTab('upload');
          await processSelectedFileList(files);
        }
      });
    }

    window.addEventListener('DOMContentLoaded', async () => {
      initPwaSupport();
      initDragAndDrop();
      initGlobalDragAndDrop();
      initDelegatedClickHandlers();
      document.addEventListener('fullscreenchange', updateFullscreenButtonsUI);
      document.addEventListener('webkitfullscreenchange', updateFullscreenButtonsUI);
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          hideSettingsMenu();
          hideReceiptModal();
          hideMerchantModal();
          hideWrappedModal();
          hideApkModal();
          hideDiagnosticModal();
        }
      });

      const savedSettings = await WoltPulseDB.get('settings');
      if (savedSettings && typeof savedSettings === 'object') {
        if (savedSettings.lang === 'en' || savedSettings.lang === 'he') appState.lang = savedSettings.lang;
        if (typeof savedSettings.darkMode === 'boolean') appState.darkMode = savedSettings.darkMode;
        if (typeof savedSettings.persistEnabled === 'boolean') appState.persistEnabled = savedSettings.persistEnabled;
        if (typeof savedSettings.excludeFriendsExpenses === 'boolean') appState.excludeFriendsExpenses = savedSettings.excludeFriendsExpenses;
        if (typeof savedSettings.monthlyBudget === 'number') appState.monthlyBudget = savedSettings.monthlyBudget;
        if (typeof savedSettings.budgetFoodOnly === 'boolean') appState.budgetFoodOnly = savedSettings.budgetFoodOnly;
        if (savedSettings.customCategoryRules && typeof savedSettings.customCategoryRules === 'object') {
          appState.customCategoryRules = savedSettings.customCategoryRules;
        }
      } else {
        // Respect OS Dark Mode preference on first visit
        appState.darkMode = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      }

      applyDarkModeUI();
      const chkPersist = document.getElementById('chk-persist-local');
      if (chkPersist) chkPersist.checked = appState.persistEnabled;

      if (appState.lang === 'en') {
        const root = document.getElementById('html-root');
        root.setAttribute('dir', 'ltr');
        root.setAttribute('lang', 'en');
        document.getElementById('btn-lang-en').className = 'px-2.5 py-1 rounded-lg text-xs font-extrabold transition bg-[#009DE0] text-white shadow-sm';
        document.getElementById('btn-lang-he').className = 'px-2.5 py-1 rounded-lg text-xs font-extrabold transition text-slate-600 hover:text-slate-900';
      }

      if (appState.persistEnabled) {
        const savedRecs = await WoltPulseDB.get('records');
        if (Array.isArray(savedRecs) && savedRecs.length > 0) {
          appState.records = reconcileAndEnrichDataset(savedRecs);
          appState.uploadMode = 'merge';
          renderAll();
          showToast(
            appState.lang === 'he'
              ? `שוחזרו ${appState.records.length} חשבוניות שנשמרו במכשיר`
              : `Restored ${appState.records.length} saved invoices from device`,
            '💾'
          );
          return;
        }
      }

      appState.records = [];
      appState.dynamicCategoriesMap = {};
      appState.uploadMode = 'replace';
      renderAll();
    });
