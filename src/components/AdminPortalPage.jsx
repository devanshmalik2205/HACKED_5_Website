import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  Handshake,
  Image as ImageIcon,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  ADMIN_PASSCODE,
  isAdminAuthenticated,
  loadSponsors,
  resetSponsors,
  saveSponsors,
  setAdminAuthenticated,
  toGoogleDriveImageUrl,
} from '../lib/sponsorsStore';
import {
  buildPhoneHref,
  computeInitials,
  loadTeam,
  resetTeam,
  resolveTeamPhotoPath,
  saveTeam,
  TEAM_ACCENT_THEMES,
} from '../lib/teamStore';
import {
  CONTACT_ACCENTS,
  createContactEntry,
  loadContacts,
  resetContacts,
  saveContacts,
} from '../lib/contactsStore';
import {
  fetchRemoteContent,
  pushContactsToDb,
  pushSponsorsToDb,
  pushTeamToDb,
  setStoredAdminPasscode,
} from '../lib/contentApi';

const EMPTY_SPONSOR_FORM = {
  name: '',
  role: '',
  logoInput: '',
  description: '',
  link1Label: '',
  link1Url: '',
  link2Label: '',
  link2Url: '',
};

const EMPTY_TEAM_FORM = {
  name: '',
  department: '',
  email: '',
  photoInput: '',
  accentKey: 'cyan',
};

const EMPTY_CONTACT_FORM = {
  name: '',
  role: '',
  phone: '',
  email: '',
  accentKey: 'cyan',
};

export default function AdminPortalPage() {
  const [authed, setAuthed] = useState(() => isAdminAuthenticated());
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState('sponsors'); // 'sponsors' | 'team'

  // Sponsors state
  const [sponsors, setSponsors] = useState(() => loadSponsors());
  const [sponsorForm, setSponsorForm] = useState(EMPTY_SPONSOR_FORM);
  const [editingSponsorId, setEditingSponsorId] = useState(null);
  const [sponsorNotice, setSponsorNotice] = useState('');
  const [sponsorPreviewError, setSponsorPreviewError] = useState(false);
  const [showDriveGuide, setShowDriveGuide] = useState(false);

  // Team state
  const [team, setTeam] = useState(() => loadTeam());
  const [teamForm, setTeamForm] = useState(EMPTY_TEAM_FORM);
  const [editingTeamId, setEditingTeamId] = useState(null);
  const [teamNotice, setTeamNotice] = useState('');
  const [teamPreviewError, setTeamPreviewError] = useState(false);
  const teamFileInputRef = useRef(null);

  // Contacts & Partnerships state
  const [contactsData, setContactsData] = useState(() => loadContacts());
  const [contactHeadingInput, setContactHeadingInput] = useState(() => loadContacts().heading);
  const [contactForm, setContactForm] = useState(EMPTY_CONTACT_FORM);
  const [editingContactId, setEditingContactId] = useState(null);
  const [contactNotice, setContactNotice] = useState('');
  const [dbStatus, setDbStatus] = useState('checking'); // 'checking' | 'connected' | 'local'

  useEffect(() => {
    document.title = 'Admin Portal — HACKED 5.0';
  }, []);

  useEffect(() => {
    if (!authed) return;
    let cancelled = false;
    setDbStatus('checking');
    fetchRemoteContent().then((remote) => {
      if (cancelled) return;
      if (remote) {
        if (Array.isArray(remote.sponsors)) setSponsors(remote.sponsors);
        if (Array.isArray(remote.team)) setTeam(remote.team);
        if (remote.contactsData) {
          setContactsData(remote.contactsData);
          setContactHeadingInput(remote.contactsData.heading || '');
        }
        setDbStatus('connected');
      } else {
        setDbStatus('local');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authed]);

  const resolvedLogoUrl = toGoogleDriveImageUrl(sponsorForm.logoInput);
  const resolvedTeamPhoto = resolveTeamPhotoPath(teamForm.photoInput);

  useEffect(() => {
    setSponsorPreviewError(false);
  }, [resolvedLogoUrl]);

  useEffect(() => {
    setTeamPreviewError(false);
  }, [resolvedTeamPhoto]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (passcode === ADMIN_PASSCODE) {
      setAdminAuthenticated(true);
      setStoredAdminPasscode(passcode);
      setAuthed(true);
      setAuthError('');
      setPasscode('');
    } else {
      setAuthError('Invalid admin passcode. Please try again.');
    }
  };

  const handleLock = () => {
    setAdminAuthenticated(false);
    setStoredAdminPasscode('');
    setAuthed(false);
    setPasscode('');
    setAuthError('');
  };

  const syncSponsorsDb = async (updated, baseMsg) => {
    setSponsors(updated);
    saveSponsors(updated);
    const res = await pushSponsorsToDb(updated);
    setDbStatus(res.synced ? 'connected' : 'local');
    setSponsorNotice(res.synced ? `${baseMsg} (saved to Neon DB).` : `${baseMsg} (local cache — API offline).`);
  };

  const syncTeamDb = async (updated, baseMsg) => {
    setTeam(updated);
    saveTeam(updated);
    const res = await pushTeamToDb(updated);
    setDbStatus(res.synced ? 'connected' : 'local');
    setTeamNotice(res.synced ? `${baseMsg} (saved to Neon DB).` : `${baseMsg} (local cache — API offline).`);
  };

  const syncContactsDb = async (nextData, baseMsg) => {
    setContactsData(nextData);
    saveContacts(nextData);
    const res = await pushContactsToDb(nextData);
    setDbStatus(res.synced ? 'connected' : 'local');
    setContactNotice(res.synced ? `${baseMsg} (saved to Neon DB).` : `${baseMsg} (local cache — API offline).`);
  };

  // ── Sponsors handlers ──────────────────────────────────────────────────────
  const handleSubmitSponsor = (e) => {
    e.preventDefault();
    if (!sponsorForm.name.trim() || !sponsorForm.role.trim()) {
      setSponsorNotice('Please enter both Sponsor Name and Role / Tier.');
      return;
    }

    const links = [];
    if (sponsorForm.link1Url.trim()) {
      const cleanUrl = sponsorForm.link1Url.trim();
      links.push({
        label:
          sponsorForm.link1Label.trim() ||
          `Visit ${cleanUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '')} ↗`,
        url: cleanUrl,
      });
    }
    if (sponsorForm.link2Url.trim()) {
      const cleanUrl = sponsorForm.link2Url.trim();
      links.push({
        label:
          sponsorForm.link2Label.trim() ||
          `Visit ${cleanUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '')} ↗`,
        url: cleanUrl,
      });
    }

    const nextEntry = {
      id: editingSponsorId || `sponsor-${Date.now().toString(36)}`,
      name: sponsorForm.name.trim(),
      role: sponsorForm.role.trim(),
      logoUrl: resolvedLogoUrl,
      logoAlt: `${sponsorForm.name.trim()} logo`,
      description: sponsorForm.description.trim(),
      links,
    };

    const updated = editingSponsorId
      ? sponsors.map((s) => (s.id === editingSponsorId ? nextEntry : s))
      : [...sponsors, nextEntry];

    const wasEditing = Boolean(editingSponsorId);
    setSponsorForm(EMPTY_SPONSOR_FORM);
    setEditingSponsorId(null);
    syncSponsorsDb(
      updated,
      wasEditing
        ? `Updated "${nextEntry.name}"`
        : `Added "${nextEntry.name}" to Current Sponsors & Partners`
    );
  };

  const handleEditSponsor = (sponsor) => {
    setEditingSponsorId(sponsor.id);
    setSponsorForm({
      name: sponsor.name || '',
      role: sponsor.role || '',
      logoInput: sponsor.logoUrl || '',
      description: sponsor.description || '',
      link1Label: sponsor.links?.[0]?.label || '',
      link1Url: sponsor.links?.[0]?.url || '',
      link2Label: sponsor.links?.[1]?.label || '',
      link2Url: sponsor.links?.[1]?.url || '',
    });
    setSponsorNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSponsor = (id) => {
    const updated = sponsors.filter((s) => s.id !== id);
    if (editingSponsorId === id) {
      setEditingSponsorId(null);
      setSponsorForm(EMPTY_SPONSOR_FORM);
    }
    syncSponsorsDb(updated, 'Sponsor removed');
  };

  const handleResetSponsors = () => {
    const defaults = resetSponsors();
    setEditingSponsorId(null);
    setSponsorForm(EMPTY_SPONSOR_FORM);
    syncSponsorsDb(defaults, 'Restored default Current Sponsors & Partners');
  };

  const handleMoveSponsor = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= sponsors.length) return;
    const updated = [...sponsors];
    [updated[index], updated[target]] = [updated[target], updated[index]];
    syncSponsorsDb(updated, 'Updated sponsor display order');
  };

  // ── Core Team handlers ─────────────────────────────────────────────────────
  const handleSubmitTeam = (e) => {
    e.preventDefault();
    if (!teamForm.name.trim() || !teamForm.department.trim()) {
      setTeamNotice('Please enter both Full Name and Department.');
      return;
    }

    const accentKey = TEAM_ACCENT_THEMES[teamForm.accentKey] ? teamForm.accentKey : 'cyan';
    const theme = TEAM_ACCENT_THEMES[accentKey];

    const nextMember = {
      id: editingTeamId || `member-${Date.now().toString(36)}`,
      name: teamForm.name.trim(),
      department: teamForm.department.trim(),
      role: teamForm.department.trim(),
      email: teamForm.email.trim(),
      photo: resolvedTeamPhoto,
      initials: computeInitials(teamForm.name.trim()),
      accentKey,
      ...theme,
    };

    const updated = editingTeamId
      ? team.map((m) => (m.id === editingTeamId ? nextMember : m))
      : [...team, nextMember];

    const wasEditing = Boolean(editingTeamId);
    const nextColorKeys = ['cyan', 'pink', 'amber'];
    setTeamForm({
      ...EMPTY_TEAM_FORM,
      accentKey: nextColorKeys[updated.length % nextColorKeys.length],
    });
    setEditingTeamId(null);
    syncTeamDb(
      updated,
      wasEditing
        ? `Updated "${nextMember.name}"`
        : `Added "${nextMember.name}" to Core Organizing Team`
    );
  };

  const handleEditTeam = (member) => {
    setEditingTeamId(member.id);
    setTeamForm({
      name: member.name || '',
      department: member.department || member.role || '',
      email: member.email || '',
      photoInput: member.photo || '',
      accentKey: member.accentKey || 'cyan',
    });
    setTeamNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteTeam = (id) => {
    const updated = team.filter((m) => m.id !== id);
    if (editingTeamId === id) {
      setEditingTeamId(null);
      setTeamForm(EMPTY_TEAM_FORM);
    }
    syncTeamDb(updated, 'Team member removed');
  };

  const handleResetTeam = () => {
    const defaults = resetTeam();
    setEditingTeamId(null);
    setTeamForm(EMPTY_TEAM_FORM);
    syncTeamDb(defaults, 'Restored default Core Organizing Team');
  };

  const handleMoveTeam = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= team.length) return;
    const updated = [...team];
    [updated[index], updated[target]] = [updated[target], updated[index]];
    syncTeamDb(updated, 'Updated team display order');
  };

  const handlePickTeamFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setTeamForm((f) => ({ ...f, photoInput: `/team/${file.name}` }));
    e.target.value = '';
  };

  // ── Contact Us & Partnerships handlers ─────────────────────────────────────
  const handleSaveContactHeading = (e) => {
    e.preventDefault();
    const trimmed = contactHeadingInput.trim();
    if (!trimmed) return;
    const nextData = { ...contactsData, heading: trimmed };
    syncContactsDb(nextData, 'Updated Contact Us heading');
  };

  const handleSubmitContact = (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.role.trim()) {
      setContactNotice('Please enter both Name and Role.');
      return;
    }

    const nextEntry = createContactEntry({
      id: editingContactId,
      ...contactForm,
    });

    const updatedContacts = editingContactId
      ? contactsData.contacts.map((c) => (c.id === editingContactId ? nextEntry : c))
      : [...contactsData.contacts, nextEntry];

    const wasEditing = Boolean(editingContactId);
    const nextData = { ...contactsData, contacts: updatedContacts };
    const accentCycle = ['cyan', 'pink', 'amber', 'emerald'];
    setContactForm({
      ...EMPTY_CONTACT_FORM,
      accentKey: accentCycle[updatedContacts.length % accentCycle.length],
    });
    setEditingContactId(null);
    syncContactsDb(
      nextData,
      wasEditing
        ? `Updated "${nextEntry.name}"`
        : `Added "${nextEntry.name}" to Contact Us & Partnerships`
    );
  };

  const handleEditContact = (contact) => {
    setEditingContactId(contact.id);
    setContactForm({
      name: contact.name || '',
      role: contact.role || '',
      phone: contact.phone || '',
      email: contact.email || '',
      accentKey: contact.accentKey || 'cyan',
    });
    setContactNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteContact = (id) => {
    const nextData = {
      ...contactsData,
      contacts: contactsData.contacts.filter((c) => c.id !== id),
    };
    if (editingContactId === id) {
      setEditingContactId(null);
      setContactForm(EMPTY_CONTACT_FORM);
    }
    syncContactsDb(nextData, 'Contact removed');
  };

  const handleMoveContact = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= contactsData.contacts.length) return;
    const updated = [...contactsData.contacts];
    [updated[index], updated[target]] = [updated[target], updated[index]];
    const nextData = { ...contactsData, contacts: updated };
    syncContactsDb(nextData, 'Updated contact display order');
  };

  const handleResetContacts = () => {
    const defaults = resetContacts();
    setContactHeadingInput(defaults.heading);
    setEditingContactId(null);
    setContactForm(EMPTY_CONTACT_FORM);
    syncContactsDb(defaults, 'Restored default Contact Us & Partnerships');
  };

  const liveSiteUrl = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
  const activeTeamTheme = TEAM_ACCENT_THEMES[teamForm.accentKey] || TEAM_ACCENT_THEMES.cyan;

  if (!authed) {
    return (
      <div className="min-h-screen bg-[#030407] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-[#0A0C12]/90 backdrop-blur-xl border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden">
          <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-white/35 to-transparent" />
          <div className="p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-white/[0.06] border border-white/15">
                <Lock className="size-5 text-white/85" />
              </div>
              <div>
                <h1 className="font-cinzel text-xl font-bold tracking-[0.12em] uppercase">
                  Admin Login
                </h1>
                <p className="font-mono-code text-[10px] tracking-[0.18em] uppercase text-slate-400">
                  HACKED 5.0 • ORGANIZERS ONLY
                </p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="portal-passcode"
                  className="block font-mono-code text-[11px] uppercase tracking-[0.16em] text-slate-400 mb-2"
                >
                  Admin Passcode
                </label>
                <div className="relative">
                  <input
                    id="portal-passcode"
                    type={showPasscode ? 'text' : 'password'}
                    autoFocus
                    autoComplete="off"
                    value={passcode}
                    onChange={(e) => {
                      setPasscode(e.target.value);
                      if (authError) setAuthError('');
                    }}
                    placeholder="Enter passcode"
                    className="w-full rounded-xl bg-white/[0.05] border border-white/15 px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-white/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((p) => !p)}
                    aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
                  >
                    {showPasscode ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {authError && <p className="mt-2 text-xs text-rose-400">{authError}</p>}
              </div>

              <button
                type="submit"
                className="w-full rounded-full bg-white text-[#030407] py-2.5 text-xs font-bold tracking-[0.16em] uppercase hover:bg-slate-200 transition-colors"
              >
                Unlock Admin Portal
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#030407] text-slate-100 font-sans antialiased">
      {/* Sticky Admin Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A0C12]/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-emerald-400">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <h1 className="font-cinzel text-lg sm:text-xl font-bold tracking-[0.14em] uppercase text-white">
                HACKED 5.0 — Admin Portal
              </h1>
              <p className="font-mono-code text-[10px] tracking-[0.2em] uppercase text-slate-400 flex items-center gap-2">
                <span>LIVE CONTENT MANAGEMENT</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 border text-[9px] ${
                    dbStatus === 'connected'
                      ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                      : dbStatus === 'checking'
                        ? 'border-amber-400/35 bg-amber-500/10 text-amber-300'
                        : 'border-white/15 bg-white/5 text-slate-400'
                  }`}
                >
                  {dbStatus === 'connected'
                    ? '● NEON DB CONNECTED'
                    : dbStatus === 'checking'
                      ? '○ CONNECTING NEON...'
                      : '○ LOCAL CACHE (API OFFLINE)'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={`${liveSiteUrl}#${activeTab === 'team' ? 'teams' : activeTab === 'contacts' ? 'contact' : 'sponsors'}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08] hover:text-white transition-colors"
            >
              <span>View Live Section</span>
              <ExternalLink className="size-3.5" />
            </a>
            <button
              type="button"
              onClick={handleLock}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/25 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 transition-colors"
            >
              <LogOut className="size-3.5" />
              <span>Lock Portal</span>
            </button>
          </div>
        </div>

        {/* Module Navigation Tabs */}
        <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('sponsors')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold tracking-wider uppercase transition-all ${
              activeTab === 'sponsors'
                ? 'bg-white text-[#030407]'
                : 'border border-white/15 bg-white/[0.04] text-slate-300 hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            <Handshake className="size-3.5" />
            <span>Current Sponsors &amp; Partners ({sponsors.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('team')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold tracking-wider uppercase transition-all ${
              activeTab === 'team'
                ? 'bg-white text-[#030407]'
                : 'border border-white/15 bg-white/[0.04] text-slate-300 hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            <Users className="size-3.5" />
            <span>Core Organizing Team ({team.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('contacts')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold tracking-wider uppercase transition-all ${
              activeTab === 'contacts'
                ? 'bg-white text-[#030407]'
                : 'border border-white/15 bg-white/[0.04] text-slate-300 hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            <Phone className="size-3.5" />
            <span>Contact Us &amp; Partnerships ({contactsData.contacts.length})</span>
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-10">
        {activeTab === 'sponsors' ? (
          <>
            {/* MODULE 01: Add / Edit Current Sponsor & Partner */}
            <section className="rounded-2xl bg-[#0A0C12]/90 backdrop-blur-xl border border-white/15 shadow-[0_20px_55px_rgba(0,0,0,0.7)] overflow-hidden">
              <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#5CE1E6]/70 to-transparent" />
              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                  <div>
                    <span className="font-mono-code text-[11px] tracking-[0.22em] uppercase text-[#5CE1E6] block mb-1">
                      MODULE 01 — ALLIANCES
                    </span>
                    <h2 className="font-cinzel text-2xl sm:text-3xl font-bold tracking-[0.1em] uppercase text-white">
                      {editingSponsorId ? 'Edit Sponsor / Partner' : 'Add Current Sponsor & Partner'}
                    </h2>
                  </div>

                  {editingSponsorId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSponsorId(null);
                        setSponsorForm(EMPTY_SPONSOR_FORM);
                      }}
                      className="rounded-full border border-white/15 px-4 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                {sponsorNotice && (
                  <div className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-300">
                    <CheckCircle2 className="size-4 shrink-0" />
                    <span>{sponsorNotice}</span>
                  </div>
                )}

                <form onSubmit={handleSubmitSponsor} className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.9fr] gap-8">
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Sponsor / Partner Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={sponsorForm.name}
                          onChange={(e) => setSponsorForm((f) => ({ ...f, name: e.target.value }))}
                          placeholder="e.g. Zetheta Algorithms"
                          className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                        />
                      </div>
                      <div>
                        <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Partner Role / Tier *
                        </label>
                        <input
                          type="text"
                          required
                          value={sponsorForm.role}
                          onChange={(e) => setSponsorForm((f) => ({ ...f, role: e.target.value }))}
                          placeholder="e.g. Knowledge Partner, Title Sponsor"
                          className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label className="font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400">
                          Logo Image (Google Drive Link or File ID)
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowDriveGuide((v) => !v)}
                          className="inline-flex items-center gap-1 font-mono-code text-[10px] uppercase tracking-wider text-[#5CE1E6] hover:underline"
                        >
                          <span>Google Drive Steps</span>
                          <ChevronDown className={`size-3 transition-transform ${showDriveGuide ? 'rotate-180' : ''}`} />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={sponsorForm.logoInput}
                        onChange={(e) => setSponsorForm((f) => ({ ...f, logoInput: e.target.value }))}
                        placeholder="https://drive.google.com/file/d/FILE_ID/view or https://lh3.googleusercontent.com/d/FILE_ID"
                        className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                      />
                      {resolvedLogoUrl && resolvedLogoUrl !== sponsorForm.logoInput.trim() && (
                        <p className="mt-1.5 font-mono-code text-[11px] text-emerald-300/90 break-all">
                          Direct URL: {resolvedLogoUrl}
                        </p>
                      )}

                      {showDriveGuide && (
                        <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs text-slate-300 space-y-1.5 leading-relaxed">
                          <p className="font-semibold text-white">How to link a Google Drive image:</p>
                          <ol className="list-decimal list-inside space-y-1 text-slate-400">
                            <li>Upload the logo to Google Drive (<span className="text-slate-200">+ New → File upload</span>).</li>
                            <li>Click <span className="text-slate-200">Share</span> → set General access to <span className="text-slate-200">Anyone with the link (Viewer)</span> and copy the link.</li>
                            <li>Paste the full share link (or just the File ID) above — it automatically converts to <code className="text-[#5CE1E6]">https://lh3.googleusercontent.com/d/&lt;ID&gt;</code>.</li>
                          </ol>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        value={sponsorForm.description}
                        onChange={(e) => setSponsorForm((f) => ({ ...f, description: e.target.value }))}
                        placeholder="Short paragraph describing the sponsor or partner..."
                        className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70 resize-y"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Link 1 URL (Optional)
                        </label>
                        <input
                          type="url"
                          value={sponsorForm.link1Url}
                          onChange={(e) => setSponsorForm((f) => ({ ...f, link1Url: e.target.value }))}
                          placeholder="https://example.com/"
                          className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                        />
                      </div>
                      <div>
                        <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Link 1 Label (Optional)
                        </label>
                        <input
                          type="text"
                          value={sponsorForm.link1Label}
                          onChange={(e) => setSponsorForm((f) => ({ ...f, link1Label: e.target.value }))}
                          placeholder="e.g. Visit example.com ↗"
                          className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Link 2 URL (Optional)
                        </label>
                        <input
                          type="url"
                          value={sponsorForm.link2Url}
                          onChange={(e) => setSponsorForm((f) => ({ ...f, link2Url: e.target.value }))}
                          placeholder="https://example.ai/"
                          className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                        />
                      </div>
                      <div>
                        <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Link 2 Label (Optional)
                        </label>
                        <input
                          type="text"
                          value={sponsorForm.link2Label}
                          onChange={(e) => setSponsorForm((f) => ({ ...f, link2Label: e.target.value }))}
                          placeholder="e.g. Visit example.ai ↗"
                          className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-white text-[#030407] px-6 py-3 text-xs font-bold tracking-[0.16em] uppercase hover:bg-[#5CE1E6] transition-colors"
                    >
                      <Plus className="size-4" />
                      <span>{editingSponsorId ? 'Save Changes' : 'Add Sponsor / Partner'}</span>
                    </button>
                  </div>

                  {/* Live Logo & Card Preview */}
                  <div className="rounded-2xl border border-white/15 bg-[#05070C] p-5 flex flex-col justify-between">
                    <div>
                      <span className="font-mono-code text-[10px] tracking-[0.2em] uppercase text-slate-500 block mb-4">
                        LIVE LOGO PREVIEW
                      </span>

                      <div className="min-h-[110px] rounded-xl border border-white/10 bg-white/[0.03] flex items-center justify-center p-4 mb-5 overflow-hidden">
                        {resolvedLogoUrl && !sponsorPreviewError ? (
                          <img
                            src={resolvedLogoUrl}
                            alt={sponsorForm.name || 'Sponsor logo preview'}
                            className="max-h-20 max-w-full object-contain"
                            onError={() => setSponsorPreviewError(true)}
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-slate-500 text-xs text-center">
                            <ImageIcon className="size-6 opacity-60" />
                            <span>
                              {sponsorPreviewError
                                ? 'Could not load image — verify Drive file is set to "Anyone with the link"'
                                : 'Paste a Google Drive link to preview the logo'}
                            </span>
                          </div>
                        )}
                      </div>

                      <p className="font-mono-code text-xs uppercase tracking-[0.2em] text-[#5CE1E6] mb-1.5">
                        {sponsorForm.role || 'Partner Role'}
                      </p>
                      <h3 className="text-xl font-semibold text-white mb-2">
                        {sponsorForm.name || 'Sponsor / Partner Name'}
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {sponsorForm.description || 'Your partner description will appear here on the live website.'}
                      </p>
                    </div>

                    <p className="mt-6 pt-3 border-t border-white/10 font-mono-code text-[10px] text-slate-500">
                      Changes save locally and update the live Current Sponsors &amp; Partners section automatically.
                    </p>
                  </div>
                </form>
              </div>
            </section>

            {/* Active Current Sponsors & Partners List */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-cinzel text-xl sm:text-2xl font-bold tracking-[0.12em] uppercase text-white">
                    Current Sponsors &amp; Partners ({sponsors.length})
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Displayed in Dimension 04 — Alliances on the main website.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetSponsors}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
                >
                  <RotateCcw className="size-3.5" />
                  <span>Reset to Default</span>
                </button>
              </div>

              <div className="space-y-4">
                {sponsors.map((sponsor, idx) => (
                  <article
                    key={sponsor.id}
                    className="rounded-2xl border border-white/15 bg-[#0A0C12]/80 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-5 min-w-0">
                      <div className="w-36 h-16 shrink-0 rounded-xl border border-white/10 bg-white/[0.03] flex items-center justify-center p-2.5 overflow-hidden">
                        {sponsor.logoUrl ? (
                          <img
                            src={sponsor.logoUrl}
                            alt={sponsor.logoAlt || sponsor.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <span className="font-mono-code text-[10px] text-slate-500">NO LOGO</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[#5CE1E6]">
                          #{idx + 1} • {sponsor.role}
                        </p>
                        <h3 className="text-lg font-semibold text-white truncate">{sponsor.name}</h3>
                        {sponsor.description && (
                          <p className="text-xs text-slate-400 line-clamp-2 mt-1 max-w-2xl">
                            {sponsor.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveSponsor(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move ${sponsor.name} up`}
                        title="Move up"
                        className="grid size-8 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveSponsor(idx, 1)}
                        disabled={idx === sponsors.length - 1}
                        aria-label={`Move ${sponsor.name} down`}
                        title="Move down"
                        className="grid size-8 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditSponsor(sponsor)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs text-slate-200 hover:bg-white/10 transition-colors"
                      >
                        <Pencil className="size-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSponsor(sponsor.id)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/25 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300 hover:bg-rose-500/20 transition-colors"
                      >
                        <Trash2 className="size-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        ) : activeTab === 'team' ? (
          <>
            {/* MODULE 02: Core Organizing Team Manager */}
            <section className="rounded-2xl bg-[#0A0C12]/90 backdrop-blur-xl border border-white/15 shadow-[0_20px_55px_rgba(0,0,0,0.7)] overflow-hidden">
              <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#FF4D8D]/70 to-transparent" />
              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                  <div>
                    <span className="font-mono-code text-[11px] tracking-[0.22em] uppercase text-[#FF4D8D] block mb-1">
                      MODULE 02 — COMMAND CREW
                    </span>
                    <h2 className="font-cinzel text-2xl sm:text-3xl font-bold tracking-[0.1em] uppercase text-white">
                      {editingTeamId ? 'Edit Team Member' : 'Add Core Organizing Team Member'}
                    </h2>
                  </div>

                  {editingTeamId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTeamId(null);
                        setTeamForm(EMPTY_TEAM_FORM);
                      }}
                      className="rounded-full border border-white/15 px-4 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                {teamNotice && (
                  <div className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-300">
                    <CheckCircle2 className="size-4 shrink-0" />
                    <span>{teamNotice}</span>
                  </div>
                )}

                <form onSubmit={handleSubmitTeam} className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.9fr] gap-8">
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={teamForm.name}
                          onChange={(e) => setTeamForm((f) => ({ ...f, name: e.target.value }))}
                          placeholder="e.g. Vedansh Mer"
                          className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                        />
                      </div>
                      <div>
                        <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Department / Category *
                        </label>
                        <input
                          type="text"
                          required
                          value={teamForm.department}
                          onChange={(e) => setTeamForm((f) => ({ ...f, department: e.target.value }))}
                          placeholder="e.g. Event Leads, Marketing, Technical"
                          className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={teamForm.email}
                        onChange={(e) => setTeamForm((f) => ({ ...f, email: e.target.value }))}
                        placeholder="name@bmu.edu.in"
                        className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                      />
                    </div>

                    {/* Image Path in public/team/ Folder */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <label className="font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400">
                          Photo Path in <code className="text-[#5CE1E6]">public/team/</code> (or Google Drive Link)
                        </label>
                        <button
                          type="button"
                          onClick={() => teamFileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono-code text-[10px] uppercase tracking-wider text-slate-200 hover:bg-white/10 transition-colors"
                        >
                          <FolderOpen className="size-3 text-[#5CE1E6]" />
                          <span>Pick File Name</span>
                        </button>
                        <input
                          ref={teamFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handlePickTeamFile}
                          className="hidden"
                        />
                      </div>
                      <input
                        type="text"
                        value={teamForm.photoInput}
                        onChange={(e) => setTeamForm((f) => ({ ...f, photoInput: e.target.value }))}
                        placeholder="e.g. devansh.jpg or /team/devansh.jpg"
                        className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                      />
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        Drop photos into <code className="text-slate-200">public/team/</code> and enter just the filename (e.g.{' '}
                        <code className="text-[#5CE1E6]">vedansh.jpg</code> → resolves to{' '}
                        <code className="text-[#5CE1E6]">{resolvedTeamPhoto || '/team/vedansh.jpg'}</code>). Leave blank to show initials.
                      </p>
                    </div>

                    {/* Card Accent Theme */}
                    <div>
                      <span className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-2">
                        Card Accent Color
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(TEAM_ACCENT_THEMES).map(([key, cfg]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setTeamForm((f) => ({ ...f, accentKey: key }))}
                            className={`rounded-full px-4 py-1.5 text-xs font-mono-code uppercase tracking-wider border transition-all ${
                              teamForm.accentKey === key
                                ? `${cfg.badge} ring-1 ring-white/30`
                                : 'border-white/15 bg-white/[0.03] text-slate-400 hover:text-white'
                            }`}
                          >
                            {cfg.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-white text-[#030407] px-6 py-3 text-xs font-bold tracking-[0.16em] uppercase hover:bg-[#5CE1E6] transition-colors"
                    >
                      <Plus className="size-4" />
                      <span>{editingTeamId ? 'Save Changes' : 'Add Team Member'}</span>
                    </button>
                  </div>

                  {/* Live Team Card Preview */}
                  <div className="rounded-2xl border border-white/15 bg-[#05070C] p-6 flex flex-col items-center justify-between text-center">
                    <div className="w-full flex flex-col items-center">
                      <span className="font-mono-code text-[10px] tracking-[0.2em] uppercase text-slate-500 mb-5">
                        LIVE CARD PREVIEW
                      </span>

                      <div className={`w-24 h-24 rounded-full p-[2px] bg-gradient-to-tr ${activeTeamTheme.gradient} mb-4`}>
                        <div className="w-full h-full rounded-full bg-[#0A0E17] flex items-center justify-center overflow-hidden">
                          {resolvedTeamPhoto && !teamPreviewError ? (
                            <img
                              src={resolvedTeamPhoto}
                              alt={teamForm.name || 'Team avatar preview'}
                              className="w-full h-full object-cover"
                              onError={() => setTeamPreviewError(true)}
                            />
                          ) : (
                            <span className="font-cinzel text-2xl font-bold text-white">
                              {computeInitials(teamForm.name || 'TM')}
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full border font-mono-code text-[11px] uppercase tracking-widest mb-2 ${activeTeamTheme.badge}`}
                      >
                        {teamForm.department || 'Department'}
                      </span>
                      <h3 className="font-cinzel text-xl font-bold text-white uppercase tracking-wide">
                        {teamForm.name || 'Member Name'}
                      </h3>
                      <p className="font-mono-code text-xs text-slate-400 mt-1 mb-5">
                        BML Munjal University
                      </p>

                      <div className="w-full pt-4 border-t border-white/10 text-xs font-mono-code text-slate-300">
                        <div className="flex items-center justify-center gap-1.5 truncate">
                          <Mail className="size-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{teamForm.email || 'member@bmu.edu.in'}</span>
                        </div>
                      </div>
                    </div>

                    <p className="mt-6 pt-3 w-full border-t border-white/10 font-mono-code text-[10px] text-slate-500">
                      {teamPreviewError && resolvedTeamPhoto
                        ? `File "${resolvedTeamPhoto}" not found yet — initials will show until placed in public/team/.`
                        : 'Updates Core Organizing Team on the live website immediately.'}
                    </p>
                  </div>
                </form>
              </div>
            </section>

            {/* Active Core Organizing Team List */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-cinzel text-xl sm:text-2xl font-bold tracking-[0.12em] uppercase text-white">
                    Core Organizing Team ({team.length})
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Displayed in Dimension 05 — Command Crew on the main website.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetTeam}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
                >
                  <RotateCcw className="size-3.5" />
                  <span>Reset to Default</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {team.map((member, idx) => (
                  <article
                    key={member.id || member.name}
                    className="rounded-2xl border border-white/15 bg-[#0A0C12]/80 p-5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className={`w-14 h-14 shrink-0 rounded-full p-[2px] bg-gradient-to-tr ${member.gradient || TEAM_ACCENT_THEMES.cyan.gradient}`}>
                        <div className="w-full h-full rounded-full bg-[#0A0E17] flex items-center justify-center overflow-hidden">
                          {member.photo ? (
                            <img
                              src={member.photo}
                              alt={member.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <span className="font-cinzel text-base font-bold text-white">
                              {member.initials || computeInitials(member.name)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <span className="font-mono-code text-[10px] uppercase tracking-[0.18em] text-[#5CE1E6] block">
                          #{idx + 1} • {member.department || member.role}
                        </span>
                        <h3 className="text-base font-semibold text-white truncate">{member.name}</h3>
                        <p className="font-mono-code text-[11px] text-slate-400 truncate">
                          {member.email || member.photo || 'Initials avatar'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveTeam(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move ${member.name} up`}
                        title="Move up"
                        className="grid size-8 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveTeam(idx, 1)}
                        disabled={idx === team.length - 1}
                        aria-label={`Move ${member.name} down`}
                        title="Move down"
                        className="grid size-8 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditTeam(member)}
                        className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10 transition-colors"
                      >
                        <Pencil className="size-3.5" />
                        <span className="hidden sm:inline">Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTeam(member.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-rose-400/25 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20 transition-colors"
                      >
                        <Trash2 className="size-3.5" />
                        <span className="hidden sm:inline">Delete</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        ) : (
          <>
            {/* MODULE 03: Contact Us & Partnerships Manager */}
            <section className="rounded-2xl bg-[#0A0C12]/90 backdrop-blur-xl border border-white/15 shadow-[0_20px_55px_rgba(0,0,0,0.7)] overflow-hidden">
              <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent" />
              <div className="p-6 sm:p-8 space-y-8">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="font-mono-code text-[11px] tracking-[0.22em] uppercase text-emerald-400 block mb-1">
                      MODULE 03 — CONTACT US &amp; PARTNERSHIPS
                    </span>
                    <h2 className="font-cinzel text-2xl sm:text-3xl font-bold tracking-[0.1em] uppercase text-white">
                      {editingContactId ? 'Edit Contact Card' : 'Manage Contact Us & Partnerships'}
                    </h2>
                  </div>

                  {editingContactId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingContactId(null);
                        setContactForm(EMPTY_CONTACT_FORM);
                      }}
                      className="rounded-full border border-white/15 px-4 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                {contactNotice && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-300">
                    <CheckCircle2 className="size-4 shrink-0" />
                    <span>{contactNotice}</span>
                  </div>
                )}

                {/* Section Prompt Heading Editor */}
                <form
                  onSubmit={handleSaveContactHeading}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-4 flex flex-col sm:flex-row sm:items-end gap-3"
                >
                  <div className="flex-1">
                    <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                      Footer Heading Prompt
                    </label>
                    <input
                      type="text"
                      value={contactHeadingInput}
                      onChange={(e) => setContactHeadingInput(e.target.value)}
                      placeholder="For any queries or updates, feel free to contact us at :"
                      className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-semibold tracking-wider uppercase text-white hover:bg-white hover:text-[#030407] transition-colors shrink-0"
                  >
                    Save Heading
                  </button>
                </form>

                {/* Add / Edit Contact Card Form + Live Preview */}
                <form onSubmit={handleSubmitContact} className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.9fr] gap-8">
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={contactForm.name}
                          onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
                          placeholder="e.g. Vedansh Mer"
                          className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                        />
                      </div>
                      <div>
                        <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Role / Designation *
                        </label>
                        <input
                          type="text"
                          required
                          value={contactForm.role}
                          onChange={(e) => setContactForm((f) => ({ ...f, role: e.target.value }))}
                          placeholder="e.g. Sponsorship POC"
                          className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          value={contactForm.phone}
                          onChange={(e) => setContactForm((f) => ({ ...f, phone: e.target.value }))}
                          placeholder="+91 9557687953"
                          className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                        />
                      </div>
                      <div>
                        <label className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={contactForm.email}
                          onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                          placeholder="name@bmu.edu.in"
                          className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block font-mono-code text-[11px] uppercase tracking-[0.14em] text-slate-400 mb-2">
                        Role Accent Color
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(CONTACT_ACCENTS).map(([key, cfg]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setContactForm((f) => ({ ...f, accentKey: key }))}
                            className={`rounded-full px-4 py-1.5 text-xs font-mono-code uppercase tracking-wider border transition-all ${
                              contactForm.accentKey === key
                                ? `${cfg.pill} ring-1 ring-white/30`
                                : 'border-white/15 bg-white/[0.03] text-slate-400 hover:text-white'
                            }`}
                          >
                            {cfg.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-white text-[#030407] px-6 py-3 text-xs font-bold tracking-[0.16em] uppercase hover:bg-[#5CE1E6] transition-colors"
                    >
                      <Plus className="size-4" />
                      <span>{editingContactId ? 'Save Contact Changes' : 'Add Contact Card'}</span>
                    </button>
                  </div>

                  {/* Live Contact Card Preview */}
                  <div className="rounded-2xl border border-white/15 bg-[#05070C] p-5 flex flex-col justify-between">
                    <div>
                      <span className="font-mono-code text-[10px] tracking-[0.2em] uppercase text-slate-500 block mb-4">
                        LIVE CONTACT CARD PREVIEW
                      </span>

                      <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-5 flex flex-col justify-between gap-3">
                        <div>
                          <div className="font-cinzel text-base text-white tracking-wider uppercase">
                            {contactForm.name || 'Contact Name'}
                          </div>
                          <div
                            className={`font-mono-code text-[10px] tracking-[0.2em] uppercase mt-0.5 ${
                              (CONTACT_ACCENTS[contactForm.accentKey] || CONTACT_ACCENTS.cyan).className
                            }`}
                          >
                            ({contactForm.role || 'Role / Designation'})
                          </div>
                        </div>
                        <div className="space-y-1.5 pt-2.5 border-t border-white/10 font-mono-code text-[11px]">
                          <div className="flex items-center gap-1.5 text-slate-200">
                            <Phone className="size-3.5 shrink-0 text-slate-400" />
                            <span>{contactForm.phone || '+91 0000000000'}</span>
                          </div>
                          <div className="text-slate-400 truncate">
                            {contactForm.email || 'contact@bmu.edu.in'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="mt-6 pt-3 border-t border-white/10 font-mono-code text-[10px] text-slate-500">
                      Syncs live to the footer &ldquo;CONTACT US &amp; PARTNERSHIPS&rdquo; section and burger menu.
                    </p>
                  </div>
                </form>
              </div>
            </section>

            {/* Active Contact Cards List */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-cinzel text-xl sm:text-2xl font-bold tracking-[0.12em] uppercase text-white">
                    Contact Us &amp; Partnerships ({contactsData.contacts.length})
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Displayed in the footer &amp; burger menu Organizers &amp; Contacts list.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetContacts}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
                >
                  <RotateCcw className="size-3.5" />
                  <span>Reset to Default</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {contactsData.contacts.map((contact, idx) => (
                  <article
                    key={contact.id || contact.email}
                    className="rounded-2xl border border-white/15 bg-[#0A0C12]/80 p-5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <span className={`font-mono-code text-[10px] uppercase tracking-[0.18em] block ${contact.accent || 'text-[#5CE1E6]'}`}>
                        #{idx + 1} • ({contact.role})
                      </span>
                      <h3 className="text-base font-semibold text-white truncate">{contact.name}</h3>
                      <p className="font-mono-code text-[11px] text-slate-400 truncate mt-0.5">
                        {contact.phone} {contact.email ? `• ${contact.email}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveContact(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move ${contact.name} up`}
                        title="Move up"
                        className="grid size-8 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveContact(idx, 1)}
                        disabled={idx === contactsData.contacts.length - 1}
                        aria-label={`Move ${contact.name} down`}
                        title="Move down"
                        className="grid size-8 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditContact(contact)}
                        className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10 transition-colors"
                      >
                        <Pencil className="size-3.5" />
                        <span className="hidden sm:inline">Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteContact(contact.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-rose-400/25 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20 transition-colors"
                      >
                        <Trash2 className="size-3.5" />
                        <span className="hidden sm:inline">Delete</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
