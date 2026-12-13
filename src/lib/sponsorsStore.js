export const ADMIN_PASSCODE = 'HACKED@5.0@BMU_Uni';
export const ADMIN_AUTH_KEY = 'hacked5_admin_auth_v1';
export const SPONSORS_STORAGE_KEY = 'hacked5_current_sponsors_v1';
export const SPONSORS_UPDATED_EVENT = 'hacked5:sponsors-updated';

export const DEFAULT_SPONSORS = [
  {
    id: 'zetheta-algorithms',
    name: 'Zetheta Algorithms',
    role: 'Knowledge Partner',
    logoUrl: '/partners/zetheta.png',
    logoAlt: 'ZeTheta — Add experience to knowledge',
    description:
      'Zetheta Algorithms is a fintech company working on financial-market simulations, project-based learning and AI-based project assessment. Its platforms offer practical project experiences connecting academic learning with financial-market and technology applications.',
    links: [
      { label: 'Visit zetheta.ai ↗', url: 'https://zetheta.ai/' },
      { label: 'Visit zetheta.com ↗', url: 'https://www.zetheta.com/' },
    ],
  },
];

/**
 * Converts a Google Drive share URL, open/uc URL, lh3 URL, or raw file ID
 * into a direct image URL (`https://lh3.googleusercontent.com/d/<ID>`).
 * Passes through standard local paths (`/partners/...`) or non-Drive URLs unchanged.
 */
export function toGoogleDriveImageUrl(rawInput = '') {
  const value = String(rawInput).trim();
  if (!value) return '';

  // Already a direct lh3 link
  const lh3Match = value.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
  if (lh3Match) {
    return `https://lh3.googleusercontent.com/d/${lh3Match[1]}`;
  }

  // Standard Drive share URL: https://drive.google.com/file/d/<ID>/view...
  const fileMatch = value.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) {
    return `https://lh3.googleusercontent.com/d/${fileMatch[1]}`;
  }

  // Drive open/uc/thumbnail URL: https://drive.google.com/open?id=<ID> or uc?export=view&id=<ID>
  const queryIdMatch = value.match(/drive\.google\.com\/(?:open|uc|thumbnail)[^#]*[?&]id=([a-zA-Z0-9_-]+)/);
  if (queryIdMatch) {
    return `https://lh3.googleusercontent.com/d/${queryIdMatch[1]}`;
  }

  // Raw Google Drive file ID pasted directly (typically 25-44 chars, no slashes/dots)
  if (/^[a-zA-Z0-9_-]{20,}$/.test(value)) {
    return `https://lh3.googleusercontent.com/d/${value}`;
  }

  return value;
}

export function loadSponsors() {
  if (typeof window === 'undefined') return DEFAULT_SPONSORS;
  try {
    const raw = window.localStorage.getItem(SPONSORS_STORAGE_KEY);
    if (!raw) return DEFAULT_SPONSORS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return DEFAULT_SPONSORS;
  } catch {
    return DEFAULT_SPONSORS;
  }
}

export function saveSponsors(sponsors) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SPONSORS_STORAGE_KEY, JSON.stringify(sponsors));
    window.dispatchEvent(new CustomEvent(SPONSORS_UPDATED_EVENT, { detail: sponsors }));
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export function resetSponsors() {
  if (typeof window === 'undefined') return DEFAULT_SPONSORS;
  try {
    window.localStorage.removeItem(SPONSORS_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(SPONSORS_UPDATED_EVENT, { detail: DEFAULT_SPONSORS }));
  } catch {
    // Ignore
  }
  return DEFAULT_SPONSORS;
}

export function isAdminAuthenticated() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(ADMIN_AUTH_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAdminAuthenticated(flag) {
  if (typeof window === 'undefined') return;
  try {
    if (flag) {
      window.localStorage.setItem(ADMIN_AUTH_KEY, '1');
    } else {
      window.localStorage.removeItem(ADMIN_AUTH_KEY);
    }
  } catch {
    // Ignore
  }
}
