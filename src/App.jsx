import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import LiquidGlassCarousel from './components/originkit/ui/liquid-glass-carousel-custom-style';
import CorollaGleam from './components/originkit/ui/corolla-gleam';
import BerylCap from './components/originkit/ui/single-glass-keyboard';
import SingleClearFaceted from './components/originkit/ui/single-clear-faceted';
import SixChunkyCubes from './components/originkit/ui/six-chunky-cubes';
import PeridotCore from './components/originkit/ui/prism-glass-dodecahedron';
import MorphingGlassTorus from './components/originkit/ui/morphing-glass-torus';
import TransparentGlassCube from './components/originkit/ui/transparent-glass-cube';
import AmyChatbot from './components/AmyChatbot';
import { TeamGlassProvider, TeamGlassMirror } from './components/TeamGlassPool';
import TeamMemberLightbox from './components/TeamMemberLightbox';
import PreListingModal from './components/PreListingModal';
import AdminPortalModal from './components/AdminPortalModal';
import AdminPortalPage from './components/AdminPortalPage';
import {
  loadSponsors,
  SPONSORS_STORAGE_KEY,
  SPONSORS_UPDATED_EVENT,
} from './lib/sponsorsStore';
import {
  computeInitials,
  loadTeam,
  TEAM_STORAGE_KEY,
  TEAM_UPDATED_EVENT,
} from './lib/teamStore';
import {
  CONTACTS_STORAGE_KEY,
  CONTACTS_UPDATED_EVENT,
  loadContacts,
} from './lib/contactsStore';
import { fetchRemoteContent } from './lib/contentApi';
import ProfileDropdown from './components/kokonutui/profile-dropdown';
import {
  Home as HomeIcon,
  Sparkles,
  Image as ImageIcon,
  Clock as ClockIcon,
  Trophy,
  Handshake,
  Users,
  Mail as MailIcon,
} from 'lucide-react';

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
    linkedin: 'https://www.linkedin.com/company/hacked-67thmilestone/posts/?viewAsMember=true',
    email: 'hacked@bmu.edu.in',
  },
};

const BASE_URL = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');

const GALLERY_ITEMS = ASSETS.galleryBases.map((base) => ({
  image: `${BASE_URL}${base.replace(/^\//, '')}.jpg`,
  offsetY: 0,
}));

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
    <div className={`w-14 h-14 sm:w-24 sm:h-24 rounded-full p-0.5 sm:p-1 bg-gradient-to-tr ${gradientClass} mb-2.5 sm:mb-5`}>
      <div className="w-full h-full rounded-full bg-[#0A0D14] flex items-center justify-center overflow-hidden">
        {!failed ? (
          <img
            src={src}
            alt={alt}
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className={`font-cinzel text-lg sm:text-2xl font-bold ${textClass}`}>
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

const NavbarLogo = ({ slug, alt, fallbackTitle, fallbackSub, className = 'h-7 sm:h-9' }) => {
  const [extIdx, setExtIdx] = useState(0);
  const hasLogo = extIdx < BRAND_LOGO_EXTS.length;

  if (hasLogo) {
    return (
      <img
        src={`/navbar-logos/${slug}.${BRAND_LOGO_EXTS[extIdx]}`}
        alt={alt}
        onError={() => setExtIdx((i) => i + 1)}
        className={`${className} w-auto object-contain select-none`}
      />
    );
  }

  return (
    <div className="flex flex-col leading-tight select-none">
      <span className="font-cinzel text-[11px] sm:text-xs font-bold tracking-[0.14em] text-white uppercase whitespace-nowrap">
        {fallbackTitle}
      </span>
      {fallbackSub && (
        <span className="font-mono-code text-[8px] sm:text-[9px] tracking-[0.18em] text-slate-400 uppercase whitespace-nowrap">
          {fallbackSub}
        </span>
      )}
    </div>
  );
};

const THEME_GIF_EXTS = ['gif', 'webp', 'png', 'jpg'];

const ThemeGifSlot = ({ slug, alt, label, accent = '#5CE1E6', className = '' }) => {
  const [useVideo, setUseVideo] = useState(true);
  const [extIdx, setExtIdx] = useState(0);
  const hasImage = extIdx < THEME_GIF_EXTS.length;

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden border border-white/15 bg-[#080B14]/80 group ${
        useVideo || hasImage ? '' : 'min-h-[240px]'
      } ${className}`}
    >
      {useVideo ? (
        <ViewportVideo
          src={`/theme-gifs/${slug}.mp4`}
          aria-label={alt}
          onError={() => setUseVideo(false)}
          className="w-full h-auto block [transform:translateZ(0)]"
        />
      ) : hasImage ? (
        <img
          src={`/theme-gifs/${slug}.${THEME_GIF_EXTS[extIdx]}`}
          alt={alt}
          loading="lazy"
          onError={() => setExtIdx((i) => i + 1)}
          className="w-full h-auto block"
        />
      ) : (
        <div className="w-full min-h-[240px] flex flex-col items-center justify-center p-5 text-center relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-20"
            style={{
              background: `radial-gradient(circle at 30% 30%, ${accent}, transparent 65%), radial-gradient(circle at 75% 75%, #FF4D8D, transparent 65%)`,
            }}
          />
          <span
            className="relative z-10 px-3 py-1 rounded-full border font-mono-code text-[10px] tracking-[0.2em] uppercase mb-2"
            style={{ borderColor: `${accent}55`, color: accent, background: `${accent}14` }}
          >
            GIF SLOT • {label}
          </span>
          <span className="relative z-10 font-mono-code text-[11px] text-slate-400">
            public/theme-gifs/{slug}.gif
          </span>
        </div>
      )}
    </div>
  );
};

/**
 * Silent boundary for decorative WebGL shaders so older WebViews (e.g. Instagram
 * in-app browser) never crash the main page if a GPU/WebGL2 shader fails.
 */
class SafeWebGL extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return this.props.fallback ?? null;
    return this.props.children;
  }
}

/**
 * Mounts heavy WebGL shaders only while near the viewport so Chrome/Edge never
 * hits the active WebGL context limit or wastes GPU frames off-screen.
 */
const ViewportMount = ({ children, rootMargin = '220px 0px', className = 'w-full h-full' }) => {
  const ref = useRef(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[entries.length - 1]?.isIntersecting ?? false;
        setMounted(visible);
      },
      { rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);

  return (
    <div ref={ref} className={className}>
      {mounted ? <SafeWebGL>{children}</SafeWebGL> : null}
    </div>
  );
};

/**
 * Plays background video only while near/in the viewport and pauses it when
 * scrolled away so multiple videos never compete for hardware decode.
 */
const ViewportVideo = ({ src, className, preload = 'metadata', ...rest }) => {
  const videoRef = useRef(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[entries.length - 1]?.isIntersecting ?? false;
        if (visible) {
          const p = v.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } else {
          v.pause();
        }
      },
      { rootMargin: '200px 0px' }
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={videoRef}
      autoPlay
      loop
      muted
      playsInline
      webkit-playsinline="true"
      x5-playsinline="true"
      preload={preload}
      className={className}
      {...rest}
    >
      <source src={src} type="video/mp4" />
    </video>
  );
};

function HackedAppContent() {
  const [activeNav, setActiveNav] = useState('home');
  const [scheduleFilter, setScheduleFilter] = useState('all');
  const [isNotifyOpen, setIsNotifyOpen] = useState(false);
  const [isCursorOnGallery, setIsCursorOnGallery] = useState(false);
  const [galleryLensWidth, setGalleryLensWidth] = useState(1.65);
  const [galleryCardSize, setGalleryCardSize] = useState({ width: 400, height: 300 });
  const [isMobileGallery, setIsMobileGallery] = useState(false);
  const [isLogoDocked, setIsLogoDocked] = useState(false);
  const [isFooterSocialsVisible, setIsFooterSocialsVisible] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [currentSponsors, setCurrentSponsors] = useState(() => loadSponsors());
  const [coreTeam, setCoreTeam] = useState(() => loadTeam());
  const [teamCategoryFilter, setTeamCategoryFilter] = useState('Event Leads');
  const [selectedTeamIndex, setSelectedTeamIndex] = useState(null);
  const [contactData, setContactData] = useState(() => loadContacts());

  useEffect(() => {
    const syncSponsors = () => setCurrentSponsors(loadSponsors());
    const syncTeam = () => setCoreTeam(loadTeam());
    const syncContacts = () => setContactData(loadContacts());
    const onStorage = (e) => {
      if (e.key === SPONSORS_STORAGE_KEY) syncSponsors();
      if (e.key === TEAM_STORAGE_KEY) syncTeam();
      if (e.key === CONTACTS_STORAGE_KEY) syncContacts();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(SPONSORS_UPDATED_EVENT, syncSponsors);
    window.addEventListener(TEAM_UPDATED_EVENT, syncTeam);
    window.addEventListener(CONTACTS_UPDATED_EVENT, syncContacts);

    // Hydrate latest Sponsors, Core Team & Contacts from Neon DB (via Render API)
    fetchRemoteContent().then((remote) => {
      if (!remote) return;
      if (Array.isArray(remote.sponsors)) setCurrentSponsors(remote.sponsors);
      if (Array.isArray(remote.team)) setCoreTeam(remote.team);
      if (remote.contactsData) setContactData(remote.contactsData);
    });

    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(SPONSORS_UPDATED_EVENT, syncSponsors);
      window.removeEventListener(TEAM_UPDATED_EVENT, syncTeam);
      window.removeEventListener(CONTACTS_UPDATED_EVENT, syncContacts);
    };
  }, []);
  const [openScheduleRows, setOpenScheduleRows] = useState({});
  const toggleScheduleRow = (rowKey) =>
    setOpenScheduleRows((prev) => ({ ...prev, [rowKey]: !prev[rowKey] }));
  const galleryContainerRef = useRef(null);
  const heroLogoRef = useRef(null);
  const footerSocialsRef = useRef(null);

  // Unified, rAF-throttled passive scroll handler for Logo Dock, Footer Socials & Scroll Spy
  useEffect(() => {
    const sections = ['home', 'theme', 'gallery', 'schedule', 'prizes', 'sponsors', 'teams', 'contact'];
    let rafId = 0;

    const runScrollChecks = () => {
      rafId = 0;

      const heroEl = heroLogoRef.current;
      if (heroEl) {
        setIsLogoDocked(heroEl.getBoundingClientRect().bottom <= 120);
      }

      const footerEl = footerSocialsRef.current;
      if (footerEl) {
        setIsFooterSocialsVisible(footerEl.getBoundingClientRect().top <= window.innerHeight - 40);
      }

      const offset = window.innerWidth >= 1280 ? 110 : 170;
      const scrollPos = window.scrollY + offset;
      let current = 'home';
      for (let i = 0; i < sections.length; i++) {
        const el = document.getElementById(sections[i]);
        if (el && scrollPos >= el.offsetTop) {
          current = sections[i];
        }
      }
      setActiveNav(current);
    };

    const onScrollOrResize = () => {
      if (!rafId) rafId = requestAnimationFrame(runScrollChecks);
    };

    runScrollChecks();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, []);

  // Scroll-reveal animation observer for [data-reveal] elements (with WebView failsafe)
  useEffect(() => {
    const nodes = document.querySelectorAll('[data-reveal]');
    if (!nodes.length) return;
    if (typeof IntersectionObserver === 'undefined') {
      nodes.forEach((n) => n.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.02, rootMargin: '0px 0px 80px 0px' }
    );
    nodes.forEach((n) => io.observe(n));

    // Failsafe for Instagram/social in-app WebViews where IntersectionObserver
    // can miss initial viewport checks during sheet-open transitions
    const failsafe = window.setTimeout(() => {
      nodes.forEach((n) => n.classList.add('is-visible'));
    }, 1200);

    return () => {
      window.clearTimeout(failsafe);
      io.disconnect();
    };
  }, []);

  // Preload optimized gallery images on idle so the carousel appears instantly on scroll (supports .jpg and .JPG)
  useEffect(() => {
    const preload = () => {
      GALLERY_ITEMS.forEach(({ image }) => {
        const img = new Image();
        img.decoding = 'async';
        img.onerror = () => {
          if (img.src.endsWith('.jpg')) {
            img.onerror = null;
            img.src = image.replace(/\.jpg$/, '.JPG');
          }
        };
        img.src = image;
      });
    };
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const id = window.requestIdleCallback(preload, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(preload, 400);
    return () => clearTimeout(t);
  }, []);

  // Dynamically match the lens width & card dimensions to viewport size (mobile, tablet, desktop)
  useEffect(() => {
    const el = galleryContainerRef.current;
    if (!el) return;

    const updateGalleryLayout = () => {
      const w = el.clientWidth || window.innerWidth;
      const h = Math.max(1, el.clientHeight || 380);
      const aspect = w / h;
      setGalleryLensWidth(Math.min(3, Math.max(0.65, aspect * 0.53)));
      if (w < 640) {
        setIsMobileGallery(true);
        setGalleryCardSize({ width: Math.min(285, Math.round(w * 0.8)), height: 220 });
      } else if (w < 1024) {
        setIsMobileGallery(false);
        setGalleryCardSize({ width: 340, height: 260 });
      } else {
        setIsMobileGallery(false);
        setGalleryCardSize({ width: 400, height: 300 });
      }
    };

    updateGalleryLayout();
    const ro = new ResizeObserver(updateGalleryLayout);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Only capture wheel scrolling when the pointer is directly over the image band
  const handleGalleryMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = e.clientY - rect.top;
    const isOverImages = Math.abs(relY - rect.height / 2) <= galleryCardSize.height / 2;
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

  const scrollToSection = (id) => {
    setActiveNav(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scheduleItems = [
    // DAY 01 (LAUNCH)
    {
      day: 'day1',
      time: 'PRE-HACK (-3H)',
      accent: 'text-[#5CE1E6]',
      title: 'Check-In',
      desc: 'Team verification, onboarding, hacker kits distribution, and workspace setup at BMU Campus.',
    },
    {
      day: 'day1',
      time: 'PRE-HACK (-1H)',
      accent: 'text-[#FF4D8D]',
      title: 'Inaugural Session',
      desc: 'Opening keynote, sponsor reveals, rules briefing, and official kick-off into the unknown.',
    },
    {
      day: 'day1',
      time: 'HOUR 00 – 01.5',
      accent: 'text-[#5CE1E6]',
      title: 'Hacking Starts',
      desc: 'Official 24-hour countdown begins — ideation, architecture planning, and initial build.',
    },
    {
      day: 'day1',
      time: 'HOUR 01.5 – 02',
      accent: 'text-[#FFB347]',
      title: 'Lunch Break',
      desc: 'Refuel and connect with fellow builders across campuses.',
    },
    {
      day: 'day1',
      time: 'HOUR 02 – 05',
      accent: 'text-[#5CE1E6]',
      title: 'Hacking Continues',
      desc: 'Afternoon build sprint focused on core features, APIs, and hardware prototyping.',
    },
    {
      day: 'day1',
      time: 'HOUR 05 – 07',
      accent: 'text-[#FF4D8D]',
      title: 'Mentoring Session',
      desc: '1-on-1 architecture reviews and technical guidance from industry mentors & founders.',
    },
    {
      day: 'day1',
      time: 'HOUR 07 – 10',
      accent: 'text-purple-300',
      title: 'Dinner Break & Star Night',
      desc: 'Evening dinner followed by the live pro-night energy of 67th Milestone × Hero’s Challenge.',
    },
    {
      day: 'day1',
      time: 'HOUR 10 – 12',
      accent: 'text-[#5CE1E6]',
      title: 'Late-Night Hacking',
      desc: 'Pushing past the midpoint with deep engineering and feature integration.',
    },
    // DAY 02 (FINALE)
    {
      day: 'day2',
      time: 'HOUR 12 – 14.5',
      accent: 'text-[#FFB347]',
      title: 'Overnight Hacking & Midnight Snacks',
      desc: 'Overnight coding push fueled by midnight snacks, coffee, and energy boosters.',
    },
    {
      day: 'day2',
      time: 'HOUR 14.5 – 20',
      accent: 'text-[#FF4D8D]',
      title: 'Final Hacking Sprint',
      desc: 'Final build stretch — feature freeze, debugging, and live deployment polish.',
    },
    {
      day: 'day2',
      time: 'HOUR 20 – 21',
      accent: 'text-[#FFB347]',
      title: 'Morning Snacks',
      desc: 'Morning refreshments and recharge ahead of final presentation prep.',
    },
    {
      day: 'day2',
      time: 'HOUR 21 – 23',
      accent: 'text-[#5CE1E6]',
      title: 'Idea PPT Preparation',
      desc: 'Finalize pitch deck, repository submission, and live prototype demo rehearsal.',
    },
    {
      day: 'day2',
      time: 'HOUR 23 – 24.5',
      accent: 'text-[#FF4D8D]',
      title: 'Judging Phase 1',
      desc: 'Prototype-first technical evaluation and top finalist shortlisting.',
    },
    {
      day: 'day2',
      time: 'HOUR 24.5 – 25',
      accent: 'text-[#FFB347]',
      title: 'High Tea',
      desc: 'Short refreshment break ahead of the grand finale pitches.',
    },
    {
      day: 'day2',
      time: 'HOUR 25 – 26',
      accent: 'text-emerald-400',
      title: 'Judging Phase 2',
      desc: 'Live finalist demos and Q&A before the grand industry jury panel.',
    },
    {
      day: 'day2',
      time: 'HOUR 26 – 28',
      accent: 'text-emerald-400',
      title: 'Lunch Break & Closing Ceremony',
      desc: 'Post-demo lunch, winner announcements, prize & bounty distribution, and celebration.',
    },
    {
      day: 'day2',
      time: 'HOUR 29.5',
      accent: 'text-slate-300',
      title: 'Checkout & Departure',
      desc: 'Campus checkout, wrap-up photos, and safe departure.',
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

  return (
    <div className="min-h-screen bg-[#030407] text-slate-50 font-sans antialiased selection:bg-[#5CE1E6] selection:text-[#030407] overflow-x-hidden">
      {/* Custom Theme Styles for Chromatic Aberration & Pill Navigation */}
      <style>{`
        .font-cinzel { font-family: 'Times New Roman', Times, serif; }
        .font-mono-code { font-family: 'JetBrains Mono', monospace; }
        
        .chromatic-text {
          text-shadow: 
            -1.5px 0px 0px rgba(255, 60, 120, 0.65),
            1.5px 0px 0px rgba(60, 235, 255, 0.65),
            0px 0px 24px rgba(255, 255, 255, 0.25);
        }

        .chromatic-card {
          background: linear-gradient(145deg, rgba(16, 22, 36, 0.7), rgba(8, 11, 20, 0.8));
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.13);
          box-shadow: 0 18px 45px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.18);
          contain: layout style paint;
          transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.3s ease, box-shadow 0.3s ease;
        }

        .chromatic-card:hover {
          border-color: rgba(92, 225, 230, 0.5);
          transform: translateY(-3px);
          box-shadow: 
            -2px 0 18px rgba(255, 77, 141, 0.16),
            2px 0 18px rgba(92, 225, 230, 0.22),
            0 22px 50px rgba(0, 0, 0, 0.82),
            inset 0 1px 0 rgba(255, 255, 255, 0.24);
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
          transform: translateZ(0);
        }
      `}</style>

      {/* Subtle Film Grain Texture */}
      <div className="film-grain" />

      {/* =====================================================================
          FIXED LEFT SOCIALS SIDEBAR (Glassy Left Pill — Docks into Footer)
      ====================================================================== */}
      <aside
        aria-label="Social Links"
        className={`fixed left-0 top-1/2 -translate-y-1/2 z-40 hidden sm:flex flex-col items-center gap-3.5 rounded-r-3xl pl-3.5 pr-4 py-4 bg-[#0A0C12]/90 backdrop-blur-xl border-y border-r border-white/15 hover:border-white/35 shadow-[0_12px_36px_rgba(0,0,0,0.65)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isFooterSocialsVisible
            ? 'opacity-0 translate-y-24 scale-75 pointer-events-none'
            : 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
        }`}
      >
        <a
          href={ASSETS.socials.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Hacked 5.0 LinkedIn"
          className="p-2 rounded-xl text-white hover:bg-white/[0.08] hover:scale-110 transition-all"
        >
          <Icons.Linkedin className="w-5 h-5" />
        </a>
        <span className="w-5 h-px bg-white/15" aria-hidden="true" />
        <a
          href={ASSETS.socials.instagram}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Hacked 5.0 Instagram"
          className="p-2 rounded-xl text-white hover:bg-white/[0.08] hover:scale-110 transition-all"
        >
          <Icons.Instagram className="w-5 h-5" />
        </a>
        <span className="w-5 h-px bg-white/15" aria-hidden="true" />
        <a
          href={`mailto:${ASSETS.socials.email}`}
          aria-label="Email Hacked 5.0 (hacked@bmu.edu.in)"
          title={ASSETS.socials.email}
          className="p-2 rounded-xl text-white hover:bg-white/[0.08] hover:scale-110 transition-all"
        >
          <Icons.Mail className="w-5 h-5" />
        </a>
      </aside>

      {/* =====================================================================
          HEADER: CLEAN DUAL-PILL PARTNER LOGOS + BURGER MENU
      ====================================================================== */}
      <header className="fixed top-0 left-0 right-0 z-[60] pt-4 sm:pt-5 pointer-events-none">
        <div className="relative w-full flex items-center justify-between gap-3">
          {/* Left Pill: 67th Milestone × Hero's Challenge (Single Combined Logo) */}
          <button
            type="button"
            onClick={() => scrollToSection('home')}
            aria-label="Hacked 5.0 Home"
            className="pointer-events-auto flex items-center rounded-r-full pl-3 sm:pl-4 md:pl-5 lg:pl-7 pr-4 sm:pr-5 md:pr-6 lg:pr-8 py-2 lg:py-3 bg-[#0A0C12]/90 backdrop-blur-xl border-y border-r border-white/15 hover:border-white/35 shadow-[0_12px_36px_rgba(0,0,0,0.65)] transition-all"
          >
            <NavbarLogo
              slug="67th-milestone"
              alt="67th Milestone & Hero's Challenge"
              fallbackTitle="67TH MILESTONE"
              fallbackSub="HERO'S CHALLENGE"
              className="h-7 sm:h-8 md:h-9 lg:h-11"
            />
          </button>

          {/* Center Pill: Docked HACKED 5.0 Logo (Compact emblem on mobile/tablet so it never collides with BMU) */}
          <button
            type="button"
            onClick={() => scrollToSection('home')}
            aria-label="Back to top — Hacked 5.0"
            className={`absolute left-1/2 -translate-x-1/2 flex items-center gap-2 lg:gap-3 rounded-full px-2.5 lg:px-5 py-1.5 lg:py-2.5 bg-[#0A0C12]/90 backdrop-blur-xl border border-white/15 hover:border-white/35 shadow-[0_12px_36px_rgba(0,0,0,0.65)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isLogoDocked
                ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
                : 'opacity-0 translate-y-6 scale-90 pointer-events-none'
            }`}
          >
            <HackedLogoMark className="w-7 h-7 md:w-8 md:h-8 lg:w-9 lg:h-9 shrink-0" />
            <span className="hidden lg:inline font-cinzel text-sm lg:text-base tracking-[0.2em] text-white uppercase chromatic-text whitespace-nowrap">
              HACKED 5.0
            </span>
          </button>

          {/* Right Pill: BMU + ACMBMU + SATA (tablet/desktop) + Burger Menu (BMU, ACMBMU & SATA also shown inside burger menu) */}
          <div className="pointer-events-auto flex items-center gap-2.5 md:gap-3.5 lg:gap-5 rounded-l-full pl-3.5 md:pl-5 lg:pl-7 pr-3 md:pr-4 lg:pr-6 py-2 lg:py-3 bg-[#0A0C12]/90 backdrop-blur-xl border-y border-l border-white/15 shadow-[0_12px_36px_rgba(0,0,0,0.65)]">
            <div className="hidden sm:flex items-center gap-2.5 md:gap-3.5 lg:gap-4">
              <NavbarLogo
                slug="bmu"
                alt="BML Munjal University"
                fallbackTitle="BML MUNJAL"
                fallbackSub="UNIVERSITY"
                className="h-6 md:h-7 lg:h-9"
              />
              <span className="w-px h-6 lg:h-8 bg-white/25 shrink-0" aria-hidden="true" />
              <NavbarLogo
                slug="acmlogo"
                alt="ACM BMU"
                fallbackTitle="ACM"
                className="h-6 md:h-7 lg:h-9"
              />
              <span className="w-px h-6 lg:h-8 bg-white/25 shrink-0" aria-hidden="true" />
              <NavbarLogo
                slug="sata"
                alt="SATA"
                fallbackTitle="SATA"
                className="h-6 md:h-7 lg:h-9"
              />
            </div>

            <span className="hidden sm:block w-px h-7 bg-white/20 shrink-0" aria-hidden="true" />

            {/* KokonutUI Morphing Burger Menu */}
            <ProfileDropdown
              triggerVariant="burger"
              showControls={false}
              showSignOut={false}
              switchLabel="Organizers & Contacts"
              addLabel="Join Priority Waitlist"
              defaultStatus="online"
              accounts={[
                {
                  id: 'hacked5',
                  name: 'HACKED 5.0',
                  email: 'Into the Unknown • BMU',
                  initials: 'H5',
                  plan: 'LIVE',
                },
                ...contactData.contacts.map((c) => ({
                  id: c.id,
                  name: c.name,
                  email: c.phone ? `${c.role} • ${c.phone}` : c.role,
                  initials: computeInitials(c.name),
                })),
              ]}
              onAccountChange={(acc) => {
                if (acc.id !== 'hacked5') {
                  scrollToSection('contact');
                }
              }}
              onAddAccount={() => setIsNotifyOpen(true)}
              adminLabel="Admin Login"
              onAdminLogin={() => setIsAdminOpen(true)}
              items={[
                {
                  label: 'Home',
                  value: '01',
                  icon: <HomeIcon className="size-4" />,
                  active: activeNav === 'home',
                  onSelect: () => scrollToSection('home'),
                },
                {
                  label: 'Theme',
                  value: '02',
                  icon: <Sparkles className="size-4" />,
                  active: activeNav === 'theme',
                  onSelect: () => scrollToSection('theme'),
                },
                {
                  label: 'Gallery',
                  value: '03',
                  icon: <ImageIcon className="size-4" />,
                  active: activeNav === 'gallery',
                  onSelect: () => scrollToSection('gallery'),
                },
                {
                  label: 'Schedule',
                  value: '04',
                  icon: <ClockIcon className="size-4" />,
                  active: activeNav === 'schedule',
                  onSelect: () => scrollToSection('schedule'),
                },
                {
                  label: 'Prizes',
                  value: '05',
                  icon: <Trophy className="size-4" />,
                  active: activeNav === 'prizes',
                  onSelect: () => scrollToSection('prizes'),
                },
                {
                  label: 'Sponsors',
                  value: '06',
                  icon: <Handshake className="size-4" />,
                  active: activeNav === 'sponsors',
                  onSelect: () => scrollToSection('sponsors'),
                },
                {
                  label: 'Teams',
                  value: '07',
                  icon: <Users className="size-4" />,
                  active: activeNav === 'teams',
                  onSelect: () => scrollToSection('teams'),
                },
                {
                  label: 'Contact',
                  value: '08',
                  icon: <MailIcon className="size-4" />,
                  active: activeNav === 'contact',
                  onSelect: () => scrollToSection('contact'),
                },
              ]}
              footerSlot={(close) => (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      setIsNotifyOpen(true);
                    }}
                    className="w-full py-2 px-3.5 rounded-full bg-white text-[#030407] font-bold text-[11px] tracking-[0.16em] uppercase hover:bg-slate-200 transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>Notify Dates</span>
                    <Icons.ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={ASSETS.socials.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-1.5 rounded-full bg-white/[0.06] border border-white/12 hover:border-white/35 text-white text-[10px] font-mono-code uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Icons.Instagram className="w-3.5 h-3.5 text-white" />
                      <span>Instagram</span>
                    </a>
                    <a
                      href={ASSETS.socials.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-1.5 rounded-full bg-white/[0.06] border border-white/12 hover:border-white/35 text-white text-[10px] font-mono-code uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Icons.Linkedin className="w-3.5 h-3.5 text-white" />
                      <span>LinkedIn</span>
                    </a>
                  </div>
                  <div className="mt-1 pt-2.5 border-t border-white/10 flex items-center justify-center gap-3">
                    <NavbarLogo
                      slug="bmu"
                      alt="BML Munjal University"
                      fallbackTitle="BML MUNJAL"
                      fallbackSub="UNIVERSITY"
                      className="h-6"
                    />
                    <span className="w-px h-5 bg-white/20 shrink-0" aria-hidden="true" />
                    <NavbarLogo
                      slug="acmlogo"
                      alt="ACM BMU"
                      fallbackTitle="ACM"
                      className="h-6"
                    />
                    <span className="w-px h-5 bg-white/20 shrink-0" aria-hidden="true" />
                    <NavbarLogo
                      slug="sata"
                      alt="SATA"
                      fallbackTitle="SATA"
                      className="h-6"
                    />
                  </div>
                </div>
              )}
            />
          </div>
        </div>
      </header>

      {/* Keep the teaser behind the original hero content and overlay. */}
      <section id="home" className="event-hero">
        <ViewportVideo
          src={ASSETS.teaserVideo}
          className="hero-video"
          preload="auto"
          aria-label="HACKED 5.0 Into the Unknown teaser"
        />
        <div className="hero-shade" aria-hidden="true" />

        <div className="hero-content">
          <p className="hero-presenter font-mono-code">SATA &amp; ACM PRESENT</p>
          <div
            ref={heroLogoRef}
            className={`transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isLogoDocked
                ? 'opacity-0 -translate-y-16 scale-50'
                : 'opacity-100 translate-y-0 scale-100'
            }`}
          >
            <HackedLogoMark className="hero-logo" />
          </div>
          <h1 className="hero-title">HACKED 5.0</h1>
          <p className="hero-description">A 24-hour open-innovation hackathon at BML Munjal University.</p>
          <p className="hero-status font-mono-code">DATES TO BE ANNOUNCED</p>
          <div className="hero-actions">
            <button onClick={() => setIsNotifyOpen(true)} className="hero-action hero-action-primary">
              Get Notified <Icons.ArrowRight className="w-4 h-4" />
            </button>
            <button onClick={() => scrollToSection('contact')} className="hero-action hero-action-secondary">
              Partner With Us
            </button>
          </div>
        </div>
      </section>

      {/* Keep the full event metrics, without extending the opening screen. */}
      <div className="px-4 sm:px-8" data-reveal>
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
      </div>

      <section id="theme" className="py-20 sm:py-28 px-4 sm:px-8 relative">
        <div className="max-w-6xl mx-auto">
          {/* PART 1: EVENT THEME & OVERVIEW (BEFORE "WHY INTO THE UNKNOWN?") */}
          <div data-reveal className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center mb-16 sm:mb-20">
            <div className="lg:col-span-7">
              <p className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#5CE1E6] mb-4">
                EVENT THEME • 67TH MILESTONE × HERO&apos;S CHALLENGE 2027
              </p>
              <h2 className="font-cinzel text-4xl sm:text-6xl font-bold tracking-[0.12em] text-white uppercase chromatic-text mb-6">
                INTO THE UNKNOWN
              </h2>
              <div className="space-y-4 text-sm sm:text-base leading-relaxed text-slate-300">
                <p>
                  As our flagship contribution to <span className="text-white font-semibold">67th Milestone × Hero&apos;s Challenge 2027</span>, the{' '}
                  <span className="text-white font-semibold">Science And Technology Appreciation Club (SATA)</span> and{' '}
                  <span className="text-white font-semibold">Association for Computing Machinery (ACM)</span> at{' '}
                  <span className="text-white font-semibold">BML Munjal University</span> are organizing{' '}
                  <span className="text-[#5CE1E6] font-semibold">HACKED 5.0</span> — a national-scale, 24-hour All-India Hackathon.
                </p>
                <p>
                  As the sole flagship event organized by SATA and ACM during the fest, our entire team channels complete technical, operational, and creative bandwidth into bringing together student developers, designers, engineers, and problem-solvers from colleges across India to conceptualize, build, and pitch functional prototypes within a continuous 24-hour sprint.
                </p>
              </div>
            </div>

            {/* Main Theme Overview GIF Slot (Adapts to Natural GIF Resolution) */}
            <div className="lg:col-span-5">
              <ThemeGifSlot
                slug="theme-overview"
                alt="Hacked 5.0 Into the Unknown Theme Visual"
                label="Theme Visual"
                accent="#5CE1E6"
                className="shadow-[0_20px_60px_rgba(0,0,0,0.7)]"
              />
            </div>
          </div>

          {/* PART 2: KEY EVENT HIGHLIGHTS & FORMAT */}
          <div data-reveal className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-20 sm:mb-24">
            {[
              {
                tag: '01 • NATIONAL SCALE',
                title: 'National Participation',
                text: 'Attracts student innovators from colleges across India to compete live on the BML Munjal University campus.',
                accent: 'text-[#5CE1E6]',
              },
              {
                tag: '02 • BUILD SPRINT',
                title: '24-Hour Build Sprint',
                text: 'Continuous overnight development backed by structured mentorship checkpoints, technical evaluations, and live jury pitches.',
                accent: 'text-[#FF4D8D]',
              },
              {
                tag: '03 • OPEN THEME',
                title: 'Open-Innovation Format',
                text: 'Empowers students to choose their own fields of innovation, identify pressing challenges, and craft high-impact solutions.',
                accent: 'text-[#FFB347]',
              },
              {
                tag: '04 • PROTOTYPE FIRST',
                title: 'Prototype-First Judging',
                text: 'Teams are evaluated on working code/hardware, originality, technical execution, and real-world impact — not theoretical decks.',
                accent: 'text-emerald-400',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="chromatic-card rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <span className={`font-mono-code text-[10px] tracking-[0.22em] uppercase block mb-2.5 ${item.accent}`}>
                    {item.tag}
                  </span>
                  <h3 className="font-cinzel text-lg font-bold text-white uppercase tracking-wide mb-2.5">
                    {item.title}
                  </h3>
                  <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                    {item.text}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* PART 3: WHY "INTO THE UNKNOWN"? + 3 CORE REASONS */}
          <div data-reveal className="pt-12 border-t border-white/15">
            <p className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#5CE1E6] mb-4">
              THEME RATIONALE — SATA &amp; ACM CORE TEAM
            </p>
            <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-tight mb-5">
              Why “INTO THE UNKNOWN”?
            </h2>
            <p className="max-w-3xl text-base sm:text-lg leading-relaxed text-slate-300">
              After sitting down and deliberating intensively for several weeks, the SATA and ACM core team finalized{' '}
              <span className="text-white font-semibold">INTO THE UNKNOWN</span> as the official theme for HACKED 5.0 for three core reasons:
            </p>

            <div className="mt-12 sm:mt-16 border-t border-white/20">
              {[
                {
                  number: '01',
                  title: 'Breaking Past Predefined Tracks',
                  subtitle: 'Uncharted Territory',
                  text: 'Most hackathons confine builders to narrow, predictable prompts. The SATA and ACM team wanted the fifth edition of HACKED to capture the thrill of stepping beyond familiar boundaries — challenging participants to venture into uncharted territory and build something nobody has seen yet.',
                },
                {
                  number: '02',
                  title: 'Complete Open-Innovation Freedom',
                  subtitle: 'Your Domain, Your Vision',
                  text: 'INTO THE UNKNOWN directly reinforces our open-theme format. Instead of forcing students into fixed boxes, it gives them the autonomy to pick their own domains — whether AI, Embedded Systems, FinTech, HealthTech, Sustainability, or unconventional cross-disciplinary builds — and solve challenges that genuinely matter.',
                },
                {
                  number: '03',
                  title: 'A Milestone Leap (5.0)',
                  subtitle: 'Elevating the Benchmark',
                  text: 'Reaching the 5.0 edition marks a major evolution in scale and ambition for SATA and ACM, reflecting both the fearless mindset we expect from participants and our team’s commitment to elevating the technical benchmark of the fest.',
                },
              ].map((pillar) => (
                <article
                  key={pillar.number}
                  className="grid grid-cols-1 md:grid-cols-[80px_1fr_1.35fr] gap-5 md:gap-8 py-10 sm:py-12 border-b border-white/15"
                >
                  <span className="font-mono-code text-sm text-[#5CE1E6]">
                    {pillar.number}
                  </span>
                  <div>
                    <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight text-white">
                      {pillar.title}
                    </h3>
                    <p className="font-mono-code text-xs uppercase tracking-widest text-slate-400 mt-3">
                      {pillar.subtitle}
                    </p>
                  </div>
                  <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                    {pillar.text}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
      <div className="prism-divider" />

      {/* =====================================================================
          SECTION 2.5: ART & VISUAL GALLERY (ORIGINKIT LIQUID GLASS CAROUSEL)
      ====================================================================== */}
      <section id="gallery" className="py-20 sm:py-28 relative overflow-hidden">
        <div data-reveal className="max-w-7xl mx-auto px-4 sm:px-8 mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <span className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#5CE1E6] block mb-2">
              DIMENSION 01.5 — VISUAL ARCHIVE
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
          className="w-full h-[290px] sm:h-[380px] md:h-[440px] relative border-y border-white/10 bg-[#030407] touch-pan-y"
        >
          <ViewportMount rootMargin="350px 0px">
            <LiquidGlassCarousel
              items={GALLERY_ITEMS}
              background="#030407"
              sizeMode="same"
              gap={12}
              cardWidth={galleryCardSize.width}
              cardHeight={galleryCardSize.height}
              motion={{
                sensitivity: isMobileGallery ? 8.5 : 5.5,
                glide: isMobileGallery ? 4 : 5,
                snap: true,
              }}
              interaction={{
                drag: true,
                wheel: isCursorOnGallery,
                clickToFocus: true,
              }}
              lens={{
                shape: 'circle',
                width: isMobileGallery ? 0 : galleryLensWidth,
                height: isMobileGallery ? 0 : 3,
                rotation: 0,
                ringColor: '#00000000',
                dispersion: isMobileGallery ? 0 : 14,
              }}
            />
          </ViewportMount>
        </div>
      </section>

      <div className="prism-divider" />

      {/* =====================================================================
          SECTION 3: SCHEDULE (24-HOUR RUN OF SHOW — DATES TBD)
      ====================================================================== */}
      <section id="schedule" className="pt-28 pb-28 sm:py-28 px-4 sm:px-8 relative overflow-hidden">
        {/* All 6 Floating 3D Glass Components behind the Frosted-Glass Timeline Table (Tucked to outer edges on mobile so text stays clean) */}

        {/* 1. Floating Glass Keycap (Top Right) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 top-2 w-[115px] h-[115px] sm:right-2 xl:right-8 sm:top-12 sm:w-[210px] sm:h-[210px] xl:w-[250px] xl:h-[250px] z-0 opacity-55 sm:opacity-90"
          style={{
            animation: 'floatSlow 7s ease-in-out infinite',
            maskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
          }}
        >
          <ViewportMount rootMargin="100px 0px">
            <BerylCap
              background="#030407"
              size={190}
              dispersion={50}
              speed={35}
              advanced={{ hover: 0, grain: 0 }}
              style={{ width: '100%', height: '100%' }}
            />
          </ViewportMount>
        </div>

        {/* 2. Floating Six Chunky Cubes (Top Left) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-12 top-2 w-[115px] h-[115px] sm:left-2 xl:left-10 sm:top-16 sm:w-[200px] sm:h-[200px] xl:w-[240px] xl:h-[240px] z-0 opacity-55 sm:opacity-90"
          style={{
            animation: 'floatSlow 7.8s ease-in-out 1.2s infinite',
            maskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
          }}
        >
          <ViewportMount rootMargin="100px 0px">
            <SixChunkyCubes
              background="#030407"
              scale={76}
              spread={55}
              speed={40}
              iridescence={100}
              advanced={{ renderScale: 85 }}
              style={{ minWidth: 0, minHeight: 0, width: '100%', height: '100%' }}
            />
          </ViewportMount>
        </div>

        {/* 3. Floating Morphing Glass Torus (Mid Left) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 top-[48%] w-[125px] h-[110px] sm:left-2 xl:left-8 sm:top-[44%] sm:w-[220px] sm:h-[195px] xl:w-[260px] xl:h-[230px] z-0 opacity-50 sm:opacity-90"
          style={{
            animation: 'floatSlow 9.2s ease-in-out 2s infinite',
            maskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
          }}
        >
          <ViewportMount rootMargin="100px 0px">
            <MorphingGlassTorus
              background="#030407"
              speed={55}
              scale={80}
              morph={38}
              iridescence={70}
              reflection={15}
              advanced={{ quality: 80 }}
              style={{ minWidth: 0, minHeight: 0, width: '100%', height: '100%' }}
            />
          </ViewportMount>
        </div>

        {/* 4. Floating Prism Glass Dodecahedron (Mid Right) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 top-[48%] w-[115px] h-[115px] sm:right-3 xl:right-12 sm:top-[43%] sm:w-[190px] sm:h-[190px] xl:w-[225px] xl:h-[225px] z-0 opacity-50 sm:opacity-90"
          style={{
            animation: 'floatSlowAlt 6.8s ease-in-out 0.6s infinite',
            maskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
          }}
        >
          <ViewportMount rootMargin="100px 0px">
            <PeridotCore
              background="#030407"
              scale={110}
              speed={4}
              advanced={{ bounces: 5, streaks: 0 }}
              style={{ width: '100%', height: '100%', aspectRatio: 'auto' }}
            />
          </ViewportMount>
        </div>

        {/* 5. Floating Clear Faceted Crystal (Bottom Left) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-12 bottom-1 w-[120px] h-[130px] sm:left-2 xl:left-8 sm:bottom-10 sm:w-[215px] sm:h-[235px] xl:w-[255px] xl:h-[280px] z-0 opacity-55 sm:opacity-90"
          style={{
            animation: 'floatSlowAlt 8.5s ease-in-out infinite',
            maskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
          }}
        >
          <ViewportMount rootMargin="100px 0px">
            <SingleClearFaceted
              background="#030407"
              scale={61}
              facets={6}
              dispersion={75}
              light={90}
              speed={40}
              advanced={{ bounces: 3, grain: 0 }}
              style={{ minWidth: 0, minHeight: 0, width: '100%', height: '100%' }}
            />
          </ViewportMount>
        </div>

        {/* 6. Floating Transparent Glass Cube (Bottom Right) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 bottom-1 w-[115px] h-[115px] sm:right-3 xl:right-10 sm:bottom-8 sm:w-[205px] sm:h-[205px] xl:w-[240px] xl:h-[240px] z-0 opacity-55 sm:opacity-90"
          style={{
            animation: 'floatSlowAlt 7.4s ease-in-out 1.5s infinite',
            maskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 58%, transparent 100%)',
          }}
        >
          <ViewportMount rootMargin="100px 0px">
            <TransparentGlassCube
              background="#030407"
              speed={40}
              advanced={{ maxPixels: 520, bounces: 4 }}
              style={{ minWidth: 0, minHeight: 0, width: '100%', height: '100%' }}
            />
          </ViewportMount>
        </div>

        <div data-reveal className="max-w-5xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="text-center mb-12 sm:mb-14"
          >
            <span className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#5CE1E6] block mb-2">
              DIMENSION 02 — CHRONOLOGY
            </span>
            <h2 className="font-cinzel text-3xl sm:text-5xl font-bold tracking-[0.14em] text-white uppercase mb-4">
              24-Hour Run of Show
            </h2>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 font-mono-code text-[11px] sm:text-xs">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-300" />
              </span>
              <Icons.Clock className="w-3.5 h-3.5 shrink-0" />
              <span>OFFICIAL DATES: YET TO BE DECIDED • TENTATIVE 24-HOUR FLOW</span>
            </div>
          </motion.div>

          {/* Interactive Day Filter with Spring Sliding Pill */}
          <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-10">
            <div className="inline-flex flex-wrap justify-center items-center gap-1.5 p-1.5 rounded-full bg-[#0A0C12]/80 backdrop-blur-xl border border-white/15 shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
              {[
                { id: 'all', label: 'Full 24H Timeline' },
                { id: 'day1', label: 'Day 01 (Launch)' },
                { id: 'day2', label: 'Day 02 (Finale)' },
              ].map((tab) => {
                const isActive = scheduleFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setScheduleFilter(tab.id)}
                    className={`relative px-4 sm:px-5 py-2 rounded-full text-xs tracking-wider uppercase transition-colors ${
                      isActive ? 'text-[#030407] font-bold' : 'text-slate-300 font-semibold hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="scheduleTabPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white shadow-[0_0_20px_rgba(255,255,255,0.35)]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animated Frosted-Glass Expandable Itinerary (2-Column Day 01 | Day 02) */}
          <motion.div
            layout
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className={`grid gap-6 sm:gap-8 ${
              scheduleFilter === 'all' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 max-w-2xl mx-auto'
            }`}
          >
            <AnimatePresence mode="popLayout">
              {[
                { id: 'day1', heading: 'Day 01 — Launch', tag: 'PRE-HACK TO HOUR 12' },
                { id: 'day2', heading: 'Day 02 — Finale', tag: 'HOUR 12 TO DEPARTURE' },
              ]
                .filter((col) => scheduleFilter === 'all' || scheduleFilter === col.id)
                .map((col, colIdx) => {
                  const items = scheduleItems.filter((item) => item.day === col.id);
                  return (
                    <motion.div
                      key={col.id}
                      layout
                      initial={{ opacity: 0, y: 24, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -12, scale: 0.98 }}
                      transition={{ duration: 0.42, delay: colIdx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                      className="relative rounded-2xl overflow-hidden bg-[#0A0C12]/85 sm:bg-[#0A0C12]/75 backdrop-blur-xl border border-white/15 shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
                    >
                      {/* Top Prismatic Hairline Accent */}
                      <div
                        aria-hidden="true"
                        className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#5CE1E6]/70 to-transparent opacity-80"
                      />

                      <div className="px-5 py-3.5 border-b border-white/15 bg-white/[0.03] flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="h-2 w-2 rounded-full bg-[#5CE1E6] shadow-[0_0_10px_#5CE1E6]" />
                          <h3 className="text-sm sm:text-base text-white">{col.heading}</h3>
                        </div>
                        <span className="font-mono-code text-[10px] tracking-[0.2em] uppercase text-slate-400">
                          {col.tag}
                        </span>
                      </div>

                      <div className="divide-y divide-white/10">
                        {items.map((item, idx) => {
                          const rowKey = `${col.id}-${idx}`;
                          const isOpen = !!openScheduleRows[rowKey];
                          return (
                            <motion.div
                              key={rowKey}
                              initial={{ opacity: 0, x: -12 }}
                              whileInView={{ opacity: 1, x: 0 }}
                              viewport={{ once: true, amount: 0.1 }}
                              transition={{
                                duration: 0.38,
                                delay: idx * 0.04,
                                ease: [0.16, 1, 0.3, 1],
                              }}
                              className={`relative transition-colors ${
                                isOpen ? 'bg-white/[0.04]' : 'hover:bg-white/[0.035]'
                              }`}
                            >
                              {/* Left active indicator bar */}
                              <motion.span
                                aria-hidden="true"
                                initial={false}
                                animate={{
                                  scaleY: isOpen ? 1 : 0,
                                  opacity: isOpen ? 1 : 0,
                                }}
                                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                                className="absolute left-0 top-1.5 bottom-1.5 w-[2px] origin-top rounded-full bg-gradient-to-b from-[#5CE1E6] via-[#FF4D8D] to-[#FFB347]"
                              />

                              <button
                                type="button"
                                onClick={() => toggleScheduleRow(rowKey)}
                                aria-expanded={isOpen}
                                className="w-full text-left cursor-pointer px-4 sm:px-5 py-3 flex items-center justify-between gap-3 group"
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-3.5 min-w-0">
                                  <span
                                    className={`font-mono-code text-[10px] sm:text-[11px] font-bold tracking-wider uppercase sm:w-[126px] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${item.accent}`}
                                  >
                                    {item.time}
                                  </span>
                                  <span
                                    className={`text-xs sm:text-sm font-medium transition-all duration-200 group-hover:translate-x-0.5 ${
                                      isOpen ? 'text-[#5CE1E6]' : 'text-slate-100 group-hover:text-white'
                                    }`}
                                  >
                                    {item.title}
                                  </span>
                                </div>
                                <motion.span
                                  animate={{ rotate: isOpen ? 45 : 0 }}
                                  transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                                  className={`font-mono-code text-sm leading-none shrink-0 transition-colors ${
                                    isOpen ? 'text-[#5CE1E6]' : 'text-slate-500 group-hover:text-slate-200'
                                  }`}
                                >
                                  +
                                </motion.span>
                              </button>

                              <AnimatePresence initial={false}>
                                {isOpen && (
                                  <motion.div
                                    key="content"
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                                    className="overflow-hidden"
                                  >
                                    <div className="px-4 sm:px-5 pb-3.5 pt-0.5 sm:pl-[154px] text-xs text-slate-300/90 leading-relaxed">
                                      {item.desc}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </motion.div>
                          );
                        })}
                      </div>
                    </motion.div>
                  );
                })}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>

      <div className="prism-divider" />

      {/* =====================================================================
          SECTION 4: PRIZES & REWARDS
      ====================================================================== */}
      <section id="prizes" className="py-20 sm:py-28 px-4 sm:px-8 relative">
        <div data-reveal className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#FFB347] block mb-2">
              DIMENSION 03 — PRIZES
            </span>
            <h2 className="font-cinzel text-3xl sm:text-5xl font-bold tracking-[0.14em] text-white uppercase mb-4">
              Prizes
            </h2>
            <p className="max-w-2xl mx-auto text-slate-400 text-sm sm:text-base">
              Compete for a total prize pool of ₹1,00,000 across the top three winning teams.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                place: 'First Place',
                amount: '₹50,000',
                desc: 'Cash prize for the overall winning team.',
                accent: 'text-[#FFB347]',
              },
              {
                place: 'Second Place',
                amount: '₹30,000',
                desc: 'Cash prize for the first runner-up team.',
                accent: 'text-[#5CE1E6]',
              },
              {
                place: 'Third Place',
                amount: '₹20,000',
                desc: 'Cash prize for the second runner-up team.',
                accent: 'text-[#FF4D8D]',
              },
            ].map((prize, index) => (
              <article key={prize.place} className="min-w-0 rounded-2xl border border-white/15 bg-[#0A0D14] p-8">
                <p className="font-mono-code text-sm text-slate-400 mb-6">0{index + 1}</p>
                <h3 className="text-xl font-semibold mb-5">{prize.place}</h3>
                <p className={`font-mono-code text-3xl ${prize.accent} mb-3`}>{prize.amount}</p>
                <p className="text-sm text-slate-400">{prize.desc}</p>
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
        {/* Partner Video Background Overlay (Auto-pauses off-screen) */}
        <ViewportVideo
          src={ASSETS.tiersVideo}
          className="absolute inset-0 w-full h-full object-cover opacity-45 pointer-events-none z-0 [transform:translateZ(0)]"
        />

        {/* Radial & Edge Vignette for Text & Card Legibility */}
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, rgba(3,4,7,0.28) 0%, rgba(3,4,7,0.86) 80%, #030407 100%)',
          }}
        />

        <div data-reveal className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
            <div>
              <span className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#FF4D8D] block mb-2">
                DIMENSION 04 — ALLIANCES
              </span>
              <h2 className="font-cinzel text-3xl sm:text-5xl font-bold tracking-[0.12em] text-white uppercase">
                Current Sponsors & Partners
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
              <a
                href={`${BASE_URL}HACKED 5.0 Sponsorship Prospectus.pdf`}
                download="HACKED 5.0 Sponsorship Prospectus.pdf"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/40 text-white font-bold text-xs tracking-wider uppercase hover:border-[#5CE1E6] hover:text-[#5CE1E6] transition-colors"
              >
                View Sponsorship Prospectus
              </a>
            <a
              
              href={`mailto:${ASSETS.socials.email}?subject=Hacked%205.0%20Sponsorship%20Inquiry`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#030407] font-bold text-xs tracking-wider uppercase hover:bg-[#5CE1E6] transition-colors self-start md:self-auto"
            >
              <span>Become a Sponsor</span>
              <Icons.Mail className="w-4 h-4" />
            </a>
            </div>
          </div>

          <div className="mb-16 border-t border-white/20">
            {currentSponsors.map((sponsor) => {
              const primaryUrl = sponsor.links?.[0]?.url || '';
              return (
                <article
                  key={sponsor.id}
                  className="grid grid-cols-1 md:grid-cols-[1fr_1.5fr] gap-8 sm:gap-12 border-b border-white/20 py-10 sm:py-14"
                >
                  <div className="min-w-0">
                    {sponsor.logoUrl && (
                      primaryUrl ? (
                        <a
                          href={primaryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="partner-logo"
                          aria-label={`${sponsor.name} official website`}
                        >
                          <img
                            src={sponsor.logoUrl}
                            alt={sponsor.logoAlt || sponsor.name}
                            width="300"
                            height="78"
                            loading="lazy"
                            className="max-h-20 w-auto object-contain"
                          />
                        </a>
                      ) : (
                        <div className="partner-logo">
                          <img
                            src={sponsor.logoUrl}
                            alt={sponsor.logoAlt || sponsor.name}
                            width="300"
                            height="78"
                            loading="lazy"
                            className="max-h-20 w-auto object-contain"
                          />
                        </div>
                      )
                    )}
                    <p className="font-mono-code text-xs uppercase tracking-[0.2em] text-[#5CE1E6] mb-4">
                      {sponsor.role}
                    </p>
                    <h3 className="text-3xl sm:text-4xl font-semibold tracking-tight">{sponsor.name}</h3>
                  </div>
                  <div>
                    {sponsor.description && (
                      <p className="text-slate-300 leading-relaxed mb-6">{sponsor.description}</p>
                    )}
                    {sponsor.links?.length > 0 && (
                      <div className="flex flex-wrap gap-x-8 gap-y-4 text-sm">
                        {sponsor.links.map((link, idx) => (
                          <a
                            key={`${sponsor.id}-link-${idx}`}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#5CE1E6] underline underline-offset-4"
                          >
                            {link.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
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
          SECTION 6: CORE ORGANIZING TEAM (4-PER-ROW CENTERED + CATEGORY FILTER)
      ====================================================================== */}
      <section id="teams" className="py-16 sm:py-24 px-4 sm:px-8 relative">
        <div data-reveal className="max-w-7xl mx-auto">
          <div className="text-center mb-8 sm:mb-10">
            <span className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#5CE1E6] block mb-2">
              DIMENSION 05 — COMMAND CREW
            </span>
            <h2 className="font-cinzel text-3xl sm:text-5xl font-bold tracking-[0.14em] text-white uppercase mb-3">
              Core Organizing Team
            </h2>
            <p className="max-w-xl mx-auto text-slate-400 text-sm sm:text-base">
              Meet the department leads orchestrating Hacked 5.0 at BML Munjal University.
            </p>
          </div>

          {(() => {
            const categories = [];
            const seenCats = new Set();
            coreTeam.forEach((member) => {
              const cat = (member.department || member.role || 'Core Team').trim();
              if (!seenCats.has(cat)) {
                seenCats.add(cat);
                categories.push(cat);
              }
            });

            const activeCategory = categories.includes(teamCategoryFilter)
              ? teamCategoryFilter
              : categories[0] || '';
            const visibleMembers = coreTeam.filter(
              (member) => (member.department || member.role || 'Core Team').trim() === activeCategory
            );

            return (
              <>
                {/* Department Category Filter Pills (No "All" — keeps section compact) */}
                <div className="flex flex-wrap justify-center gap-2 mb-9">
                  {categories.map((cat) => {
                    const isActive = activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setTeamCategoryFilter(cat);
                          setSelectedTeamIndex(null);
                        }}
                        className={`px-3.5 py-1.5 rounded-full font-mono-code text-[11px] tracking-wider uppercase transition-all ${
                          isActive
                            ? 'bg-white text-[#030407] font-bold shadow-[0_0_18px_rgba(255,255,255,0.25)]'
                            : 'bg-[#0A0C12]/80 border border-white/15 text-slate-300 hover:text-white hover:border-white/35'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                {/* Centered Layout (2-per-row on mobile, up to 4-per-row on desktop) with Shared OriginKit LiquidGlassCluster Pool */}
                <TeamGlassProvider>
                  <div className="flex flex-wrap justify-center gap-3 sm:gap-5">
                    {visibleMembers.map((member, idx) => (
                      <article
                        key={member.id || member.name}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedTeamIndex(idx)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedTeamIndex(idx);
                          }
                        }}
                        aria-label={`Expand ${member.name}'s profile card`}
                        className="team-card cursor-pointer w-[calc(50%-0.375rem)] sm:w-[calc(50%-0.625rem)] lg:w-[calc(25%-0.9375rem)]"
                      >
                        <div className="team-glass" aria-hidden="true">
                          <TeamGlassMirror variant={idx % 3} flip={idx % 2 === 1} />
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
                            className={`max-w-full px-2 sm:px-2.5 py-0.5 rounded-full border font-mono-code text-[9px] sm:text-[10px] uppercase tracking-wider mb-1.5 sm:mb-2 truncate ${member.badge}`}
                          >
                            {member.department || member.role}
                          </span>
                          <h3 className="font-cinzel text-sm sm:text-lg font-bold text-white uppercase tracking-wide leading-tight sm:leading-snug">
                            {member.name}
                          </h3>
                          <p className="font-mono-code text-[9px] sm:text-[11px] text-slate-400 mt-0.5 sm:mt-1 mb-2 sm:mb-3.5">
                            BML Munjal University
                          </p>

                          {member.email && (
                            <div className="w-full pt-2 sm:pt-3 border-t border-white/10 text-[9px] sm:text-[11px] font-mono-code">
                              <a
                                href={`mailto:${member.email}`}
                                onClick={(e) => e.stopPropagation()}
                                className="team-email block text-slate-300 hover:text-white transition-colors truncate sm:whitespace-normal"
                                title={member.email}
                              >
                                {member.email}
                              </a>
                            </div>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                </TeamGlassProvider>

                {/* Expanded Interactive RippleCard Lightbox */}
                <TeamMemberLightbox
                  members={visibleMembers}
                  activeIndex={selectedTeamIndex}
                  onChangeIndex={setSelectedTeamIndex}
                  onClose={() => setSelectedTeamIndex(null)}
                />
              </>
            );
          })()}
        </div>
      </section>

      {/* =====================================================================
          FOOTER & CONTACT US WITH ORIGINKIT COROLLA GLEAM BACKDROP
      ====================================================================== */}
      <footer id="contact" className="relative overflow-hidden border-t border-white/10 bg-[#030407] py-12 sm:py-16 px-4 sm:px-8">
        {/* Interactive Iridescent Glass Ring Backdrop (Half-Circle Arch from Bottom Edge) */}
        <div className="absolute inset-0 z-0">
          <ViewportMount>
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
          </ViewportMount>
        </div>

        {/* Soft Edge Vignette so Contact Text & Buttons Stay Crisp */}
        <div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(3,4,7,0.9) 0%, rgba(3,4,7,0.52) 50%, rgba(3,4,7,0.88) 100%)',
          }}
        />

        {/* Foreground Contact Us & Social Links (pointer-events-none lets hover reach CorollaGleam) */}
        <div data-reveal className="relative z-10 max-w-7xl mx-auto w-full pointer-events-none flex flex-col gap-8">
          {/* Header Prompt */}
          <div className="pointer-events-auto text-center md:text-left flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="font-mono-code text-[11px] tracking-[0.25em] uppercase text-[#5CE1E6] block mb-1.5">
                CONTACT US &amp; PARTNERSHIPS
              </span>
              <h2 className="text-xl sm:text-2xl text-white">
                {contactData.heading}
              </h2>
            </div>

            <div
              ref={footerSocialsRef}
              className={`pointer-events-auto flex flex-wrap items-center justify-center md:justify-end gap-3 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isFooterSocialsVisible
                  ? 'opacity-100 translate-x-0 scale-100'
                  : 'opacity-100 sm:opacity-0 sm:-translate-x-10 sm:scale-90'
              }`}
            >
              <a
                href={ASSETS.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 px-5 py-2.5 rounded-full glass-panel text-xs font-bold tracking-wider uppercase text-white hover:border-[#5CE1E6]/60 transition-all"
              >
                <Icons.Instagram className="w-4 h-4 text-white" />
                <span>Instagram</span>
              </a>
              <a
                href={ASSETS.socials.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 px-5 py-2.5 rounded-full glass-panel text-xs font-bold tracking-wider uppercase text-white hover:border-[#5CE1E6]/60 transition-all"
              >
                <Icons.Linkedin className="w-4 h-4 text-white" />
                <span>LinkedIn</span>
              </a>
              <a
                href={`mailto:${ASSETS.socials.email}`}
                className="flex items-center gap-2.5 px-5 py-2.5 rounded-full glass-panel text-xs font-bold tracking-wider uppercase text-white hover:border-[#5CE1E6]/60 transition-all"
              >
                <Icons.Mail className="w-4 h-4 text-white" />
                <span>{ASSETS.socials.email}</span>
              </a>
            </div>
          </div>

          {/* Official Contact Cards (Synced with Admin Portal) */}
          <div
            className={`pointer-events-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 ${
              contactData.contacts.length <= 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
            }`}
          >
            {contactData.contacts.map((contact) => (
              <div
                key={contact.id || contact.email}
                className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="font-cinzel text-sm sm:text-base text-white tracking-wider uppercase">
                    {contact.name}
                  </div>
                  <div className={`font-mono-code text-[10px] tracking-[0.2em] uppercase mt-0.5 ${contact.accent || 'text-[#5CE1E6]'}`}>
                    ({contact.role})
                  </div>
                </div>
                <div className="space-y-1.5 pt-2.5 border-t border-white/10 font-mono-code text-[11px]">
                  {contact.phone && (
                    <a
                      href={contact.phoneHref || `tel:${contact.phone.replace(/[^+\d]/g, '')}`}
                      className="flex items-center gap-1.5 text-slate-200 hover:text-[#5CE1E6] transition-colors"
                    >
                      <Icons.Phone className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      <span>{contact.phone}</span>
                    </a>
                  )}
                  {contact.email && (
                    <a
                      href={`mailto:${contact.email}`}
                      className="block text-slate-400 hover:text-white truncate transition-colors"
                      title={contact.email}
                    >
                      {contact.email}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Venue & Event Bar */}
          <div className="pointer-events-auto pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
            <span className="font-cinzel text-xs sm:text-sm tracking-[0.2em] text-white uppercase chromatic-text">
              HACKED 5.0 — INTO THE UNKNOWN
            </span>
            <span className="font-mono-code text-[10px] sm:text-[11px] text-slate-400">
              BML Munjal University (A Hero Group Initiative) • NH-48, Kapriwas, Gurugram, Haryana
            </span>
          </div>
        </div>
      </footer>

      {/* =====================================================================
          PRE-LISTING MODAL: GOOGLE SHEETS PRIORITY WAITLIST
      ====================================================================== */}
      <PreListingModal
        isOpen={isNotifyOpen}
        onClose={() => setIsNotifyOpen(false)}
      />
      <AdminPortalModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
      />
      {/* =====================================================================
          AMY — INTERACTIVE CLAY ROBOT CHATBOT (BOTTOM RIGHT)
      ====================================================================== */}
      <SafeWebGL>
        <AmyChatbot
          onScrollToSection={scrollToSection}
          onOpenNotify={() => setIsNotifyOpen(true)}
          scheduleItems={scheduleItems}
          currentSponsors={currentSponsors}
          previousSponsors={[...previousSponsorsRow1, ...previousSponsorsRow2]}
          coreTeam={coreTeam}
          contactData={contactData}
          socials={ASSETS.socials}
        />
      </SafeWebGL>
    </div>
  );
}

export default function App() {
  const isAdminWindow =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('admin') === '1';

  return (
    <ErrorBoundary>
      {isAdminWindow ? <AdminPortalPage /> : <HackedAppContent />}
    </ErrorBoundary>
  );
}
