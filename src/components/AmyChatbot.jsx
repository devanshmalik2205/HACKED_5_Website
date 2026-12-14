import React, { useState, useRef, useEffect } from 'react';
import ClayRobot from './originkit/ui/clay-robot';

const cleanText = (str = '') => String(str).replace(/\s+/g, ' ').trim();

function readLiveHomeInfo() {
  const home = typeof document !== 'undefined' ? document.getElementById('home') : null;
  const title = cleanText(home?.querySelector('h1')?.textContent) || 'HACKED 5.0';
  const subtitle = cleanText(home?.querySelector('.hero-subtitle')?.textContent) || '';
  const dateText = cleanText(home?.querySelector('.hero-date')?.textContent) || 'Dates to be announced';
  const metrics = Array.from(home?.querySelectorAll('.event-metrics > div') || [])
    .map((el) => {
      const val = cleanText(el.querySelector('.event-metric-value')?.textContent);
      const lbl = cleanText(el.querySelector('.event-metric-label')?.textContent);
      return val && lbl ? `${val} ${lbl}` : '';
    })
    .filter(Boolean);
  return { title, subtitle, dateText, metrics };
}

function readLiveThemeInfo() {
  const theme = typeof document !== 'undefined' ? document.getElementById('theme') : null;
  if (!theme) return { overview: '', highlights: [], pillars: [] };

  const overviewParas = Array.from(theme.querySelectorAll('p'))
    .map((p) => cleanText(p.textContent))
    .filter((t) => t.length > 60)
    .slice(0, 2);

  const pillars = Array.from(theme.querySelectorAll('article')).map((art) => {
    const heading = cleanText(art.querySelector('h3')?.textContent);
    const body = cleanText(
      Array.from(art.querySelectorAll('p'))
        .map((p) => cleanText(p.textContent))
        .find((t) => t.length > 40) || ''
    );
    return heading ? { heading, body } : null;
  }).filter(Boolean);

  return {
    overview: overviewParas.join('\n\n'),
    pillars,
  };
}

function readLivePrizesInfo() {
  const section = typeof document !== 'undefined' ? document.getElementById('prizes') : null;
  if (!section) return { intro: '', items: [] };
  const intro = cleanText(section.querySelector('p')?.textContent);
  const items = Array.from(section.querySelectorAll('article')).map((art) => {
    const place = cleanText(art.querySelector('h3')?.textContent);
    const ps = Array.from(art.querySelectorAll('p')).map((p) => cleanText(p.textContent));
    const amount = ps[1] || 'TBD';
    const note = ps[2] || '';
    return place ? `• ${place}: ${amount}${note ? ` — ${note}` : ''}` : '';
  }).filter(Boolean);
  return { intro, items };
}

function readLiveVenueInfo() {
  const footer = typeof document !== 'undefined' ? document.getElementById('contact') : null;
  const spans = Array.from(footer?.querySelectorAll('span') || [])
    .map((s) => cleanText(s.textContent))
    .filter((t) => t.includes('BML Munjal University') || t.includes('Gurugram'));
  return spans[0] || 'BML Munjal University (A Hero Group Initiative) • NH-48, Kapriwas, Gurugram, Haryana';
}

function buildLiveTopics({
  scheduleItems = [],
  currentSponsors = [],
  previousSponsors = [],
  coreTeam = [],
  contactData = { heading: '', contacts: [] },
  socials = {},
}) {
  return {
    about: {
      label: 'About & Theme',
      intro: 'I read live directly from the Hacked 5.0 website. Pick a topic:',
      suboptions: [
        {
          id: 'overview',
          label: 'What is Hacked 5.0?',
          getReply: () => {
            const home = readLiveHomeInfo();
            const theme = readLiveThemeInfo();
            const statsLine = home.metrics.length ? `\n\nKey Stats: ${home.metrics.join(' • ')}` : '';
            const body = theme.overview || `${home.title}: ${home.subtitle}`;
            return `${body}${statsLine}`;
          },
          action: { label: 'View Event Overview', type: 'scroll', target: 'theme' },
        },
        {
          id: 'why-theme',
          label: 'Why “INTO THE UNKNOWN”?',
          getReply: () => {
            const { pillars } = readLiveThemeInfo();
            const whyPillars = pillars.slice(-3);
            if (!whyPillars.length) {
              return 'Explore the “INTO THE UNKNOWN” theme section on the website for full details.';
            }
            return (
              'From the live website — Why “INTO THE UNKNOWN”:\n' +
              whyPillars
                .map((p, i) => `${i + 1}. ${p.heading}${p.body ? ` — ${p.body}` : ''}`)
                .join('\n')
            );
          },
          action: { label: 'Read Theme Rationale', type: 'scroll', target: 'theme' },
        },
        {
          id: 'highlights',
          label: 'Key Event Highlights',
          getReply: () => {
            const { pillars } = readLiveThemeInfo();
            const highlights = pillars.length > 3 ? pillars.slice(0, pillars.length - 3) : pillars;
            if (!highlights.length) {
              return 'Check the Event Overview section for the full highlight list.';
            }
            return highlights
              .map((h) => `• ${h.heading}${h.body ? `: ${h.body}` : ''}`)
              .join('\n');
          },
          action: { label: 'View Highlights', type: 'scroll', target: 'theme' },
        },
      ],
    },
    dates: {
      label: 'Dates & Register',
      intro: 'Live status from the Hacked 5.0 landing page:',
      suboptions: [
        {
          id: 'when',
          label: 'Event Dates & Status',
          getReply: () => {
            const home = readLiveHomeInfo();
            const venue = readLiveVenueInfo();
            return `Current Status: ${home.dateText}.\n${home.subtitle ? `${home.subtitle}\n` : ''}Venue: ${venue}\n\nJoin the Priority Waitlist so you get notified as soon as dates and registration links go live.`;
          },
          action: { label: 'Open Priority Waitlist', type: 'notify' },
        },
        {
          id: 'register',
          label: 'How to Get Notified?',
          getReply: () =>
            'Click “Get Notified” on the website (or tap below) to submit your Full Name, Email, and Mobile Number to our Priority Waitlist. You’ll receive registration links as soon as they drop.',
          action: { label: 'Join Priority Waitlist', type: 'notify' },
        },
      ],
    },
    schedule: {
      label: '24H Schedule',
      intro: 'Live 24-Hour Run of Show directly from the website:',
      suboptions: [
        {
          id: 'day1',
          label: 'Day 01 — Launch',
          getReply: () => {
            const day1 = scheduleItems.filter((item) => item.day === 'day1');
            if (!day1.length) return 'Day 01 schedule will be updated shortly.';
            return (
              'Day 01 — Launch:\n' +
              day1.map((item) => `• ${item.time}: ${item.title}`).join('\n')
            );
          },
          action: { label: 'Jump to Schedule', type: 'scroll', target: 'schedule' },
        },
        {
          id: 'day2',
          label: 'Day 02 — Finale',
          getReply: () => {
            const day2 = scheduleItems.filter((item) => item.day === 'day2');
            if (!day2.length) return 'Day 02 schedule will be updated shortly.';
            return (
              'Day 02 — Finale:\n' +
              day2.map((item) => `• ${item.time}: ${item.title}`).join('\n')
            );
          },
          action: { label: 'Jump to Schedule', type: 'scroll', target: 'schedule' },
        },
        {
          id: 'mentoring',
          label: 'Mentoring & Judging',
          getReply: () => {
            const keyRounds = scheduleItems.filter((item) =>
              /mentor|judg|ppt/i.test(`${item.title} ${item.desc}`)
            );
            if (!keyRounds.length) return 'Check the 24-Hour Run of Show section for mentoring and judging slots.';
            return keyRounds
              .map((item) => `• ${item.time} — ${item.title}: ${item.desc}`)
              .join('\n');
          },
          action: { label: 'Jump to Schedule', type: 'scroll', target: 'schedule' },
        },
      ],
    },
    prizes: {
      label: 'Prizes',
      intro: 'Reading live prize details from the Prizes section:',
      suboptions: [
        {
          id: 'prize-list',
          label: 'Current Prize Details',
          getReply: () => {
            const { intro, items } = readLivePrizesInfo();
            if (!items.length) return intro || 'Prize details are currently TBD.';
            return `${intro ? `${intro}\n\n` : ''}${items.join('\n')}`;
          },
          action: { label: 'View Prizes Section', type: 'scroll', target: 'prizes' },
        },
      ],
    },
    sponsors: {
      label: 'Sponsors & Venue',
      intro: 'Live partner & sponsor data from Dimension 04 — Alliances:',
      suboptions: [
        {
          id: 'current-sponsors',
          label: 'Current Sponsors & Partners',
          getReply: () => {
            if (!currentSponsors.length) {
              return 'Current sponsors & partners will be announced here soon.';
            }
            return (
              `Current Sponsors & Partners (${currentSponsors.length}):\n` +
              currentSponsors
                .map((s) => {
                  const linkStr = s.links?.[0]?.url ? ` (${s.links[0].url})` : '';
                  return `• ${s.name} — ${s.role}${linkStr}${s.description ? `\n  ${s.description}` : ''}`;
                })
                .join('\n\n')
            );
          },
          action: { label: 'View Sponsors Section', type: 'scroll', target: 'sponsors' },
        },
        {
          id: 'past-sponsors',
          label: 'Previous Sponsors',
          getReply: () => {
            const names = previousSponsors.map((b) => b.name).filter(Boolean);
            if (!names.length) return 'Check the Previous Sponsors marquee on the website.';
            return `Previous editions were supported by:\n${names.join(', ')}.`;
          },
          action: { label: 'View Brand Slider', type: 'scroll', target: 'sponsors' },
        },
        {
          id: 'venue',
          label: 'Campus & Location',
          getReply: () => `Official Venue:\n${readLiveVenueInfo()}`,
          action: { label: 'Jump to Footer', type: 'scroll', target: 'contact' },
        },
      ],
    },
    team: {
      label: 'Team & Contact',
      intro: 'Live leadership & contact info directly from the website:',
      suboptions: [
        {
          id: 'contacts',
          label: 'Contact Us & Partnerships',
          getReply: () => {
            const list = contactData?.contacts || [];
            const heading = contactData?.heading || 'For any queries or updates, contact us at:';
            if (!list.length) {
              return `${heading}\nEmail: ${socials.email || 'hacked@bmu.edu.in'}`;
            }
            return (
              `${heading}\n` +
              list
                .map(
                  (c) =>
                    `• ${c.name} (${c.role})${c.phone ? ` — ${c.phone}` : ''}${c.email ? ` • ${c.email}` : ''}`
                )
                .join('\n') +
              (socials.email ? `\n\nOfficial Email: ${socials.email}` : '')
            );
          },
          action: { label: 'Jump to Contact Section', type: 'scroll', target: 'contact' },
        },
        {
          id: 'core-team',
          label: 'Core Organizing Team',
          getReply: () => {
            if (!coreTeam.length) return 'Core Organizing Team details are listed in the Teams section.';
            const byDept = new Map();
            coreTeam.forEach((m) => {
              const dept = (m.department || m.role || 'Core Team').trim();
              if (!byDept.has(dept)) byDept.set(dept, []);
              byDept.get(dept).push(m.name);
            });
            return (
              `Core Organizing Team (${coreTeam.length} Leads across ${byDept.size} Departments):\n` +
              Array.from(byDept.entries())
                .map(([dept, names]) => `• ${dept}: ${names.join(', ')}`)
                .join('\n')
            );
          },
          action: { label: 'View Core Team', type: 'scroll', target: 'teams' },
        },
        {
          id: 'socials',
          label: 'Official Socials & Gallery',
          getReply: () =>
            `Connect with HACKED 5.0:\n• Email: ${socials.email || 'hacked@bmu.edu.in'}\n• Instagram & LinkedIn: available on the left glass sidebar and footer.\n• Also check out our Art & Visual Gallery for moments from previous editions!`,
          action: { label: 'Open Visual Gallery', type: 'scroll', target: 'gallery' },
        },
      ],
    },
  };
}

const INITIAL_MESSAGE = {
  sender: 'amy',
  text: 'Hi! I’m Amy, your live Hacked 5.0 guide. I read directly from the website so every answer stays up to date. Pick a topic below:',
};

export default function AmyChatbot({
  onScrollToSection,
  onOpenNotify,
  scheduleItems = [],
  currentSponsors = [],
  previousSponsors = [],
  coreTeam = [],
  contactData,
  socials = {},
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTopic, setActiveTopic] = useState(null);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);

  const wrapperRef = useRef(null);
  const messagesEndRef = useRef(null);

  const topics = buildLiveTopics({
    scheduleItems,
    currentSponsors,
    previousSponsors,
    coreTeam,
    contactData,
    socials,
  });

  // Scroll latest reply into view cleanly inside the bounded chat area
  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, activeTopic, isOpen]);

  // Close Amy when clicking anywhere outside Amy's container or pressing Escape
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelectTopic = (topicKey) => {
    const topic = topics[topicKey];
    if (!topic) return;
    setActiveTopic(topicKey);
    setMessages((prev) => [
      ...prev,
      { sender: 'user', text: topic.label },
      { sender: 'amy', text: topic.intro },
    ]);
  };

  const handleSelectSuboption = (sub) => {
    const liveReply = typeof sub.getReply === 'function' ? sub.getReply() : sub.reply;
    setMessages((prev) => [
      ...prev,
      { sender: 'user', text: sub.label },
      { sender: 'amy', text: liveReply, action: sub.action },
    ]);
  };

  const handleReset = () => {
    setActiveTopic(null);
    setMessages([INITIAL_MESSAGE]);
  };

  const handleAction = (action) => {
    if (!action) return;
    if (action.type === 'notify') {
      setIsOpen(false);
      onOpenNotify?.();
    } else if (action.type === 'scroll' && action.target) {
      setIsOpen(false);
      onScrollToSection?.(action.target);
    }
  };

  const currentTopicData = activeTopic ? topics[activeTopic] : null;

  return (
    <div
      ref={wrapperRef}
      className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 flex flex-col items-end gap-2 sm:gap-2.5 pointer-events-none"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {/* Bounded Chat Popup Window — never overflows screen or overlaps top navbar */}
      {isOpen && (
        <div className="pointer-events-auto w-[calc(100vw-1.5rem)] sm:w-[375px] max-w-[375px] max-h-[calc(100svh-185px)] sm:max-h-[calc(100svh-265px)] rounded-3xl overflow-hidden border border-[#5CE1E6]/35 bg-[#080B14]/94 backdrop-blur-2xl shadow-[0_24px_70px_rgba(0,0,0,0.88),0_0_25px_rgba(92,225,230,0.16)] flex flex-col">
          {/* Header */}
          <div className="shrink-0 px-4 py-3 border-b border-white/10 bg-gradient-to-r from-[#5CE1E6]/10 via-[#B5A1FF]/10 to-[#FF4D8D]/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#5CE1E6] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#5CE1E6]" />
              </span>
              <div>
                <div className="font-cinzel text-sm tracking-[0.14em] text-white uppercase leading-none">
                  AMY <span className="font-mono-code text-[10px] text-[#5CE1E6]">// LIVE GUIDE</span>
                </div>
                <div className="font-mono-code text-[10px] text-slate-400 mt-0.5">
                  Reads Live Website Data
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-2.5 py-1 rounded-full border border-white/15 bg-white/[0.05] text-[10px] font-mono-code uppercase tracking-wider text-slate-300 hover:text-white hover:border-white/35 transition-colors"
                  title="Restart conversation"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-full border border-white/15 bg-white/[0.05] text-slate-300 hover:text-white hover:bg-white/15 flex items-center justify-center text-xs transition-colors"
                aria-label="Close Amy assistant"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Scrollable Conversation Area (strictly bounded, never pushes header/footer off-screen) */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-2.5">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed whitespace-pre-line break-words ${
                    msg.sender === 'user'
                      ? 'bg-[#5CE1E6] text-[#030407] font-semibold rounded-br-sm'
                      : 'bg-white/[0.07] border border-white/12 text-slate-200 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.action && (
                  <button
                    type="button"
                    onClick={() => handleAction(msg.action)}
                    className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5CE1E6]/15 border border-[#5CE1E6]/40 text-[11px] font-mono-code text-[#5CE1E6] hover:bg-[#5CE1E6]/25 transition-colors"
                  >
                    <span>{msg.action.label}</span>
                    <span>→</span>
                  </button>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Fixed Bottom Menu: Options & Sub-Options ONLY (No free-text input) */}
          <div className="shrink-0 p-3 border-t border-white/10 bg-[#060911]/95">
            {!currentTopicData ? (
              <div>
                <div className="font-mono-code text-[10px] tracking-[0.18em] uppercase text-slate-400 mb-2 px-0.5">
                  Select a Topic
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {Object.entries(topics).map(([key, topic]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectTopic(key)}
                      className="px-3 py-2 rounded-xl bg-white/[0.05] border border-white/12 hover:border-[#5CE1E6]/60 hover:bg-[#5CE1E6]/10 text-left text-[11.5px] font-medium text-slate-200 hover:text-white transition-all flex items-center justify-between gap-1"
                    >
                      <span className="truncate">{topic.label}</span>
                      <span className="text-[#5CE1E6] text-[10px] shrink-0">›</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-2 px-0.5">
                  <span className="font-mono-code text-[10px] tracking-[0.18em] uppercase text-[#5CE1E6]">
                    {currentTopicData.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTopic(null)}
                    className="font-mono-code text-[10px] uppercase tracking-wider text-slate-400 hover:text-white transition-colors"
                  >
                    ← All Topics
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-[120px] overflow-y-auto">
                  {currentTopicData.suboptions.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleSelectSuboption(sub)}
                      className="px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/15 hover:border-[#5CE1E6]/70 hover:bg-[#5CE1E6]/15 text-[11px] font-medium text-slate-200 hover:text-white transition-all"
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Docked Clay Robot Launcher — Expands smoothly when clicked */}
      <div className="pointer-events-auto relative flex flex-col items-end">
        {!isOpen && (
          <div className="mb-1.5 px-3 py-1 rounded-full bg-[#0A0E17]/90 border border-[#5CE1E6]/40 text-[10px] font-mono-code tracking-wider text-[#5CE1E6] uppercase shadow-lg">
            • Ask Amy
          </div>
        )}

        <div
          role="button"
          tabIndex={0}
          onClick={() => setIsOpen((prev) => !prev)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsOpen((prev) => !prev);
            }
          }}
          aria-label={isOpen ? 'Close Amy chatbot' : 'Open Amy chatbot'}
          className={`relative rounded-3xl overflow-hidden cursor-pointer border-2 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isOpen
              ? 'w-[138px] h-[108px] sm:w-[215px] sm:h-[175px] border-[#5CE1E6]/70 shadow-[0_18px_46px_rgba(38,43,71,0.55),0_0_24px_rgba(92,225,230,0.2)]'
              : 'w-[96px] h-[80px] sm:w-[138px] sm:h-[112px] border-white/20 hover:border-[#5CE1E6]/65 hover:scale-105 shadow-[0_14px_35px_rgba(0,0,0,0.75)]'
          }`}
        >
          <ClayRobot
            background={{
              top: isOpen ? '#262B47' : '#252B3F',
              floor: isOpen ? '#5A3B58' : '#3C2F47',
              shadow: '#171226',
              shadowDepth: 48,
            }}
            scale={isOpen ? 122 : 108}
            placement={{ x: 0, y: 12, angle: 0, tilt: 0 }}
            animate={true}
            delay={0.2}
            response={{ scope: 'page', headTurn: 6, eyeSlide: 6, follow: 6, hop: 7 }}
            walk={true}
            wave={true}
            glance={5}
            blink={true}
            walkSpeed={5}
            colors={{
              clay: '#7CAEC2',
              visor: '#0D1324',
              eyes: '#5CE1E6',
            }}
            style={{ width: '100%', height: '100%', aspectRatio: 'auto' }}
          />
        </div>
      </div>
    </div>
  );
}
