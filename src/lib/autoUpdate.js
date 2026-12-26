/* global __APP_VERSION__ */

const RELOAD_KEY = 'hacked5_reloaded_version';
const CHECK_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

function isInAppBrowser() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Instagram|FBAN|FBAV|FB_IAB|Line\/|MicroMessenger|Snapchat|TikTok|BytedanceWebview|; wv\)/i.test(ua);
}

function canUseSessionStorage() {
  try {
    const testKey = '__hacked5_ss_test__';
    window.sessionStorage.setItem(testKey, '1');
    const ok = window.sessionStorage.getItem(testKey) === '1';
    window.sessionStorage.removeItem(testKey);
    return ok;
  } catch {
    return false;
  }
}

async function clearBrowserCaches() {
  try {
    if ('caches' in window && window.caches?.keys) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
  } catch {
    // Ignore storage access errors in restricted/private/in-app contexts
  }
}

async function performFreshReload(targetVersion) {
  // Never force-reload in Instagram/Facebook/WhatsApp in-app browsers (avoids WebView cache reload loops)
  if (isInAppBrowser() || !canUseSessionStorage()) return;

  try {
    if (window.sessionStorage.getItem(RELOAD_KEY) === targetVersion) {
      return; // Infinite-loop guard: already reloaded for this version
    }
    window.sessionStorage.setItem(RELOAD_KEY, targetVersion);
  } catch {
    return;
  }

  await clearBrowserCaches();
  window.location.reload();
}

async function checkForNewVersion() {
  if (typeof window === 'undefined' || !import.meta.env.PROD || isInAppBrowser()) return;

  const currentVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : null;
  if (!currentVersion) return;

  try {
    const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
    const res = await fetch(`${base}version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return;

    const data = await res.json();
    const latestVersion = data?.version;

    if (latestVersion && latestVersion !== currentVersion) {
      await performFreshReload(latestVersion);
    } else if (latestVersion === currentVersion) {
      try {
        window.sessionStorage.removeItem(RELOAD_KEY);
      } catch {
        // Ignore
      }
    }
  } catch {
    // Offline or transient network error — ignore silently
  }
}

export function initAutoUpdate() {
  if (typeof window === 'undefined' || !import.meta.env.PROD) return;

  // Skip automatic reload loops inside Instagram / social in-app WebViews
  if (isInAppBrowser()) return;

  // 1. Check immediately on initial page load
  checkForNewVersion();

  // 2. Check when user returns to an already-open tab
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkForNewVersion();
    }
  });

  // 3. Check when restored from mobile/desktop back-forward cache (bfcache)
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      checkForNewVersion();
    }
  });

  // 4. Recover automatically if a newly deployed build invalidates a lazy chunk
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    performFreshReload(`chunk-${Date.now()}`);
  });

  // 5. Periodic background check for long-lived tabs
  window.setInterval(checkForNewVersion, CHECK_INTERVAL_MS);
}
