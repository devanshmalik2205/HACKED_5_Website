import { ADMIN_PASSCODE, saveSponsors } from './sponsorsStore.js';
import { saveTeam } from './teamStore.js';
import { saveContacts } from './contactsStore.js';

const API_BASE = String(import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const PASSCODE_STORAGE_KEY = 'hacked5_admin_token_v1';

export function getApiBaseUrl() {
  return API_BASE;
}

export function getStoredAdminPasscode() {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(PASSCODE_STORAGE_KEY) || ADMIN_PASSCODE;
  } catch {
    return ADMIN_PASSCODE;
  }
}

export function setStoredAdminPasscode(code) {
  if (typeof window === 'undefined') return;
  try {
    if (code) {
      window.localStorage.setItem(PASSCODE_STORAGE_KEY, code);
    } else {
      window.localStorage.removeItem(PASSCODE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function apiRequest(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    cache: 'no-store',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `API request failed (${res.status})`);
  }
  return data;
}

/**
 * Fetches live Sponsors, Core Team, and Contacts from the Render + Neon backend.
 * Silently returns null if the backend is unreachable so local fallback works seamlessly.
 */
export async function fetchRemoteContent() {
  try {
    const data = await apiRequest('/api/content', { method: 'GET' });
    if (Array.isArray(data?.sponsors)) saveSponsors(data.sponsors);
    if (Array.isArray(data?.team)) saveTeam(data.team);
    if (data?.contactsData && Array.isArray(data.contactsData.contacts)) {
      saveContacts(data.contactsData);
    }
    return data;
  } catch {
    return null;
  }
}

export async function pushSponsorsToDb(sponsors) {
  try {
    const data = await apiRequest('/api/admin/sponsors', {
      method: 'PUT',
      headers: { 'x-admin-passcode': getStoredAdminPasscode() },
      body: JSON.stringify({ sponsors }),
    });
    if (Array.isArray(data?.sponsors)) saveSponsors(data.sponsors);
    return { synced: true, sponsors: data?.sponsors || sponsors };
  } catch (err) {
    return { synced: false, error: err?.message || 'Saved locally (API unreachable)' };
  }
}

export async function pushTeamToDb(team) {
  try {
    const data = await apiRequest('/api/admin/team', {
      method: 'PUT',
      headers: { 'x-admin-passcode': getStoredAdminPasscode() },
      body: JSON.stringify({ team }),
    });
    if (Array.isArray(data?.team)) saveTeam(data.team);
    return { synced: true, team: data?.team || team };
  } catch (err) {
    return { synced: false, error: err?.message || 'Saved locally (API unreachable)' };
  }
}

export async function pushContactsToDb(contactsData) {
  try {
    const data = await apiRequest('/api/admin/contacts', {
      method: 'PUT',
      headers: { 'x-admin-passcode': getStoredAdminPasscode() },
      body: JSON.stringify(contactsData),
    });
    if (data?.contactsData) saveContacts(data.contactsData);
    return { synced: true, contactsData: data?.contactsData || contactsData };
  } catch (err) {
    return { synced: false, error: err?.message || 'Saved locally (API unreachable)' };
  }
}
