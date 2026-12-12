import React, { useState, useEffect, useRef } from 'react';
import LiquidGlassCarousel from './components/originkit/ui/liquid-glass-carousel-custom-style';
import CorollaGleam from './components/originkit/ui/corolla-gleam';
import BerylCap from './components/originkit/ui/single-glass-keyboard';
import SingleClearFaceted from './components/originkit/ui/single-clear-faceted';
import SixChunkyCubes from './components/originkit/ui/six-chunky-cubes';
import PeridotCore from './components/originkit/ui/prism-glass-dodecahedron';
import MorphingGlassTorus from './components/originkit/ui/morphing-glass-torus';
import TransparentGlassCube from './components/originkit/ui/transparent-glass-cube';
import AmyChatbot from './components/AmyChatbot';
import LiquidGlassCluster, { DUMMY_BACKDROP } from './components/originkit/ui/glass-icon';

/**
 * ============================================================================
 * ERROR BOUNDARY (Prevents white screen crashes if WebGL/assets fail)
 * ============================================================================
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#030407] text-white flex flex-col items-center justify-center p-6 text-center">
          <h2 className="text-2xl font-bold text-[#5CE1E6] mb-2">HACKED 5.0 — System Notice</h2>
          <p className="text-slate-400 text-sm max-w-md mb-4">{this.state.errorMessage}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-full bg-white text-[#030407] font-bold text-xs uppercase"
          >
            Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * ============================================================================
 * ASSET CONFIGURATION (Drop your files in your React `/public` folder)
 * ============================================================================
 * 1. Brand Logo:    `/logo_hacked.svg` (Located at D:\HACKED_Website\public\logo_hacked.svg)
 * 2. Teaser Video:  `/hacked_teaser.mp4` (Full "INTO THE UNKNOWN" background loop)
 * 3. Team Photos:   `/team_devansh.jpg`, `/team_janya.jpg`, `/team_rishita.jpg`
 * 4. Art Gallery:   Create `public/gallery/` and place `art1.JPG` / `art1.jpg` .. `art10.JPG` / `art10.jpg` inside
 */
const ASSETS = {
  logo: '/logo_hacked.svg',
  teaserVideo: '/hacked_teaser.mp4',
  tiersVideo: '/tiers.mp4',
  galleryBases: [
    '/gallery/art1',
    '/gallery/art2',
    '/gallery/art3',
    '/gallery/art4',
    '/gallery/art5',
    '/gallery/art6',
    '/gallery/art7',
    '/gallery/art8',
    '/gallery/art9',
    '/gallery/art10',
  ],
  team: {
    devansh: '/team_devansh.jpg',
    janya: '/team_janya.jpg',
    rishita: '/team_rishita.jpg',
  },
  socials: {
    instagram: 'https://www.instagram.com/hacked_bmu/',
    linkedin: 'https://www.linkedin.com/company/hacked-bmu/',
    email: 'hacked@bmu.edu.in',
  },
};

/**
 * Resolves whether each gallery image exists as `.JPG`, `.jpg`, `.png`, or `.webp`
 * so uppercase `.JPG` files from cameras/phones work out of the box.
 */
function useResolvedGalleryItems(bases) {
  const [items, setItems] = useState(() =>
    bases.map((base) => ({ image: `${base}.JPG`, offsetY: 0 }))
  );

  useEffect(() => {
    let active = true;
    const exts = ['.JPG', '.jpg', '.png', '.webp'];

    const probeOne = (base) =>
      new Promise((resolve) => {
        let idx = 0;
        const tryNext = () => {
          if (idx >= exts.length) {
            resolve({ image: `${base}.JPG`, offsetY: 0 });
            return;
          }
          const candidate = `${base}${exts[idx++]}`;
          const img = new Image();
          img.onload = () => resolve({ image: candidate, offsetY: 0 });
          img.onerror = tryNext;
          img.src = candidate;
        };
        tryNext();
      });

    Promise.all(bases.map(probeOne)).then((resolved) => {
      if (active) setItems(resolved);
    });

    return () => {
      active = false;
    };
  }, [bases]);

  return items;
}

/**
 * Self-contained crisp inline SVG icons (zero external icon package required)
 */
const Icons = {
  Instagram: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  ),
  Linkedin: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  ),
  Mail: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  ),
  Phone: ({ className = 'w-3.5 h-3.5' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
  Clock: ({ className = 'w-3.5 h-3.5' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  Layers: ({ className = 'w-6 h-6' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  ),
  Rocket: ({ className = 'w-6 h-6' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
      <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
      <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
      <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
    </svg>
  ),
  Lightbulb: ({ className = 'w-6 h-6' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
      <path d="M9 18h6" />
      <path d="M10 22h4" />
    </svg>
  ),
  CheckCircle: ({ className = 'w-3.5 h-3.5' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  ArrowRight: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="5" x2="19" y1="12" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  ),
  Close: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="18" x2="6" y1="6" y2="18" />
      <line x1="6" x2="18" y1="6" y2="18" />
    </svg>
  ),
};

/**
 * Renders `/logo_hacked.svg` from your `/public` folder, with an automatic
 * vector fallback if the file is missing or blocked.
 */
const HackedLogoMark = ({ className = 'w-8 h-8' }) => {
  const [imgError, setImgError] = useState(false);

  if (!imgError) {
    return (
      <img
        src={ASSETS.logo}
        alt="Hacked 5.0 Logo"
        onError={() => setImgError(true)}
        className={`${className} object-contain`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} drop-shadow-[0_0_12px_rgba(92,225,230,0.85)]`}
    >
      <circle cx="60" cy="60" r="52" stroke="#FFFFFF" strokeWidth="3.2" strokeDasharray="68 14 42 14 55 14" />
      <circle cx="60" cy="60" r="44" stroke="#A5F3FC" strokeWidth="2.4" strokeDasharray="34 24 44 24 28 24" opacity="0.9" />
      <polygon points="34,34 45,27 45,53 39,57 39,81 45,78 45,87 34,93" fill="#FFFFFF" />
      <polygon points="45,53 51,50 75,64 69,68" fill="#FFFFFF" />
      <polygon points="86,86 75,93 75,67 81,63 81,39 75,42 75,33 86,27" fill="#FFFFFF" />
    </svg>
  );
};

/**
 * Team Member Avatar with graceful initial fallback
 */
const TeamAvatar = ({ src, initials, gradientClass, textClass, alt }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`w-24 h-24 rounded-full p-1 bg-gradient-to-tr ${gradientClass} mb-5`}>
      <div className="w-full h-full rounded-full bg-[#0A0D14] flex items-center justify-center overflow-hidden">
        {!failed ? (
          <img
            src={src}
            alt={alt}
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className={`font-cinzel text-2xl font-bold ${textClass}`}>
            {initials}
          </span>
        )}
      </div>
    </div>
  );
};

const BRAND_LOGO_EXTS = ['svg', 'png', 'webp', 'jpg'];

const BrandLogoCard = ({ name, slug }) => {
  const [extIdx, setExtIdx] = useState(0);
  const hasLogo = extIdx < BRAND_LOGO_EXTS.length;

  return (
    <div
      title={name}
      className="shrink-0 w-[220px] sm:w-[270px] md:w-[300px] h-[96px] sm:h-[116px] md:h-[126px] mx-3 sm:mx-4 px-6 rounded-2xl bg-[#030407]/80 border border-white/10 hover:border-[#5CE1E6]/55 flex items-center justify-center transition-all duration-300 group"
    >
      {hasLogo ? (
        <img
          src={`/brands/${slug}.${BRAND_LOGO_EXTS[extIdx]}`}
          alt={name}
          loading="lazy"
          onError={() => setExtIdx((i) => i + 1)}
          className="max-h-16 sm:max-h-20 md:max-h-24 max-w-[180px] sm:max-w-[220px] md:max-w-[240px] object-contain opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all"
        />
      ) : (
        <span className="font-mono-code text-sm sm:text-base font-semibold tracking-wider text-slate-200 group-hover:text-[#5CE1E6] transition-colors whitespace-nowrap">
          {name}
        </span>
      )}
    </div>
  );
};

function HackedAppContent() {
  const [activeNav, setActiveNav] = useState('home');
  const [scheduleFilter, setScheduleFilter] = useState('all');
  const [isNotifyOpen, setIsNotifyOpen] = useState(false);
  const [notifySubmitted, setNotifySubmitted] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '' });
  const [isCursorOnGallery, setIsCursorOnGallery] = useState(false);
  const [galleryLensWidth, setGalleryLensWidth] = useState(1.65);
  const galleryContainerRef = useRef(null);

  const GALLERY_CARD_HEIGHT = 300;
  const galleryItems = useResolvedGalleryItems(ASSETS.galleryBases);

  // Dynamically match the lens width to the gallery's aspect ratio so the liquid-glass
  // refraction always sits on the left and right edges instead of cutting through the middle
  useEffect(() => {
    const el = galleryContainerRef.current;
    if (!el) return;

    const updateLensWidth = () => {
      const w = el.clientWidth || window.innerWidth;
      const h = Math.max(1, el.clientHeight || 420);
      const aspect = w / h;
      setGalleryLensWidth(Math.min(3, Math.max(0.65, aspect * 0.53)));
    };

    updateLensWidth();
    const ro = new ResizeObserver(updateLensWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Only capture wheel scrolling when the pointer is directly over the image band
  const handleGalleryMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = e.clientY - rect.top;
    const isOverImages = Math.abs(relY - rect.height / 2) <= GALLERY_CARD_HEIGHT / 2;
    setIsCursorOnGallery((prev) => (prev === isOverImages ? prev : isOverImages));
  };

  // Load Cinzel & JetBrains Mono fonts dynamically for exact theme typography
  useEffect(() => {
    const link = document.createElement('link');
    link.href =
      'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }, []);

  // Scroll Spy to highlight active Pill Navigation tab
  useEffect(() => {
    const sections = ['home', 'theme', 'gallery', 'schedule', 'prizes', 'sponsors', 'teams'];
    const handleScroll = () => {
      let current = 'home';
      sections.forEach((id) => {
        const el = document.getElementById(id);
        if (el && window.scrollY >= el.offsetTop - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0) - 10) {
          current = id;
        }
      });
      setActiveNav(current);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id) => {
    setActiveNav(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleNotifySubmit = (e) => {
    e.preventDefault();
    setNotifySubmitted(true);
    setTimeout(() => {
      setIsNotifyOpen(false);
      setNotifySubmitted(false);
      setFormData({ name: '', email: '' });
    }, 2200);
  };

  const scheduleItems = [
    {
      day: 'day1',
      time: 'T - 02:00 HRS',
      badgeColor: 'text-[#5CE1E6] bg-[#5CE1E6]/10 border-[#5CE1E6]/30',
      title: 'Check-In & Onboarding',
      desc: 'Team verification, hacker kits distribution, and workspace setup at BMU Campus.',
      tag: 'Day 01 • TBD',
      tagColor: 'text-slate-400',
    },
    {
      day: 'day1',
      time: '00:00 HRS',
      badgeColor: 'text-[#FF4D8D] bg-[#FF4D8D]/10 border-[#FF4D8D]/30',
      title: 'Opening Ceremony & Hacking Begins',
      desc: 'Keynote address, sponsor reveals, and official countdown into the unknown.',
      tag: 'Day 01 • TBD',
      tagColor: 'text-[#FF4D8D]',
    },
    {
      day: 'day1',
      time: '08:00 HRS',
      badgeColor: 'text-[#FFB347] bg-[#FFB347]/10 border-[#FFB347]/30',
      title: 'Mentorship Checkpoint & Midnight Fuel',
      desc: 'First technical evaluation with industry mentors + late-night energy boosters & mini-games.',
      tag: 'Night • TBD',
      tagColor: 'text-slate-400',
    },
    {
      day: 'day2',
      time: '18:00 HRS',
      badgeColor: 'text-[#5CE1E6] bg-[#5CE1E6]/10 border-[#5CE1E6]/30',
      title: 'Pre-Final Judging & Prototype Freeze',
      desc: 'Code freeze at 24:00 mark, repository submissions, and top finalist shortlisting.',
      tag: 'Day 02 • TBD',
      tagColor: 'text-slate-400',
    },
    {
      day: 'day2',
      time: 'FINALE',
      badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-400/30',
      title: 'Grand Stage Demos & Award Ceremony',
      desc: 'Live pitches before the grand jury followed by winner announcements & closing celebration.',
      tag: 'Day 02 • TBD',
      tagColor: 'text-emerald-400',
    },
  ];

  const filteredSchedule =
    scheduleFilter === 'all'
      ? scheduleItems
      : scheduleItems.filter((item) => item.day === scheduleFilter);

  const previousSponsorsRow1 = [
    { name: 'AWS', slug: 'aws' },
    { name: 'JetBrains', slug: 'jetbrains' },
    { name: 'Devfolio', slug: 'devfolio' },
    { name: 'Unstop', slug: 'unstop' },
    { name: 'Red Bull', slug: 'red-bull' },
    { name: 'Matic (Polygon)', slug: 'polygon' },
  ];

  const previousSponsorsRow2 = [
    { name: 'Sentry', slug: 'sentry' },
    { name: 'Balsamiq', slug: 'balsamiq' },
    { name: 'Bugsee', slug: 'bugsee' },
    { name: 'Coding Blocks', slug: 'coding-blocks' },
    { name: 'CodeChef', slug: 'codechef' },
    { name: 'ACIC-BMU', slug: 'acic-bmu' },
  ];

  const coreTeam = [
    {
      name: 'Devansh Malik',
      role: 'President',
      phone: '+91 94161 02626',
      phoneHref: 'tel:+919416102626',
      email: 'devansh.malik.24cse@bmu.edu.in',
      photo: ASSETS.team.devansh,
      initials: 'DM',
      gradient: 'from-[#5CE1E6] to-[#FF4D8D]',
      badge: 'bg-[#5CE1E6]/15 border-[#5CE1E6]/30 text-[#5CE1E6]',
      hoverText: 'hover:text-[#5CE1E6]',
    },
    {
      name: 'Janya Sharma',
      role: 'Vice-President',
      phone: '+91 96953 30044',
      phoneHref: 'tel:+919695330044',
      email: 'janya.sharma.25cse@bmu.edu.in',
      photo: ASSETS.team.janya,
      initials: 'JS',
      gradient: 'from-[#FF4D8D] to-[#FFB347]',
      badge: 'bg-[#FF4D8D]/15 border-[#FF4D8D]/30 text-[#FF4D8D]',
      hoverText: 'hover:text-[#FF4D8D]',
    },
    {
      name: 'Rishita Roy',
      role: 'Sponsorship Lead',
      phone: '+91 70043 87049',
      phoneHref: 'tel:+917004387049',
      email: 'rishita.roy.25cse@bmu.edu.in',
      photo: ASSETS.team.rishita,
      initials: 'RR',
      gradient: 'from-[#FFB347] to-[#5CE1E6]',
      badge: 'bg-[#FFB347]/15 border-[#FFB347]/30 text-[#FFB347]',
      hoverText: 'hover:text-[#FFB347]',
    },
  ];

  return (
    <div className="min-h-screen bg-[#030407] text-slate-50 font-sans antialiased selection:bg-[#5CE1E6] selection:text-[#030407] overflow-x-hidden">
      {/* Custom Theme Styles for Chromatic Aberration & Pill Navigation */}
      <style>{`
        .font-cinzel { font-family: 'Cinzel', serif; }
        .font-mono-code { font-family: 'JetBrains Mono', monospace; }
        
        .chromatic-text {
          text-shadow: 
            -1.5px 0px 0px rgba(255, 60, 120, 0.65),
            1.5px 0px 0px rgba(60, 235, 255, 0.65),
            0px 0px 24px rgba(255, 255, 255, 0.25);
        }

        .chromatic-card {
          background: rgba(12, 16, 24, 0.68);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.12);
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .chromatic-card:hover {
          border-color: rgba(92, 225, 230, 0.45);
          box-shadow: 
            -2px 0 15px rgba(255, 77, 141, 0.15),
            2px 0 15px rgba(92, 225, 230, 0.2),
            0 20px 50px rgba(0, 0, 0, 0.85);
        }

        .nav-dock {
          background: rgba(7, 10, 16, 0.88);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid rgba(92, 225, 230, 0.24);
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.85), inset 0 0 12px rgba(92, 225, 230, 0.06);
        }

        .nav-pill {
          background: rgba(34, 39, 49, 0.72);
          border: 1px solid rgba(255, 255, 255, 0.12);
          transition: all 0.28s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .nav-pill:hover, .nav-pill-active {
          background: rgba(54, 62, 79, 0.96);
          border-color: rgba(92, 225, 230, 0.65);
          box-shadow: 0 0 18px rgba(92, 225, 230, 0.25);
          color: #FFFFFF;
          transform: translateY(-1px);
        }

        .prism-divider {
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(255,77,141,0.5), rgba(92,225,230,0.8), rgba(255,179,71,0.5), transparent);
        }

        .film-grain {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 40;
          opacity: 0.03;
          background-image: radial-gradient(#ffffff 1px, transparent 0);
          background-size: 24px 24px;
        }
      `}</style>

      {/* Subtle Film Grain Texture */}
      <div className="film-grain" />

      {/* =====================================================================
          HEADER: ISOMETRIC H LOGO + PILL NAVIGATION BAR
      ====================================================================== */}
      <header className="fixed top-0 left-0 right-0 z-50 px-4 sm:px-8 pt-4 pb-2 pointer-events-none">
        <div className="max-w-7xl mx-auto flex flex-col xl:flex-row items-center justify-between gap-3">
          {/* Left: Brand Identity */}
          <button
            onClick={() => scrollToSection('home')}
            className="pointer-events-auto flex items-center gap-3 bg-[#030407]/85 backdrop-blur-xl border border-white/10 px-4 py-2 rounded-full hover:border-[#5CE1E6]/50 transition-all group text-left"
          >
            <div className="relative w-9 h-9 rounded-full overflow-hidden flex items-center justify-center bg-black border border-[#5CE1E6]/35">
              <HackedLogoMark className="w-8 h-8" />
            </div>
            <div className="flex flex-col">
              <span className="font-cinzel font-bold tracking-[0.2em] text-xs sm:text-sm text-white group-hover:text-[#5CE1E6] transition-colors">
                HACKED 5.0
              </span>
              <span className="font-mono-code text-[9px] tracking-widest text-slate-400 uppercase">
                BMU × 67th Milestone
              </span>
            </div>
          </button>

          {/* Center: Pill Navigation Bar */}
          <nav
            aria-label="Primary Navigation"
            className="pointer-events-auto nav-dock rounded-full p-1.5 sm:p-2 flex items-center gap-1.5 sm:gap-2.5 overflow-x-auto max-w-full"
          >
            {[
              { id: 'home', label: 'HOME' },
              { id: 'theme', label: 'THEME' },
              { id: 'gallery', label: 'GALLERY' },
              { id: 'schedule', label: 'SCHEDULE' },
              { id: 'sponsors', label: 'SPONSORS' },
              { id: 'prizes', label: 'PRIZES' },
              { id: 'teams', label: 'TEAMS' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => scrollToSection(item.id)}
                className={`nav-pill px-3 sm:px-4 py-2 sm:py-2.5 rounded-full text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase text-slate-100 whitespace-nowrap ${
                  activeNav === item.id ? 'nav-pill-active' : ''
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right: Instagram, LinkedIn & Date Waitlist CTA */}
          <div className="pointer-events-auto hidden 2xl:flex items-center gap-2.5">
            <a
              href={ASSETS.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Hacked 5.0 Instagram"
              className="p-2.5 rounded-full bg-[#030407]/85 border border-white/15 text-slate-300 hover:text-[#FF4D8D] hover:border-[#FF4D8D]/60 transition-all backdrop-blur-xl"
            >
              <Icons.Instagram className="w-4 h-4" />
            </a>
            <a
              href={ASSETS.socials.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Hacked 5.0 LinkedIn"
              className="p-2.5 rounded-full bg-[#030407]/85 border border-white/15 text-slate-300 hover:text-[#5CE1E6] hover:border-[#5CE1E6]/60 transition-all backdrop-blur-xl"
            >
              <Icons.Linkedin className="w-4 h-4" />
            </a>
            <button
              onClick={() => setIsNotifyOpen(true)}
              className="px-4 py-2.5 rounded-full bg-white text-[#030407] font-bold text-xs tracking-wider uppercase hover:bg-[#5CE1E6] transition-colors shadow-[0_0_20px_rgba(92,225,230,0.4)]"
            >
              Notify Dates
            </button>
          </div>
        </div>
      </header>

      {/* Give the teaser its own row so navigation and copy cannot cover its frame. */}
      <section id="home" className="event-hero">
        <div className="hero-media">
          <video
            className="hero-video"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            aria-label="HACKED 5.0 Into the Unknown teaser"
          >
            <source src={ASSETS.teaserVideo} type="video/mp4" />
          </video>
        </div>

        <div className="hero-content">
          <p className="hero-presenter font-mono-code">SATA PRESENTS</p>
          <HackedLogoMark className="hero-logo" />
          <h1 className="hero-title">HACKED 5.0</h1>
          <div className="hero-theme">
            <span className="font-mono-code">THE THEME</span>
            <p>INTO THE UNKNOWN</p>
          </div>
          <p className="hero-description">A 24-hour open-innovation hackathon at BML Munjal University.</p>
          <p className="hero-status font-mono-code">DATES TO BE ANNOUNCED</p>
          <div className="hero-actions">
            <button onClick={() => setIsNotifyOpen(true)} className="hero-action hero-action-primary">
              Get Notified <Icons.ArrowRight className="w-4 h-4" />
            </button>
            <button onClick={() => scrollToSection('sponsors')} className="hero-action hero-action-secondary">
              Partner With Us
            </button>
          </div>
        </div>
      </section>

      {/* Keep the full event metrics, without extending the opening screen. */}
      <div className="event-metrics" aria-label="Event at a glance">
        {[
          ['24 HRS', 'Non-Stop Build'],
          ['350+', 'National Hackers'],
          ['100+', 'Colleges & Unis'],
          ['3,500+', '67th Milestone Footfall'],
        ].map(([value, label]) => (
          <div key={label}>
            <p className="event-metric-value">{value}</p>
            <p className="font-mono-code">{label}</p>
          </div>
        ))}
      </div>

      <section id="theme" className="py-20 sm:py-28 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto">
          <p className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#5CE1E6] mb-5">// THE THEME — OPEN INNOVATION</p>
          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-tight mb-10">Why “INTO THE UNKNOWN”?</h2>
          <div className="max-w-3xl space-y-6 text-base sm:text-lg leading-relaxed text-slate-300">
            <p>The greatest breakthroughs never happen inside a predefined checklist. Guided by the theme INTO THE UNKNOWN—which captures the thrill of stepping beyond familiar boundaries and building something nobody has seen yet—Hacked 5.0 embraces an open-innovation format. It empowers students to choose their own fields of innovation, identify pressing challenges, and craft impactful solutions that address both societal and technological needs.</p>
            <p>Whether you are engineering an AI pipeline, prototyping embedded hardware, or reimagining civic infrastructure, you set the problem statement—and you build the answer from scratch in 24 hours.</p>
          </div>
          <div className="mt-16 sm:mt-20 border-t border-white/20">
            {[
              { number: '01', title: 'Uncharted Freedom', subtitle: 'Open Innovation', text: 'No rigid track boxes or forced prompts. You decide which domain to disrupt—from AI, FinTech, and Web3 to Healthcare, Sustainability, and Hardware—and own your problem statement from day one.' },
              { number: '02', title: 'Real-World Impact', subtitle: 'Societal & Tech Needs', text: 'Great code solves real problems. Identify pressing societal and technological challenges and turn raw concepts into working, high-impact prototypes that matter beyond the demo stage.' },
              { number: '03', title: '24 Hours of Pure Creation', text: 'Step out of your comfort zone with a team of builders, designers, and engineers. Experiment fast, break assumptions, and ship something nobody has seen yet before the clock runs out.' },
            ].map((pillar) => (
              <article key={pillar.number} className="grid grid-cols-1 md:grid-cols-[80px_1fr_1fr] gap-5 md:gap-8 py-10 sm:py-12 border-b border-white/15">
                <span className="font-mono-code text-sm text-[#5CE1E6]">{pillar.number} //</span>
                <div>
                  <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight">{pillar.title}</h3>
                  {pillar.subtitle && <p className="text-sm text-slate-400 mt-3">{pillar.subtitle}</p>}
                </div>
                <p className="text-slate-300 text-sm sm:text-base leading-relaxed">{pillar.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <div className="prism-divider" />

      {/* =====================================================================
          SECTION 2.5: ART & VISUAL GALLERY (ORIGINKIT LIQUID GLASS CAROUSEL)
      ====================================================================== */}
      <section id="gallery" className="py-20 sm:py-28 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <span className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#5CE1E6] block mb-2">
              // DIMENSION 01.5 — VISUAL ARCHIVE
            </span>
            <h2 className="font-cinzel text-3xl sm:text-5xl font-bold tracking-[0.12em] text-white uppercase">
              Art &amp; Visual Gallery
            </h2>
          </div>
        </div>

        {/* Full-bleed Carousel Container (Side-only liquid refraction, clear center, image-only wheel scroll) */}
        <div
          ref={galleryContainerRef}
          onMouseMove={handleGalleryMouseMove}
          onMouseLeave={() => setIsCursorOnGallery(false)}
          className="w-full h-[380px] sm:h-[440px] relative border-y border-white/10 bg-[#030407]"
        >
          <LiquidGlassCarousel
            items={galleryItems}
            background="#030407"
            sizeMode="same"
            gap={12}
            cardWidth={400}
            cardHeight={GALLERY_CARD_HEIGHT}
            interaction={{
              drag: true,
              wheel: isCursorOnGallery,
              clickToFocus: true,
            }}
            lens={{
              shape: 'circle',
              width: galleryLensWidth,
              height: 3,
              rotation: 0,
              ringColor: '#00000000',
              dispersion: 14,
            }}
          />
        </div>
      </section>

      <div className="prism-divider" />

      {/* =====================================================================
          SECTION 3: SCHEDULE (24-HOUR RUN OF SHOW — DATES TBD)
      ====================================================================== */}
      <section id="schedule" className="py-20 sm:py-28 px-4 sm:px-8 relative overflow-hidden">
        {/* Floating Glass Keycap (Right) */}
        <div
          className="hidden lg:block absolute right-2 xl:right-8 top-12 xl:top-16 w-[230px] h-[230px] xl:w-[290px] xl:h-[290px] z-[5]"
          style={{
            animation: 'floatSlow 7s ease-in-out infinite',
            maskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
          }}
        >
          <BerylCap
            background="#030407"
            size={220}
            dispersion={50}
            speed={50}
            style={{ width: '100%', height: '100%' }}
          />
        </div>

        {/* Floating Clear Faceted Crystal (Bottom Left) */}
        <div
          className="hidden lg:block absolute left-2 xl:left-8 bottom-8 xl:bottom-12 w-[230px] h-[250px] xl:w-[280px] xl:h-[310px] z-[5]"
          style={{
            animation: 'floatSlowAlt 8.5s ease-in-out infinite',
            maskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
          }}
        >
          <SingleClearFaceted
            background="#030407"
            scale={61}
            facets={6}
            dispersion={79}
            light={92}
            speed={50}
            style={{ minWidth: 0, minHeight: 0, width: '100%', height: '100%' }}
          />
        </div>

        {/* Floating Six Chunky Cubes (Upper Left) */}
        <div
          className="hidden lg:block absolute left-4 xl:left-12 top-20 xl:top-24 w-[210px] h-[210px] xl:w-[250px] xl:h-[250px] z-[5]"
          style={{
            animation: 'floatSlow 7.8s ease-in-out 1.2s infinite',
            maskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
          }}
        >
          <SixChunkyCubes
            background="#030407"
            scale={78}
            spread={55}
            speed={50}
            iridescence={100}
            style={{ minWidth: 0, minHeight: 0, width: '100%', height: '100%' }}
          />
        </div>

        {/* Floating Prism Glass Dodecahedron (Mid Right) */}
        <div
          className="hidden lg:block absolute right-4 xl:right-14 top-[42%] w-[195px] h-[195px] xl:w-[235px] xl:h-[235px] z-[5]"
          style={{
            animation: 'floatSlowAlt 6.8s ease-in-out 0.6s infinite',
          }}
        >
          <PeridotCore
            background="transparent"
            scale={115}
            speed={5}
            style={{ width: '100%', height: '100%', aspectRatio: 'auto' }}
          />
        </div>

        {/* Floating Transparent Glass Cube (Bottom Right) */}
        <div
          className="hidden lg:block absolute right-3 xl:right-10 bottom-6 xl:bottom-10 w-[205px] h-[205px] xl:w-[245px] xl:h-[245px] z-[5]"
          style={{
            animation: 'floatSlowAlt 7.4s ease-in-out 1.5s infinite',
            maskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
          }}
        >
          <TransparentGlassCube
            background="#030407"
            style={{ minWidth: 0, minHeight: 0, width: '100%', height: '100%' }}
          />
        </div>

        {/* Floating Morphing Glass Torus (Mid Left) */}
        <div
          className="hidden lg:block absolute left-3 xl:left-10 top-[44%] w-[220px] h-[200px] xl:w-[270px] xl:h-[240px] z-[5]"
          style={{
            animation: 'floatSlow 9.2s ease-in-out 2s infinite',
            maskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
          }}
        >
          <MorphingGlassTorus
            background="#030407"
            speed={70}
            scale={80}
            morph={41}
            iridescence={70}
            reflection={20}
            style={{ minWidth: 0, minHeight: 0, width: '100%', height: '100%' }}
          />
        </div>

        <div className="max-w-5xl mx-auto relative z-10">
          <div className="text-center mb-14">
            <span className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#5CE1E6] block mb-2">
              // DIMENSION 02 — CHRONOLOGY
            </span>
            <h2 className="font-cinzel text-3xl sm:text-5xl font-bold tracking-[0.14em] text-white uppercase mb-4">
              24-Hour Run of Show
            </h2>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 font-mono-code text-xs">
              <Icons.Clock className="w-3.5 h-3.5" />
              <span>OFFICIAL DATES: YET TO BE DECIDED • TENTATIVE 24-HOUR FLOW</span>
            </div>
          </div>

          {/* Interactive Day Filter */}
          <div className="flex flex-wrap justify-center gap-3 mb-10">
            {[
              { id: 'all', label: 'Full 24H Timeline' },
              { id: 'day1', label: 'Day 01 (Launch)' },
              { id: 'day2', label: 'Day 02 (Finale)' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setScheduleFilter(tab.id)}
                className={`px-5 py-2 rounded-full text-xs tracking-wider uppercase transition-all ${
                  scheduleFilter === tab.id
                    ? 'bg-white text-[#030407] font-bold'
                    : 'chromatic-card text-slate-300 font-semibold hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Timeline Cards */}
          <div className="space-y-4">
            {filteredSchedule.map((item, idx) => (
              <div
                key={idx}
                className="chromatic-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start sm:items-center gap-4">
                  <div
                    className={`px-3.5 py-2 rounded-xl border font-mono-code text-xs font-bold shrink-0 ${item.badgeColor}`}
                  >
                    {item.time}
                  </div>
                  <div>
                    <h4 className="font-cinzel text-base sm:text-lg font-bold text-white uppercase tracking-wide">
                      {item.title}
                    </h4>
                    <p className="text-slate-400 text-xs sm:text-sm mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </div>
                <span
                  className={`font-mono-code text-[11px] uppercase tracking-widest shrink-0 ${item.tagColor}`}
                >
                  {item.tag}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="prism-divider" />

      {/* =====================================================================
          SECTION 4: PRIZES & REWARDS
      ====================================================================== */}
      <section id="prizes" className="py-20 sm:py-28 px-4 sm:px-8 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#FFB347] block mb-2">
              // DIMENSION 03 — PRIZES
            </span>
            <h2 className="font-cinzel text-3xl sm:text-5xl font-bold tracking-[0.14em] text-white uppercase mb-4">
              Prizes
            </h2>
            <p className="max-w-2xl mx-auto text-slate-400 text-sm sm:text-base">
              First, second and third place prize details are TBD. Confirmed details will be announced here.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {['First Place', 'Second Place', 'Third Place'].map((place, index) => (
              <article key={place} className="min-w-0 rounded-2xl border border-white/15 bg-[#0A0D14] p-8">
                <p className="font-mono-code text-sm text-slate-400 mb-6">0{index + 1} //</p>
                <h3 className="text-xl font-semibold mb-5">{place}</h3>
                <p className="font-mono-code text-3xl text-[#5CE1E6] mb-3">TBD</p>
                <p className="text-sm text-slate-400">Prize details to be confirmed.</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <div className="prism-divider" />

      {/* =====================================================================
          SECTION 5: SPONSORS & PARTNERSHIP MATRIX
      ====================================================================== */}
      <section id="sponsors" className="py-20 sm:py-28 relative overflow-hidden">
        {/* Partner Video Background Overlay */}
        <video
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover opacity-45 mix-blend-screen pointer-events-none z-0"
        >
          <source src={ASSETS.tiersVideo} type="video/mp4" />
        </video>

        {/* Radial & Edge Vignette for Text & Card Legibility */}
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, rgba(3,4,7,0.28) 0%, rgba(3,4,7,0.86) 80%, #030407 100%)',
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
            <div>
              <span className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#FF4D8D] block mb-2">
                // DIMENSION 04 — ALLIANCES
              </span>
              <h2 className="font-cinzel text-3xl sm:text-5xl font-bold tracking-[0.12em] text-white uppercase">
                Current Sponsors & Partners
              </h2>
            </div>
            <a
              href={`mailto:${ASSETS.socials.email}?subject=Hacked%205.0%20Sponsorship%20Inquiry`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#030407] font-bold text-xs tracking-wider uppercase hover:bg-[#5CE1E6] transition-colors self-start md:self-auto"
            >
              <span>Become a Sponsor</span>
              <Icons.Mail className="w-4 h-4" />
            </a>
          </div>

          <article className="grid grid-cols-1 md:grid-cols-[1fr_1.5fr] gap-8 sm:gap-12 border-y border-white/20 py-10 sm:py-14 mb-16">
            <div className="min-w-0">
              <a href="https://www.zetheta.com/" target="_blank" rel="noopener noreferrer" className="partner-logo" aria-label="Zetheta Algorithms official website">
                <img src="/partners/zetheta.png" alt="ZeTheta — Add experience to knowledge" width="300" height="78" loading="lazy" />
              </a>
              <p className="font-mono-code text-xs uppercase tracking-[0.2em] text-[#5CE1E6] mb-4">Knowledge Partner</p>
              <h3 className="text-3xl sm:text-4xl font-semibold tracking-tight">Zetheta Algorithms</h3>
            </div>
            <div>
              <p className="text-slate-300 leading-relaxed mb-6">Zetheta Algorithms is a fintech company working on financial-market simulations, project-based learning and AI-based project assessment. Its platforms offer practical project experiences connecting academic learning with financial-market and technology applications.</p>
              <div className="flex flex-wrap gap-x-8 gap-y-4 text-sm">
                <a href="https://zetheta.ai/" target="_blank" rel="noopener noreferrer" className="text-[#5CE1E6] underline underline-offset-4">Visit zetheta.ai ↗</a>
                <a href="https://www.zetheta.com/" target="_blank" rel="noopener noreferrer" className="text-[#5CE1E6] underline underline-offset-4">Visit zetheta.com ↗</a>
              </div>
            </div>
          </article>
        </div>

        {/* Full-Bleed Previous Sponsors Dual-Row Automatic Marquee Slider */}
        <div className="relative z-10 w-full py-14 sm:py-16 border-y border-white/10 bg-[#030407]/60 backdrop-blur-sm overflow-hidden">
          <div className="text-center mb-10 px-4">
            <h3 className="font-mono-code text-xs sm:text-sm tracking-[0.25em] uppercase text-slate-400">
              PREVIOUS SPONSORS — PAST EDITIONS
            </h3>
          </div>

          <div
            className="space-y-6 w-full overflow-hidden"
            style={{
              maskImage: 'linear-gradient(90deg, transparent, black 6%, black 94%, transparent)',
              WebkitMaskImage: 'linear-gradient(90deg, transparent, black 6%, black 94%, transparent)',
            }}
          >
            {/* Row 1: Moves Left -> Right */}
            <div className="overflow-hidden w-full">
              <div className="animate-marquee-ltr">
                {[...previousSponsorsRow1, ...previousSponsorsRow1, ...previousSponsorsRow1, ...previousSponsorsRow1].map(
                  (brand, idx) => (
                    <BrandLogoCard key={`r1-${brand.slug}-${idx}`} name={brand.name} slug={brand.slug} />
                  )
                )}
              </div>
            </div>

            {/* Row 2: Moves Right -> Left */}
            <div className="overflow-hidden w-full">
              <div className="animate-marquee-rtl">
                {[...previousSponsorsRow2, ...previousSponsorsRow2, ...previousSponsorsRow2, ...previousSponsorsRow2].map(
                  (brand, idx) => (
                    <BrandLogoCard key={`r2-${brand.slug}-${idx}`} name={brand.name} slug={brand.slug} />
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="prism-divider" />

      {/* =====================================================================
          SECTION 6: CORE ORGANIZING TEAM
      ====================================================================== */}
      <section id="teams" className="py-20 sm:py-28 px-4 sm:px-8 relative">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#5CE1E6] block mb-2">
              // DIMENSION 05 — COMMAND CREW
            </span>
            <h2 className="font-cinzel text-3xl sm:text-5xl font-bold tracking-[0.14em] text-white uppercase mb-4">
              Core Organizing Team
            </h2>
            <p className="max-w-xl mx-auto text-slate-400 text-sm sm:text-base">
              Reach out directly to the student leadership orchestrating Hacked 5.0 at BML Munjal University.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {coreTeam.map((member, index) => (
                <article key={member.name} className="team-card">
                  <div className="team-glass" aria-hidden="true">
                    <LiquidGlassCluster
                      background="#030407"
                      shape="Torus"
                      size={95}
                      depth={48}
                      speed={65}
                      direction={index % 2 === 0 ? 'Clockwise' : 'Counterclockwise'}
                      backdrop={{ type: 'Image', image: DUMMY_BACKDROP }}
                      glass={{ tint: ['#5CE1E6', '#FF4D8D', '#FFB347'][index], chromatic: 85, frost: 35 }}
                      orient={{ angleX: 35 + index * 20, angleY: index * 30, angleZ: 0, offsetX: 0, offsetY: 0 }}
                      style={{ minWidth: 0, minHeight: 0, width: '100%', height: '100%', touchAction: 'pan-y' }}
                    />
                  </div>
                  <div className="team-card-content">
                    <TeamAvatar
                      src={member.photo}
                      initials={member.initials}
                      gradientClass={member.gradient}
                      textClass={member.badge.split(' ').pop()}
                      alt={member.name}
                    />
                    <span
                      className={`max-w-full px-3 py-1 rounded-full border font-mono-code text-[11px] uppercase tracking-widest mb-2 ${member.badge}`}
                    >
                      {member.role}
                    </span>
                    <h3 className="font-cinzel text-xl font-bold text-white uppercase tracking-wide">
                      {member.name}
                    </h3>
                    <p className="font-mono-code text-xs text-slate-400 mt-1 mb-5">
                      BML Munjal University
                    </p>

                    <div className="w-full space-y-2 pt-4 border-t border-white/10 text-xs font-mono-code">
                      <a
                        href={member.phoneHref}
                        className={`flex items-center justify-center gap-1.5 text-slate-300 transition-colors ${member.hoverText}`}
                      >
                        <Icons.Phone className="w-3.5 h-3.5" />
                        <span>{member.phone}</span>
                      </a>
                      <a
                        href={`mailto:${member.email}`}
                        className="team-email block text-slate-300 hover:text-white transition-colors"
                      >
                        {member.email}
                      </a>
                    </div>
                  </div>
                </article>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          FOOTER & CONTACT US WITH ORIGINKIT COROLLA GLEAM BACKDROP
      ====================================================================== */}
      <footer className="relative overflow-hidden border-t border-white/10 bg-[#030407] min-h-[220px] sm:min-h-[260px] flex items-center py-8 sm:py-10 px-4 sm:px-8">
        {/* Interactive Iridescent Glass Ring Backdrop (Half-Circle Arch from Bottom Edge) */}
        <div className="absolute inset-0 z-0">
          <CorollaGleam
            background="#030407"
            warm="#FF4D8D"
            cool="#5CE1E6"
            scale={205}
            hover={100}
            breathe={60}
            speed={50}
            spin={10}
            placement={{ x: 0, y: 50, angle: 0, tilt: 0 }}
            style={{ width: '100%', height: '100%', aspectRatio: 'auto' }}
          />
        </div>

        {/* Soft Edge Vignette so Contact Text & Buttons Stay Crisp */}
        <div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(3,4,7,0.88) 0%, rgba(3,4,7,0.42) 45%, rgba(3,4,7,0.82) 100%)',
          }}
        />

        {/* Foreground Contact Us & Social Links (pointer-events-none lets hover reach CorollaGleam) */}
        <div className="relative z-10 max-w-7xl mx-auto w-full pointer-events-none flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="chromatic-card pointer-events-auto rounded-3xl p-5 sm:p-6 flex flex-col items-center md:items-start text-center md:text-left max-w-xl">
            <span className="font-mono-code text-[11px] tracking-[0.25em] uppercase text-[#5CE1E6] mb-1.5">
              // CONTACT US &amp; TRANSMISSION
            </span>
            <span className="font-cinzel text-lg sm:text-xl font-bold tracking-[0.2em] text-white uppercase chromatic-text">
              HACKED 5.0 — INTO THE UNKNOWN
            </span>
            <span className="text-xs sm:text-sm text-slate-300 mt-1.5">
              BML Munjal University (A Hero Group Initiative) • NH-48, Kapriwas, Gurugram, Haryana
            </span>
            <a
              href={`mailto:${ASSETS.socials.email}`}
              className="inline-flex items-center gap-2 font-mono-code text-xs sm:text-sm text-[#5CE1E6] hover:underline mt-2.5"
            >
              <Icons.Mail className="w-4 h-4" />
              <span>{ASSETS.socials.email}</span>
            </a>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
            <a
              href={ASSETS.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 px-5 py-2.5 rounded-full chromatic-card text-xs font-bold tracking-wider uppercase text-white hover:text-[#FF4D8D] transition-all"
            >
              <Icons.Instagram className="w-4 h-4 text-[#FF4D8D]" />
              <span>Instagram</span>
            </a>
            <a
              href={ASSETS.socials.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 px-5 py-2.5 rounded-full chromatic-card text-xs font-bold tracking-wider uppercase text-white hover:text-[#5CE1E6] transition-all"
            >
              <Icons.Linkedin className="w-4 h-4 text-[#5CE1E6]" />
              <span>LinkedIn</span>
            </a>
          </div>
        </div>
      </footer>

      {/* =====================================================================
          CUSTOM MODAL: DATE ANNOUNCEMENT WAITLIST
      ====================================================================== */}
      {isNotifyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030407]/85 backdrop-blur-xl">
          <div className="chromatic-card rounded-3xl max-w-md w-full p-7 sm:p-8 relative">
            <button
              onClick={() => setIsNotifyOpen(false)}
              aria-label="Close modal"
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/10 text-slate-300 hover:text-white flex items-center justify-center"
            >
              <Icons.Close className="w-4 h-4" />
            </button>
            <span className="font-mono-code text-[11px] tracking-widest uppercase text-[#5CE1E6]">
              HACKED 5.0 TELEMETRY
            </span>
            <h3 className="font-cinzel text-2xl font-bold text-white uppercase mt-1 mb-2">
              Enter the Unknown First
            </h3>
            <p className="text-slate-400 text-xs sm:text-sm mb-6">
              Official hackathon dates and Devfolio/Unstop registration links will drop soon. Leave your details to receive instant priority access.
            </p>

            {!notifySubmitted ? (
              <form onSubmit={handleNotifySubmit} className="space-y-4">
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Your Full Name"
                  className="w-full px-4 py-3 rounded-xl bg-[#030407] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#5CE1E6]"
                />
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="you@college.edu.in"
                  className="w-full px-4 py-3 rounded-xl bg-[#030407] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#5CE1E6]"
                />
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-full bg-white text-[#030407] font-bold text-xs tracking-[0.15em] uppercase hover:bg-[#5CE1E6] transition-colors"
                >
                  Lock Priority Notification
                </button>
              </form>
            ) : (
              <div className="text-center py-4">
                <div className="text-[#5CE1E6] font-mono-code text-sm font-bold mb-1">
                  ✓ SIGNAL LOCKED
                </div>
                <p className="text-slate-300 text-xs">
                  You will be the first to know when Hacked 5.0 dates are announced!
                </p>
              </div>
            )}
          </div>
        </div>
      )}
      {/* =====================================================================
          AMY — INTERACTIVE CLAY ROBOT CHATBOT (BOTTOM RIGHT)
      ====================================================================== */}
      <AmyChatbot
        onScrollToSection={scrollToSection}
        onOpenNotify={() => setIsNotifyOpen(true)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <HackedAppContent />
    </ErrorBoundary>
  );
}