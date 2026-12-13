/* global __APP_VERSION__ */

const RELOAD_KEY = 'hacked5_reloaded_version';
const CHECK_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

async function clearBrowserCaches() {
  try {
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
  } catch {
    // Ignore storage access errors in restricted/private contexts
  }
}

async function performFreshReload(targetVersion) {
  try {
    if (window.sessionStorage.getItem(RELOAD_KEY) === targetVersion) {
      return; // Infinite-loop guard: already reloaded for this version
    }
    window.sessionStorage.setItem(RELOAD_KEY, targetVersion);
  } catch {
    // Ignore sessionStorage errors
  }

  await clearBrowserCaches();
  window.location.reload();
}

async function checkForNewVersion() {
  if (typeof window === 'undefined' || !import.meta.env.PROD) return;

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
      // Clear guard once we are confirmed on the latest version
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
