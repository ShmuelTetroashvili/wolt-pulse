// WoltPulse v10.0 — IndexedDB Persistence, Dark Mode, PWA Install & Diagnostics

    // ==================== LOCAL INDEXEDDB PERSISTENCE LAYER (100% PRIVATE ON DEVICE) ====================
    const WoltPulseDB = (() => {
      const DB_NAME = 'WoltPulseV7DB';
      const DB_VERSION = 1;
      let dbPromise = null;

      function open() {
        if (dbPromise) return dbPromise;
        dbPromise = new Promise((resolve) => {
          if (typeof indexedDB === 'undefined') return resolve(null);
          try {
            const req = indexedDB.open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = (ev) => {
              const db = ev.target.result;
              if (!db.objectStoreNames.contains('kv')) {
                db.createObjectStore('kv');
              }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
          } catch (_) {
            resolve(null);
          }
        });
        return dbPromise;
      }

      async function get(key) {
        const db = await open();
        if (!db) {
          try {
            const raw = localStorage.getItem('wp7_' + key);
            return raw ? JSON.parse(raw) : null;
          } catch (_) { return null; }
        }
        return new Promise((resolve) => {
          try {
            const tx = db.transaction('kv', 'readonly');
            const req = tx.objectStore('kv').get(key);
            req.onsuccess = () => resolve(req.result !== undefined ? req.result : null);
            req.onerror = () => resolve(null);
          } catch (_) { resolve(null); }
        });
      }

      async function set(key, value) {
        const db = await open();
        if (!db) {
          try { localStorage.setItem('wp7_' + key, JSON.stringify(value)); } catch (_) {}
          return;
        }
        return new Promise((resolve) => {
          try {
            const tx = db.transaction('kv', 'readwrite');
            tx.objectStore('kv').put(value, key);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
          } catch (_) { resolve(false); }
        });
      }

      async function del(key) {
        const db = await open();
        if (!db) {
          try { localStorage.removeItem('wp7_' + key); } catch (_) {}
          return;
        }
        return new Promise((resolve) => {
          try {
            const tx = db.transaction('kv', 'readwrite');
            tx.objectStore('kv').delete(key);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
          } catch (_) { resolve(false); }
        });
      }

      return { get, set, del };
    })();

    async function persistStateToLocal() {
      try {
        await WoltPulseDB.set('settings', {
          lang: appState.lang,
          darkMode: appState.darkMode,
          persistEnabled: appState.persistEnabled,
          excludeFriendsExpenses: appState.excludeFriendsExpenses,
          budgetFoodOnly: appState.budgetFoodOnly,
          monthlyBudget: appState.monthlyBudget,
          customCategoryRules: appState.customCategoryRules,
          dismissedInsightIds: Array.isArray(appState.dismissedInsightIds) ? appState.dismissedInsightIds : []
        });
        if (appState.persistEnabled) {
          await WoltPulseDB.set('records', appState.records);
        } else {
          await WoltPulseDB.del('records');
        }
      } catch (err) {
        logDiag('Local persistence skipped: ' + (err && err.message ? err.message : err));
      }
    }

    // ==================== DARK MODE CONTROLLER ====================
    function applyDarkModeUI() {
      const root = document.documentElement;
      root.classList.toggle('dark', Boolean(appState.darkMode));
      const iconEl = document.getElementById('theme-toggle-icon');
      if (iconEl) iconEl.textContent = appState.darkMode ? '☀️' : '🌙';
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', appState.darkMode ? '#0F172A' : '#009DE0');
    }

    function toggleDarkMode() {
      appState.darkMode = !appState.darkMode;
      applyDarkModeUI();
      persistStateToLocal();
      if (appState.records.length > 0 && appState.activeTab === 'charts') {
        renderChartsAndStats(computeFullAnalytics());
      }
      showToast(
        appState.darkMode
          ? (appState.lang === 'he' ? 'מצב כהה הופעל' : 'Dark Mode Enabled')
          : (appState.lang === 'he' ? 'מצב בהיר הופעל' : 'Light Mode Enabled'),
        appState.darkMode ? '🌙' : '☀️'
      );
    }

    // ==================== PWA MANIFEST FALLBACK & SERVICE WORKER ====================
    let deferredPwaPrompt = null;

    async function triggerNativePwaInstall() {
      if (!deferredPwaPrompt) return;
      try {
        deferredPwaPrompt.prompt();
        const choice = await deferredPwaPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          showToast(appState.lang === 'he' ? 'האפליקציה הותקנה בהצלחה!' : 'App installed successfully!', '📲');
          hideApkModal();
        }
      } catch (_) {}
      deferredPwaPrompt = null;
      const box = document.getElementById('pwa-direct-install-box');
      if (box) box.classList.add('hidden');
    }

    function initPwaSupport() {
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPwaPrompt = e;
        const box = document.getElementById('pwa-direct-install-box');
        if (box) box.classList.remove('hidden');
      });
      window.addEventListener('appinstalled', () => {
        deferredPwaPrompt = null;
        const box = document.getElementById('pwa-direct-install-box');
        if (box) box.classList.add('hidden');
      });
      if (location.protocol === 'file:') {
        try {
          const manifestObj = {
            name: 'WoltPulse v10.0',
            short_name: 'WoltPulse',
            display: 'standalone',
            background_color: '#0F172A',
            theme_color: '#009DE0'
          };
          const link = document.getElementById('pwa-manifest-link');
          if (link) {
            link.href = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify(manifestObj));
          }
        } catch (_) {}
      } else if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      }
    }

    // ==================== DIAGNOSTIC TELEMETRY & WATCHDOG ERROR LOGGER ====================
    const diagState = {
      lastStage: 'IDLE',
      currentFile: '',
      currentPage: 0,
      totalPages: 0,
      extractedCount: 0,
      errors: [],
      logs: []
    };

    function logDiag(msg) {
      const ts = new Date().toISOString().slice(11, 23);
      diagState.logs.push(`[${ts}] ${msg}`);
      if (diagState.logs.length > 50) diagState.logs.shift();
    }

    function recordDiagError(context, err, autoOpenModal = false) {
      const errMsg = err && err.message ? `${err.name || 'Error'}: ${err.message}` : String(err);
      if (/ResizeObserver loop|Script error\.?/i.test(errMsg)) return;
      const stack = err && err.stack ? String(err.stack).slice(0, 320) : '';
      const entry = `[ERROR @ ${context} | File: ${diagState.currentFile} | Page: ${diagState.currentPage}/${diagState.totalPages} | Extracted: ${diagState.extractedCount}] ${errMsg} ${stack}`;
      diagState.errors.push(entry);
      logDiag(entry);
      if (autoOpenModal) {
        openDiagnosticModal();
      } else if (typeof showToast === 'function' && diagState.errors.length <= 2) {
        showToast(
          appState.lang === 'he' ? 'זוהתה שגיאה — פרטים בדו"ח האבחון' : 'An error was logged — see System Diagnostics',
          '🩺'
        );
      }
    }

    window.addEventListener('error', (e) => {
      recordDiagError('window.onerror', e.error || e.message, false);
    });
    window.addEventListener('unhandledrejection', (e) => {
      recordDiagError('unhandledrejection', e.reason, false);
    });

    function buildDiagnosticReportString() {
      let memInfo = 'N/A (Standard Mobile WebView)';
      if (window.performance && window.performance.memory) {
        const m = window.performance.memory;
        memInfo = `Used: ${(m.usedJSHeapSize / 1048576).toFixed(1)} MB / Total: ${(m.totalJSHeapSize / 1048576).toFixed(1)} MB / Limit: ${(m.jsHeapSizeLimit / 1048576).toFixed(1)} MB`;
      }
      return [
        '=== WOLTPULSE v10.0 DIAGNOSTIC & ERROR REPORT ===',
        `Timestamp: ${new Date().toISOString()}`,
        `UserAgent: ${navigator.userAgent}`,
        `Viewport: ${window.innerWidth}x${window.innerHeight}`,
        `JS Heap Memory: ${memInfo}`,
        `Last Active Stage: ${diagState.lastStage}`,
        `Last File Processed: ${diagState.currentFile || 'None'}`,
        `Last Page Progress: ${diagState.currentPage} / ${diagState.totalPages}`,
        `Total Invoices Extracted in Session: ${appState.records.length}`,
        `Total Specific Categories Built: ${Object.keys(appState.dynamicCategoriesMap).length}`,
        '',
        '--- RECORDED ERRORS (' + diagState.errors.length + ') ---',
        ...(diagState.errors.length ? diagState.errors : ['No fatal errors recorded.']),
        '',
        '--- RECENT EXECUTION LOGS ---',
        ...diagState.logs
      ].join('\n');
    }

    function openDiagnosticModal() {
      const ta = document.getElementById('diagnostic-report-text');
      if (ta) ta.value = buildDiagnosticReportString();
      document.getElementById('diagnostic-modal')?.classList.remove('hidden');
    }
    function hideDiagnosticModal() {
      document.getElementById('diagnostic-modal')?.classList.add('hidden');
    }
    function closeDiagnosticModal(e) {
      if (e.target.id === 'diagnostic-modal') hideDiagnosticModal();
    }

    function copyDiagnosticReport() {
      const ta = document.getElementById('diagnostic-report-text');
      if (!ta) return;
      ta.select();
      try {
        document.execCommand('copy');
        showToast(appState.lang === 'he' ? 'דו"ח השגיאה הועתק ללוח! הדבק אותו בצ\'אט.' : 'Diagnostic report copied to clipboard!', '📋');
      } catch (_) {}
    }

    function downloadDiagnosticReport() {
      const text = buildDiagnosticReportString();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      a.download = 'wolt_pulse_v7_diagnostic_report.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast(appState.lang === 'he' ? 'קובץ דו"ח השגיאה הורד!' : 'Diagnostic report downloaded!', '📥');
    }

