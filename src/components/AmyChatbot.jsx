import React, { useState, useRef, useEffect } from 'react';
import ClayRobot from './originkit/ui/clay-robot';

const QUICK_QUESTIONS = [
  'When are the dates?',
  '24-Hour schedule?',
  'Tracks & themes?',
  'Prizes & bounties?',
  'Venue & location?',
  'Sponsorship tiers?',
  'Contact & team?',
];

function getAmyReply(rawInput) {
  const q = rawInput.toLowerCase().trim();

  if (/\b(hi|hello|hey|yo|hola|sup|namaste)\b/.test(q) && q.length < 25) {
    return {
      text: "Hey there! I'm Amy, your Hacked 5.0 guide! Ask me anything about the dates, 24-hour schedule, open innovation tracks, prizes, venue, sponsorships, or how to reach the core team.",
    };
  }

  if (/(who are you|your name|what are you|about amy|amy)/.test(q)) {
    return {
      text: "I'm Amy — a ray-marched clay robot hanging out at BML Munjal University for Hacked 5.0: Into the Unknown! Tap me to make me hop, or ask me anything about the hackathon.",
    };
  }

  if (/(date|when|register|registration|devfolio|unstop|waitlist|notify|sign ?up|apply)/.test(q)) {
    return {
      text: "Official Hacked 5.0 dates are yet to be announced (TBD), and registration links will drop soon on Devfolio & Unstop. You can lock priority notification right now so you're the first to know!",
      action: { label: 'Open Priority Waitlist', type: 'notify' },
    };
  }

  if (/(schedule|timeline|24|hour|run of show|day 1|day 2|itinerary|flow|midnight|judging)/.test(q)) {
    return {
      text: "Hacked 5.0 runs as a non-stop 24-hour sprint:\n• T-02:00 HRS: Check-In & Onboarding at BMU Campus\n• 00:00 HRS: Opening Ceremony & Hacking Begins\n• 08:00 HRS: Mentorship Checkpoint & Midnight Fuel\n• 18:00 HRS: Pre-Final Judging & Prototype Freeze\n• FINALE: Grand Stage Demos & Award Ceremony",
      action: { label: 'Jump to Schedule', type: 'scroll', target: 'schedule' },
    };
  }

  if (/(track|theme|problem|topic|domain|ai|web3|fintech|hardware|open innovation|idea|mentor)/.test(q)) {
    return {
      text: "Hacked 5.0 follows an Open Innovation format — zero rigid problem boxes! Build across Generative AI, Web3, FinTech, Sustainability, HealthTech, Deep Hardware, or any bold frontier. You'll also get 1-on-1 mentorship from industry engineers, founders, and ACIC-BMU incubation mentors.",
    };
  }

  if (/(prize|bounty|bounties|reward|win|winner|cash|pool|award)/.test(q)) {
    return {
      text: "We're rewarding audacious engineering, sleek execution, and real-world impact across 1st, 2nd, and 3rd Place plus track bounties and incubation support. Exact prize pool figures will be unveiled alongside the official dates!",
      action: { label: 'View Prizes Section', type: 'scroll', target: 'prizes' },
    };
  }

  if (/(venue|where|location|campus|bmu|bml|munjal|gurugram|gurgaon|haryana|address|college)/.test(q)) {
    return {
      text: "Hacked 5.0 is hosted on-campus at BML Munjal University (A Hero Group Initiative — NAAC 'A' Grade & NIRF Ranked), NH-48, Kapriwas, Gurugram, Haryana, during our flagship annual fest: 67th Milestone × Hero's Challenge (3,500+ footfall)!",
    };
  }

  if (/(sponsor|partner|tier|title|platinum|gold|silver|price|cost|past sponsor|aws|jetbrains)/.test(q)) {
    return {
      text: "We offer 4 Sponsorship Tiers:\n• Title: ₹50,000 (Exclusive naming rights, 2 standees, booth, keynote)\n• Platinum: ₹35,000 (Booth, merch logo, product demo)\n• Gold: ₹20,000 (Website & merch branding, social post)\n• Silver: ₹10,000 (Core ecosystem visibility)\nPast sponsors include AWS, JetBrains, Devfolio, Unstop, Red Bull, Polygon, Sentry & ACIC-BMU.",
      action: { label: 'View Sponsorships', type: 'scroll', target: 'sponsors' },
    };
  }

  if (/(contact|team|organizer|president|phone|email|call|reach|devansh|janya|rishita|lead|social|instagram|linkedin)/.test(q)) {
    return {
      text: "You can reach the Hacked 5.0 Core Team directly:\n• Devansh Malik (President): +91 94161 02626 • devansh.malik.24cse@bmu.edu.in\n• Janya Sharma (Vice-President): +91 96953 30044 • janya.sharma.25cse@bmu.edu.in\n• Rishita Roy (Sponsorship Lead): +91 70043 87049 • rishita.roy.25cse@bmu.edu.in",
      action: { label: 'Meet the Core Team', type: 'scroll', target: 'teams' },
    };
  }

  if (/(67th|milestone|fest|festival|concert|pro-night|hacker|how many|stats|participants)/.test(q)) {
    return {
      text: "Hacked 5.0 brings together 350+ national hackers from 100+ colleges & universities for 24 hours of non-stop building — right inside 67th Milestone × Hero's Challenge with 3,500+ fest footfall, live concerts, pro-nights, and tech workshops!",
    };
  }

  if (/(gallery|photo|art|visual|pictures)/.test(q)) {
    return {
      text: "Check out our interactive Art & Visual Gallery with liquid-glass refraction right below the Event Highlights!",
      action: { label: 'Open Visual Gallery', type: 'scroll', target: 'gallery' },
    };
  }

  return {
    text: "Great question! I know all about Hacked 5.0's dates & waitlist, 24-hour schedule, open innovation tracks, prizes, BMU Gurugram venue, sponsorship tiers, and core team contacts. Try tapping one of the quick prompts below or ask about any of those!",
  };
}

export default function AmyChatbot({ onScrollToSection, onOpenNotify }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      sender: 'amy',
      text: "Hi! I'm Amy, your Hacked 5.0 clay-bot guide. Tap a quick topic below or ask me anything about the hackathon!",
    },
  ]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const sendQuestion = (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;

    const reply = getAmyReply(trimmed);
    setMessages((prev) => [
      ...prev,
      { sender: 'user', text: trimmed },
      { sender: 'amy', text: reply.text, action: reply.action },
    ]);
    setInput('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleAction = (action) => {
    if (!action) return;
    if (action.type === 'notify') {
      setIsOpen(false);
      onOpenNotify?.();
    } else if (action.type === 'scroll' && action.target) {
      onScrollToSection?.(action.target);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-3 pointer-events-none">
      {/* Chat Popup Window */}
      {isOpen && (
        <div className="pointer-events-auto w-[330px] sm:w-[385px] max-w-[calc(100vw-2rem)] rounded-3xl overflow-hidden border border-[#5CE1E6]/35 bg-[#080B14]/92 backdrop-blur-2xl shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_25px_rgba(92,225,230,0.16)] flex flex-col">
          {/* Header */}
          <div className="px-4 py-3.5 border-b border-white/10 bg-gradient-to-r from-[#5CE1E6]/10 via-[#B5A1FF]/10 to-[#FF4D8D]/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#5CE1E6] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#5CE1E6]" />
              </span>
              <div>
                <div className="font-cinzel text-sm font-bold tracking-[0.14em] text-white uppercase">
                  AMY <span className="font-mono-code text-[10px] text-[#5CE1E6] font-normal">// HACKED 5.0</span>
                </div>
                <div className="font-mono-code text-[10px] text-slate-400">
                  Interactive Event Guide • Ask anything
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close Amy chat"
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors text-xs"
            >
              ✕
            </button>
          </div>

          {/* Messages */}
          <div className="p-4 space-y-3 max-h-[240px] overflow-y-auto text-xs sm:text-[13px] leading-relaxed">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 whitespace-pre-line ${
                    msg.sender === 'user'
                      ? 'bg-[#5CE1E6] text-[#030407] font-medium rounded-br-sm'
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

          {/* Quick Question Chips */}
          <div className="px-3.5 pb-2.5 flex flex-wrap gap-1.5 border-t border-white/5 pt-2.5">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendQuestion(q)}
                className="px-2.5 py-1 rounded-full bg-white/[0.05] hover:bg-[#5CE1E6]/20 border border-white/10 hover:border-[#5CE1E6]/50 text-[10px] font-mono-code text-slate-300 hover:text-white transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form onSubmit={handleSubmit} className="p-3 pt-1 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Amy about Hacked 5.0..."
              className="flex-1 px-3.5 py-2 rounded-full bg-[#030407] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#5CE1E6]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#5CE1E6] hover:bg-white text-[#030407] font-bold font-mono-code text-[11px] uppercase tracking-wider transition-colors shrink-0"
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* Clay Robot Launcher ("Amy") */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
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
          title="Tap Amy to chat about Hacked 5.0!"
          className={`relative rounded-3xl overflow-hidden border transition-all duration-500 ease-out cursor-pointer ${
            isOpen
              ? 'w-[210px] h-[160px] sm:w-[250px] sm:h-[190px] border-[#9E587C]/60 shadow-[0_18px_50px_rgba(74,59,120,0.35),0_0_24px_rgba(92,225,230,0.2)]'
              : 'w-[136px] h-[104px] sm:w-[164px] sm:h-[124px] border-[#5CE1E6]/40 hover:border-[#9E587C]/70 hover:scale-[1.04] shadow-[0_14px_40px_rgba(0,0,0,0.75),0_0_18px_rgba(74,59,120,0.3)]'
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
            scale={isOpen ? 112 : 102}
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
