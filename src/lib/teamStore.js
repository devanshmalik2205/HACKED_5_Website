import { toGoogleDriveImageUrl } from './sponsorsStore';

export const TEAM_STORAGE_KEY = 'hacked5_core_team_v1';
export const TEAM_UPDATED_EVENT = 'hacked5:team-updated';

export const TEAM_ACCENT_THEMES = {
  cyan: {
    label: 'Cyan',
    gradient: 'from-[#5CE1E6] to-[#FF4D8D]',
    badge: 'bg-[#5CE1E6]/15 border-[#5CE1E6]/30 text-[#5CE1E6]',
    hoverText: 'hover:text-[#5CE1E6]',
  },
  pink: {
    label: 'Pink',
    gradient: 'from-[#FF4D8D] to-[#FFB347]',
    badge: 'bg-[#FF4D8D]/15 border-[#FF4D8D]/30 text-[#FF4D8D]',
    hoverText: 'hover:text-[#FF4D8D]',
  },
  amber: {
    label: 'Amber',
    gradient: 'from-[#FFB347] to-[#5CE1E6]',
    badge: 'bg-[#FFB347]/15 border-[#FFB347]/30 text-[#FFB347]',
    hoverText: 'hover:text-[#FFB347]',
  },
};

export const DEFAULT_TEAM = [
  {
    id: 'devansh-malik',
    name: 'Devansh Malik',
    role: 'President',
    phone: '+91 94161 02626',
    phoneHref: 'tel:+919416102626',
    email: 'devansh.malik.24cse@bmu.edu.in',
    photo: '/team/devansh.jpg',
    initials: 'DM',
    accentKey: 'cyan',
    ...TEAM_ACCENT_THEMES.cyan,
  },
  {
    id: 'janya-sharma',
    name: 'Janya Sharma',
    role: 'Vice-President',
    phone: '+91 96953 30044',
    phoneHref: 'tel:+919695330044',
    email: 'janya.sharma.25cse@bmu.edu.in',
    photo: '/team/janya.jpg',
    initials: 'JS',
    accentKey: 'pink',
    ...TEAM_ACCENT_THEMES.pink,
  },
  {
    id: 'rishita-roy',
    name: 'Rishita Roy',
    role: 'Sponsorship Lead',
    phone: '+91 70043 87049',
    phoneHref: 'tel:+917004387049',
    email: 'rishita.roy.25cse@bmu.edu.in',
    photo: '/team/rishita.jpg',
    initials: 'RR',
    accentKey: 'amber',
    ...TEAM_ACCENT_THEMES.amber,
  },
];

export function computeInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function buildPhoneHref(phone = '') {
  const digits = String(phone).replace(/[^+\d]/g, '');
  return digits ? `tel:${digits}` : '';
}

/**
 * Resolves a team member image input:
 * - Plain filename ("devansh.jpg") -> "/team/devansh.jpg"
 * - "public/team/devansh.jpg" or "team/devansh.jpg" -> "/team/devansh.jpg"
 * - "/team/devansh.jpg" -> "/team/devansh.jpg"
 * - Google Drive share link / external https URL -> direct image URL
 */
export function resolveTeamPhotoPath(rawInput = '') {
  const value = String(rawInput).trim();
  if (!value) return '';

  if (/^https?:\/\//i.test(value) || /^data:image\//i.test(value)) {
    return toGoogleDriveImageUrl(value);
  }

  // Normalize Windows backslashes and strip leading "public/"
  const normalized = value.replace(/\\/g, '/').replace(/^\/?public\//i, '/');
  if (normalized.startsWith('/')) {
    return normalized;
  }
  if (normalized.startsWith('team/')) {
    return `/${normalized}`;
  }
  return `/team/${normalized}`;
}

export function loadTeam() {
  if (typeof window === 'undefined') return DEFAULT_TEAM;
  try {
    const raw = window.localStorage.getItem(TEAM_STORAGE_KEY);
    if (!raw) return DEFAULT_TEAM;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return DEFAULT_TEAM;
  } catch {
    return DEFAULT_TEAM;
  }
}

export function saveTeam(members) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(members));
    window.dispatchEvent(new CustomEvent(TEAM_UPDATED_EVENT, { detail: members }));
  } catch {
    // Ignore storage errors
  }
}

export function resetTeam() {
  if (typeof window === 'undefined') return DEFAULT_TEAM;
  try {
    window.localStorage.removeItem(TEAM_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(TEAM_UPDATED_EVENT, { detail: DEFAULT_TEAM }));
  } catch {
    // Ignore
  }
  return DEFAULT_TEAM;
}
