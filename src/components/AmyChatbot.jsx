import React, { useState, useRef, useEffect } from 'react';
import ClayRobot from './originkit/ui/clay-robot';

const AMY_TOPICS = {
  about: {
    label: 'About & Theme',
    intro: 'Hacked 5.0 is SATA’s flagship All-India 24-hour hackathon at BML Munjal University. Pick a sub-topic to explore:',
    suboptions: [
      {
        id: 'overview',
        label: 'What is Hacked 5.0?',
        reply:
          'HACKED 5.0 is the sole flagship All-India 24-hour Hackathon organized by SATA (Science And Technology Appreciation Club) at BML Munjal University during 67th Milestone × Hero’s Challenge 2027. It brings together 350+ student developers, designers, and engineers from 100+ colleges across India to build functional prototypes from scratch.',
        action: { label: 'View Event Overview', type: 'scroll', target: 'theme' },
      },
      {
        id: 'why-theme',
        label: 'Why “INTO THE UNKNOWN”?',
        reply:
          'SATA chose “INTO THE UNKNOWN” for 3 core reasons:\n1. Breaking Past Predefined Tracks — stepping beyond narrow prompts to build something unseen.\n2. Complete Open-Innovation Freedom — full autonomy across AI, Embedded Systems, FinTech, HealthTech, Sustainability, or cross-disciplinary builds.\n3. A Milestone Leap (5.0) — elevating the technical scale and ambition of the 5th edition.',
        action: { label: 'Read Theme Rationale', type: 'scroll', target: 'theme' },
      },
      {
        id: 'format',
        label: 'Judging & Format',
        reply:
          'Hacked 5.0 uses a Prototype-First, Open-Innovation architecture. Teams are evaluated on working code/hardware, originality, technical execution, and real-world societal/tech impact — not theoretical pitch decks.',
      },
      {
        id: 'fest',
        label: '67th Milestone Fest',
        reply:
          'Hacked 5.0 runs right inside BMU’s flagship techno-cultural fest — 67th Milestone × Hero’s Challenge 2027 — featuring 3,500+ campus footfall, Star Night pro-nights, live concerts, and tech showcases.',
      },
    ],
  },
  dates: {
    label: 'Dates & Register',
    intro: 'Here is everything about official dates, eligibility, and priority registration:',
    suboptions: [
      {
        id: 'when',
        label: 'When are the dates?',
        reply:
          'Official Hacked 5.0 dates are yet to be announced (TBD). Registration links will drop soon on Devfolio & Unstop. Lock your spot on the priority waitlist so you get notified first!',
        action: { label: 'Open Priority Waitlist', type: 'notify' },
      },
      {
        id: 'register',
        label: 'How to register?',
        reply:
          'Registrations will open via Devfolio and Unstop as soon as the official dates drop. Join the Priority Waitlist right now to get instant notification links.',
        action: { label: 'Join Priority Waitlist', type: 'notify' },
      },
      {
        id: 'who',
        label: 'Who can participate?',
        reply:
          'Student developers, designers, engineers, and problem-solvers from colleges and universities across India are welcome to participate on-campus at BML Munjal University.',
      },
    ],
  },
  schedule: {
    label: '24H Schedule',
    intro: 'Clock timings are TBD, so the run of show is mapped in relative hours. Choose a phase:',
    suboptions: [
      {
        id: 'day1',
        label: 'Day 01 (Launch)',
        reply:
          'Day 01 — Launch Flow:\n• Pre-Hack (-3H): Check-In & Onboarding\n• Pre-Hack (-1H): Inaugural Session\n• Hour 00 – 01.5: Hacking Starts\n• Hour 01.5 – 02: Lunch Break\n• Hour 02 – 05: Hacking Continues\n• Hour 05 – 07: Mentoring Session\n• Hour 07 – 10: Dinner Break & Star Night\n• Hour 10 – 12: Late-Night Hacking',
        action: { label: 'Jump to Schedule', type: 'scroll', target: 'schedule' },
      },
      {
        id: 'day2',
        label: 'Day 02 (Finale)',
        reply:
          'Day 02 — Finale Flow:\n• Hour 12 – 14.5: Overnight Hacking & Midnight Snacks\n• Hour 14.5 – 20: Final Hacking Sprint\n• Hour 20 – 21: Morning Snacks\n• Hour 21 – 23: Idea PPT Preparation\n• Hour 23 – 24.5: Judging Phase 1\n• Hour 24.5 – 25: High Tea\n• Hour 25 – 26: Judging Phase 2\n• Hour 26 – 28: Lunch & Closing Ceremony\n• Hour 29.5: Checkout & Departure',
        action: { label: 'Jump to Schedule', type: 'scroll', target: 'schedule' },
      },
      {
        id: 'mentoring',
        label: 'Mentoring & Judging',
        reply:
          'You get a dedicated 1-on-1 Mentoring Session at Hour 05–07 for architecture feedback, followed by two evaluation rounds on Day 02: Judging Phase 1 (Hour 23–24.5) for shortlisting and Judging Phase 2 (Hour 25–26) for live finalist demos before the grand jury.',
        action: { label: 'Jump to Schedule', type: 'scroll', target: 'schedule' },
      },
    ],
  },
  prizes: {
    label: 'Prizes & Perks',
    intro: 'Exact cash prize figures will be unveiled alongside the official dates. Explore rewards:',
    suboptions: [
      {
        id: 'tiers',
        label: 'Winner Tiers',
        reply:
          '• 1st Place (Architect of the Unknown): Top cash bounty, champion trophy, pro-tier dev tools, stage spotlight at 67th Milestone, and fast-track incubation.\n• 2nd Place: Cash prize, software licenses, official merch, cloud credits & partner goodies.\n• 3rd Place (Prism Vanguard): Cash reward, cloud & IDE credits, swag kit & track awards.',
        action: { label: 'View Prizes Section', type: 'scroll', target: 'prizes' },
      },
      {
        id: 'incubation',
        label: 'ACIC-BMU Incubation',
        reply:
          'The Grand Champion team receives a direct incubation mentorship opportunity with the ACIC-BMU Foundation to help turn their hackathon prototype into a real-world venture.',
        action: { label: 'View Prizes Section', type: 'scroll', target: 'prizes' },
      },
    ],
  },
  sponsors: {
    label: 'Sponsors & Venue',
    intro: 'Looking to partner with Hacked 5.0 or visit BMU? Pick an option:',
    suboptions: [
      {
        id: 'tiers',
        label: 'Sponsorship Tiers',
        reply:
          '4 Official Partnership Tiers:\n• Title (₹50,000): Exclusive naming rights, 2 standees, booth, keynote/workshop slot, 3 social posts + reel.\n• Platinum (₹35,000): Booth, 1 standee, merch logo, product demo slot, 2 posts + reel.\n• Gold (₹20,000): Website, merch & poster branding, 1 social post.\n• Silver (₹10,000): Website & poster branding, highlight video credit.',
        action: { label: 'View Sponsorships', type: 'scroll', target: 'sponsors' },
      },
      {
        id: 'past',
        label: 'Past Sponsors',
        reply:
          'Previous editions were trusted by AWS, JetBrains, Devfolio, Unstop, Red Bull, Matic (Polygon), Sentry, Balsamiq, Bugsee, Coding Blocks, CodeChef, and ACIC-BMU.',
        action: { label: 'View Brand Slider', type: 'scroll', target: 'sponsors' },
      },
      {
        id: 'venue',
        label: 'Campus & Location',
        reply:
          'Hosted on-campus at BML Munjal University (A Hero Group Initiative — NAAC ‘A’ Grade & NIRF Ranked), NH-48, Kapriwas, Gurugram, Haryana.',
      },
    ],
  },
  team: {
    label: 'Team & Contact',
    intro: 'Need to reach the student leadership team directly? Choose an option:',
    suboptions: [
      {
        id: 'leads',
        label: 'Core Organizing Team',
        reply:
          'For any queries or updates, reach our leadership directly:\n• Devansh Malik (President): +91 9416102626 • devansh.malik.24cse@bmu.edu.in\n• Janya Sharma (Vice-President): +91 9695330044 • janya.sharma.25cse@bmu.edu.in\n• Rishita Roy (Sponsorship Lead): +91 7004387049 • rishita.roy.25cse@bmu.edu.in\n• Vedansh Mer (Sponsorship POC): +91 9557687953 • vedansh.mer.24cse@bmu.edu.in',
        action: { label: 'Jump to Contact Section', type: 'scroll', target: 'contact' },
      },
      {
        id: 'socials',
        label: 'Official Socials & Gallery',
        reply:
          'Follow Hacked 5.0 on Instagram and LinkedIn via the left glass sidebar or footer, and explore moments from past editions in our Art & Visual Gallery!',
        action: { label: 'Open Visual Gallery', type: 'scroll', target: 'gallery' },
      },
    ],
  },
};

const INITIAL_MESSAGE = {
  sender: 'amy',
  text: 'Hi! I’m Amy, your Hacked 5.0 guide. Choose a topic below to explore accurate details about the event:',
};

export default function AmyChatbot({ onScrollToSection, onOpenNotify }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTopic, setActiveTopic] = useState(null);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);

  const wrapperRef = useRef(null);
  const messagesEndRef = useRef(null);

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
    const topic = AMY_TOPICS[topicKey];
    if (!topic) return;
    setActiveTopic(topicKey);
    setMessages((prev) => [
      ...prev,
      { sender: 'user', text: topic.label },
      { sender: 'amy', text: topic.intro },
    ]);
  };

  const handleSelectSuboption = (sub) => {
    setMessages((prev) => [
      ...prev,
      { sender: 'user', text: sub.label },
      { sender: 'amy', text: sub.reply, action: sub.action },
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

  const currentTopicData = activeTopic ? AMY_TOPICS[activeTopic] : null;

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
                  AMY <span className="font-mono-code text-[10px] text-[#5CE1E6]">// GUIDE</span>
                </div>
                <div className="font-mono-code text-[10px] text-slate-400 mt-0.5">
                  Verified Hacked 5.0 Info
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleReset}
                title="Reset conversation"
                aria-label="Reset conversation"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors text-xs"
              >
                ↺
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Amy chat"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors text-xs"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Scrollable Messages Area */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5 text-xs sm:text-[12.5px] leading-relaxed">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 whitespace-pre-line ${
                    msg.sender === 'user'
                      ? 'bg-[#5CE1E6] text-[#030407] font-semibold rounded-br-sm'
                      : 'bg-white/[0.06] border border-white/10 text-slate-200 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.action && (
                  <button
                    type="button"
                    onClick={() => handleAction(msg.action)}
                    className="mt-1.5 px-3 py-1 rounded-full bg-[#5CE1E6]/15 border border-[#5CE1E6]/40 text-[#5CE1E6] hover:bg-[#5CE1E6] hover:text-[#030407] font-mono-code text-[10px] uppercase tracking-wider transition-colors"
                  >
                    {msg.action.label} →
                  </button>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Options & Sub-Options Panel (No free-text input) */}
          <div className="shrink-0 p-3 border-t border-white/10 bg-[#05070D]/80">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono-code text-[9.5px] tracking-[0.2em] uppercase text-slate-400">
                {currentTopicData ? `${currentTopicData.label} • Sub-Topics` : 'Select a Topic'}
              </span>
              {currentTopicData && (
                <button
                  type="button"
                  onClick={() => setActiveTopic(null)}
                  className="font-mono-code text-[10px] text-[#5CE1E6] hover:underline uppercase tracking-wider"
                >
                  ← All Topics
                </button>
              )}
            </div>

            {!currentTopicData ? (
              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(AMY_TOPICS).map(([key, topic]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectTopic(key)}
                    className="px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-[#5CE1E6]/20 border border-white/10 hover:border-[#5CE1E6]/55 text-[11px] font-mono-code text-slate-200 hover:text-white transition-all text-left truncate"
                  >
                    {topic.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {currentTopicData.suboptions.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleSelectSuboption(sub)}
                    className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-[#5CE1E6]/20 border border-white/12 hover:border-[#5CE1E6]/60 text-[11px] font-mono-code text-slate-200 hover:text-white transition-all"
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Clay Robot Launcher ("Amy") */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
        {!isOpen && (
          <div className="px-3 py-1 rounded-full bg-[#080B14]/90 border border-[#5CE1E6]/40 backdrop-blur-md shadow-lg font-mono-code text-[10px] tracking-widest uppercase text-[#5CE1E6] flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5CE1E6] animate-pulse" />
            <span>Ask Amy</span>
          </div>
        )}
        <div
          onClick={() => setIsOpen((prev) => !prev)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsOpen((prev) => !prev);
            }
          }}
          aria-label={isOpen ? 'Close Amy chatbot' : 'Open Amy chatbot'}
          title="Tap Amy to explore Hacked 5.0!"
          className={`relative rounded-2xl sm:rounded-3xl overflow-hidden border transition-all duration-500 ease-out cursor-pointer ${
            isOpen
              ? 'w-[144px] h-[108px] sm:w-[220px] sm:h-[164px] border-[#9E587C]/60 shadow-[0_18px_50px_rgba(74,59,120,0.35),0_0_24px_rgba(92,225,230,0.2)]'
              : 'w-[104px] h-[80px] sm:w-[164px] sm:h-[124px] border-[#5CE1E6]/40 hover:border-[#9E587C]/70 hover:scale-[1.04] shadow-[0_14px_40px_rgba(0,0,0,0.75),0_0_18px_rgba(74,59,120,0.3)]'
          }`}
        >
          <ClayRobot
            background={{
              top: '#262B47',
              bottom: '#5A3B58',
              shadow: '#121526',
              shadowDepth: 65,
            }}
            colors={{
              clay: '#7CAEC2',
              visor: '#0D1324',
              eyes: '#5CE1E6',
            }}
            scale={isOpen ? 110 : 102}
            placement={{ x: 0, y: 0, angle: 0, tilt: 0 }}
            animate={true}
            delay={0.2}
            response={{
              track: 'page',
              headTurn: 7,
              eyeTravel: 6,
              followSpeed: 6,
              hop: 6,
            }}
            walk={true}
            walkSpeed={5}
            wave={true}
            glance={5}
            blink={true}
            advanced={{
              eyeGlow: 0.9,
              sunStrength: 1.15,
              skyStrength: 1.1,
            }}
            style={{ width: '100%', height: '100%' }}
          />
        </div>
      </div>
    </div>
  );
}
