import React, { useState, useEffect } from "react";

export interface PreListingFormData {
  fullName: string;
  email: string;
  mobileNumber: string;
}

interface PreListingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const APPS_SCRIPT_URL = (import.meta.env.VITE_PRELIST_WEBHOOK_URL || "").trim();

export const PreListingModal: React.FC<PreListingModalProps> = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState<PreListingFormData>({
    fullName: "",
    email: "",
    mobileNumber: "",
  });
  const [submittedInfo, setSubmittedInfo] = useState<{ fullName: string; email: string } | null>(null);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const handleClose = () => {
    setStatus("idle");
    setErrorMsg("");
    setSubmittedInfo(null);
    setFormData({ fullName: "", email: "", mobileNumber: "" });
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const payload: PreListingFormData = {
      fullName: formData.fullName.trim(),
      email: formData.email.trim(),
      mobileNumber: formData.mobileNumber.trim(),
    };

    if (!payload.fullName || !payload.email || !payload.mobileNumber) {
      setErrorMsg("Please fill in your full name, email, and mobile number.");
      return;
    }

    setStatus("submitting");

    // Local backup in browser storage
    try {
      const existing = JSON.parse(localStorage.getItem("hacked5_waitlist") || "[]");
      if (!existing.some((entry: { email?: string }) => entry.email?.toLowerCase() === payload.email.toLowerCase())) {
        existing.push({ ...payload, submittedAt: new Date().toISOString() });
        localStorage.setItem("hacked5_waitlist", JSON.stringify(existing));
      }
    } catch {
      // ignore storage errors in private browsing
    }

    if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL === "YOUR_APPS_SCRIPT_WEB_APP_URL") {
      setStatus("error");
      setErrorMsg("Waitlist webhook URL is not configured yet. Add VITE_PRELIST_WEBHOOK_URL to your .env file.");
      return;
    }

    try {
      // mode: "no-cors" avoids browser CORS blocks on Google Apps Script redirects
      await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });

      setSubmittedInfo({ fullName: payload.fullName, email: payload.email });
      setStatus("success");
      setFormData({ fullName: "", email: "", mobileNumber: "" });
    } catch {
      setStatus("error");
      setErrorMsg("Something went wrong sending your details. Please try again.");
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#030407]/85 backdrop-blur-xl"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="rounded-3xl max-w-md w-full p-6 sm:p-8 relative bg-gradient-to-b from-[#0F1526]/96 to-[#070A12]/98 border border-[#5CE1E6]/35 shadow-[0_28px_80px_rgba(0,0,0,0.9),0_0_35px_rgba(92,225,230,0.16),inset_0_1px_0_rgba(255,255,255,0.2)]"
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors text-xs"
        >
          ✕
        </button>

        <span className="font-mono-code text-[11px] tracking-widest uppercase text-[#5CE1E6]">
          HACKED 5.0 — PRIORITY ACCESS
        </span>
        <h3 className="font-cinzel text-xl sm:text-2xl text-white uppercase mt-1 mb-2">
          Enter the Unknown First
        </h3>
        <p className="text-slate-400 text-xs sm:text-sm mb-6 leading-relaxed">
          Official hackathon dates and Devfolio/Unstop registration links will drop soon. Leave your details to receive instant priority access.
        </p>

        {status === "success" ? (
          <div className="text-center py-4 space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-mono-code text-xs font-bold">
              ✓ PRIORITY ACCESS LOCKED
            </div>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              You&apos;re on the priority list{submittedInfo?.fullName ? `, ${submittedInfo.fullName}` : ""}! We&apos;ll send the Devfolio/Unstop links to{" "}
              <span className="text-[#5CE1E6]">{submittedInfo?.email}</span> as soon as they drop.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-2 px-6 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-mono-code uppercase tracking-wider text-white transition-colors"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block font-mono-code text-[10px] tracking-widest uppercase text-slate-400 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="Devansh Malik"
                className="w-full px-4 py-3 rounded-xl bg-[#030407] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#5CE1E6]"
              />
            </div>

            <div>
              <label className="block font-mono-code text-[10px] tracking-widest uppercase text-slate-400 mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="you@college.edu.in"
                className="w-full px-4 py-3 rounded-xl bg-[#030407] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#5CE1E6]"
              />
            </div>

            <div>
              <label className="block font-mono-code text-[10px] tracking-widest uppercase text-slate-400 mb-1.5">
                Mobile Number
              </label>
              <input
                type="tel"
                required
                value={formData.mobileNumber}
                onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-4 py-3 rounded-xl bg-[#030407] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#5CE1E6]"
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-mono-code text-[#FF4D8D] leading-relaxed">{errorMsg}</p>
            )}

            <button
              type="submit"
              disabled={status === "submitting"}
              className="w-full py-3.5 rounded-full bg-white text-[#030407] font-bold text-xs tracking-[0.16em] uppercase hover:bg-[#5CE1E6] disabled:opacity-60 transition-colors mt-1"
            >
              {status === "submitting" ? "Submitting..." : "Get Priority Access"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default PreListingModal;
