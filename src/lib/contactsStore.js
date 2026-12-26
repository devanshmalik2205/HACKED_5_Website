import { buildPhoneHref } from './teamStore.js';

export const CONTACTS_STORAGE_KEY = 'hacked5_contacts_v2';
export const CONTACTS_UPDATED_EVENT = 'hacked5:contacts-updated';

export const CONTACT_ACCENTS = {
  cyan: { label: 'Cyan', className: 'text-[#5CE1E6]', pill: 'bg-[#5CE1E6]/15 border-[#5CE1E6]/30 text-[#5CE1E6]' },
  pink: { label: 'Pink', className: 'text-[#FF4D8D]', pill: 'bg-[#FF4D8D]/15 border-[#FF4D8D]/30 text-[#FF4D8D]' },
  amber: { label: 'Amber', className: 'text-[#FFB347]', pill: 'bg-[#FFB347]/15 border-[#FFB347]/30 text-[#FFB347]' },
  emerald: { label: 'Emerald', className: 'text-emerald-400', pill: 'bg-emerald-400/15 border-emerald-400/30 text-emerald-400' },
};

export const DEFAULT_CONTACTS_DATA = {
  heading: 'For any queries or updates, feel free to contact us at :',
  contacts: [
    {
      id: 'contact-devansh',
      name: 'Devansh Malik',
      role: 'President',
      phone: '+91 9416102626',
      phoneHref: 'tel:+919416102626',
      email: 'devansh.malik.24cse@bmu.edu.in',
      accentKey: 'cyan',
      accent: 'text-[#5CE1E6]',
    },
    {
      id: 'contact-janya',
      name: 'Janya Sharma',
      role: 'Vice-President',
      phone: '+91 9695330044',
      phoneHref: 'tel:+919695330044',
      email: 'janya.sharma.25cse@bmu.edu.in',
      accentKey: 'pink',
      accent: 'text-[#FF4D8D]',
    },
    {
      id: 'contact-vedansh',
      name: 'Vedansh Mer',
      role: 'Sponsorship Lead',
      phone: '+91 9557687953',
      phoneHref: 'tel:+919557687953',
      email: 'vedansh.mer.24cse@bmu.edu.in',
      accentKey: 'amber',
      accent: 'text-[#FFB347]',
    },
  ],
};

export function createContactEntry({ id, name, role, phone, email, accentKey }) {
  const key = CONTACT_ACCENTS[accentKey] ? accentKey : 'cyan';
  return {
    id: id || `contact-${Date.now().toString(36)}`,
    name: String(name || '').trim(),
    role: String(role || '').trim(),
    phone: String(phone || '').trim(),
    phoneHref: buildPhoneHref(phone),
    email: String(email || '').trim(),
    accentKey: key,
    accent: CONTACT_ACCENTS[key].className,
  };
}

export function loadContacts() {
  if (typeof window === 'undefined') return DEFAULT_CONTACTS_DATA;
  try {
    const raw = window.localStorage.getItem(CONTACTS_STORAGE_KEY);
    if (!raw) return DEFAULT_CONTACTS_DATA;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.contacts)) {
      return {
        heading: typeof parsed.heading === 'string' && parsed.heading.trim()
          ? parsed.heading
          : DEFAULT_CONTACTS_DATA.heading,
        contacts: parsed.contacts,
      };
    }
    return DEFAULT_CONTACTS_DATA;
  } catch {
    return DEFAULT_CONTACTS_DATA;
  }
}

export function saveContacts(data) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent(CONTACTS_UPDATED_EVENT, { detail: data }));
  } catch {
    // Ignore storage errors
  }
}

export function resetContacts() {
  if (typeof window === 'undefined') return DEFAULT_CONTACTS_DATA;
  try {
    window.localStorage.removeItem(CONTACTS_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(CONTACTS_UPDATED_EVENT, { detail: DEFAULT_CONTACTS_DATA }));
  } catch {
    // Ignore
  }
  return DEFAULT_CONTACTS_DATA;
}
