import React, { useEffect, useState } from 'react';
import { ExternalLink, Eye, EyeOff, Lock, ShieldCheck, X } from 'lucide-react';
import {
  ADMIN_PASSCODE,
  isAdminAuthenticated,
  setAdminAuthenticated,
} from '../lib/sponsorsStore';
import { setStoredAdminPasscode } from '../lib/contentApi';

export default function AdminPortalModal({ isOpen, onClose }) {
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [error, setError] = useState('');
  const [popupBlocked, setPopupBlocked] = useState(false);

  const portalUrl = `${(import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')}?admin=1`;

  useEffect(() => {
    if (!isOpen) return;
    setPopupBlocked(false);
    setError('');
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const openPortalWindow = () => {
    const win = window.open(portalUrl, '_blank', 'noopener,noreferrer');
    if (win) {
      setPopupBlocked(false);
      onClose();
    } else {
      setPopupBlocked(true);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (passcode === ADMIN_PASSCODE) {
      setAdminAuthenticated(true);
      setStoredAdminPasscode(passcode);
      setError('');
      setPasscode('');
      openPortalWindow();
    } else {
      setError('Invalid admin passcode. Please try again.');
    }
  };

  const alreadyAuthed = isAdminAuthenticated();

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Admin Login"
    >
      <div className="relative w-full max-w-md rounded-2xl bg-[#0A0C12]/90 backdrop-blur-xl border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden text-white">
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-transparent via-white/35 to-transparent"
        />

        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-white/[0.06] border border-white/15 text-white">
                {popupBlocked || alreadyAuthed ? (
                  <ShieldCheck className="size-5 text-emerald-400" />
                ) : (
                  <Lock className="size-5 text-white/85" />
                )}
              </div>
              <div>
                <h2 className="font-cinzel text-lg sm:text-xl font-bold tracking-[0.12em] uppercase text-white">
                  Admin Login
                </h2>
                <p className="font-mono-code text-[10px] tracking-[0.18em] uppercase text-slate-400 mt-0.5">
                  OPENS ADMIN PORTAL IN NEW WINDOW
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="grid size-8 place-items-center rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="size-4" />
            </button>
          </div>

          {popupBlocked || alreadyAuthed ? (
            <div className="mt-6 space-y-4">
              <p className="text-sm text-slate-300 leading-relaxed">
                {popupBlocked
                  ? 'Access granted! Your browser blocked the automatic popup — click below to launch the Admin Portal in a new window.'
                  : 'Admin session is already unlocked. Launch the Admin Portal in a new window.'}
              </p>
              <a
                href={portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onClose()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-white text-[#030407] py-2.5 text-xs font-bold tracking-[0.16em] uppercase hover:bg-slate-200 transition-colors"
              >
                <span>Open Admin Portal Window</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-passcode-input"
                  className="block font-mono-code text-[11px] uppercase tracking-[0.16em] text-slate-400 mb-2"
                >
                  Admin Passcode
                </label>
                <div className="relative">
                  <input
                    id="admin-passcode-input"
                    type={showPasscode ? 'text' : 'password'}
                    autoFocus
                    autoComplete="off"
                    value={passcode}
                    onChange={(e) => {
                      setPasscode(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Enter passcode"
                    className="w-full rounded-xl bg-white/[0.05] border border-white/15 px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-white/40 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((prev) => !prev)}
                    aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white transition-colors"
                  >
                    {showPasscode ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {error && (
                  <p className="mt-2 text-xs text-rose-400" role="alert">
                    {error}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full rounded-full bg-white text-[#030407] py-2.5 text-xs font-bold tracking-[0.16em] uppercase hover:bg-slate-200 transition-colors"
              >
                Unlock &amp; Open Admin Window
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
