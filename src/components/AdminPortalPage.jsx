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
  role: '',
  phone: '',
  email: '',
  photoInput: '',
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

  useEffect(() => {
    document.title = 'Admin Portal — HACKED 5.0';
  }, []);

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
      setAuthed(true);
      setAuthError('');
      setPasscode('');
    } else {
      setAuthError('Invalid admin passcode. Please try again.');
    }
  };

  const handleLock = () => {
    setAdminAuthenticated(false);
    setAuthed(false);
    setPasscode('');
    setAuthError('');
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

    setSponsors(updated);
    saveSponsors(updated);
    setSponsorForm(EMPTY_SPONSOR_FORM);
    setEditingSponsorId(null);
    setSponsorNotice(
      editingSponsorId
        ? `Updated "${nextEntry.name}" — live site synced.`
        : `Added "${nextEntry.name}" to Current Sponsors & Partners.`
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
    setSponsors(updated);
    saveSponsors(updated);
    if (editingSponsorId === id) {
      setEditingSponsorId(null);
      setSponsorForm(EMPTY_SPONSOR_FORM);
    }
    setSponsorNotice('Sponsor removed — live site synced.');
  };

  const handleResetSponsors = () => {
    const defaults = resetSponsors();
    setSponsors(defaults);
    setEditingSponsorId(null);
    setSponsorForm(EMPTY_SPONSOR_FORM);
    setSponsorNotice('Restored default Current Sponsors & Partners.');
  };

  const handleMoveSponsor = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= sponsors.length) return;
    const updated = [...sponsors];
    [updated[index], updated[target]] = [updated[target], updated[index]];
    setSponsors(updated);
    saveSponsors(updated);
    setSponsorNotice('Updated sponsor display order — live site synced.');
  };

  // ── Core Team handlers ─────────────────────────────────────────────────────
  const handleSubmitTeam = (e) => {
    e.preventDefault();
    if (!teamForm.name.trim() || !teamForm.role.trim()) {
      setTeamNotice('Please enter both Full Name and Role.');
      return;
    }

    const accentKey = TEAM_ACCENT_THEMES[teamForm.accentKey] ? teamForm.accentKey : 'cyan';
    const theme = TEAM_ACCENT_THEMES[accentKey];

    const nextMember = {
      id: editingTeamId || `member-${Date.now().toString(36)}`,
      name: teamForm.name.trim(),
      role: teamForm.role.trim(),
      phone: teamForm.phone.trim(),
      phoneHref: buildPhoneHref(teamForm.phone.trim()),
      email: teamForm.email.trim(),
      photo: resolvedTeamPhoto,
      initials: computeInitials(teamForm.name.trim()),
      accentKey,
      ...theme,
    };

    const updated = editingTeamId
      ? team.map((m) => (m.id === editingTeamId ? nextMember : m))
      : [...team, nextMember];

    setTeam(updated);
    saveTeam(updated);
    const nextColorKeys = ['cyan', 'pink', 'amber'];
    setTeamForm({
      ...EMPTY_TEAM_FORM,
      accentKey: nextColorKeys[updated.length % nextColorKeys.length],
    });
    setEditingTeamId(null);
    setTeamNotice(
      editingTeamId
        ? `Updated "${nextMember.name}" — live site synced.`
        : `Added "${nextMember.name}" to Core Organizing Team.`
    );
  };

  const handleEditTeam = (member) => {
    setEditingTeamId(member.id);
    setTeamForm({
      name: member.name || '',
      role: member.role || '',
      phone: member.phone || '',
      email: member.email || '',
      photoInput: member.photo || '',
      accentKey: member.accentKey || 'cyan',
    });
    setTeamNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteTeam = (id) => {
    const updated = team.filter((m) => m.id !== id);
    setTeam(updated);
    saveTeam(updated);
    if (editingTeamId === id) {
      setEditingTeamId(null);
      setTeamForm(EMPTY_TEAM_FORM);
    }
    setTeamNotice('Team member removed — live site synced.');
  };

  const handleResetTeam = () => {
    const defaults = resetTeam();
    setTeam(defaults);
    setEditingTeamId(null);
    setTeamForm(EMPTY_TEAM_FORM);
    setTeamNotice('Restored default Core Organizing Team.');
  };

  const handleMoveTeam = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= team.length) return;
    const updated = [...team];
    [updated[index], updated[target]] = [updated[target], updated[index]];
    setTeam(updated);
    saveTeam(updated);
    setTeamNotice('Updated team display order — live site synced.');
  };

  const handlePickTeamFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setTeamForm((f) => ({ ...f, photoInput: `/team/${file.name}` }));
    e.target.value = '';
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
              <p className="font-mono-code text-[10px] tracking-[0.2em] uppercase text-slate-400">
                LIVE CONTENT MANAGEMENT
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={`${liveSiteUrl}#${activeTab === 'team' ? 'teams' : 'sponsors'}`}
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
                      // MODULE 01 — ALLIANCES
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
        ) : (
          <>
            {/* MODULE 02: Core Organizing Team Manager */}
            <section className="rounded-2xl bg-[#0A0C12]/90 backdrop-blur-xl border border-white/15 shadow-[0_20px_55px_rgba(0,0,0,0.7)] overflow-hidden">
              <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#FF4D8D]/70 to-transparent" />
              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                  <div>
                    <span className="font-mono-code text-[11px] tracking-[0.22em] uppercase text-[#FF4D8D] block mb-1">
                      // MODULE 02 — COMMAND CREW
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
                          Role / Position *
                        </label>
                        <input
                          type="text"
                          required
                          value={teamForm.role}
                          onChange={(e) => setTeamForm((f) => ({ ...f, role: e.target.value }))}
                          placeholder="e.g. Sponsorship POC, Tech Lead"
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
                          value={teamForm.phone}
                          onChange={(e) => setTeamForm((f) => ({ ...f, phone: e.target.value }))}
                          placeholder="+91 95576 87953"
                          className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5CE1E6]/70"
                        />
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
                        {teamForm.role || 'Role / Position'}
                      </span>
                      <h3 className="font-cinzel text-xl font-bold text-white uppercase tracking-wide">
                        {teamForm.name || 'Member Name'}
                      </h3>
                      <p className="font-mono-code text-xs text-slate-400 mt-1 mb-5">
                        BML Munjal University
                      </p>

                      <div className="w-full space-y-2 pt-4 border-t border-white/10 text-xs font-mono-code text-slate-300">
                        <div className="flex items-center justify-center gap-1.5">
                          <Phone className="size-3.5 text-slate-400" />
                          <span>{teamForm.phone || '+91 00000 00000'}</span>
                        </div>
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
                          #{idx + 1} • {member.role}
                        </span>
                        <h3 className="text-base font-semibold text-white truncate">{member.name}</h3>
                        <p className="font-mono-code text-[11px] text-slate-400 truncate">
                          {member.photo || 'Initials avatar'}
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
        )}
      </main>
    </div>
  );
}
