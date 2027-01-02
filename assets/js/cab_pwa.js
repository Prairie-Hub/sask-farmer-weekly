(function () {
  'use strict';

  const DB_NAME = 'baler_twine_cab_queue_v1';
  const DB_VERSION = 1;
  const STORE_NAME = 'pending';
  const LS_KEY = 'baler_twine_cab_queue_v1_pending';
  const BANNER_ID = 'bt-cab-offline-banner';

  let bannerDismissed = false;
  let lastKnownCount = 0;
  let flushing = false;
  let dbPromise = null;

  // Safe service worker registration
  if (
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    typeof location !== 'undefined' &&
    location.protocol.startsWith('http')
  ) {
    try {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    } catch (_) {
      // Silent catch for headless/dev contexts
    }
  }

  function makeId() {
    return 'bt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
  }

  function hasIndexedDB() {
    try {
      return typeof indexedDB !== 'undefined' && indexedDB !== null;
    } catch (_) {
      return false;
    }
  }

  function openDb() {
    if (!hasIndexedDB()) return Promise.resolve(null);
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function (event) {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        };
        req.onsuccess = function (event) {
          resolve(event.target.result);
        };
        req.onerror = function () {
          resolve(null);
        };
        req.onblocked = function () {
          resolve(null);
        };
      } catch (_) {
        resolve(null);
      }
    });

    return dbPromise;
  }

  function readLocalStorage() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalStorage(items) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(items));
    } catch (_) {
      // Ignore quota / privacy mode failures
    }
  }

  async function list() {
    const db = await openDb();
    if (!db) {
      return readLocalStorage();
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = function () {
          const rows = Array.isArray(req.result) ? req.result : [];
          rows.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
          resolve(rows);
        };
        req.onerror = function () {
          resolve(readLocalStorage());
        };
      } catch (_) {
        resolve(readLocalStorage());
      }
    });
  }

  async function removeById(id) {
    const items = readLocalStorage().filter((item) => item.id !== id);
    writeLocalStorage(items);
    const db = await openDb();
    if (!db) {
      return;
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = function () {
          resolve();
        };
        tx.onerror = function () {
          resolve();
        };
      } catch (_) {
        resolve();
      }
    });
  }

  async function enqueue(entry) {
    const item = {
      id: makeId(),
      kind: (entry && entry.kind) || 'mutation',
      endpoint: (entry && entry.endpoint) || '',
      payload: entry && entry.payload !== undefined ? entry.payload : null,
      label: (entry && entry.label) || 'Pending sync',
      createdAt: Date.now()
    };

    const db = await openDb();
    if (!db) {
      const items = readLocalStorage();
      items.push(item);
      writeLocalStorage(items);
    } else {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(item);
          tx.oncomplete = function () {
            resolve();
          };
          tx.onerror = function () {
            const items = readLocalStorage();
            items.push(item);
            writeLocalStorage(items);
            resolve();
          };
        } catch (_) {
          const items = readLocalStorage();
          items.push(item);
          writeLocalStorage(items);
          resolve();
        }
      });
    }

    bannerDismissed = false;
    await updateBanner();
    return item;
  }

  async function clear() {
    writeLocalStorage([]);
    const db = await openDb();
    if (db) {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).clear();
          tx.oncomplete = function () {
            resolve();
          };
          tx.onerror = function () {
            resolve();
          };
        } catch (_) {
          resolve();
        }
      });
    }

    await updateBanner();
  }

  async function flush() {
    if (flushing) return { synced: 0, remaining: lastKnownCount };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      const pending = await list();
      await updateBanner(pending.length);
      return { synced: 0, remaining: pending.length };
    }

    flushing = true;
    let synced = 0;
    try {
      const items = await list();
      for (const item of items) {
        if (!item || !item.endpoint) {
          if (item && item.id) await removeById(item.id);
          continue;
        }
        try {
          const res = await fetch(item.endpoint, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item.payload !== undefined ? item.payload : {})
          });
          if (res && res.ok) {
            await removeById(item.id);
            synced += 1;
          } else if (
            res &&
            res.status >= 400 &&
            res.status < 500 &&
            res.status !== 401 &&
            res.status !== 403 &&
            res.status !== 408 &&
            res.status !== 429
          ) {
            // Non-retryable malformed/invalid client payload: drop item to avoid blocking later queued mutations
            await removeById(item.id);
          } else {
            break;
          }
        } catch (_) {
          break;
        }
      }
    } finally {
      flushing = false;
    }

    const remainingItems = await list();
    await updateBanner(remainingItems.length);
    return { synced, remaining: remainingItems.length };
  }

  function removeBanner() {
    if (typeof document === 'undefined') return;
    const existing = document.getElementById(BANNER_ID);
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
  }

  function ensureBannerElement() {
    if (typeof document === 'undefined' || !document.body) return null;
    let el = document.getElementById(BANNER_ID);
    if (el) return el;

    el = document.createElement('div');
    el.id = BANNER_ID;
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.style.cssText = [
      'position:fixed',
      'left:16px',
      'bottom:16px',
      'z-index:9999',
      'display:inline-flex',
      'align-items:center',
      'gap:8px',
      'padding:7px 12px',
      'border-radius:999px',
      'background:#143D28',
      'color:#F3F7F4',
      'border:1px solid rgba(255,255,255,0.18)',
      'box-shadow:0 6px 20px rgba(0,0,0,0.28)',
      'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif',
      'font-size:12px',
      'line-height:1.2',
      'max-width:calc(100vw - 32px)'
    ].join(';');

    const text = document.createElement('span');
    text.setAttribute('data-bt-cab-text', '1');
    el.appendChild(text);

    const dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.setAttribute('aria-label', 'Dismiss offline notice');
    dismissBtn.textContent = '\u00D7';
    dismissBtn.style.cssText = [
      'background:transparent',
      'border:0',
      'color:#DCE8E0',
      'cursor:pointer',
      'font-size:15px',
      'line-height:1',
      'padding:0 2px'
    ].join(';');
    dismissBtn.addEventListener('click', function () {
      bannerDismissed = true;
      removeBanner();
    });
    el.appendChild(dismissBtn);

    document.body.appendChild(el);
    return el;
  }

  async function updateBanner(knownCount) {
    const count = typeof knownCount === 'number' ? knownCount : (await list()).length;
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

    if (count > lastKnownCount) {
      bannerDismissed = false;
    }
    lastKnownCount = count;

    if (!isOffline && count === 0) {
      bannerDismissed = false;
      removeBanner();
      return;
    }

    if (bannerDismissed) {
      removeBanner();
      return;
    }

    const el = ensureBannerElement();
    if (!el) return;

    const textEl = el.querySelector('[data-bt-cab-text="1"]');
    if (!textEl) return;

    if (isOffline && count > 0) {
      textEl.textContent = 'Offline cab mode \u00B7 ' + count + ' queued to sync';
    } else if (isOffline) {
      textEl.textContent = 'Offline cab mode \u00B7 showing cached view';
    } else {
      textEl.textContent = count + ' update' + (count === 1 ? '' : 's') + ' queued to sync';
    }
  }

  window.BalerCabOffline = {
    enqueue,
    list,
    clear,
    flush
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('online', function () {
      bannerDismissed = false;
      flush().catch(() => {});
    });

    window.addEventListener('offline', function () {
      bannerDismissed = false;
      updateBanner().catch(() => {});
    });

    const onReady = function () {
      updateBanner().catch(() => {});
      if (navigator.onLine !== false) {
        flush().catch(() => {});
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', onReady, { once: true });
    } else {
      onReady();
    }
  }
})();
