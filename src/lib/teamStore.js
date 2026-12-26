import { toGoogleDriveImageUrl } from './sponsorsStore.js';

export const TEAM_STORAGE_KEY = 'hacked5_core_team_v2';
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

function makeMember(id, department, name, email, photoFile, accentKey) {
  const theme = TEAM_ACCENT_THEMES[accentKey] || TEAM_ACCENT_THEMES.cyan;
  return {
    id,
    department,
    role: department,
    name,
    email,
    photo: photoFile ? `/team/${photoFile}` : '',
    initials: computeInitials(name),
    accentKey,
    ...theme,
  };
}

export const DEFAULT_TEAM = [
  makeMember('devansh-malik', 'Event Leads', 'Devansh Malik', 'devansh.malik.24cse@bmu.edu.in', 'devansh.jpg', 'cyan'),
  makeMember('janya-sharma', 'Event Leads', 'Janya Sharma', 'janya.sharma.25cse@bmu.edu.in', 'janya.jpg', 'pink'),
  makeMember('rishita-roy', 'Marketing', 'Rishita Roy', 'rishita.roy.25cse@bmu.edu.in', 'rishita.jpg', 'amber'),
  makeMember('taksh-yadav', 'Marketing', 'Taksh Yadav', 'taksh.yadav.25cse@bmu.edu.in', 'taksh.jpg', 'cyan'),
  makeMember('vedansh-mer', 'Sponsorship', 'Vedansh Mer', 'vedansh.mer.25cse@bmu.edu.in', 'vedansh.jpg', 'pink'),
  makeMember('bhavika-bansal', 'Entry Management', 'Bhavika Bansal', 'bhavika.bansal.25cse@bmu.edu.in', 'bhavika.jpg', 'amber'),
  makeMember('gyanesh-kumar-nayak', 'Technical', 'Gyanesh Kumar Nayak', 'gyaneshkumar.nayak.24cse@bmu.edu.in', 'gyanesh.jpg', 'cyan'),
  makeMember('shubhi-vajpayee', 'Social Media And Coverage', 'Shubhi Vajpayee', 'shubhi.vajpayee.25cse@bmu.edu.in', 'shubhi.jpg', 'pink'),
  makeMember('anushka', 'Design', 'Anushka', 'anushka.25cse@bmu.edu.in', 'anushka.jpg', 'amber'),
  makeMember('akshita-setia', 'Design', 'Akshita Setia', 'akshita.setia.25cse@bmu.edu.in', 'akshita.jpg', 'cyan'),
  makeMember('harsh-chahal', 'Content', 'Harsh Chahal', 'harsh.chahal.25cse@bmu.edu.in', 'harsh-chahal.jpg', 'pink'),
  makeMember('vaibhav-jangra', 'Operations', 'Vaibhav Jangra', 'vaibhav.jangra.25cse@bmu.edu.in', 'vaibhav.jpg', 'amber'),
  makeMember('tapesh-jaat', 'Operations', 'Tapesh Jaat', 'tapesh.jaat.25cse@bmu.edu.in', 'tapesh.jpg', 'cyan'),
  makeMember('harsh-uppal', 'Video Editing', 'Harsh Uppal', 'harsh.uppal.25cse@bmu.edu.in', 'harsh-uppal.jpg', 'pink'),
  makeMember('hardik', 'Treasurer', 'Hardik', 'hardik.24cse@bmu.edu.in', 'hardik.jpg', 'amber'),
  makeMember('sneha-jangra', 'Judges & PR', 'Sneha Jangra', 'sneha.jangra.25cse@bmu.edu.in', 'sneha.jpg', 'cyan'),
];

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
