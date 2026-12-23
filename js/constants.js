// WoltPulse v10.0 — Constants, Dictionaries, Normalization & Categorization

    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.js';
    }

    const MAX_RECOMMENDED_INVOICES = 1500;

    // ==================== SECURITY (XSS SANITIZATION) & DETERMINISTIC HASH ====================
    function escapeHtml(val) {
      return String(val === null || val === undefined ? '' : val)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function safeCssColor(col, fallback = '#009DE0') {
      return /^#[0-9a-fA-F]{3,8}$/.test(String(col || '').trim()) ? String(col).trim() : fallback;
    }

    function fnv1aHash(str) {
      const s = String(str || '');
      let h = 2166136261;
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return (h >>> 0).toString(16).padStart(8, '0');
    }

    function buildRecordDedupKey(r) {
      const hasRealOrderId = r.order_id && /^[0-9a-f]{20,}$/i.test(String(r.order_id));
      const amtKey = Number(r.total || 0).toFixed(2);
      if (hasRealOrderId && r.doc_type) {
        return `oid:${String(r.order_id).toLowerCase()}_${r.doc_type}_${amtKey}`;
      }
      const hasExplicitDocNum = r.doc_num && !String(r.doc_num).startsWith('h_');
      if (hasExplicitDocNum) {
        return `doc:${r.doc_num}_${r.doc_type || ''}_${amtKey}`;
      }
      const normP = String(r.norm_place || r.place || '').trim().toLowerCase();
      return `sig:${r.date || ''}_${r.time || ''}_${normP}_${r.doc_type || ''}_${amtKey}`;
    }


    // ==================== APPLICATION STATE ====================
    let appState = {
      lang: 'he',
      darkMode: false,
      persistEnabled: true,
      excludeFriendsExpenses: true,
      budgetFoodOnly: false,
      primaryOwnerName: '',
      monthlyBudget: 0,
      customCategoryRules: {},
      dateRangePreset: 'all',
      dateFrom: '',
      dateTo: '',
      activeTagFilter: '',
      bulkSelectMode: false,
      selectedDocIdxs: [],
      compareMonthA: '',
      compareMonthB: '',
      insightsFocus: 'all',
      insightsShowAll: false,
      dismissedInsightIds: [],
      uploadAborted: false,
      activeTab: 'overview',
      phoneFrameMode: false,
      uploadMode: 'replace',
      timeChartMode: 'weekday',
      invoicesVisibleLimit: 50,
      records: [],
      dynamicCategoriesMap: {},
      charts: {
        categories: null,
        monthly: null,
        payments: null,
        timing: null,
        feesTrend: null
      }
    };

    // ==================== BILINGUAL TRANSLATION DICTIONARIES ====================
    const I18N = {
      he: {
        appTitle: 'WoltPulse',
        topUtilStatus: 'ניתוח הוצאות וחשבוניות חכם',
        diagBtn: 'דו"ח אבחון ושגיאות',
        viewportBtn: 'תצוגת טלפון / רחב',
        apkGuideBtn: 'התקנה לטלפון (APK / PWA)',
        quickUploadBtn: 'העלאת קבצים',
        navOverview: 'בית וסקירה',
        navUpload: 'העלאת חשבוניות',
        navCharts: 'גרפים וסטטיסטיקות',
        navInsights: 'תובנות הרגלי צריכה',
        navInvoices: 'כל החשבוניות',
        botOverview: 'בית',
        botUpload: 'העלאה',
        botCharts: 'גרפים',
        botInsights: 'תובנות',
        botInvoices: 'חשבוניות',
        heroBadge: 'ניתוח הוצאות אוטומטי',
        heroTitle: 'כל החשבוניות וההוצאות שלך במקום אחד',
        heroSubtitle: 'העלה קובצי PDF או ארכיון ZIP של החשבוניות שלך וקבל פילוח הוצאות מלא, גרפים אינטראקטיביים ותובנות על הרגלי הצריכה שלך.',
        heroUploadBtn: 'בחר קובצי ZIP או PDF',
        heroInsightsBtn: 'אפשרויות העלאה ובדיקה',
        emptyCtaTitle: 'התחל בניתוח החשבוניות שלך',
        emptyCtaDesc: 'בחר קובצי PDF או קובץ ZIP מהמכשיר כדי להפיק סיכום הוצאות, פילוח לפי קטגוריות ודו"חות מפורטים.',
        emptyCtaBtn: 'בחר קובץ ZIP או קובצי PDF מהמכשיר',
        emptyCtaOptions: 'אפשרויות העלאה נוספות',
        carouselTitle: 'הוצאות לפי קטגוריה',
        carouselSub: 'חלוקת ההוצאות שלך לפי תחומי רכישה — לחץ על קטגוריה לצפייה בחשבוניות שלה',
        carouselAll: 'הצג הכל ←',
        reconTitle: 'סיכום והתאמת חיובים',
        reconSub: 'פירוט סך ההזמנות בפועל, זיכויים, דמי מינוי וטעינות גיפט קארד',
        reconBadgeReady: '✓ מאוזן',
        topMerchTitle: 'בתי העסק המובילים',
        topMerchSub: 'המקומות שבהם ביצעת את סך הרכישות הגבוה ביותר',
        seeAllOrders: 'לכל ההזמנות',
        uploadTitle: 'העלאת קובצי חשבוניות',
        uploadSubtitle: 'בחר קובצי PDF או קובץ ZIP המכיל מספר חשבוניות — המערכת תחלץ ותנתח את הנתונים אוטומטית.',
        resetDemo: 'נקה נתונים והתחל מחדש',
        uploadModeHeading: 'אופן קליטת הקבצים:',
        modeReplaceTitle: 'יצירת ניתוח חדש',
        modeReplaceDesc: 'מנקה נתונים קודמים ומנתח את הקבצים שתעלה כעת',
        modeMergeTitle: 'הוספת קבצים לניתוח הקיים',
        modeMergeDesc: 'מצרף חשבוניות חדשות לנתונים הקיימים באפליקציה',
        recBadgeNew: 'מומלץ',
        recBadgeAppend: 'מומלץ להוספה',
        dropMain: 'לחץ לבחירת קובצי ZIP, PDF או JSON מהמכשיר',
        dropSub: 'עד 1,500 חשבוניות — החילוץ והניתוח מתבצעים אוטומטית ופרטית במכשיר',
        stressTitle: '⚡ כלי בדיקה והדגמה מהירה',
        stressDesc: 'בדוק חילוץ אוטומטי מקובץ ZIP לדוגמה, הרץ הדמיית נתונים או פתח את חלון האבחון:',
        testZipBtn: 'בדיקת חילוץ אוטומטי מקובץ ZIP',
        sim50Btn: 'טעינת 500 חשבוניות לדוגמה',
        rawTesterBtn: 'בדיקת טקסט חשבונית',
        exportTitle: '💾 ייצוא ושמירת דו"חות',
        exportDesc: 'הורד את טבלת החשבוניות המנותחת לקובץ Excel (CSV) או לקובץ גיבוי JSON.',
        exportCsvBtn: 'הורד דו"ח ל-Excel (CSV)',
        exportJsonBtn: 'הורד גיבוי JSON',
        algoStepsTitle: 'תהליך עיבוד החשבוניות באפליקציה',
        chartsEmptyTitle: 'טרם הועלו חשבוניות להצגת גרפים',
        chartsEmptyDesc: 'העלה קובצי PDF או קובץ ZIP של החשבוניות שלך כדי לצפות בגרפים של הוצאות לפי קטגוריה, מגמה חודשית, אמצעי תשלום ושעות הזמנה.',
        chartCatTitle: 'פילוח הוצאות לפי קטגוריה (₪)',
        chartCatSub: 'השוואת סך ההוצאה נטו בכל תחום',
        chartMonthTitle: 'מגמת הוצאות חודשית',
        chartMonthSub: 'מעקב אחר סך ההוצאות לאורך חודשי השנה',
        chartPayTitle: 'חלוקת אמצעי תשלום',
        chartPaySub: 'פילוח התשלומים לפי כרטיסי אשראי, ארנקים דיגיטליים ושוברים',
        specificPaymentsTitle: 'פירוט לפי אמצעי תשלום:',
        chartTimeTitle: 'זמני הזמנה מועדפים',
        chartTimeSub: 'התפלגות ההזמנות לפי ימים בשבוע ושעות ביממה',
        btnByWeekday: 'לפי יום בשבוע',
        btnByHour: 'לפי שעה ביממה',
        geoTableTitle: '📍 הוצאות לפי עיר',
        geoTableSub: 'פילוח הרכישות לפי מיקום בית העסק',
        feesCardTitle: '🛵 דמי משלוח, עמלות וחיסכון Wolt+',
        feesCardSub: 'סיכום דמי המשלוח שנחסכו במינוי ועמלות התפעול',
        insightsMainTitle: 'תובנות והרגלי צריכה',
        insightsMainSub: 'סיכום המגמות הבולטות, המקומות המועדפים והזדמנויות החיסכון מהחשבוניות שלך.',
        recalcInsights: 'רענן תובנות',
        recBoxTitle: '🎯 המלצות לחיסכון וניהול הוצאות',
        invExplorerTitle: 'סייר החשבוניות',
        clearFilters: 'נקה סינונים',
        searchPlaceholder: '🔍 חיפוש לפי בית עסק, פריט, עיר, קטגוריה, מספר מסמך או אמצעי תשלום...',
        allDocGroups: 'כל סוגי המסמכים',
        grpActual: 'הזמנות בפועל',
        grpGiftCard: 'טעינת גיפט קארד',
        grpWoltPlus: 'מינוי Wolt+ חודשי',
        grpDuplicate: 'חשבוניות חלקיות כפולות',
        grpCredit: 'זיכויים וביטולים',
        allCategories: 'כל הקטגוריות',
        sortDateDesc: 'תאריך: מהחדש לישן',
        sortDateAsc: 'תאריך: מהישן לחדש',
        sortTotalDesc: 'סכום: מהגבוה לנמוך',
        sortTotalAsc: 'סכום: מהנמוך לגבוה',
        sortIdxAsc: 'סדר הופעה בקובץ',
        closeReceipt: 'סגור קבלה',
        apkModalTitle: 'התקנת WoltPulse כאפליקציה (PWA)',
        apkModalSub: 'התקנה מיידית למסך הבית בטלפון או במחשב — עובד גם אופליין וללא צורך בחנות אפליקציות',
        apkWay1Title: '🤖 Android (Chrome / Edge) ומחשב',
        apkWay1Desc: 'לחץ על תפריט הדפדפן (⋮) ובחר "התקן אפליקציה" (Install App) או "הוסף למסך הבית". האפליקציה תיפתח במסך מלא עם האייקון הרשמי ותמיכה בעבודה אופליין.',
        apkWay2Title: '🍎 iPhone / iPad (Safari)',
        apkWay2Desc: 'פתח את הקישור ב-Safari, לחץ על כפתור השיתוף בתחתית המסך (↑) ובחר "הוסף למסך הבית" (Add to Home Screen). כל החשבוניות נשמרות מקומית ופרטית על המכשיר שלך בלבד.',
        apkModalClose: 'סגור',
        printReportBtn: 'הדפסה / שמירה כ-PDF',
        loadMoreInvBtn: 'הצג 50 חשבוניות נוספות',
        showAllInvBtn: 'הצג הכל',
        diagModalTitle: 'דו"ח אבחון מערכת ושגיאות',
        diagModalSub: 'העתק או הורד את הדו"ח לצורך איתור תקלות או בעיות חילוץ',
        copyDiagBtn: '📋 העתק דו"ח ללוח',
        downloadDiagBtn: '📥 הורד קובץ דו"ח (.txt)',
        pwaReadyMsg: '✨ הדפדפן שלך תומך בהתקנה ישירה בלחיצה אחת!',
        pwaInstallNowBtn: 'התקן אפליקציה עכשיו'
      },
      en: {
        appTitle: 'WoltPulse',
        topUtilStatus: 'Smart Invoice & Expense Analytics',
        diagBtn: 'System Diagnostics',
        viewportBtn: 'Phone / Wide View',
        apkGuideBtn: 'Install on Phone (APK / PWA)',
        quickUploadBtn: 'Upload Files',
        navOverview: 'Home & Overview',
        navUpload: 'Upload Invoices',
        navCharts: 'Charts & Stats',
        navInsights: 'Smart Insights',
        navInvoices: 'All Invoices',
        botOverview: 'Home',
        botUpload: 'Upload',
        botCharts: 'Charts',
        botInsights: 'Insights',
        botInvoices: 'Invoices',
        heroBadge: 'Automated Expense Analytics',
        heroTitle: 'All Your Invoices & Expenses in One Place',
        heroSubtitle: 'Upload PDF files or a ZIP archive of your invoices to get a complete spending breakdown, interactive charts, and personal insights.',
        heroUploadBtn: 'Select ZIP or PDF Files',
        heroInsightsBtn: 'Upload & Demo Tools',
        emptyCtaTitle: 'Start Analyzing Your Invoices',
        emptyCtaDesc: 'Select PDF files or a ZIP archive from your device to generate spending summaries, category breakdowns, and detailed reports.',
        emptyCtaBtn: 'Select ZIP or PDF Files from Device',
        emptyCtaOptions: 'More Upload Options',
        carouselTitle: 'Spending by Category',
        carouselSub: 'Your spending breakdown by area — tap any category to view its invoices',
        carouselAll: 'View All →',
        reconTitle: 'Billing Summary & Reconciliation',
        reconSub: 'Summary of actual orders, refunds, subscription fees, and gift card loads',
        reconBadgeReady: '✓ Balanced',
        topMerchTitle: 'Top Merchants',
        topMerchSub: 'The stores and restaurants where you spent the most',
        seeAllOrders: 'See All Orders',
        uploadTitle: 'Upload Invoice Files',
        uploadSubtitle: 'Select PDF files or a ZIP archive containing multiple invoices for automatic extraction and analysis.',
        resetDemo: 'Clear Data & Start Fresh',
        uploadModeHeading: 'File Upload Mode:',
        modeReplaceTitle: 'Start New Analysis',
        modeReplaceDesc: 'Clears previous data and analyzes the newly selected files',
        modeMergeTitle: 'Add Files to Current Analysis',
        modeMergeDesc: 'Appends new invoices to the existing data in the app',
        recBadgeNew: 'Recommended',
        recBadgeAppend: 'Recommended',
        dropMain: 'Tap to Select ZIP, PDF, or JSON Files from Your Device',
        dropSub: 'Up to 1,500 invoices — extracted & analyzed privately on your device',
        stressTitle: '⚡ Quick Demo & Diagnostic Tools',
        stressDesc: 'Test automatic ZIP archive extraction, load sample invoices, or open the diagnostic report:',
        testZipBtn: 'Test Auto ZIP Archive Extraction',
        sim50Btn: 'Load 500 Sample Invoices',
        rawTesterBtn: 'Test Raw Invoice Text',
        exportTitle: '💾 Export & Save Reports',
        exportDesc: 'Download your analyzed invoices as an Excel (CSV) spreadsheet or a JSON backup file.',
        exportCsvBtn: 'Download Excel Report (CSV)',
        exportJsonBtn: 'Download JSON Backup',
        algoStepsTitle: 'How Your Invoices Are Processed',
        chartsEmptyTitle: 'No Invoices Uploaded Yet',
        chartsEmptyDesc: 'Upload PDF files or a ZIP archive of your invoices to view interactive charts of categories, monthly trends, payment methods, and ordering times.',
        chartCatTitle: 'Spending by Category (₪)',
        chartCatSub: 'Comparison of net spending across categories',
        chartMonthTitle: 'Monthly Spending Trend',
        chartMonthSub: 'Track your monthly expenses over time',
        chartPayTitle: 'Payment Methods Breakdown',
        chartPaySub: 'Distribution across credit cards, digital wallets, and vouchers',
        specificPaymentsTitle: 'Breakdown by Payment Method:',
        chartTimeTitle: 'Preferred Ordering Times',
        chartTimeSub: 'Order distribution by day of week and time of day',
        btnByWeekday: 'By Day of Week',
        btnByHour: 'By Time of Day',
        geoTableTitle: '📍 Spending by City',
        geoTableSub: 'Breakdown of purchases by merchant location',
        feesCardTitle: '🛵 Delivery Fees, Service Fees & Wolt+ Savings',
        feesCardSub: 'Summary of delivery fees saved with Wolt+ and platform service fees',
        insightsMainTitle: 'Consumption Habits & Insights',
        insightsMainSub: 'Key trends, favorite spots, and savings opportunities from your invoices.',
        recalcInsights: 'Refresh Insights',
        recBoxTitle: '🎯 Practical Tips & Savings Opportunities',
        invExplorerTitle: 'Invoices Explorer',
        clearFilters: 'Clear Filters',
        searchPlaceholder: '🔍 Search by merchant, item, city, category, document #, or payment method...',
        allDocGroups: 'All Document Types',
        grpActual: 'Actual Orders',
        grpGiftCard: 'Gift Card Top-Ups',
        grpWoltPlus: 'Wolt+ Subscription',
        grpDuplicate: 'Duplicate Partial Invoices',
        grpCredit: 'Refunds & Cancellations',
        allCategories: 'All Categories',
        sortDateDesc: 'Date: Newest First',
        sortDateAsc: 'Date: Oldest First',
        sortTotalDesc: 'Amount: High to Low',
        sortTotalAsc: 'Amount: Low to High',
        sortIdxAsc: 'File Page Order',
        closeReceipt: 'Close Receipt',
        apkModalTitle: 'Install WoltPulse as an App (PWA)',
        apkModalSub: 'Instant Home Screen install on mobile or desktop — works offline with no app store needed',
        apkWay1Title: '🤖 Android (Chrome / Edge) & Desktop',
        apkWay1Desc: 'Open the browser menu (⋮) and choose "Install App" or "Add to Home Screen". WoltPulse launches fullscreen with its official icon and offline support.',
        apkWay2Title: '🍎 iPhone / iPad (Safari)',
        apkWay2Desc: 'Open this link in Safari, tap the Share button (↑) at the bottom, and choose "Add to Home Screen". All invoices stay 100% private on your device.',
        apkModalClose: 'Close',
        printReportBtn: 'Print / Save PDF',
        loadMoreInvBtn: 'Show 50 More Invoices',
        showAllInvBtn: 'Show All',
        diagModalTitle: 'System Diagnostics & Error Log',
        diagModalSub: 'Copy or download the diagnostic report to troubleshoot extraction or runtime issues',
        copyDiagBtn: '📋 Copy Report',
        downloadDiagBtn: '📥 Download Report (.txt)',
        pwaReadyMsg: '✨ Your browser supports direct one-click app installation!',
        pwaInstallNowBtn: 'Install App Now'
      }
    };

    const DOC_TYPE_EN_MAP = {
      'חשבונית מס / קבלה': 'Tax Invoice / Receipt',
      'אישור הזמנה': 'Order Confirmation',
      'אישור הזמנה (מינוי Wolt+)': 'Wolt+ Subscription Confirmation',
      'מידע אודות הזמנה': 'Order Information',
      'קבלה': 'Receipt (Original)',
      'הודעת זיכוי': 'Credit Note (Refund)',
      'ביטול הזמנה': 'Order Cancellation'
    };

    // ==================== REQUIREMENT 7: STRICT OFFICIAL ISRAEL MUNICIPALITIES WHITELIST ====================
    // Only verified Israeli municipalities can ever enter the city breakdown!
    // Restaurant names, "כשר", "למהדרין", "קניון", or street names are strictly excluded.
    const OFFICIAL_ISRAEL_CITIES_WHITELIST = [
      { match: ['קריית אתא', 'קרית אתא', 'שער הצפון'], he: 'קריית אתא', en: 'Kiryat Ata' },
      { match: ['קריית מוצקין', 'קרית מוצקין'], he: 'קריית מוצקין', en: 'Kiryat Motzkin' },
      { match: ['קריית ביאליק', 'קרית ביאליק', 'קריון'], he: 'קריית ביאליק', en: 'Kiryat Bialik' },
      { match: ['קריית ים', 'קרית ים'], he: 'קריית ים', en: 'Kiryat Yam' },
      { match: ['קריית טבעון', 'קרית טבעון', 'טבעון'], he: 'קריית טבעון', en: 'Kiryat Tivon' },
      { match: ['קריית שמונה', 'קרית שמונה'], he: 'קריית שמונה', en: 'Kiryat Shmona' },
      { match: ['קריית גת', 'קרית גת'], he: 'קריית גת', en: 'Kiryat Gat' },
      { match: ['קריית אונו', 'קרית אונו'], he: 'קריית אונו', en: 'Kiryat Ono' },
      { match: ['קריית מלאכי', 'קרית מלאכי'], he: 'קריית מלאכי', en: 'Kiryat Malakhi' },
      { match: ['חיפה', 'לב המפרץ', 'חוצות המפרץ', 'גראנד קניון'], he: 'חיפה', en: 'Haifa' },
      { match: ['נשר'], he: 'נשר', en: 'Nesher' },
      { match: ['טירת כרמל', 'טירת הכרמל'], he: 'טירת כרמל', en: 'Tirat Carmel' },
      { match: ['נהריה', 'נהרייה'], he: 'נהריה', en: 'Nahariya' },
      { match: ['גשר הזיו'], he: 'גשר הזיו', en: 'Gesher HaZiv' },
      { match: ['עכו'], he: 'עכו', en: 'Akko' },
      { match: ['כרמיאל'], he: 'כרמיאל', en: 'Karmiel' },
      { match: ['מעלות', 'תרשיחא'], he: 'מעלות-תרשיחא', en: 'Maalot-Tarshiha' },
      { match: ['שלומי'], he: 'שלומי', en: 'Shlomi' },
      { match: ['צפת'], he: 'צפת', en: 'Safed' },
      { match: ['טבריה'], he: 'טבריה', en: 'Tiberias' },
      { match: ['רמת ישי'], he: 'רמת ישי', en: 'Ramat Yishai' },
      { match: ['עפולה'], he: 'עפולה', en: 'Afula' },
      { match: ['יקנעם'], he: 'יקנעם עילית', en: 'Yokneam' },
      { match: ['מגדל העמק'], he: 'מגדל העמק', en: 'Migdal HaEmek' },
      { match: ['נצרת', 'נוף הגליל'], he: 'נוף הגליל / נצרת', en: 'Nof HaGalil / Nazareth' },
      { match: ['בית שאן'], he: 'בית שאן', en: 'Beit Shean' },
      { match: ['זכרון יעקב'], he: 'זכרון יעקב', en: 'Zikhron Yaakov' },
      { match: ['בנימינה'], he: 'בנימינה', en: 'Binyamina' },
      { match: ['פרדס חנה', 'כרכור'], he: 'פרדס חנה-כרכור', en: 'Pardes Hanna-Karkur' },
      { match: ['חדרה'], he: 'חדרה', en: 'Hadera' },
      { match: ['אור עקיבא'], he: 'אור עקיבא', en: 'Or Akiva' },
      { match: ['קיסריה'], he: 'קיסריה', en: 'Caesarea' },
      { match: ['נתניה'], he: 'נתניה', en: 'Netanya' },
      { match: ['כפר סבא'], he: 'כפר סבא', en: 'Kfar Saba' },
      { match: ['רעננה'], he: 'רעננה', en: 'Raanana' },
      { match: ['הוד השרון'], he: 'הוד השרון', en: 'Hod HaSharon' },
      { match: ['הרצליה', 'גלילות'], he: 'הרצליה', en: 'Herzliya' },
      { match: ['רמת השרון'], he: 'רמת השרון', en: 'Ramat HaSharon' },
      { match: ['תל אביב', 'תל-אביב', 'ת"א', 'יפו'], he: 'תל אביב-יפו', en: 'Tel Aviv-Yafo' },
      { match: ['רמת גן', 'רמת-גן'], he: 'רמת גן', en: 'Ramat Gan' },
      { match: ['גבעתיים'], he: 'גבעתיים', en: 'Givatayim' },
      { match: ['בני ברק'], he: 'בני ברק', en: 'Bnei Brak' },
      { match: ['פתח תקווה', 'פתח-תקווה'], he: 'פתח תקווה', en: 'Petah Tikva' },
      { match: ['ראש העין'], he: 'ראש העין', en: 'Rosh HaAyin' },
      { match: ['אור יהודה'], he: 'אור יהודה', en: 'Or Yehuda' },
      { match: ['יהוד'], he: 'יהוד-מונוסון', en: 'Yehud' },
      { match: ['גבעת שמואל'], he: 'גבעת שמואל', en: 'Givat Shmuel' },
      { match: ['חולון'], he: 'חולון', en: 'Holon' },
      { match: ['בת ים', 'בת-ים'], he: 'בת ים', en: 'Bat Yam' },
      { match: ['ראשון לציון', 'ראשל"צ'], he: 'ראשון לציון', en: 'Rishon LeZion' },
      { match: ['נס ציונה'], he: 'נס ציונה', en: 'Nes Ziona' },
      { match: ['רחובות'], he: 'רחובות', en: 'Rehovot' },
      { match: ['יבנה'], he: 'יבנה', en: 'Yavne' },
      { match: ['רמלה'], he: 'רמלה', en: 'Ramla' },
      { match: ['לוד'], he: 'לוד', en: 'Lod' },
      { match: ['מודיעין'], he: 'מודיעין-מכבים-רעות', en: 'Modiin' },
      { match: ['ירושלים'], he: 'ירושלים', en: 'Jerusalem' },
      { match: ['מבשרת ציון'], he: 'מבשרת ציון', en: 'Mevasseret Zion' },
      { match: ['בית שמש'], he: 'בית שמש', en: 'Beit Shemesh' },
      { match: ['אשדוד'], he: 'אשדוד', en: 'Ashdod' },
      { match: ['אשקלון'], he: 'אשקלון', en: 'Ashkelon' },
      { match: ['שדרות'], he: 'שדרות', en: 'Sderot' },
      { match: ['נתיבות'], he: 'נתיבות', en: 'Netivot' },
      { match: ['אופקים'], he: 'אופקים', en: 'Ofakim' },
      { match: ['באר שבע', 'באר-שבע'], he: 'באר שבע', en: 'Beer Sheva' },
      { match: ['דימונה'], he: 'דימונה', en: 'Dimona' },
      { match: ['ערד'], he: 'ערד', en: 'Arad' },
      { match: ['אילת'], he: 'אילת', en: 'Eilat' },
      { match: ['קריות'], he: 'הקריות', en: 'Krayot' }
    ];

    function verifyAndExtractOfficialCity(rec) {
      const addrText = String(rec.vendor_addr || '').trim();
      const addrLow = addrText.toLowerCase();
      const placeText = String(rec.norm_place || rec.place || '').trim();
      const placeLow = placeText.toLowerCase();

      const matchesCity = (c, heStr, lowStr) => {
        if (c.match.some(kw => heStr.includes(kw))) return true;
        if (c.en && lowStr.includes(c.en.toLowerCase())) return true;
        return false;
      };

      // Priority 1: Branch city explicitly stated in merchant name (avoids corporate HQ mismatch like Tel Aviv/Yavne/Rosh HaAyin)
      for (const c of OFFICIAL_ISRAEL_CITIES_WHITELIST) {
        if (matchesCity(c, placeText, placeLow)) {
          return { he: c.he, en: c.en, verified: true };
        }
      }
      // Priority 2: Fallback to legal vendor address only when branch name carries no city
      for (const c of OFFICIAL_ISRAEL_CITIES_WHITELIST) {
        if (matchesCity(c, addrText, addrLow)) {
          return { he: c.he, en: c.en, verified: true };
        }
      }
      if (placeLow.includes('player1')) {
        return { he: 'תל אביב-יפו', en: 'Tel Aviv-Yafo', verified: true };
      }
      return null;
    }

    // ==================== REQUIREMENT 4: SPECIFIC ORDER CATEGORIZATION (ZERO "כללי", "אחר", OR "ועוד") ====================
    const SPECIFIC_CATEGORY_RULES = [
      { id: 'pet_supplies', icon: '🐾', color: '#8B5CF6', he: 'מזון וציוד לבעלי חיים', en: 'Pet Food & Supplies', keywords: ['חיות', 'כלב', 'חתול', 'אניפט', 'anipet', 'זוארץ', 'פט ביי', 'pet', 'גורים', 'חול לחתולים', 'רויאל קנין'] },
      { id: 'flowers_plants', icon: '💐', color: '#EC4899', he: 'פרחים ומשתלות', en: 'Flowers & Nurseries', keywords: ['פרח', 'זר ', 'משתלה', 'משתלת', 'עציץ', 'סחלב', 'ורדים', 'zer4u', 'זר פור יו', 'flowers', 'בוקה'] },
      { id: 'fashion_apparel', icon: '👕', color: '#6366F1', he: 'אופנה, ביגוד והנעלה', en: 'Fashion & Apparel', keywords: ['אופנה', 'ביגוד', 'חולצ', 'מכנס', 'נעלי', 'שמלה', 'ג\'ינס', 'פוקס', 'fox', 'קסטרו', 'castro', 'רנואר', 'דלתא', 'delta', 'הודיס'] },
      { id: 'baby_kids', icon: '🍼', color: '#38BDF8', he: 'מוצרי תינוקות וילדים', en: 'Baby & Kids Products', keywords: ['תינוק', 'שילב', 'shilav', 'מוצץ', 'טיטולים', 'האגיס', 'פמפרס', 'מטרנה', 'סימילאק', 'בקבוק לתינוק'] },
      { id: 'hardware_diy', icon: '🔧', color: '#64748B', he: 'כלי עבודה ותחזוקת הבית', en: 'Hardware & Home Tools', keywords: ['טמבור', 'הום סנטר', 'home center', 'אייס', 'ace', 'מברג', 'מקדחה', 'נורה', 'סוללות', 'אינסטלציה'] },
      { id: 'home_kitchen', icon: '🏠', color: '#0D9488', he: 'עיצוב הבית וכלי מטבח', en: 'Home Decor & Kitchen', keywords: ['גולף אנד קו', 'ורדינון', 'נעמן', 'פוקס הום', 'fox home', 'מחבת', 'סיר ', 'מצעים', 'מפיץ ריח', 'מגבת'] },
      { id: 'butcher_meat', icon: '🥩', color: '#DC2626', he: 'קצבייה ובשרים טריים', en: 'Butcher & Fresh Meat', keywords: ['קצביה', 'קצביית', 'אטליז', 'בשר טחון', 'אנטריקוט', 'סינטה', 'מיט מרקט', 'פרגיות טרי'] },
      { id: 'fish_seafood', icon: '🐟', color: '#0284C7', he: 'דגים ומעדני ים', en: 'Fresh Fish & Seafood', keywords: ['דגי ', 'פילה סלמון טרי', 'דניס טרי', 'לברק', 'חנות דגים'] },
      { id: 'wine_alcohol', icon: '🍷', color: '#991B1B', he: 'יין, בירה ומשקאות חריפים', en: 'Wine, Beer & Spirits', keywords: ['אלכוהול', 'יינות ביתן', 'דרך היין', 'בירה ', 'וויסקי', 'וודקה', 'יקב', 'wine', 'liquor'] },
      { id: 'bakery_patisserie', icon: '🥐', color: '#D97706', he: 'מאפיות וקונדיטוריה', en: 'Bakeries & Patisserie', keywords: ['מאפייה', 'מאפיית', 'קונדיטוריה', 'לחם מחמצת', 'קרואסון', 'רוגלך', 'בורקס', 'רולדין', 'לחמים', 'בוטיק סנטרל'] },
      { id: 'coffee_roastery', icon: '☕', color: '#78350F', he: 'בתי קפה ומשקאות חמים', en: 'Coffee Shops & Roastery', keywords: ['קפה ', 'ארומה', 'לנדוור', 'גרג', 'קפוצ\'ינו', 'אספרסו', 'קפסולות קפה', 'נספרסו', 'coffee'] },
      { id: 'salads_healthy', icon: '🥗', color: '#16A34A', he: 'סלטים, שייקים ואוכל בריא', en: 'Salads & Healthy Bowls', keywords: ['סלט בהרכבה', 'שייק ', 'אסאי', 'פוקי', 'poke', 'rebar', 'ריבר'] },
      { id: 'burgers_fastfood', icon: '🍔', color: '#FF3008', he: 'המבורגרים ומזון מהיר', en: 'Burgers & Fast Food', keywords: ['מקדונלד', 'mcdonald', 'ברגר קינג', 'burger', 'המבורגר', 'הדוד סאם', 'אהרוני', 'kfc', 'מוזס', 'bbb', 'נאגטס', 'מק רויאל'] },
      { id: 'schnitzel_sandwiches', icon: '🥖', color: '#F59E0B', he: 'שניצליות וכריכים', en: 'Schnitzel & Sandwiches', keywords: ['שניצל', 'בגט', 'חלה עם שניצל', 'כריך ', 'טוסט ', 'סנדוויץ'] },
      { id: 'sushi_asian', icon: '🍣', color: '#0EA5E9', he: 'סושי ומטבח אסייתי', en: 'Sushi & Asian Cuisine', keywords: ['סושי', 'אושי אושי', 'אצה', 'ג\'פניקה', 'ג׳פניקה', 'japanika', 'sushi', 'פאד תאי', 'מוקפץ', 'נודלס', 'ראמן', 'גיוזה'] },
      { id: 'pizza_italian', icon: '🍕', color: '#EF4444', he: 'פיצריות ופסטה איטלקית', en: 'Pizza & Italian Pasta', keywords: ['פיצה', 'פסטה', 'pizza', 'pasta', 'איטלקי', 'דומינוס', 'פאפא ג\'ונס', 'רביולי', 'פוקאצ\'ה'] },
      { id: 'shawarma_falafel', icon: '🥙', color: '#EA580C', he: 'שווארמה, פלאפל וגריל', en: 'Shawarma, Falafel & Grill', keywords: ['שווארמה', 'פלאפל', 'שיפודי', 'לאפה', 'קבב'] },
      { id: 'mexican_tortilla', icon: '🌯', color: '#D97706', he: 'אוכל מקסיקני וטורטיות', en: 'Mexican & Tortillas', keywords: ['מקסיקני', 'טורטיה', 'בוריטו', 'טאקו', 'נאצ\'וס', 'צ\'ופסטיקני', 'צ׳ופסטיקני'] },
      { id: 'hummus_deli', icon: '🧆', color: '#8B5CF6', he: 'חומוסיות, מעדניות ואוכל ביתי', en: 'Hummus, Delis & Home Food', keywords: ['חומוס', 'מעדניית', 'מעדניה', 'בוקובזה', 'שטייטל', 'טחינה', 'מסבחה', 'קובה', 'צ\'ולנט'] },
      { id: 'icecream_yogurt', icon: '🍦', color: '#EC4899', he: 'גלידריות, יוגורט וקינוחים', en: 'Ice Cream & Frozen Yogurt', keywords: ['גלידה', 'הגלידה', 'אואזיס', 'גולדה', 'golda', 'לג\'נדה', 'יוגורט', 'וופל בלגי', 'קרפ'] },
      { id: 'supermarket_grocery', icon: '🛒', color: '#10B981', he: 'סופרמרקט ומכולת', en: 'Supermarket & Groceries', keywords: ['וולט מרקט', 'wolt market', 'ויקטורי', 'קרפור', 'רמי לוי', 'יוחננוף', 'שופרסל', 'קשת טעמים', 'טיב טעם', 'am:pm'] },
      { id: 'pharmacy_health', icon: '💊', color: '#06B6D4', he: 'פארם ובית מרקחת', en: 'Pharmacy & Health', keywords: ['סופר-פארם', 'super-pharm', 'be פארם', 'בית מרקחת', 'ויטמין', 'אקמול', 'נורופן'] },
      { id: 'cosmetics_beauty', icon: '🧴', color: '#F43F5E', he: 'קוסמטיקה, בישום וטיפוח', en: 'Cosmetics & Fragrance', keywords: ['sacara', 'סאקרה', 'סבון', 'sabon', 'ללין', 'laline', 'מאק', 'בושם', 'שפתון', 'קרם'] },
      { id: 'gaming_consoles', icon: '🎮', color: '#4F46E5', he: 'גיימינג וקונסולות משחק', en: 'Gaming & Consoles', keywords: ['player1', 'פלייסטיישן', 'playstation', 'ps5', 'xbox', 'נינטנדו', 'meta quest', 'קונסולה'] },
      { id: 'electronics_mobile', icon: '📱', color: '#009DE0', he: 'סלולר, אוזניות ואלקטרוניקה', en: 'Mobile, Audio & Electronics', keywords: ['דינמיקה', 'dynamica', 'אייבורי', 'ivory', 'ksp', 'באג', 'bug', 'airpods', 'galaxy', 'iphone', 'שיאומי', 'אוזניות', 'שעון חכם'] },
      { id: 'office_supplies', icon: '💻', color: '#3B82F6', he: 'מחשבים וציוד משרדי', en: 'Computers & Office Supplies', keywords: ['אופיס דיפו', 'office depot', 'קרביץ', 'kravitz', 'מדפסת', 'מקלדת', 'עכבר'] },
      { id: 'books_stationery', icon: '📚', color: '#8B5CF6', he: 'ספרים ומוצרי קריאה', en: 'Books & Literature', keywords: ['סטימצקי', 'steimatzky', 'צומת ספרים', 'ספר '] },
      { id: 'toys_boardgames', icon: '🧸', color: '#F97316', he: 'צעצועים ומשחקי ילדים', en: 'Toys & Board Games', keywords: ['טויס אר אס', 'toys r us', 'הפיראט האדום', 'עידן 2000', 'לגו', 'lego', 'פאזל'] },
      { id: 'sports_gear', icon: '🏋️', color: '#10B981', he: 'ספורט וציוד כושר', en: 'Sports & Fitness Gear', keywords: ['דקתלון', 'decathlon', 'מגה ספורט', 'משקולות', 'מזרן יוגה'] },
      { id: 'vouchers_buyme', icon: '🎟️', color: '#14B8A6', he: 'שוברי מתנה (BuyMe)', en: 'Gift Vouchers (BuyMe)', keywords: ['buyme', 'ביימי'] },
      { id: 'donations_charity', icon: '💙', color: '#64748B', he: 'תרומות לקהילה', en: 'Charitable Donations', keywords: ['לתת', 'תרומה', 'עמותת'] }
    ];

    const NON_FOOD_CATEGORY_HE_SET = new Set([
      'סופרמרקט ומכולת',
      'סלולר, אוזניות ואלקטרוניקה',
      'גיימינג וקונסולות משחק',
      'מחשבים וציוד משרדי',
      'ספרים ומוצרי קריאה',
      'צעצועים ומשחקי ילדים',
      'קוסמטיקה, בישום וטיפוח',
      'פארם ובית מרקחת',
      'אופנה, ביגוד והנעלה',
      'עיצוב הבית וכלי מטבח',
      'כלי עבודה ותחזוקת הבית',
      'פרחים ומשתלות',
      'ספורט וציוד כושר',
      'מזון וציוד לבעלי חיים',
      'מוצרי תינוקות וילדים',
      'שוברי מתנה (BuyMe)',
      'תרומות לקהילה',
      'מינוי Wolt+',
      'טעינת Wolt Gift Card'
    ]);

    function isFoodOrDiningCategory(catHe) {
      return Boolean(catHe) && !NON_FOOD_CATEGORY_HE_SET.has(catHe);
    }

    const DYNAMIC_PALETTE = ['#009DE0', '#FF3008', '#10B981', '#8B5CF6', '#F59E0B', '#EC4899', '#14B8A6', '#6366F1', '#EF4444', '#0284C7'];
    const DYNAMIC_ICONS = ['🏷️', '🛍️', '🏪', '🍽️', '📦', '✨', '🌟', '🧾'];

    function extractSpecificBrandCategoryName(rec) {
      let base = String(rec.norm_place || rec.place || '').split('|')[0].split('-')[0].trim();
      base = base.replace(/[📲💙]/g, '').replace(/\b(כשר|למהדרין|הכשר|סניף|קניון|מתחם)\b/g, '').trim();
      if (!base && Array.isArray(rec.items) && rec.items.length > 0) {
        base = rec.items[0].slice(0, 22).trim();
      }
      return base || 'מותג ייעודי';
    }

    function rebuildDynamicCategoriesForDataset(recordsList) {
      const newCatMap = {};
      let customIdx = 0;
      const registerCat = (catKey, icon, color, heLabel, enLabel) => {
        if (!newCatMap[catKey]) newCatMap[catKey] = { icon, color, he: heLabel, en: enLabel };
      };
      const rulesByHe = {};
      SPECIFIC_CATEGORY_RULES.forEach(rule => { rulesByHe[rule.he] = rule; });

      recordsList.forEach(r => {
        // Priority 1: Per-record manual category override or persistent merchant rule
        const merchantRuleCat = appState.customCategoryRules && r.norm_place
          ? appState.customCategoryRules[r.norm_place]
          : null;
        const manualCat = r.manual_category || merchantRuleCat;
        if (manualCat) {
          const matchedPreset = rulesByHe[manualCat];
          if (matchedPreset) {
            registerCat(matchedPreset.he, matchedPreset.icon, matchedPreset.color, matchedPreset.he, matchedPreset.en);
          } else if (!newCatMap[manualCat]) {
            const color = DYNAMIC_PALETTE[customIdx % DYNAMIC_PALETTE.length];
            const icon = DYNAMIC_ICONS[customIdx % DYNAMIC_ICONS.length];
            customIdx++;
            registerCat(manualCat, icon, color, manualCat, manualCat);
          }
          r.category = manualCat;
          return;
        }

        if (r.acct_group === 'wolt_plus_sub' || (r.place && r.place.includes('Wolt+'))) {
          registerCat('מינוי Wolt+', '⚡', '#0284C7', 'מינוי Wolt+', 'Wolt+ Membership');
          r.category = 'מינוי Wolt+';
          return;
        }
        if (r.acct_group === 'gift_card_purchase' || (r.norm_place && r.norm_place.includes('Wolt Gift Card'))) {
          registerCat('טעינת Wolt Gift Card', '💳', '#14B8A6', 'טעינת Wolt Gift Card', 'Wolt Gift Card Top-Up');
          r.category = 'טעינת Wolt Gift Card';
          return;
        }
        // Stage 1: Classify strictly by merchant identity first so item names (e.g. "ורדים", "בירה שחורה", "אנטריקוט", "סנו סושי") never override the actual venue category
        const merchantCorpus = `${r.norm_place || ''} ${r.place || ''} ${r.legal_vendor || ''}`.toLowerCase();
        const itemsText = Array.isArray(r.items) ? r.items.join(' ') : '';
        const itemsCorpus = itemsText.toLowerCase();

        let matchedRule = null;
        for (const rule of SPECIFIC_CATEGORY_RULES) {
          if (rule.keywords.some(kw => merchantCorpus.includes(kw.toLowerCase()))) {
            matchedRule = rule;
            break;
          }
        }
        // Stage 2: Fallback to item names ONLY when the merchant itself did not match any known venue rule
        if (!matchedRule && itemsCorpus.trim()) {
          for (const rule of SPECIFIC_CATEGORY_RULES) {
            if (rule.keywords.some(kw => itemsCorpus.includes(kw.toLowerCase()))) {
              matchedRule = rule;
              break;
            }
          }
        }
        if (matchedRule) {
          registerCat(matchedRule.he, matchedRule.icon, matchedRule.color, matchedRule.he, matchedRule.en);
          r.category = matchedRule.he;
        } else {
          const specificName = extractSpecificBrandCategoryName(r);
          if (!newCatMap[specificName]) {
            const color = DYNAMIC_PALETTE[customIdx % DYNAMIC_PALETTE.length];
            const icon = DYNAMIC_ICONS[customIdx % DYNAMIC_ICONS.length];
            customIdx++;
            registerCat(specificName, icon, color, specificName, specificName);
          }
          r.category = specificName;
        }
      });
      appState.dynamicCategoriesMap = newCatMap;
    }

    function getCategoryMeta(catKey) {
      return appState.dynamicCategoriesMap[catKey] || { icon: '🏷️', color: '#009DE0', he: catKey, en: catKey };
    }

    function translateCategory(catKey) {
      const meta = getCategoryMeta(catKey);
      return appState.lang === 'he' ? meta.he : meta.en;
    }

    // ==================== REQUIREMENT 5: SPECIFIC PAYMENT METHOD CLASSIFIER ====================
    function classifySpecificPaymentMethod(rawMethodStr, lang = 'he') {
      const isHe = lang === 'he';
      const cleaned = String(rawMethodStr || '').replace(/\s+/g, ' ').trim();
      if (!cleaned) {
        return isHe ? 'חיוב אוטומטי למינוי' : 'Auto Subscription Billing';
      }
      const lower = cleaned.toLowerCase();
      const digitsMatch = cleaned.match(/\b(\d{4})\b/);
      const suffix = digitsMatch ? ` •••• ${digitsMatch[1]}` : '';

      if (lower.includes('google pay') || lower.includes('gpay')) return `Google Pay${suffix}`;
      if (lower.includes('apple pay')) return `Apple Pay${suffix}`;
      if (lower.includes('paypal') || lower.includes('פייפאל')) return `PayPal${suffix}`;
      if (lower.includes('bit') || cleaned.includes('ביט')) return isHe ? `אפליקציית Bit${suffix}` : `Bit Payment${suffix}`;
      if (lower.includes('paybox') || cleaned.includes('פייבוקס')) return isHe ? `אפליקציית PayBox${suffix}` : `PayBox${suffix}`;
      if (lower.includes('wolt gift card') || lower.includes('gift card') || cleaned.includes('גיפט קארד')) {
        return isHe ? 'Wolt Gift Card (גיפט קארד)' : 'Wolt Gift Card';
      }
      if (lower.includes('buyme') || cleaned.includes('ביימי')) return isHe ? 'שובר BuyMe' : 'BuyMe Voucher';
      if (cleaned.includes('קופונים') || cleaned.includes('קופון') || lower.includes('coupon') || lower.includes('promo code')) {
        return isHe ? 'קופוני Wolt' : 'Wolt Coupons';
      }
      if (lower.includes('wolt benefits')) {
        let company = '';
        if (cleaned.includes(':')) company = cleaned.split(':').slice(1).join(':').trim();
        if (company) return `Wolt Benefits (${company})`;
        return isHe ? 'תקציב מעסיק Wolt Benefits' : 'Wolt Benefits (Employer Allowance)';
      }
      if (lower.includes('invoice: wolt') || lower.includes('wolt+ subscription')) {
        return isHe ? 'חיוב מינוי Wolt+' : 'Wolt+ Subscription Invoice';
      }
      if (lower.includes('wolt credits') || cleaned.includes('קרדיטים') || cleaned.includes('יתרת קרדיט')) {
        return isHe ? 'קרדיטים וזיכויי Wolt' : 'Wolt Credits';
      }
      if (lower.includes('cibus') || lower.includes('pluxee') || cleaned.includes('סיבוס')) {
        return isHe ? `סיבוס / Pluxee (${cleaned})` : `Cibus / Pluxee (${cleaned})`;
      }
      if (lower.includes('10bis') || lower.includes('tenbis') || cleaned.includes('תן ביס')) {
        return isHe ? `תן ביס / 10bis (${cleaned})` : `10bis Meal Card (${cleaned})`;
      }
      if (lower.includes('goodi') || cleaned.includes('גודי')) {
        return isHe ? `גודי / Goodi (${cleaned})` : `Goodi Meal Card (${cleaned})`;
      }
      if (lower.includes('visa') || cleaned.includes('ויזה')) {
        const extra = (!suffix && cleaned.replace(/visa|ויזה/gi, '').trim()) ? ` (${cleaned.replace(/visa|ויזה/gi, '').trim()})` : suffix;
        return isHe ? `כרטיס אשראי Visa${extra}` : `Visa Credit Card${extra}`;
      }
      if (lower.includes('mastercard') || lower.includes('master card') || cleaned.includes('מאסטרקארד')) {
        const extra = (!suffix && cleaned.replace(/mastercard|master card|מאסטרקארד/gi, '').trim()) ? ` (${cleaned.replace(/mastercard|master card|מאסטרקארד/gi, '').trim()})` : suffix;
        return isHe ? `כרטיס אשראי Mastercard${extra}` : `Mastercard${extra}`;
      }
      if (lower.includes('amex') || lower.includes('american express') || cleaned.includes('אמריקן אקספרס')) {
        return isHe ? `כרטיס American Express${suffix}` : `American Express${suffix}`;
      }
      if (lower.includes('diners') || cleaned.includes('דיינרס')) {
        return isHe ? `כרטיס Diners${suffix}` : `Diners Club${suffix}`;
      }
      if (lower.includes('isracard') || cleaned.includes('ישראכרט')) {
        return isHe ? `כרטיס ישראכרט${suffix}` : `Isracard${suffix}`;
      }
      if (lower.includes('cal') || cleaned.includes('כאל')) {
        return isHe ? `כרטיס כאל (Cal)${suffix}` : `Cal Credit Card${suffix}`;
      }
      if (lower.includes('max') || cleaned.includes('מקס')) {
        return isHe ? `כרטיס מקס (Max)${suffix}` : `Max Credit Card${suffix}`;
      }
      if (cleaned.includes('מזומן') || lower.includes('cash')) {
        return isHe ? 'מזומן (Cash)' : 'Cash';
      }
      return isHe ? `אחר (${cleaned})` : `Other (${cleaned})`;
    }

    const PLACE_NORMALIZATION_MAP = {
      'Wolt Gift Card': 'Wolt Gift Card (רכישת גיפט קארד)',
      'Wolt+': 'Wolt+ (מינוי חודשי)',
      'מקדונלד׳ס קניון שער הצפון הכשר': "מקדונלד'ס | קניון שער הצפון הכשר",
      'חיפה|  טעמים20 שניצל': 'שניצל 20 טעמים | חיפה',
      'שניצל 20 טעמים | חיפה': 'שניצל 20 טעמים | חיפה',
      'מתחם המזון| מקדונלד׳ס גראנד קניון הכשר': "מקדונלד'ס | גראנד קניון חיפה הכשר",
      'מקדונלד׳ס גראנד קניון הכשר | מתחם המזון': "מקדונלד'ס | גראנד קניון חיפה הכשר",
      'נתניה| אואזיס': 'אואזיס | נתניה',
      'קרית מוצקין כשר| פסטה בסטה': 'פסטה בסטה | קריית מוצקין כשר',
      'פסטה בסטה | קרית מוצקין כשר': 'פסטה בסטה | קריית מוצקין כשר',
      'נתניה סנטר| וולט מרקט': 'וולט מרקט | נתניה סנטר',
      'קרית אתא| חומוס אליהו כשר למהדרין': 'חומוס אליהו כשר למהדרין | קריית אתא',
      'חומוס אליהו כשר למהדרין | קרית אתא': 'חומוס אליהו כשר למהדרין | קריית אתא',
      'קריות| אושי אושי': 'אושי אושי | קריות',
      'מקסיקניז חיפה מ.זיו': 'מקסיקניז | חיפה מרכז זיו',
      '📲  Dynamica |  דינמיקה נהריה': 'דינמיקה (Dynamica) | נהריה',
      'דינמיקה נהריה | Dynamica': 'דינמיקה (Dynamica) | נהריה',
      '📲  Dynamica | דינמיקה חיפה': 'דינמיקה (Dynamica) | חיפה',
      'דינמיקה חיפה | Dynamica': 'דינמיקה (Dynamica) | חיפה',
      'נתניה| מעדניית בוקובזה': 'מעדניית בוקובזה | נתניה',
      'הרצליה|  טעמים20 שניצל': 'שניצל 20 טעמים | הרצליה',
      'שניצל 20 טעמים | הרצליה': 'שניצל 20 טעמים | הרצליה',
      'מהמחסן אליכם|  Player1': 'Player1 | מהמחסן אליכם',
      'Player1 | מהמחסן אליכם': 'Player1 | מהמחסן אליכם',
      'PLAYER1': 'Player1 | גיפט קארד פלייסטיישן',
      'קריית אתא| אצה סושי בר': 'אצה סושי בר | קריית אתא',
      '💙   לתת לחגים': 'לתת לחגים (תרומה)',
      'לתת לחגים': 'לתת לחגים (תרומה)',
      'שטייטל': 'שטייטל | חיפה',
      'נתניה| אושי אושי': 'אושי אושי | נתניה',
      'קריית אתא| אופיס דיפו': 'אופיס דיפו | קריית אתא',
      'קריית אתא| מאמא פיצה': 'מאמא פיצה | קריית אתא',
      'שפע שווארמה': 'שפע שווארמה | נהריה',
      'סמי שווארמה': 'סמי שווארמה | אילת',
      'קריית אתא| ויקטורי': 'ויקטורי | קריית אתא',
      'צ׳ופסטיקני': "צ'ופסטיקני | עפולה",
      'דומינו לוסקי| פלאפל שווארמה': 'פלאפל שווארמה דומינו לוסקי | נהריה',
      'פלאפל שווארמה | דומינו לוסקי': 'פלאפל שווארמה דומינו לוסקי | נהריה',
      'חיפה חוצות המפרץ| טויס אר אס': 'טויס אר אס | חוצות המפרץ חיפה',
      'טויס אר אס | חיפה חוצות המפרץ': 'טויס אר אס | חוצות המפרץ חיפה',
      'BuyMe': 'BuyMe',
      'נתניה|  טעמים20 שניצל': 'שניצל 20 טעמים | נתניה',
      'שניצל 20 טעמים | נתניה': 'שניצל 20 טעמים | נתניה',
      '📲   לב המפרץ|  דינמיקה': 'דינמיקה (Dynamica) | לב המפרץ חיפה',
      'דינמיקה | לב המפרץ': 'דינמיקה (Dynamica) | לב המפרץ חיפה',
      'נתניה| ברגר קינג כשר': 'ברגר קינג כשר | נתניה',
      'טירת כרמל| הדוד סאם': 'הדוד סאם | טירת כרמל',
      'קריון| וולט מרקט': 'וולט מרקט | קריון',
      'חיפה| פיצה סטורי': 'פיצה סטורי | חיפה',
      'קריון| סבון': 'סבון (SABON) | קריון',
      'סבון | קריון': 'סבון (SABON) | קריון',
      'קניון חיפה| סטימצקי': 'סטימצקי | קניון חיפה',
      'גלילות| אהרוני׳ס פרייד צ׳יקן': "אהרוני'ס פרייד צ'יקן | גלילות",
      'קרית ביאליק|  טעמים20 שניצל': 'שניצל 20 טעמים | קריית ביאליק',
      'שניצל 20 טעמים | קרית ביאליק': 'שניצל 20 טעמים | קריית ביאליק',
      'חיפה| ג׳פניקה כשר': "ג'פניקה כשר | חיפה",
      'חיפה| ג׳פניקה': "ג'פניקה | חיפה",
      'נתניה| אלכוהול בעיר': 'אלכוהול בעיר | נתניה',
      'רמת ישי| הגלידה': 'הגלידה | רמת ישי',
      'מקסיקניז': 'מקסיקניז | חיפה (אח"י אילת)',
      'גשר הזיו| חומוס אליהו': 'חומוס אליהו | גשר הזיו',
      'חיפה| SACARA': 'SACARA | חיפה',
      'SACARA | חיפה': 'SACARA | חיפה'
    };

    const PLACE_DECORATIVE_EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu;

    function canonicalPlaceLookupKey(raw) {
      return String(raw || '')
        .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
        .replace(PLACE_DECORATIVE_EMOJI_RE, ' ')
        .replace(/[׳’‘`]/g, "'")
        .replace(/[״”‟“]/g, '"')
        .replace(/\s*\|\s*/g, ' | ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
    }

    const PLACE_NORMALIZATION_CANONICAL_MAP = (() => {
      const m = new Map();
      Object.entries(PLACE_NORMALIZATION_MAP).forEach(([k, v]) => {
        const ck = canonicalPlaceLookupKey(k);
        if (ck && !m.has(ck)) m.set(ck, v);
        if (ck.includes(' | ')) {
          const parts = ck.split(' | ').map(s => s.trim()).filter(Boolean);
          if (parts.length === 2) {
            const revKey = `${parts[1]} | ${parts[0]}`;
            if (!m.has(revKey)) m.set(revKey, v);
          }
        }
      });
      return m;
    })();

    const ALL_LOCATION_TOKENS_SORTED = (() => {
      const tokens = new Set([
        'קניון', 'מתחם', 'המזון', 'מתחם המזון', 'סנטר', 'מרכז', 'מרכז זיו', 'מ.זיו',
        'ביג', 'עופר', 'סינמה סיטי', 'כשר', 'למהדרין', 'כשר למהדרין', 'הכשר', 'סניף',
        'שער הצפון', 'גראנד קניון', 'גרנד קניון', 'חוצות המפרץ', 'לב המפרץ', 'קריון',
        'גלילות', 'גשר הזיו', 'קריות', 'הקריות', 'צפון', 'דרום', 'מזרח', 'מערב'
      ]);
      OFFICIAL_ISRAEL_CITIES_WHITELIST.forEach(c => {
        c.match.forEach(kw => tokens.add(kw));
        tokens.add(c.he);
      });
      return Array.from(tokens).sort((a, b) => b.length - a.length);
    })();

    function isPureLocationSegment(segment) {
      let s = String(segment || '')
        .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
        .replace(PLACE_DECORATIVE_EMOJI_RE, ' ')
        .replace(/[\-–—.,()'"׳״]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (!s) return false;
      let matchedAny = false;
      for (const tok of ALL_LOCATION_TOKENS_SORTED) {
        if (s.includes(tok)) {
          matchedAny = true;
          s = s.split(tok).join(' ').replace(/\s+/g, ' ').trim();
          if (!s) return true;
        }
      }
      return matchedAny && s.length <= 1;
    }

    function repairLegacyScrambledPlace(raw) {
      let s = String(raw || '')
        .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!s) return '';

      // Pattern 1: Legacy scrambled "טעמים | <branch> 20 שניצל" or "<branch> 20 שניצל | טעמים"
      let m = s.match(/^טעמים\s*\|\s*(.+?)\s+20\s+שניצל$/);
      if (m) return `שניצל 20 טעמים | ${m[1].trim()}`;
      m = s.match(/^(.+?)\s+20\s+שניצל\s*\|\s*טעמים$/);
      if (m) return `שניצל 20 טעמים | ${m[1].trim()}`;

      // Pattern 2: Legacy leading pipe with trailing English/alphanumeric brand (e.g. "| מהמחסן אליכם Player1", "| חיפה SACARA")
      m = s.match(/^\|\s*(.+?)\s+([A-Za-z][A-Za-z0-9.&'+\-]*)$/);
      if (m) return `${m[2].trim()} | ${m[1].trim()}`;

      // Pattern 3: Legacy trailing pipe with Dynamica / mixed English + Hebrew (e.g. "📲 Dynamica דינמיקה נהריה |")
      const noEmoji = s.replace(PLACE_DECORATIVE_EMOJI_RE, ' ').replace(/\s+/g, ' ').trim();
      m = noEmoji.match(/^Dynamica\s+דינמיקה\s+(.+?)\s*\|?$/i) || noEmoji.match(/^דינמיקה\s+(.+?)\s*\|\s*Dynamica$/i);
      if (m) {
        const branch = m[1].replace(/\|/g, '').trim();
        return branch ? `דינמיקה (Dynamica) | ${branch}` : 'דינמיקה (Dynamica)';
      }

      return s;
    }

    function normalizePlaceName(rawPlace) {
      if (!rawPlace) return 'בית עסק';
      const trimmed = String(rawPlace)
        .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!trimmed) return 'בית עסק';

      if (PLACE_NORMALIZATION_MAP[trimmed]) return PLACE_NORMALIZATION_MAP[trimmed];

      const directCanonical = canonicalPlaceLookupKey(trimmed);
      if (PLACE_NORMALIZATION_CANONICAL_MAP.has(directCanonical)) {
        return PLACE_NORMALIZATION_CANONICAL_MAP.get(directCanonical);
      }

      const repaired = repairLegacyScrambledPlace(trimmed);
      if (PLACE_NORMALIZATION_MAP[repaired]) return PLACE_NORMALIZATION_MAP[repaired];

      const repairedCanonical = canonicalPlaceLookupKey(repaired);
      if (PLACE_NORMALIZATION_CANONICAL_MAP.has(repairedCanonical)) {
        return PLACE_NORMALIZATION_CANONICAL_MAP.get(repairedCanonical);
      }

      // Clean decorative emojis and normalize pipe spacing
      let cleaned = repaired
        .replace(PLACE_DECORATIVE_EMOJI_RE, ' ')
        .replace(/\s*\|\s*/g, ' | ')
        .replace(/^\|\s*|\s*\|$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!cleaned) return trimmed;

      const cleanedCanonical = canonicalPlaceLookupKey(cleaned);
      if (PLACE_NORMALIZATION_CANONICAL_MAP.has(cleanedCanonical)) {
        return PLACE_NORMALIZATION_CANONICAL_MAP.get(cleanedCanonical);
      }

      if (cleaned.includes(' | ')) {
        const parts = cleaned.split(' | ').map(s => s.trim()).filter(Boolean);
        if (parts.length === 2) {
          // Only swap when the first segment is clearly a city/branch and the second is the merchant name
          if (isPureLocationSegment(parts[0]) && !isPureLocationSegment(parts[1])) {
            const swapped = `${parts[1]} | ${parts[0]}`;
            const swappedKey = canonicalPlaceLookupKey(swapped);
            return PLACE_NORMALIZATION_CANONICAL_MAP.get(swappedKey) || swapped;
          }
          return `${parts[0]} | ${parts[1]}`;
        }
      }

      return cleaned;
    }

