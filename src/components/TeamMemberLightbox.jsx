import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

const TICKET_ACCENTS = {
  cyan: {
    accent: '#5CE1E6',
    glow: 'rgba(92, 225, 230, 0.45)',
    grid: 'rgba(92, 225, 230, 0.15)',
  },
  pink: {
    accent: '#FF4D8D',
    glow: 'rgba(255, 77, 141, 0.45)',
    grid: 'rgba(255, 77, 141, 0.15)',
  },
  amber: {
    accent: '#FFB347',
    glow: 'rgba(255, 179, 71, 0.45)',
    grid: 'rgba(255, 179, 71, 0.15)',
  },
};

const cardSlideVariants = {
  enter: (dir) => ({
    x: dir === 0 ? 0 : dir > 0 ? 96 : -96,
    opacity: 0,
    scale: dir === 0 ? 0.9 : 0.92,
    rotateY: dir === 0 ? 0 : dir > 0 ? 14 : -14,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    rotateY: 0,
    transition: {
      type: 'spring',
      stiffness: 340,
      damping: 28,
      mass: 0.85,
    },
  },
  exit: (dir) => ({
    x: dir === 0 ? 0 : dir > 0 ? -96 : 96,
    opacity: 0,
    scale: 0.92,
    rotateY: dir === 0 ? 0 : dir > 0 ? -14 : 14,
    transition: {
      duration: 0.22,
      ease: [0.32, 0, 0.67, 0],
    },
  }),
};

export default function TeamMemberLightbox({ members, activeIndex, onChangeIndex, onClose }) {
  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < members.length;
  const member = isOpen ? members[activeIndex] : null;
  const [imgFailed, setImgFailed] = useState(false);
  const [direction, setDirection] = useState(0);

  useEffect(() => {
    setImgFailed(false);
  }, [member?.photo, activeIndex]);

  useEffect(() => {
    if (!isOpen) {
      setDirection(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && members.length > 1) {
        setDirection(1);
        onChangeIndex((activeIndex + 1) % members.length);
      } else if (e.key === 'ArrowLeft' && members.length > 1) {
        setDirection(-1);
        onChangeIndex((activeIndex - 1 + members.length) % members.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, activeIndex, members.length, onChangeIndex, onClose]);

  if (typeof document === 'undefined') return null;

  const theme = member ? TICKET_ACCENTS[member.accentKey] || TICKET_ACCENTS.cyan : TICKET_ACCENTS.cyan;
  const passNum = isOpen ? String(activeIndex + 1).padStart(2, '0') : '01';

  const goPrev = (e) => {
    e.stopPropagation();
    setDirection(-1);
    onChangeIndex((activeIndex - 1 + members.length) % members.length);
  };

  const goNext = (e) => {
    e.stopPropagation();
    setDirection(1);
    onChangeIndex((activeIndex + 1) % members.length);
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && member && (
        <motion.div
          key="team-lightbox-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-6"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`${member.name} — Core Organizing Team Pass`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.86, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex items-center justify-center gap-2 sm:gap-6 max-w-full"
          >
            {/* Previous Card Arrow */}
            {members.length > 1 && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.94 }}
                onClick={goPrev}
                aria-label="Previous team member"
                className="grid size-10 sm:size-12 shrink-0 place-items-center rounded-full bg-[#0A0C12]/90 backdrop-blur-xl border border-white/20 text-white hover:bg-white hover:text-[#030407] transition-colors shadow-[0_12px_32px_rgba(0,0,0,0.75)]"
              >
                <ChevronLeft className="size-5 sm:size-6" />
              </motion.button>
            )}

            {/* 3D Holographic Ticket Pass + Close Button */}
            <div className="relative" style={{ perspective: '1200px' }}>
              <motion.button
                type="button"
                whileHover={{ scale: 1.08, rotate: 90 }}
                whileTap={{ scale: 0.92 }}
                transition={{ duration: 0.2 }}
                onClick={onClose}
                aria-label="Close popup"
                className="absolute -top-3.5 -right-3.5 z-30 grid size-9 place-items-center rounded-full bg-[#0A0C12] border border-white/25 text-white hover:bg-white hover:text-[#030407] transition-colors shadow-[0_8px_24px_rgba(0,0,0,0.8)]"
              >
                <X className="size-4" />
              </motion.button>

              <AnimatePresence mode="popLayout" custom={direction} initial={false}>
                <motion.div
                  key={`${member.id || member.name}-${activeIndex}`}
                  custom={direction}
                  variants={cardSlideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="ticket-wrapper"
                  style={{
                    '--t-accent': theme.accent,
                    '--t-accent-glow': theme.glow,
                    '--t-grid': theme.grid,
                    transformStyle: 'preserve-3d',
                  }}
                >
                  <div className="ticket">
                    <div className="t-main">
                      <div className="t-content">
                        <div className="t-header">
                          <div className="t-logo">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path
                                d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
                                stroke="currentColor"
                                strokeWidth={2}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <span>HACKED 5.0</span>
                          </div>
                          <div className="t-type">Core Pass</div>
                        </div>

                        {/* Avatar + Member Name */}
                        <div className="flex items-center gap-3.5 mb-3">
                          <div
                            className={`w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-full p-[2px] bg-gradient-to-tr ${member.gradient || 'from-[#5CE1E6] to-[#FF4D8D]'}`}
                          >
                            <div className="w-full h-full rounded-full bg-[#0A0E17] flex items-center justify-center overflow-hidden">
                              {member.photo && !imgFailed ? (
                                <img
                                  src={member.photo}
                                  alt={member.name}
                                  onError={() => setImgFailed(true)}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="font-cinzel text-lg font-bold text-white">
                                  {member.initials}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="min-w-0">
                            <div className="t-title">{member.name}</div>
                          </div>
                        </div>

                        <div className="t-subtitle">{member.department || member.role}</div>

                        <div className="t-details">
                          <div className="t-detail-item">
                            <span className="t-label">Department</span>
                            <span className="t-value">{member.department || member.role}</span>
                          </div>
                          <div className="t-detail-item">
                            <span className="t-label">University</span>
                            <span className="t-value">BML Munjal Univ.</span>
                          </div>
                          <div className="t-detail-item">
                            <span className="t-label">Organizing Clubs</span>
                            <span className="t-value">SATA &amp; ACM</span>
                          </div>
                          <div className="t-detail-item">
                            <span className="t-label">Edition</span>
                            <span className="t-value">HACKED 5.0</span>
                          </div>
                          {member.email && (
                            <div className="t-detail-item col-span-2 pt-1 border-t border-white/10">
                              <span className="t-label">Official Email</span>
                              <a
                                href={`mailto:${member.email}`}
                                className="t-value hover:underline"
                                style={{ color: theme.accent }}
                              >
                                {member.email}
                              </a>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="t-perforation">
                        <div className="t-perf-line" />
                      </div>
                    </div>

                    <div className="t-stub">
                      <div className="t-barcode-container">
                        <div className="t-barcode" />
                        <div className="t-barcode-id">H5-CORE-{passNum}-BMU</div>
                      </div>
                      <div className="t-admit">
                        <div className="t-admit-text">Pass</div>
                        <div className="t-admit-num">{passNum}</div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Next Card Arrow */}
            {members.length > 1 && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.94 }}
                onClick={goNext}
                aria-label="Next team member"
                className="grid size-10 sm:size-12 shrink-0 place-items-center rounded-full bg-[#0A0C12]/90 backdrop-blur-xl border border-white/20 text-white hover:bg-white hover:text-[#030407] transition-colors shadow-[0_12px_32px_rgba(0,0,0,0.75)]"
              >
                <ChevronRight className="size-5 sm:size-6" />
              </motion.button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
