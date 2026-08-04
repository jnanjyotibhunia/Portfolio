import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useSpring } from "framer-motion";

/* ══════════════════════════════════════════════════════
   GLOBAL STYLES + FONTS
══════════════════════════════════════════════════════ */
(() => {
  if (document.getElementById("jj-styles")) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap";
  document.head.appendChild(l);

  const s = document.createElement("style");
  s.id = "jj-styles";
  s.textContent = `
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { font-family: 'Inter', -apple-system, sans-serif; overflow: hidden; }

    /* ── Scrollbar ── */
    ::-webkit-scrollbar { width: 3px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(128,128,128,0.25); border-radius: 4px; }
    ::-webkit-scrollbar-thumb:hover { background: rgba(128,128,128,0.4); }

    /* ── Grain overlay (dark mode) ── */
    .grain::after {
      content: '';
      position: fixed; inset: 0; z-index: 999; pointer-events: none;
      background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E");
      background-size: 128px;
      opacity: 0.55;
    }
    .grain-light::after { opacity: 0.18; }

    /* ── Glow pulse on name (dark) ── */
    @keyframes glow-pulse {
      0%, 100% { text-shadow: 0 0 40px rgba(255,255,255,0.06); }
      50%       { text-shadow: 0 0 80px rgba(255,255,255,0.14); }
    }
    .glow-name { animation: glow-pulse 4s ease-in-out infinite; }

    /* ── Glow pulse on name (light) ── */
    @keyframes glow-pulse-light {
      0%, 100% { text-shadow: 0 0 40px rgba(0,0,0,0.05); }
      50%       { text-shadow: 0 0 80px rgba(0,0,0,0.12); }
    }
    .glow-name-light { animation: glow-pulse-light 4s ease-in-out infinite; }

    /* ── Badge glow (dark) ── */
    @keyframes badge-glow-dark {
      0%, 100% { box-shadow: 0 0 0 0 rgba(255,255,255,0), 0 0 8px 2px rgba(255,255,255,0.04); }
      50%       { box-shadow: 0 0 0 3px rgba(255,255,255,0.05), 0 0 22px 7px rgba(255,255,255,0.09); }
    }
    .badge-glow-dark { animation: badge-glow-dark 3s ease-in-out infinite; }

    /* ── Badge glow (light) ── */
    @keyframes badge-glow-light {
      0%, 100% { box-shadow: 0 0 0 0 rgba(0,0,0,0), 0 0 6px 1px rgba(0,0,0,0.03); }
      50%       { box-shadow: 0 0 0 3px rgba(0,0,0,0.04), 0 0 18px 6px rgba(0,0,0,0.08); }
    }
    .badge-glow-light { animation: badge-glow-light 3s ease-in-out infinite; }

    /* ── Green blinking dot ── */
    @keyframes green-blink {
      0%, 49% { opacity: 1; box-shadow: 0 0 0 0 rgba(34,197,94,0.8), 0 0 8px 3px rgba(34,197,94,0.5); }
      50%, 100%{ opacity: 0; box-shadow: none; }
    }
    @keyframes green-ring {
      0%   { transform: scale(1);   opacity: 0.7; }
      100% { transform: scale(2.8); opacity: 0;   }
    }
    .dot-green {
      background: #22c55e !important;
      box-shadow: 0 0 6px 2px rgba(34,197,94,0.55);
      animation: green-blink 1.2s step-start infinite;
    }
    .dot-green::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 50%;
      background: #22c55e;
      animation: green-ring 1.8s ease-out infinite;
    }

    /* ── Sidebar active indicator ── */
    .nav-active-pill {
      position: absolute; left: 0; top: 50%; transform: translateY(-50%);
      width: 3px; height: 60%; border-radius: 0 3px 3px 0;
    }

    /* ── Input focus ring ── */
    input:focus, textarea:focus {
      box-shadow: 0 0 0 2px rgba(0,0,0,0.12) !important;
    }

    /* ── Button hover underline ── */
    .nav-link {
      position: relative;
      padding-bottom: 1px;
    }
    .nav-link::after {
      content: '';
      position: absolute; bottom: -2px; left: 0;
      width: 0; height: 1px;
      background: currentColor;
      transition: width 0.25s ease;
    }
    .nav-link:hover::after { width: 100%; }
  `;
  document.head.appendChild(s);
})();

/* ══════════════════════════════════════════════════════
   SMOOTH SCROLL (RAF inertia)
══════════════════════════════════════════════════════ */
function useSmoothScroll(ref) {
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let target = 0, cur = 0, raf = null;
    const wheel = e => {
      e.preventDefault();
      target = Math.max(0, Math.min(target + e.deltaY * 0.85, el.scrollHeight - el.clientHeight));
    };
    const tick = () => {
      const d = target - cur;
      cur += Math.abs(d) < 0.08 ? (target - cur) : d * 0.088;
      el.scrollTop = cur;
      raf = requestAnimationFrame(tick);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    raf = requestAnimationFrame(tick);
    return () => { el.removeEventListener("wheel", wheel); cancelAnimationFrame(raf); };
  }, []);
}

function useIsMobile(bp = 768) {
  const [m, setM] = useState(() => window.innerWidth < bp);
  useEffect(() => {
    const h = () => setM(window.innerWidth < bp);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, [bp]);
  return m;
}

/* ══════════════════════════════════════════════════════
   DESIGN TOKENS
══════════════════════════════════════════════════════ */
const T = {
  dark: {
    bg:        "#080808",
    bgSidebar: "#0c0c0c",
    bgCard:    "#111111",
    bgInput:   "#111111",
    border:    "rgba(255,255,255,0.07)",
    borderHover:"rgba(255,255,255,0.15)",
    text:      "#f2f2f2",
    textMuted: "#666666",
    textSub:   "#444444",
    navItem:   "#888888",
    navActive: "#f2f2f2",
    navActiveBg:"rgba(255,255,255,0.06)",
    badge:     { bg:"rgba(255,255,255,0.08)", text:"#aaa" },
    tag:       { bg:"rgba(255,255,255,0.05)", border:"rgba(255,255,255,0.09)", text:"#bbb" },
    btn:       { bg:"#f2f2f2", text:"#080808" },
    btnGhost:  { border:"rgba(255,255,255,0.15)", text:"#f2f2f2" },
    scrollbar: "rgba(255,255,255,0.08)",
  },
  light: {
    bg:         "#ffffff",
    bgSidebar:  "#fafafa",
    bgCard:     "#f4f4f5",
    bgInput:    "#ffffff",
    border:     "rgba(0,0,0,0.08)",
    borderHover:"rgba(0,0,0,0.22)",
    text:       "#09090b",
    textMuted:  "#3f3f46",
    textSub:    "#a1a1aa",
    navItem:    "#27272a",
    navActive:  "#09090b",
    navActiveBg:"rgba(0,0,0,0.06)",
    badge:      { bg:"rgba(0,0,0,0.05)", text:"#18181b" },
    tag:        { bg:"rgba(0,0,0,0.04)", border:"rgba(0,0,0,0.1)", text:"#18181b" },
    btn:        { bg:"#09090b", text:"#ffffff" },
    btnGhost:   { border:"rgba(0,0,0,0.2)", text:"#09090b" },
    scrollbar:  "rgba(0,0,0,0.12)",
  },
};

const F = "'Inter', -apple-system, sans-serif";
const SIDEBAR_W = 252;

/* ══════════════════════════════════════════════════════
   DATA
══════════════════════════════════════════════════════ */
const SITE  = "Jnanjyoti.dev";
const PAGES = ["home","about","projects","skills","experience","education","contact"];
const LABELS = {
  home:"Introduction", about:"About Me", projects:"Projects",
  skills:"Skills & Tools", experience:"Experience",
  education:"Education", contact:"Contact",
};
const PROJECTS = [
  {
    title: "Triply",
    sub: "AI-powered Trip Planner",
    stack: ["React.js", "Tailwind CSS", "Gemini API", "Firebase", "Google Places API"],
    liveLink: "#",
    desc: "A smart trip planning web app that leverages AI to generate personalized travel itineraries based on user input like budget, location, and preferences.",
    bullets: [
      "Built a smart trip planning web app that leverages AI to generate personalized travel itineraries based on user input like budget, location, and preferences.",
      "Integrated Gemini AI API to produce personalized, context-aware itineraries, and connected Google Places API for real-time location suggestions, hotel information, place photos, and day-wise trip plans.",
      "Implemented user authentication and data storage with Firebase, and designed a responsive UI using Tailwind CSS and ShadCN UI for a smooth, cross-device experience.",
    ],
  },
  {
    title: "NextHire",
    sub: "Full-Stack Job Portal",
    stack: ["React.js", "Tailwind CSS", "Supabase", "Clerk Auth", "shadcn/ui"],
    liveLink: "#",
    desc: "A role-based job marketplace where recruiters can post and manage jobs and candidates can search, filter, apply, and save listings.",
    bullets: [
      "Developed a role-based job marketplace where recruiters can post and manage jobs and candidates can search, filter, apply, and save listings, secured with Clerk authentication integrated into Supabase Row-Level Security.",
      "Worked with Supabase backend to perform relational queries, filtering, and real-time CRUD operations, integrating multiple tables (jobs, companies, applications, saved_jobs) through the Supabase JavaScript client.",
    ],
  },
  {
    title: "Car Rental Management System",
    sub: "Salesforce Platform App",
    stack: ["Salesforce", "Apex", "Flow", "REST API", "SOQL", "LWC"],
    liveLink: "#",
    desc: "A full-fledged car rental system on Salesforce to manage car listings, bookings, payments, and availability with role-based security.",
    bullets: [
      "Designed and developed a full-fledged car rental system on Salesforce using Apex, Flows, and SOQL to manage car listings, bookings, payments, and availability.",
      "Ensured data integrity with validation rules, date-overlap logic, and role-based security configuration.",
      "Built an Experience Cloud site for community login, enabling external user access.",
    ],
  },
];
const SKILL_GROUPS = [
  {
    category: "Languages",
    skills: [
      { name:"C++",         color:"#00599C", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22.394 6c-.167-.29-.398-.543-.652-.69L12.926.22c-.509-.294-1.34-.294-1.848 0L2.26 5.31c-.508.293-.923 1.013-.923 1.6v10.18c0 .294.104.62.271.91.167.29.398.543.652.69l8.816 5.09c.508.293 1.34.293 1.848 0l8.816-5.09c.254-.147.485-.4.652-.69.167-.29.27-.616.27-.91V6.91c.003-.294-.1-.62-.268-.91zM12 19.109c-3.92 0-7.109-3.189-7.109-7.109S8.08 4.891 12 4.891c2.455 0 4.605 1.254 5.857 3.153l-2.923 1.692C14.348 8.645 13.231 8.01 12 8.01c-2.207 0-3.99 1.783-3.99 3.99S9.793 16 12 16c1.23 0 2.34-.638 2.937-1.587l2.929 1.694C16.602 17.853 14.455 19.109 12 19.109zm7.309-5.093h-.616v.625h-.62v-.625h-.617v-.619h.617v-.616h.62v.616h.616v.619zm2.22 0h-.616v.625h-.62v-.625h-.617v-.619h.617v-.616h.62v.616h.616v.619z"/></svg>` },
      { name:"Java",        color:"#ED8B00", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.851 18.56s-.917.534.653.714c1.902.218 2.874.187 4.969-.211 0 0 .552.346 1.321.646-4.699 2.013-10.633-.118-6.943-1.149M8.276 15.933s-1.028.761.542.924c2.032.209 3.636.227 6.413-.308 0 0 .384.389.987.602-5.679 1.661-12.007.13-7.942-1.218M13.116 11.475c1.158 1.333-.304 2.533-.304 2.533s2.939-1.518 1.589-3.418c-1.261-1.772-2.228-2.652 3.007-5.688 0 .001-8.216 2.051-4.292 6.573M19.33 20.504s.679.559-.747.991c-2.712.822-11.288 1.069-13.669.033-.856-.373.75-.89 1.254-.998.527-.114.828-.093.828-.093-.953-.671-6.156 1.317-2.643 1.887 9.58 1.553 17.462-.7 14.977-1.82M9.292 13.21s-4.362 1.036-1.544 1.412c1.189.159 3.561.123 5.77-.062 1.806-.152 3.618-.477 3.618-.477s-.637.272-1.098.587c-4.429 1.165-12.986.623-10.522-.568 2.082-1.006 3.776-.892 3.776-.892M17.116 17.584c4.503-2.34 2.421-4.589.968-4.285-.355.074-.515.138-.515.138s.132-.207.385-.297c2.875-1.011 5.086 2.981-.928 4.562 0-.001.07-.062.09-.118M14.401 0s2.494 2.494-2.365 6.33c-3.896 3.077-.888 4.832-.001 6.836-2.274-2.053-3.943-3.858-2.824-5.543 1.647-2.469 6.209-3.666 5.19-7.623M9.734 23.924c4.322.277 10.959-.153 11.116-2.198 0 0-.302.775-3.572 1.391-3.688.694-8.239.613-10.937.168 0-.001.553.457 3.393.639"/></svg>` },
      { name:"JavaScript",  color:"#F7DF1E", dark:true, icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M0 0h24v24H0V0zm22.034 18.276c-.175-1.095-.888-2.015-3.003-2.873-.736-.345-1.554-.585-1.797-1.14-.091-.33-.105-.51-.046-.705.15-.646.915-.84 1.515-.66.39.12.75.42.976.9 1.034-.676 1.034-.676 1.755-1.125-.27-.42-.404-.601-.586-.78-.63-.705-1.469-1.065-2.834-1.034l-.705.089c-.676.165-1.32.525-1.71 1.005-1.14 1.291-.811 3.541.569 4.471 1.365 1.02 3.361 1.244 3.616 2.205.24 1.17-.87 1.545-1.966 1.41-.811-.18-1.26-.586-1.755-1.336l-1.83 1.051c.21.48.45.689.81 1.109 1.74 1.756 6.09 1.666 6.871-1.004.029-.09.24-.705.074-1.65l.046.067zm-8.983-7.245h-2.248c0 1.938-.009 3.864-.009 5.805 0 1.232.063 2.363-.138 2.711-.33.689-1.18.601-1.566.48-.396-.196-.597-.466-.83-.855-.063-.105-.11-.196-.127-.196l-1.825 1.125c.305.63.75 1.172 1.324 1.517.855.51 2.004.675 3.207.405.783-.226 1.458-.691 1.811-1.411.51-.93.402-2.07.397-3.346.012-2.054 0-4.109 0-6.179l.004-.056z"/></svg>` },
      { name:"SQL",         color:"#4479A1", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.477 2 2 4.477 2 7.5v9C2 19.523 6.477 22 12 22s10-2.477 10-5.5v-9C22 4.477 17.523 2 12 2zm0 2c4.796 0 8 1.986 8 3.5S16.796 11 12 11 4 9.014 4 7.5 7.204 4 12 4zm0 16c-4.796 0-8-1.986-8-3.5V14c1.681 1.216 4.608 2 8 2s6.319-.784 8-2v2.5c0 1.514-3.204 3.5-8 3.5zm0-6c-4.796 0-8-1.986-8-3.5V8c1.681 1.216 4.608 2 8 2s6.319-.784 8-2v2.5c0 1.514-3.204 3.5-8 3.5z"/></svg>` },
    ]
  },
  {
    category: "Frontend",
    skills: [
      { name:"HTML5",       color:"#E34F26", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M1.5 0h21l-1.91 21.563L11.977 24l-8.564-2.438L1.5 0zm7.031 9.75l-.232-2.718 10.059.003.23-2.622L5.412 4.41l.698 8.01h9.126l-.326 3.426-2.91.804-2.955-.81-.188-2.11H6.248l.33 4.171L12 19.351l5.379-1.443.744-8.157H8.531z"/></svg>` },
      { name:"CSS3",        color:"#1572B6", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M1.5 0h21l-1.91 21.563L11.977 24l-8.565-2.438L1.5 0zm17.09 4.413L5.41 4.41l.213 2.622 10.125.002-.255 2.716h-6.64l.24 2.573h6.182l-.366 3.523-2.91.804-2.956-.81-.188-2.11h-2.61l.29 3.855L12 19.288l5.373-1.53L18.59 4.414z"/></svg>` },
      { name:"React.js",    color:"#61DAFB", dark:true, icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14.23 12.004a2.236 2.236 0 0 1-2.235 2.236 2.236 2.236 0 0 1-2.236-2.236 2.236 2.236 0 0 1 2.235-2.236 2.236 2.236 0 0 1 2.236 2.236zm2.648-10.69c-1.346 0-3.107.96-4.888 2.622-1.78-1.653-3.542-2.602-4.887-2.602-.41 0-.783.093-1.106.278-1.375.793-1.683 3.264-.973 6.365C1.98 8.917 0 10.42 0 12.004c0 1.59 1.99 3.097 5.043 4.03-.704 3.113-.39 5.588.988 6.38.32.187.69.275 1.102.275 1.345 0 3.107-.96 4.888-2.624 1.78 1.654 3.542 2.603 4.887 2.603.41 0 .783-.09 1.106-.275 1.374-.792 1.683-3.263.973-6.365C22.02 15.096 24 13.59 24 12.004c0-1.59-1.99-3.097-5.043-4.032.704-3.11.39-5.587-.988-6.38-.318-.184-.688-.277-1.092-.278zm-.005 1.09c.225 0 .406.044.558.127.666.382.955 1.835.73 3.704-.054.46-.142.945-.25 1.44-.96-.236-2.006-.417-3.107-.534-.66-.905-1.345-1.727-2.035-2.447 1.592-1.48 3.087-2.292 4.105-2.29zm-9.77.02c1.012 0 2.514.808 4.11 2.28-.686.72-1.37 1.537-2.02 2.442-1.107.117-2.154.298-3.113.538-.112-.49-.195-.964-.254-1.42-.23-1.868.054-3.32.714-3.707.19-.09.4-.127.563-.132zm4.882 3.045c.455.447.887.93 1.313 1.456l-1.313.041-1.315-.042c.42-.521.856-1.004 1.315-1.455zm-2.907 1.66c.548.05 1.104.12 1.674.207l-.977 1.68-.976-1.68c.552-.087 1.108-.156 1.28-.207zm5.814 0c.171.05.727.12 1.28.207l-.977 1.68-.976-1.68c.57-.087 1.126-.157 1.673-.207zM9.786 12.004c0-.233.01-.463.024-.691l1.077 1.864-1.077 1.864A11.61 11.61 0 0 1 9.786 12.004zm4.43 0c0 .228-.01.458-.024.691l-1.077-1.864 1.077-1.863c.023.228.024.458.024.691v.345zm-2.215 1.837l.976 1.682-.976 1.682-.977-1.682.977-1.682zm2.245.6c.554.087 1.11.156 1.68.207l-1.314 1.456-1.315-1.456c.555-.05 1.11-.12 1.635-.207zm-4.49 0c.525.087 1.08.157 1.635.207l-1.314 1.456-1.315-1.456c.57-.05 1.126-.12 1.68-.207zm2.245 3.88c-.456-.448-.888-.931-1.315-1.456l1.315-.042 1.313.042c-.42.522-.856 1.005-1.313 1.455zm-4.16.87c-.184-.054-.366-.119-.538-.196-.66-.38-.955-1.833-.73-3.703.055-.46.142-.944.25-1.44.958.237 2.006.417 3.107.535.66.905 1.345 1.727 2.035 2.447-1.592 1.48-3.087 2.29-4.124 2.357zm9.77-.02c-1.012 0-2.514-.808-4.11-2.28.686-.72 1.37-1.537 2.02-2.442 1.107-.117 2.154-.298 3.113-.538.112.49.195.964.254 1.42.23 1.868-.054 3.32-.714 3.707a1.17 1.17 0 0 1-.563.132z"/></svg>` },
      { name:"Tailwind CSS", color:"#06B6D4", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.001 4.8c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.913.228 1.565.89 2.288 1.624C13.666 10.618 15.027 12 18.001 12c3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.913-.228-1.565-.89-2.288-1.624C16.337 6.182 14.976 4.8 12.001 4.8zm-6 7.2c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.913.228 1.565.89 2.288 1.624 1.177 1.194 2.538 2.576 5.512 2.576 3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.913-.228-1.565-.89-2.288-1.624C10.337 13.382 8.976 12 6.001 12z"/></svg>` },
      { name:"shadcn/ui",   color:"#ffffff", dark:true, icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M0 0h24v24H0z" fill="none"/><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>` },
    ]
  },
  {
    category: "Backend & Database",
    skills: [
      { name:"Node.js",     color:"#339933", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.998 24c-.321 0-.641-.084-.924-.247l-2.938-1.737c-.438-.245-.224-.332-.08-.383.585-.203.703-.249 1.328-.604.065-.037.151-.023.218.017l2.256 1.338c.082.045.198.045.275 0l8.795-5.076c.082-.047.134-.141.134-.238V6.921c0-.099-.052-.19-.137-.242l-8.791-5.072a.278.278 0 0 0-.276 0L3.065 6.68a.283.283 0 0 0-.139.241v10.15c0 .097.055.189.139.235l2.409 1.392c1.307.654 2.108-.116 2.108-.891V7.787c0-.142.114-.253.256-.253h1.115c.139 0 .255.111.255.253v10.021c0 1.745-.95 2.745-2.604 2.745-.508 0-.909 0-2.026-.551l-2.304-1.326A1.851 1.851 0 0 1 1.4 17.07V6.921c0-.66.353-1.273.924-1.6l8.795-5.082a1.868 1.868 0 0 1 1.855 0l8.795 5.082c.571.327.924.94.924 1.6v10.15c0 .659-.353 1.271-.924 1.597l-8.795 5.076A1.85 1.85 0 0 1 11.998 24z"/></svg>` },
      { name:"Supabase",    color:"#3ECF8E", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.9 1.036c-.015-.986-1.26-1.41-1.874-.637L.764 12.05C.28 12.55.632 13.37 1.3 13.37H12.9V22.964c.015.986 1.26 1.41 1.874.637l9.262-11.651c.484-.5.132-1.32-.536-1.32H11.9V1.036z"/></svg>` },
      { name:"Firebase",    color:"#FFCA28", dark:true, icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.89 15.672L6.255.461A.542.542 0 0 1 7.27.288l2.543 4.771zm16.794 3.692l-2.25-14a.54.54 0 0 0-.919-.295L3.316 19.365l7.856 4.427a1.621 1.621 0 0 0 1.588 0zM14.3 7.147l-1.82-3.482a.542.542 0 0 0-.96 0L3.53 17.984z"/></svg>` },
      { name:"MongoDB",     color:"#47A248", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.193 9.555c-1.264-5.58-4.252-7.414-4.573-8.115-.28-.394-.53-.954-.735-1.44-.036.495-.055.685-.523 1.184-.723.566-4.438 3.682-4.74 10.02-.282 5.912 4.27 9.435 4.888 9.884l.07.05A73.49 73.49 0 0 1 11.91 24h.481c.114-1.032.284-2.056.51-3.07.417-.296.604-.463.85-.693a11.342 11.342 0 0 0 3.639-8.464c.01-.814-.103-1.662-.197-2.218zm-5.336 8.195s0-8.291.275-8.29c.213 0 .49 10.695.49 10.695-.381-.045-.765-1.76-.765-2.405z"/></svg>` },
    ]
  },
  {
    category: "Salesforce",
    skills: [
      { name:"Apex",        color:"#00A1E0", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h18v18H3V3zm8.25 13.5h1.5v-6h-1.5v6zm0-7.5h1.5V7.5h-1.5V9z"/></svg>` },
      { name:"SOQL",        color:"#00A1E0", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.477 2 2 4.477 2 7.5v9C2 19.523 6.477 22 12 22s10-2.477 10-5.5v-9C22 4.477 17.523 2 12 2zm0 2c4.796 0 8 1.986 8 3.5S16.796 11 12 11 4 9.014 4 7.5 7.204 4 12 4zm0 16c-4.796 0-8-1.986-8-3.5V14c1.681 1.216 4.608 2 8 2s6.319-.784 8-2v2.5c0 1.514-3.204 3.5-8 3.5z"/></svg>` },
      { name:"LWC",         color:"#00A1E0", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>` },
      { name:"Flows",       color:"#00A1E0", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z"/></svg>` },
      { name:"Sales Cloud", color:"#00A1E0", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.5 10h-2v7h2v-7zm6 0h-2v7h2v-7zm8.5 9H2v2h19v-2zm-2.5-9h-2v7h2v-7zM11.5 1L2 6v2h19V6l-9.5-5z"/></svg>` },
    ]
  },
  {
    category: "Tools & Platforms",
    skills: [
      { name:"Git",         color:"#F05032", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.546 10.93L13.067.452c-.604-.603-1.582-.603-2.188 0L8.708 2.627l2.76 2.76c.645-.215 1.379-.07 1.889.441.516.515.658 1.258.438 1.9l2.658 2.66c.645-.223 1.387-.078 1.9.435.721.72.721 1.884 0 2.604-.719.719-1.881.719-2.6 0-.539-.541-.674-1.337-.404-1.996L12.86 8.955v6.525c.176.086.342.203.488.348.713.721.713 1.883 0 2.6-.719.721-1.889.721-2.609 0-.719-.719-.719-1.879 0-2.598.182-.18.387-.316.605-.406V8.835c-.217-.091-.424-.222-.608-.406-.545-.545-.676-1.342-.396-2.009L7.636 3.7.45 10.881c-.6.605-.6 1.584 0 2.189l10.48 10.477c.604.604 1.582.604 2.186 0l10.43-10.43c.605-.603.605-1.582 0-2.187"/></svg>` },
      { name:"GitHub",      color:"#ffffff", dark:true, icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>` },
      { name:"VS Code",     color:"#007ACC", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.15 2.587L18.21.21a1.494 1.494 0 0 0-1.705.29l-9.46 8.63-4.12-3.128a.999.999 0 0 0-1.276.057L.327 7.261A1 1 0 0 0 .326 8.74L3.899 12 .326 15.26a1 1 0 0 0 .001 1.479L1.65 17.94a.999.999 0 0 0 1.276.057l4.12-3.128 9.46 8.63a1.492 1.492 0 0 0 1.704.29l4.942-2.377A1.5 1.5 0 0 0 24 19.86V4.14a1.5 1.5 0 0 0-.85-1.553zM16.99 17.25l-7.06-6.25 7.06-6.25z"/></svg>` },
      { name:"Postman",     color:"#FF6C37", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.527.099C6.955-.744.942 3.9.099 10.473c-.843 6.572 3.8 12.584 10.373 13.428 6.573.843 12.584-3.8 13.428-10.374C24.744 6.955 20.101.943 13.527.099zm2.471 7.571a.58.58 0 0 0-.28.31l-3.138 8.813-1.977-4.514 2.403-4.05a.4.4 0 1 0-.687-.407l-2.292 3.862-.957-2.186A1.2 1.2 0 0 0 8.5 8.56l-4.76 2.519A5.997 5.997 0 0 1 6.37 6.5l9.37-.033a.58.58 0 0 0 .258-1.098zM12 17.365l-3.44-7.858L12 7.928l3.44 7.858L12 17.365z"/></svg>` },
      { name:"Netlify",     color:"#00C7B7", icon:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.934 8.519a1.044 1.044 0 0 1 .303.23l2.349-1.045-2.192-2.171-.491 2.954zM12.06.975a1.04 1.04 0 0 1 .172.983l2.778 2.682-4.27 1.899.085-5.48A1.04 1.04 0 0 1 12.06.975zM8.7 9.05l-.172-.334L.031 12.438l7.802 1.605 1.45-4.282L8.7 9.05zm-.495 5.257L0 12.838l4.947 5.01 3.258-3.541zm7.313 5.01l4.947-5.01-8.206 1.468 3.259 3.542zm.977-5.98l3.258 3.54 4.247-4.305-7.802 1.605.297-.84zm-4.59 4.636l8.206-1.467-.022-.024-2.937-3.194-5.247 4.685zm5.428-5.686a1.04 1.04 0 0 1-.172.983l-5.247 4.683a1.044 1.044 0 0 1-1.469-.138L10 17.335a1.044 1.044 0 0 1-.172-.983l4.11-4.683zm-3.42-7.24l-1.451 4.28 5.247-2.334-3.796-1.946zm-5.52.795L5.24 8.04 3.63 13.26l5.247-2.334-2.964-4.378z"/></svg>` },
    ]
  },
];
const EXPERIENCE = [
  {
    role: "Salesforce Intern",
    company: "Cognizant",
    badge: "Latest",
    period: "Feb 2026 – Present",
    bullets: [
      "Developed and customized Salesforce CRM solutions using Apex classes, Apex triggers, Flows, and SOQL to automate business processes.",
      "Configured Salesforce Admin features including Profiles, Permission Sets, Sharing Rules, and Reports & Dashboards for secure access and business insights.",
    ],
  },
  {
    role: "Launchpad Trainee",
    company: "PwC Launchpad 3.0",
    badge: null,
    period: "Feb 2025 – Jul 2025",
    bullets: [
      "Completed an intensive eLearning program by PwC on technology and digital transformation.",
      "Learned core concepts in software development, cloud computing, and data management through structured modules and assessments.",
    ],
  },
];
const EDUCATION = [
  {
    degree: "B.Tech in Computer Science",
    place: "Haldia Institute of Technology · Haldia, West Bengal, India",
    period: "Aug 2022 – Jul 2026",
    desc: "CGPA: 8.7/10. Focused on software engineering, data structures, algorithms, OOP, OS, DBMS, and full-stack web development.",
  },
  {
    degree: "Higher Secondary (Class XII)",
    place: "Irhpala K.M. Institution",
    period: "May 2021 – Mar 2022",
    desc: "WBCHSE Board. Percentage: 92.80%.",
  },
];

/* ══════════════════════════════════════════════════════
   ANIMATION VARIANTS
══════════════════════════════════════════════════════ */
const pageV = {
  initial:{ opacity:0, y:18, filter:"blur(4px)" },
  animate:{ opacity:1, y:0, filter:"blur(0px)", transition:{ duration:0.45, ease:[0.22,1,0.36,1] } },
  exit:   { opacity:0, y:-10, filter:"blur(2px)", transition:{ duration:0.2 } },
};
const listV = { animate:{ transition:{ staggerChildren:0.065 } } };
const itemV = {
  initial:{ opacity:0, y:14 },
  animate:{ opacity:1, y:0, transition:{ duration:0.38, ease:[0.22,1,0.36,1] } },
};

/* ══════════════════════════════════════════════════════
   ICONS
══════════════════════════════════════════════════════ */
const Svg = ({ w=16,h=16,sw=2,children,...p }) => (
  <svg viewBox="0 0 24 24" width={w} height={h} fill="none"
    stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink:0 }} {...p}>{children}</svg>
);
const IMenu    = () => <Svg w={17} h={17}><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></Svg>;
const IClose   = () => <Svg w={17} h={17}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></Svg>;
const IMoon    = () => <Svg w={15} h={15}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></Svg>;
const ISun     = () => <Svg w={15} h={15}><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></Svg>;
const ISearch  = () => <Svg w={13} h={13}><circle cx="11" cy="11" r="7.5"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></Svg>;
const IMail    = () => <Svg w={14} h={14}><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></Svg>;
const IExt     = ({s=10}) => <Svg w={s} h={s} sw={1.8}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></Svg>;
const IArrowR  = () => <Svg w={13} h={13} sw={2.2}><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></Svg>;
const ICmd     = () => <Svg w={12} h={12}><path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z"/></Svg>;
const IArrowUR = () => <Svg w={17} h={17} sw={2.2}><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></Svg>;
const IGithub  = ({s=16}) => (
  <svg viewBox="0 0 24 24" width={s} height={s} fill="currentColor" style={{flexShrink:0}}>
    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
  </svg>
);
const ILinkedIn = ({s=13}) => (
  <svg viewBox="0 0 24 24" width={s} height={s} fill="currentColor" style={{flexShrink:0}}>
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
  </svg>
);
const ILeetCode = ({s=13}) => (
  <svg viewBox="0 0 24 24" width={s} height={s} fill="currentColor" style={{flexShrink:0}}>
    <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z"/>
  </svg>
);

/* ══════════════════════════════════════════════════════
   SCROLL PROGRESS BAR
══════════════════════════════════════════════════════ */
function ScrollBar({ containerRef, sidebarOpen, isMobile }) {
  const spring = useSpring(0, { stiffness:200, damping:30 });
  useEffect(() => {
    const el = containerRef.current; if (!el) return;
    const u = () => spring.set(el.scrollTop / (el.scrollHeight - el.clientHeight) || 0);
    el.addEventListener("scroll", u, { passive:true });
    return () => el.removeEventListener("scroll", u);
  }, []);
  return (
    <motion.div style={{
      position:"fixed", top:"48px",
      left: isMobile ? 0 : (sidebarOpen ? SIDEBAR_W : 0),
      right:0, height:"1px",
      background:"rgba(255,255,255,0.5)",
      transformOrigin:"left", scaleX:spring, zIndex:99,
    }}/>
  );
}

/* ══════════════════════════════════════════════════════
   COMMAND PALETTE
══════════════════════════════════════════════════════ */
function CommandPalette({ open, onClose, onGo, t }) {
  const [q, setQ] = useState("");
  useEffect(() => { if (open) { setQ(""); setTimeout(() => document.getElementById("cmd-q")?.focus(), 50); } }, [open]);
  useEffect(() => { const h = e => { if (e.key==="Escape") onClose(); }; window.addEventListener("keydown",h); return ()=>window.removeEventListener("keydown",h); }, [onClose]);

  const results = PAGES.filter(p => LABELS[p].toLowerCase().includes(q.toLowerCase()));

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
          style={{ position:"fixed",inset:0,zIndex:3000,display:"flex",
            alignItems:"flex-start",justifyContent:"center",paddingTop:"100px",
            background:"rgba(0,0,0,0.75)",backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)" }}
          onClick={onClose}>
          <motion.div initial={{scale:0.96,opacity:0,y:-14}}
            animate={{scale:1,opacity:1,y:0}} exit={{scale:0.96,opacity:0,y:-14}}
            transition={{duration:0.22,ease:[0.22,1,0.36,1]}}
            style={{ background:t.bgCard, border:`1px solid ${t.border}`,
              borderRadius:"16px", width:"520px", maxWidth:"93vw", overflow:"hidden",
              boxShadow:`0 0 0 1px ${t.border}, 0 40px 120px rgba(0,0,0,0.6)`,
              fontFamily:F }}
            onClick={e=>e.stopPropagation()}>
            <div style={{ display:"flex",alignItems:"center",gap:"10px",
              padding:"14px 16px",borderBottom:`1px solid ${t.border}` }}>
              <span style={{color:t.textMuted}}><ISearch/></span>
              <input id="cmd-q" value={q} onChange={e=>setQ(e.target.value)}
                placeholder="Search sections..."
                style={{ flex:1,background:"transparent",border:"none",outline:"none",
                  color:t.text,fontSize:"14.5px",fontFamily:F,letterSpacing:"-0.01em" }}/>
              <kbd style={{ fontSize:"10px",padding:"2px 7px",borderRadius:"5px",
                background:t.border,color:t.textMuted,fontFamily:F }}>ESC</kbd>
            </div>
            <div style={{padding:"6px 6px 10px"}}>
              <div style={{fontSize:"10.5px",color:t.textSub,padding:"8px 12px 6px",
                textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:600}}>Sections</div>
              {results.map(p => (
                <motion.button key={p} whileHover={{background:t.navActiveBg}}
                  onClick={()=>{onGo(p);onClose();}}
                  style={{ width:"100%",display:"flex",alignItems:"center",gap:"10px",
                    padding:"10px 12px",borderRadius:"8px",border:"none",
                    background:"transparent",color:t.text,cursor:"pointer",
                    textAlign:"left",fontSize:"14px",fontFamily:F,
                    letterSpacing:"-0.01em",transition:"background 0.1s" }}>
                  <span style={{color:t.textMuted}}><ICmd/></span>
                  {LABELS[p]}
                </motion.button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ══════════════════════════════════════════════════════
   TOPBAR
══════════════════════════════════════════════════════ */
function Topbar({ dark, toggleDark, openCmd, goTo, scrolled, sidebarOpen, toggleSidebar, isMobile, t }) {
  const glassAlpha  = dark ? (scrolled ? 0.55 : 0.22) : (scrolled ? 0.7 : 0.3);
  const blurPx      = scrolled ? 32 : 18;
  const saturate    = scrolled ? 220 : 160;
  const borderAlpha = dark ? (scrolled ? 0.14 : 0.07) : (scrolled ? 0.1 : 0.05);
  const shadowAlpha = dark ? (scrolled ? 0.5 : 0.18)  : (scrolled ? 0.1 : 0.04);
  const navBg     = dark ? `rgba(8,8,8,${glassAlpha})`       : `rgba(255,255,255,${glassAlpha})`;
  const navBorder = dark ? `rgba(255,255,255,${borderAlpha})` : `rgba(0,0,0,${borderAlpha})`;
  const navShadow = dark
    ? `0 1px 0 rgba(255,255,255,0.04), 0 8px 40px rgba(0,0,0,${shadowAlpha}), inset 0 1px 0 rgba(255,255,255,0.05)`
    : `0 1px 0 rgba(255,255,255,0.9), 0 8px 32px rgba(0,0,0,${shadowAlpha}), inset 0 1px 0 rgba(255,255,255,0.7)`;
  const iconCol  = dark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.6)";
  const iconHov  = dark ? "#fff" : "#000";
  const labelCol = dark ? "rgba(255,255,255,0.5)"  : "rgba(0,0,0,0.55)";
  const titleCol = dark ? "rgba(255,255,255,0.9)"  : "rgba(0,0,0,0.85)";
  const searchPillBg = dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)";
  const searchPillBd = dark ? "rgba(255,255,255,0.1)"  : "rgba(0,0,0,0.08)";
  const kbdBg        = dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)";
  const iconBtnHov   = dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)";

  return (
    <div style={{
      position:"fixed", top:0, left:0, right:0, height:"48px", zIndex:200,
      display:"flex", alignItems:"center", justifyContent:"space-between",
      padding:"0 14px", fontFamily:F,
      background: navBg,
      backdropFilter:`blur(${blurPx}px) saturate(${saturate}%)`,
      WebkitBackdropFilter:`blur(${blurPx}px) saturate(${saturate}%)`,
      borderBottom:`1px solid ${navBorder}`,
      boxShadow: navShadow,
      transition:"background 0.5s ease, border-color 0.5s ease, box-shadow 0.5s ease",
    }}>
      {/* ── LEFT ── */}
      <div style={{display:"flex", alignItems:"center", gap: isMobile?"8px":"14px"}}>
        {/* Hamburger */}
        <motion.button whileTap={{scale:0.88}} onClick={toggleSidebar}
          style={{background:"transparent", border:"none", cursor:"pointer",
            color:iconCol, display:"flex", alignItems:"center",
            padding:"5px", borderRadius:"7px", transition:"background 0.18s, color 0.18s"}}
          onMouseEnter={e=>{e.currentTarget.style.background=iconBtnHov; e.currentTarget.style.color=iconHov;}}
          onMouseLeave={e=>{e.currentTarget.style.background="transparent"; e.currentTarget.style.color=iconCol;}}>
          <AnimatePresence mode="wait">
            {sidebarOpen
              ? <motion.span key="c" initial={{rotate:-90,opacity:0}} animate={{rotate:0,opacity:1}} exit={{rotate:90,opacity:0}} transition={{duration:0.14}}><IClose/></motion.span>
              : <motion.span key="o" initial={{rotate:90,opacity:0}} animate={{rotate:0,opacity:1}} exit={{rotate:-90,opacity:0}} transition={{duration:0.14}}><IMenu/></motion.span>}
          </AnimatePresence>
        </motion.button>

        <div style={{width:"1px", height:"16px", background:navBorder}}/>

        <motion.button whileHover={{scale:1.08}} whileTap={{scale:0.94}}
          onClick={()=>goTo("home")}
          style={{background:"none", border:"none", cursor:"pointer", padding:0, color:titleCol}}>
          <IArrowUR/>
        </motion.button>

        <button onClick={()=>goTo("home")}
          style={{background:"none", border:"none", cursor:"pointer", padding:0,
            color:titleCol, fontWeight:700, fontSize:"14px", fontFamily:F, letterSpacing:"-0.02em"}}>
          {SITE}
        </button>

        {!isMobile && (<>
          <div style={{width:"1px", height:"14px", background:navBorder}}/>
          {[
            {label:"Home",     action:()=>goTo("home")},
            {label:"LinkedIn", href:"https://linkedin.com/in/yourprofile"},
            {label:"LeetCode", href:"https://leetcode.com/yourprofile"},
            {label:"Resume",   href:"#"},
          ].map(({label,action,href})=>(
            <motion.button key={label} className="nav-link"
              whileHover={{y:-1}}
              onClick={action||(() => window.open(href,"_blank"))}
              style={{background:"none", border:"none", cursor:"pointer", padding:0,
                color:labelCol, fontSize:"13.5px", fontFamily:F,
                display:"flex", alignItems:"center", gap:"3px", transition:"color 0.18s"}}
              onMouseEnter={e=>e.currentTarget.style.color=iconHov}
              onMouseLeave={e=>e.currentTarget.style.color=labelCol}>
              {label}
              {href && <IExt s={9}/>}
            </motion.button>
          ))}
        </>)}
      </div>

      {/* ── RIGHT ── */}
      <div style={{display:"flex", alignItems:"center", gap: isMobile?"6px":"8px"}}>
        {/* Search */}
        {isMobile ? (
          <motion.button whileTap={{scale:0.88}} onClick={openCmd}
            style={{background:"transparent", border:"none", cursor:"pointer",
              color:iconCol, display:"flex", padding:"5px", borderRadius:"7px",
              transition:"background 0.18s, color 0.18s"}}
            onMouseEnter={e=>{e.currentTarget.style.background=iconBtnHov; e.currentTarget.style.color=iconHov;}}
            onMouseLeave={e=>{e.currentTarget.style.background="transparent"; e.currentTarget.style.color=iconCol;}}>
            <ISearch/>
          </motion.button>
        ) : (
          <motion.button
            whileTap={{scale:0.97}} onClick={openCmd}
            style={{display:"flex", alignItems:"center", gap:"7px",
              padding:"5px 11px", borderRadius:"8px",
              border:`1px solid ${searchPillBd}`,
              background:searchPillBg,
              color:labelCol, cursor:"pointer",
              fontSize:"12.5px", fontFamily:F, letterSpacing:"-0.01em",
              transition:"background 0.2s, border-color 0.2s"}}
            onMouseEnter={e=>{
              e.currentTarget.style.background = dark?"rgba(255,255,255,0.1)":"rgba(0,0,0,0.06)";
              e.currentTarget.style.borderColor = dark?"rgba(255,255,255,0.18)":"rgba(0,0,0,0.14)";
            }}
            onMouseLeave={e=>{
              e.currentTarget.style.background = searchPillBg;
              e.currentTarget.style.borderColor = searchPillBd;
            }}>
            <ISearch/>
            <span>Search sections...</span>
            <kbd style={{background:kbdBg, padding:"2px 6px", borderRadius:"4px",
              fontSize:"10px", color:iconCol, fontFamily:F,
              border:`1px solid ${searchPillBd}`}}>⌘K</kbd>
          </motion.button>
        )}

        {!isMobile && <div style={{width:"1px", height:"14px", background:navBorder}}/>}

        {/* Theme toggle */}
        <motion.button
          whileTap={{scale:0.88}} onClick={toggleDark}
          style={{background:"transparent", border:"none", cursor:"pointer",
            color:iconCol, display:"flex", alignItems:"center",
            padding:"5px", borderRadius:"7px", transition:"background 0.18s, color 0.18s"}}
          onMouseEnter={e=>{e.currentTarget.style.background=iconBtnHov; e.currentTarget.style.color=iconHov;}}
          onMouseLeave={e=>{e.currentTarget.style.background="transparent"; e.currentTarget.style.color=iconCol;}}>
          {dark?<ISun/>:<IMoon/>}
        </motion.button>

        {/* GitHub */}
        <motion.a href="https://github.com/jnanjyotibhunia" target="_blank" rel="noreferrer"
          whileTap={{scale:0.88}}
          style={{color:iconCol, display:"flex", alignItems:"center",
            padding:"5px", borderRadius:"7px", textDecoration:"none",
            transition:"background 0.18s, color 0.18s"}}
          onMouseEnter={e=>{e.currentTarget.style.background=iconBtnHov; e.currentTarget.style.color=iconHov;}}
          onMouseLeave={e=>{e.currentTarget.style.background="transparent"; e.currentTarget.style.color=iconCol;}}>
          <IGithub s={15}/>
        </motion.a>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   SIDEBAR
══════════════════════════════════════════════════════ */
function Sidebar({ page, goTo, dark, open, isMobile, onClose, t }) {
  return (
    <>
      <AnimatePresence>
        {isMobile && open && (
          <motion.div key="ov" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            onClick={onClose}
            style={{position:"fixed",inset:0,zIndex:150,
              background:"rgba(0,0,0,0.6)",backdropFilter:"blur(4px)"}}/>
        )}
      </AnimatePresence>

      <motion.aside
        animate={{x:open?0:-SIDEBAR_W}}
        transition={{type:"spring",stiffness:320,damping:36}}
        style={{
          position:"fixed",left:0,top:"48px",bottom:0,
          width:`${SIDEBAR_W}px`,
          background:t.bgSidebar,
          borderRight:`1px solid ${t.border}`,
          display:"flex",flexDirection:"column",
          fontFamily:F,zIndex:160,willChange:"transform",
        }}>

        <nav style={{flex:1,padding:"28px 12px 20px",overflowY:"auto"}}>
          <div style={{fontSize:"10.5px",fontWeight:700,color:t.textSub,
            padding:"0 12px 16px",letterSpacing:"0.12em",textTransform:"uppercase"}}>
            Navigation
          </div>

          {PAGES.map(p => {
            const active = page===p;
            return (
              <motion.button key={p} whileHover={{x:active?0:2}}
                onClick={()=>{ goTo(p); if(isMobile) onClose(); }}
                style={{
                  position:"relative",width:"100%",textAlign:"left",
                  padding:"9px 12px 9px 16px",
                  borderRadius:"8px",border:"none",
                  background:active?t.navActiveBg:"transparent",
                  color:active?t.navActive:t.navItem,
                  fontWeight:active?600:400,
                  fontSize:"14px",cursor:"pointer",marginBottom:"2px",
                  fontFamily:F,letterSpacing:"-0.01em",
                  transition:"background 0.15s,color 0.15s",
                }}>
                {/* Active indicator bar */}
                {active && (
                  <motion.span layoutId="active-pill"
                    style={{
                      position:"absolute",left:0,top:"20%",
                      width:"2px",height:"60%",borderRadius:"0 2px 2px 0",
                      background:t.text,
                    }}/>
                )}
                {LABELS[p]}
              </motion.button>
            );
          })}
        </nav>

        {isMobile && (
          <div style={{padding:"16px 18px",borderTop:`1px solid ${t.border}`,
            display:"flex",flexDirection:"column",gap:"14px"}}>
            <div style={{fontSize:"10px",fontWeight:700,color:t.textSub,
              letterSpacing:"0.12em",textTransform:"uppercase",marginBottom:"2px"}}>Links</div>
            {[
              {label:"LinkedIn",href:"https://linkedin.com/in/yourprofile",Icon:ILinkedIn},
              {label:"LeetCode",href:"https://leetcode.com/yourprofile",Icon:ILeetCode},
              {label:"Resume",href:"#",Icon:null},
            ].map(({label,href,Icon})=>(
              <a key={label} href={href} target={href!=="#"?"_blank":undefined} rel="noreferrer"
                style={{display:"flex",alignItems:"center",gap:"8px",
                  color:t.textMuted,textDecoration:"none",fontSize:"13.5px",fontFamily:F}}>
                {Icon && <Icon s={13}/>} {label}
              </a>
            ))}
          </div>
        )}
      </motion.aside>
    </>
  );
}

/* ══════════════════════════════════════════════════════
   BOTTOM NAV
══════════════════════════════════════════════════════ */
function BottomNav({ page, goTo, t }) {
  const idx  = PAGES.indexOf(page);
  const prev = idx>0 ? PAGES[idx-1] : null;
  const next = idx<PAGES.length-1 ? PAGES[idx+1] : null;
  return (
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",
      marginTop:"72px",paddingTop:"24px",borderTop:`1px solid ${t.border}`}}>
      {prev
        ? <motion.button whileHover={{x:-3}} onClick={()=>goTo(prev)}
            style={{display:"flex",alignItems:"center",gap:"6px",background:"none",
              border:"none",cursor:"pointer",color:t.textMuted,
              fontSize:"13.5px",fontFamily:F,fontWeight:500,letterSpacing:"-0.01em",
              transition:"color 0.2s"}}
            onMouseEnter={e=>e.currentTarget.style.color=t.text}
            onMouseLeave={e=>e.currentTarget.style.color=t.textMuted}>
            ← {LABELS[prev]}
          </motion.button>
        : <div/>}
      {next
        ? <motion.button whileHover={{x:3}} onClick={()=>goTo(next)}
            style={{display:"flex",alignItems:"center",gap:"6px",background:"none",
              border:"none",cursor:"pointer",color:t.textMuted,
              fontSize:"13.5px",fontFamily:F,fontWeight:500,letterSpacing:"-0.01em",
              transition:"color 0.2s"}}
            onMouseEnter={e=>e.currentTarget.style.color=t.text}
            onMouseLeave={e=>e.currentTarget.style.color=t.textMuted}>
            {LABELS[next]} <IArrowR/>
          </motion.button>
        : <div/>}
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   PAGE SHELL + HEADING
══════════════════════════════════════════════════════ */
function Page({ id, page, goTo, isMobile, t, children }) {
  if (page!==id) return null;
  return (
    <AnimatePresence mode="wait">
      <motion.div key={id} variants={pageV} initial="initial" animate="animate" exit="exit"
        style={{
          padding:isMobile?"36px 20px 44px":"60px 64px 56px",
          maxWidth:"860px",fontFamily:F,color:t.text,
        }}>
        {children}
        <BottomNav page={id} goTo={goTo} t={t}/>
      </motion.div>
    </AnimatePresence>
  );
}

function Heading({ title, sub, isMobile, t }) {
  return (
    <motion.div variants={itemV} style={{marginBottom:isMobile?"36px":"52px"}}>
      <h1 style={{
        fontSize:isMobile?"clamp(24px,7vw,32px)":"clamp(28px,3.2vw,40px)",
        fontWeight:800,margin:"0 0 10px",lineHeight:1.1,
        letterSpacing:"-0.03em",fontFamily:F,color:t.text,
      }}>{title}</h1>
      <div style={{display:"flex",alignItems:"center",gap:"8px",marginTop:"6px"}}>
        <div style={{width:"24px",height:"1px",background:t.border}}/>
        <p style={{fontSize:"13px",color:t.textMuted,fontStyle:"italic",margin:0,
          fontFamily:F,letterSpacing:"0.01em"}}>
          {sub}
        </p>
      </div>
    </motion.div>
  );
}

/* ══════════════════════════════════════════════════════
   HOME
══════════════════════════════════════════════════════ */
function HomePage({ page, goTo, isMobile, t, dark }) {
  return (
    <Page id="home" page={page} goTo={goTo} isMobile={isMobile} t={t}>
      <motion.div variants={listV} initial="initial" animate="animate"
        style={{paddingTop:isMobile?"8px":"16px",maxWidth:"720px"}}>

        {/* Available for work badge with glow */}
        <motion.div variants={itemV}
          className={dark ? "badge-glow-dark" : "badge-glow-light"}
          style={{
            display:"inline-flex", alignItems:"center", gap:"7px",
            padding:"5px 13px", borderRadius:"20px",
            border:`1px solid ${dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.14)"}`,
            background: dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)",
            marginBottom:"28px",
          }}>
          {/* Green blinking dot */}
          <span style={{ position:"relative", display:"inline-block", flexShrink:0,
            width:"8px", height:"8px" }}>
            <span className="dot-green" style={{
              position:"absolute", inset:0,
              borderRadius:"50%", display:"block",
            }}/>
          </span>
          <span style={{
            fontSize:"11.5px",
            color: dark ? "rgba(255,255,255,0.75)" : "rgba(0,0,0,0.7)",
            fontFamily:F, letterSpacing:"0.05em", fontWeight:500,
          }}>
            Available for work
          </span>
        </motion.div>

        <motion.h1 variants={itemV}
          className={dark ? "glow-name" : "glow-name-light"}
          style={{
            fontSize:isMobile?"clamp(38px,10vw,52px)":"clamp(44px,6vw,70px)",
            fontWeight:900, letterSpacing:"-0.04em", lineHeight:1.0,
            margin:"0 0 18px", fontFamily:F, color:t.text,
          }}>
          Jnanjyoti<br/>
          <span style={{color: dark ? t.textMuted : "#555555", fontWeight:300}}>Bhunia</span>
        </motion.h1>

        <motion.p variants={itemV}
          style={{fontSize:isMobile?"16px":"18px",fontWeight:500,
            color:dark ? t.textMuted : "#2a2a2a",margin:"0 0 24px",
            letterSpacing:"-0.02em",fontFamily:F,lineHeight:1.3}}>
          Building full-stack apps & solving problems one commit at a time.
        </motion.p>

        <motion.p variants={itemV}
          style={{fontSize:isMobile?"14.5px":"16px",lineHeight:1.85,
            color:dark ? t.textMuted : "#3a3a3a",maxWidth:"600px",marginBottom:"40px",fontFamily:F}}>
          I'm a B.Tech Computer Science student at Haldia Institute of Technology (CGPA 8.7),
          passionate about building full-stack web applications with React.js, Tailwind CSS, and
          Supabase. Currently interning at Cognizant as a Salesforce Developer, I also love
          competitive programming — 400+ DSA problems solved and 5★ C++ on HackerRank.
        </motion.p>

        <motion.div variants={itemV} style={{display:"flex",gap:"12px",flexWrap:"wrap"}}>
          <motion.a whileHover={{scale:1.03}} whileTap={{scale:0.96}} href="#"
            style={{display:"inline-flex",alignItems:"center",gap:"7px",
              padding:"11px 24px",
              background:t.btn.bg,color:t.btn.text,
              borderRadius:"10px",textDecoration:"none",
              fontSize:isMobile?"14px":"15px",fontWeight:600,fontFamily:F,
              letterSpacing:"-0.01em",
              boxShadow:dark?"0 0 0 1px rgba(255,255,255,0.1)":"0 0 0 1px rgba(0,0,0,0.12)"}}>
            Get Resume <IExt s={11}/>
          </motion.a>
          <motion.a whileHover={{scale:1.03}} whileTap={{scale:0.96}}
            href="mailto:jnanjyotibhunia@gmail.com"
            style={{display:"inline-flex",alignItems:"center",gap:"7px",
              padding:"11px 22px",background:"transparent",
              color:t.btnGhost.text,
              border:`1px solid ${t.btnGhost.border}`,
              borderRadius:"10px",textDecoration:"none",
              fontSize:isMobile?"14px":"15px",fontWeight:500,fontFamily:F,
              letterSpacing:"-0.01em",transition:"border-color 0.2s"}}
            onMouseEnter={e=>e.currentTarget.style.borderColor=t.borderHover}
            onMouseLeave={e=>e.currentTarget.style.borderColor=t.btnGhost.border}>
            <IMail/> Send Mail
          </motion.a>
        </motion.div>
      </motion.div>
    </Page>
  );
}

/* ══════════════════════════════════════════════════════
   ABOUT
══════════════════════════════════════════════════════ */
function AboutPage({ page, goTo, isMobile, t }) {
  const paras = [
    "I'm Jnanjyoti Bhunia, a B.Tech Computer Science student at Haldia Institute of Technology with a CGPA of 8.7/10. I'm passionate about building full-stack web applications that are fast, accessible, and visually polished.",
    "Currently interning at Cognizant as a Salesforce Developer, where I build and customize CRM solutions using Apex, Flows, and SOQL. I've also trained under PwC Launchpad 3.0, gaining exposure to cloud computing, software development, and digital transformation.",
    "Beyond the classroom and internship, I've shipped real-world projects like an AI-powered trip planner and a full-stack job portal. I've solved 400+ DSA problems, achieved 5★ in C++ on HackerRank, and participated in Smart India Hackathon. I'm driven by impact — and always shipping.",
  ];
  return (
    <Page id="about" page={page} goTo={goTo} isMobile={isMobile} t={t}>
      <Heading title="About Me" sub="More than just a title — let's dive deeper" isMobile={isMobile} t={t}/>
      <motion.div variants={listV} initial="initial" animate="animate" style={{maxWidth:"660px"}}>
        {paras.map((p,i)=>(
          <motion.p key={i} variants={itemV}
            style={{fontSize:isMobile?"14.5px":"16px",lineHeight:1.9,
              color:t.textMuted,marginBottom:"20px",fontFamily:F}}>{p}</motion.p>
        ))}
      </motion.div>
    </Page>
  );
}

/* ══════════════════════════════════════════════════════
   PROJECTS
══════════════════════════════════════════════════════ */
/* Project Detail Modal */
function ProjectModal({ project, onClose, t, dark }) {
  useEffect(() => {
    const h = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, zIndex: 2000,
          background: "rgba(0,0,0,0.75)",
          backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)",
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: "24px",
        }}>
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 20 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          onClick={e => e.stopPropagation()}
          style={{
            background: t.bgCard, border: `1px solid ${t.border}`,
            borderRadius: "16px", width: "100%", maxWidth: "620px",
            maxHeight: "85vh", overflowY: "auto",
            boxShadow: "0 32px 100px rgba(0,0,0,0.55)",
            fontFamily: F,
          }}>
          {/* Header */}
          <div style={{
            padding: "24px 28px 20px",
            borderBottom: `1px solid ${t.border}`,
            display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px",
          }}>
            <div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px", flexWrap: "wrap", marginBottom: "6px" }}>
                <h2 style={{ fontWeight: 800, fontSize: "20px", letterSpacing: "-0.03em", color: t.text, margin: 0 }}>
                  {project.title}
                </h2>
                <span style={{ fontSize: "13px", color: t.textMuted }}>/ {project.sub}</span>
              </div>
              {/* Stack tags */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "10px" }}>
                {project.stack.map((s, i) => (
                  <span key={i} style={{
                    fontSize: "11.5px", padding: "3px 10px", borderRadius: "5px",
                    background: t.tag.bg, border: `1px solid ${t.tag.border}`,
                    color: t.tag.text, fontWeight: 500,
                  }}>{s}</span>
                ))}
              </div>
            </div>
            {/* Close */}
            <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
              onClick={onClose}
              style={{
                background: "none", border: "none", cursor: "pointer",
                color: t.textMuted, fontSize: "20px", lineHeight: 1,
                flexShrink: 0, padding: "2px",
              }}>✕</motion.button>
          </div>

          {/* Body */}
          <div style={{ padding: "24px 28px 28px" }}>
            <p style={{ fontSize: "15px", lineHeight: 1.8, color: t.textMuted, marginBottom: "22px" }}>
              {project.desc}
            </p>

            {/* Bullets */}
            <div style={{ marginBottom: "28px" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: t.textSub,
                letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "14px" }}>
                Key Highlights
              </div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "12px" }}>
                {project.bullets.map((b, i) => (
                  <li key={i} style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                    <span style={{
                      flexShrink: 0, width: "5px", height: "5px", borderRadius: "50%",
                      background: t.textSub, marginTop: "8px",
                    }}/>
                    <span style={{ fontSize: "14px", lineHeight: 1.75, color: t.textMuted }}>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Live Link button */}
            <motion.a
              href={project.liveLink} target="_blank" rel="noreferrer"
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              style={{
                display: "inline-flex", alignItems: "center", gap: "7px",
                padding: "10px 22px",
                background: dark ? "#f2f2f2" : "#0a0a0a",
                color: dark ? "#080808" : "#ffffff",
                borderRadius: "8px", textDecoration: "none",
                fontSize: "14px", fontWeight: 600,
              }}>
              View Live Demo
              <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
              </svg>
            </motion.a>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function ProjectsPage({ page, goTo, isMobile, t, dark }) {
  const [selected, setSelected] = useState(null);

  return (
    <Page id="projects" page={page} goTo={goTo} isMobile={isMobile} t={t}>
      <Heading title="Projects" sub="Real problems, real solutions, real code" isMobile={isMobile} t={t}/>
      <motion.div variants={listV} initial="initial" animate="animate">
        {PROJECTS.map((p,i) => (
          <motion.div key={i} variants={itemV}
            style={{ position:"relative", overflow:"hidden" }}
            whileHover="hover">
            <motion.div
              variants={{ hover:{ background:t.bgCard } }}
              onClick={() => setSelected(p)}
              style={{
                padding: isMobile?"18px 14px":"22px 20px",
                borderBottom: `1px solid ${t.border}`,
                borderRadius: "10px", cursor: "pointer",
                transition: "background 0.25s",
              }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:"12px" }}>
                <div style={{ flex:1 }}>
                  <div style={{ display:"flex", alignItems:"baseline", gap:"8px", marginBottom:"8px", flexWrap:"wrap" }}>
                    <span style={{ fontWeight:700, fontSize:isMobile?"14px":"15.5px",
                      letterSpacing:"-0.02em", fontFamily:F, color:t.text }}>{p.title}</span>
                    <span style={{ fontSize:"12px", color:t.textMuted, fontFamily:F }}>/ {p.sub}</span>
                  </div>
                  {/* Stack pills */}
                  <div style={{ display:"flex", flexWrap:"wrap", gap:"5px", marginBottom:"10px" }}>
                    {p.stack.map((s,si) => (
                      <span key={si} style={{
                        fontSize:"11px", padding:"2px 8px", borderRadius:"4px",
                        background:t.tag.bg, border:`1px solid ${t.tag.border}`,
                        color:t.tag.text, fontWeight:500,
                      }}>{s}</span>
                    ))}
                  </div>
                  <p style={{ fontSize:isMobile?"13px":"14px", color:t.textMuted,
                    lineHeight:1.75, fontFamily:F, margin:0 }}>{p.desc}</p>
                </div>
                <motion.div variants={{ hover:{ x:3 } }}
                  style={{ display:"flex", flexDirection:"column", alignItems:"center",
                    gap:"4px", color:t.textSub, flexShrink:0 }}>
                  <span style={{ fontSize:"16px" }}>→</span>
                  <span style={{ fontSize:"10px", whiteSpace:"nowrap", letterSpacing:"0.04em" }}>VIEW</span>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        ))}
      </motion.div>

      {/* Project Modal */}
      <AnimatePresence>
        {selected && (
          <ProjectModal project={selected} onClose={() => setSelected(null)} t={t} dark={dark} />
        )}
      </AnimatePresence>
    </Page>
  );
}

/* ══════════════════════════════════════════════════════
   SKILLS
══════════════════════════════════════════════════════ */
function SkillCard({ skill, t, isMobile }) {
  const [hovered, setHovered] = useState(false);
  const iconSize = isMobile ? 26 : 30;

  return (
    <motion.div
      variants={itemV}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      whileHover={{ y: -4, scale: 1.03 }}
      style={{
        display: "flex", flexDirection: "column", alignItems: "center",
        justifyContent: "center", gap: isMobile ? "8px" : "10px",
        padding: isMobile ? "16px 10px" : "20px 14px",
        background: hovered ? t.bgCard : t.tag.bg,
        border: `1px solid ${hovered ? t.borderHover : t.tag.border}`,
        borderRadius: "12px", cursor: "default",
        transition: "background 0.2s, border-color 0.2s",
        minWidth: isMobile ? "72px" : "90px",
        flex: "1 1 auto",
        maxWidth: isMobile ? "90px" : "110px",
      }}>
      {/* Colored icon */}
      <div style={{
        width: iconSize, height: iconSize,
        color: hovered ? skill.color : t.textMuted,
        transition: "color 0.25s",
        display: "flex", alignItems: "center", justifyContent: "center",
        filter: hovered && skill.color !== "#ffffff"
          ? `drop-shadow(0 0 6px ${skill.color}55)`
          : "none",
        transition: "color 0.25s, filter 0.25s",
      }}
        dangerouslySetInnerHTML={{ __html: skill.icon.replace(
          /<svg /,
          `<svg width="${iconSize}" height="${iconSize}" `
        )}}
      />
      {/* Label */}
      <span style={{
        fontSize: isMobile ? "10.5px" : "11.5px",
        fontWeight: 500, color: hovered ? t.text : t.textMuted,
        fontFamily: F, letterSpacing: "-0.01em",
        textAlign: "center", lineHeight: 1.2,
        transition: "color 0.2s",
        whiteSpace: "nowrap",
      }}>{skill.name}</span>
    </motion.div>
  );
}

function SkillsPage({ page, goTo, isMobile, t }) {
  return (
    <Page id="skills" page={page} goTo={goTo} isMobile={isMobile} t={t}>
      <Heading title="Skills & Tools"
        sub="Learned by coding all night and debugging all day"
        isMobile={isMobile} t={t}/>

      <motion.p variants={itemV} initial="initial" animate="animate"
        style={{ fontSize: isMobile?"14.5px":"16px", lineHeight: 1.85,
          color: t.textMuted, maxWidth: "620px", marginBottom: "44px", fontFamily: F }}>
        As a full-stack Software Engineer, I specialize in building scalable web applications
        using modern technologies. Expanding into DevOps and cloud practices.
      </motion.p>

      <motion.div variants={listV} initial="initial" animate="animate"
        style={{ display: "flex", flexDirection: "column", gap: isMobile ? "28px" : "36px" }}>

        {SKILL_GROUPS.map((group, gi) => (
          <motion.div key={gi} variants={itemV}>
            {/* Category label */}
            <div style={{
              display: "flex", alignItems: "center", gap: "12px",
              marginBottom: isMobile ? "14px" : "18px",
            }}>
              <span style={{
                fontSize: "10.5px", fontWeight: 700,
                color: t.textSub, letterSpacing: "0.1em",
                textTransform: "uppercase", fontFamily: F,
              }}>{group.category}</span>
              <div style={{ flex: 1, height: "1px", background: t.border }}/>
            </div>

            {/* Icon grid */}
            <div style={{
              display: "flex", flexWrap: "wrap",
              gap: isMobile ? "8px" : "10px",
            }}>
              {group.skills.map((skill, si) => (
                <SkillCard key={si} skill={skill} t={t} isMobile={isMobile}/>
              ))}
            </div>
          </motion.div>
        ))}
      </motion.div>
    </Page>
  );
}

/* ══════════════════════════════════════════════════════
   EXPERIENCE
══════════════════════════════════════════════════════ */
function ExperiencePage({ page, goTo, isMobile, t }) {
  return (
    <Page id="experience" page={page} goTo={goTo} isMobile={isMobile} t={t}>
      <Heading title="Experience" sub="Building real products and solving real problems" isMobile={isMobile} t={t}/>
      <motion.div variants={listV} initial="initial" animate="animate">
        {EXPERIENCE.map((e,i) => (
          <motion.div key={i} variants={itemV}
            style={{ display:"flex", gap:isMobile?"16px":"24px", marginBottom:isMobile?"36px":"48px" }}>
            {/* Number badge */}
            <div style={{ flexShrink:0, width:"32px", height:"32px", borderRadius:"8px",
              background:t.bgCard, border:`1px solid ${t.border}`,
              display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:"12px", fontWeight:700, color:t.textMuted, marginTop:"2px" }}>
              {String(i+1).padStart(2,"0")}
            </div>
            <div style={{ flex:1 }}>
              {/* Role + company + badge */}
              <div style={{ display:"flex", alignItems:"center", gap:"8px", marginBottom:"4px", flexWrap:"wrap" }}>
                <span style={{ fontWeight:700, fontSize:isMobile?"14px":"15.5px",
                  letterSpacing:"-0.02em", fontFamily:F, color:t.text }}>{e.role}</span>
                <span style={{ fontSize:"13px", color:t.textSub }}>·</span>
                <span style={{ fontSize:"13.5px", color:t.textMuted, fontFamily:F, fontWeight:500 }}>{e.company}</span>
                {e.badge && (
                  <span style={{ fontSize:"10px", padding:"2px 8px", borderRadius:"4px",
                    background:"rgba(34,197,94,0.12)", color:"#22c55e",
                    fontWeight:700, letterSpacing:"0.05em" }}>
                    {e.badge}
                  </span>
                )}
              </div>
              {/* Period */}
              <div style={{ fontSize:"12px", color:t.textSub, marginBottom:"14px",
                fontFamily:F, letterSpacing:"0.02em" }}>{e.period}</div>
              {/* Bullet points */}
              <ul style={{ listStyle:"none", padding:0, margin:0,
                display:"flex", flexDirection:"column", gap:"10px" }}>
                {e.bullets.map((b, bi) => (
                  <li key={bi} style={{ display:"flex", gap:"10px", alignItems:"flex-start" }}>
                    <span style={{ flexShrink:0, width:"5px", height:"5px", borderRadius:"50%",
                      background:t.textSub, marginTop:"8px" }}/>
                    <span style={{ fontSize:isMobile?"13.5px":"14.5px",
                      lineHeight:1.8, color:t.textMuted, fontFamily:F }}>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </Page>
  );
}

/* ══════════════════════════════════════════════════════
   EDUCATION
══════════════════════════════════════════════════════ */
function EducationPage({ page, goTo, isMobile, t }) {
  return (
    <Page id="education" page={page} goTo={goTo} isMobile={isMobile} t={t}>
      <Heading title="Education" sub="Real learning happens in the code editor" isMobile={isMobile} t={t}/>
      <motion.p variants={itemV} initial="initial" animate="animate"
        style={{fontSize:isMobile?"14.5px":"16px",lineHeight:1.85,
          color:t.textMuted,maxWidth:"660px",marginBottom:"44px",fontFamily:F}}>
        My academic path has been complemented by hands-on projects building practical, modern skills.
      </motion.p>
      <motion.div variants={listV} initial="initial" animate="animate">
        {EDUCATION.map((e,i)=>(
          <motion.div key={i} variants={itemV}
            style={{display:"flex",gap:isMobile?"16px":"24px",marginBottom:isMobile?"36px":"44px"}}>
            <div style={{flexShrink:0,width:"32px",height:"32px",borderRadius:"8px",
              background:t.bgCard,border:`1px solid ${t.border}`,
              display:"flex",alignItems:"center",justifyContent:"center",
              fontSize:"12px",fontWeight:700,color:t.textMuted,marginTop:"2px"}}>
              {String(i+1).padStart(2,"0")}
            </div>
            <div style={{flex:1}}>
              <div style={{fontWeight:700,fontSize:isMobile?"14px":"15px",
                letterSpacing:"-0.02em",marginBottom:"3px",fontFamily:F}}>{e.degree}</div>
              <div style={{fontSize:"13px",color:t.textMuted,marginBottom:"4px",fontFamily:F}}>{e.place}</div>
              <div style={{fontSize:"12px",color:t.textSub,marginBottom:"10px",fontFamily:F,letterSpacing:"0.01em"}}>{e.period}</div>
              <div style={{fontSize:isMobile?"14px":"14.5px",lineHeight:1.8,color:t.textMuted,fontFamily:F}}>{e.desc}</div>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </Page>
  );
}

/* ══════════════════════════════════════════════════════
   CONTACT
══════════════════════════════════════════════════════ */
function ContactPage({ page, goTo, isMobile, t, dark }) {
  const [form, setForm] = useState({name:"",email:"",msg:""});
  const [sent, setSent] = useState(false);

  const inputStyle = {
    width:"100%",padding:"11px 14px",
    background:t.bgInput,
    border:`1px solid ${t.border}`,
    borderRadius:"8px",color:t.text,
    fontSize:"14.5px",outline:"none",
    fontFamily:F,boxSizing:"border-box",
    transition:"border-color 0.2s",
  };

  return (
    <Page id="contact" page={page} goTo={goTo} isMobile={isMobile} t={t}>
      <Heading title="Contact" sub="Get in touch before I write another line of code" isMobile={isMobile} t={t}/>
      <div style={{maxWidth:isMobile?"100%":"480px"}}>
        <AnimatePresence mode="wait">
          {sent ? (
            <motion.div key="done" initial={{opacity:0,scale:0.97}} animate={{opacity:1,scale:1}}
              style={{padding:"20px 22px",background:t.bgCard,
                border:`1px solid ${t.border}`,borderRadius:"10px",
                color:t.text,fontSize:"15px",fontWeight:500,fontFamily:F,
                display:"flex",alignItems:"center",gap:"10px"}}>
              <span style={{fontSize:"18px"}}>✓</span>
              Message sent! I'll get back to you soon.
            </motion.div>
          ) : (
            <motion.div key="form" initial={{opacity:0}} animate={{opacity:1}}
              style={{display:"flex",flexDirection:"column",gap:"18px"}}>
              {[
                {lbl:"Name",key:"name",type:"text",ph:"Your full name"},
                {lbl:"Email",key:"email",type:"email",ph:"your@email.com"},
              ].map(f=>(
                <div key={f.key}>
                  <label style={{display:"block",fontSize:"12.5px",fontWeight:600,
                    marginBottom:"8px",fontFamily:F,color:t.textMuted,
                    letterSpacing:"0.04em",textTransform:"uppercase"}}>{f.lbl}</label>
                  <input type={f.type} placeholder={f.ph} value={form[f.key]}
                    onChange={e=>setForm({...form,[f.key]:e.target.value})}
                    style={inputStyle}
                    onFocus={e=>e.target.style.borderColor=t.borderHover}
                    onBlur={e=>e.target.style.borderColor=t.border}/>
                </div>
              ))}
              <div>
                <label style={{display:"block",fontSize:"12.5px",fontWeight:600,
                  marginBottom:"8px",fontFamily:F,color:t.textMuted,
                  letterSpacing:"0.04em",textTransform:"uppercase"}}>Message</label>
                <textarea rows={5} placeholder="Write your message here..."
                  value={form.msg} onChange={e=>setForm({...form,msg:e.target.value})}
                  style={{...inputStyle,resize:"vertical"}}
                  onFocus={e=>e.target.style.borderColor=t.borderHover}
                  onBlur={e=>e.target.style.borderColor=t.border}/>
                <p style={{fontSize:"12px",color:t.textSub,margin:"5px 0 0",fontFamily:F}}>
                  Temporary emails accepted, unless you wish to hear back 😉
                </p>
              </div>
              <div style={{display:"flex",gap:"10px",flexWrap:"wrap"}}>
                <motion.button whileHover={{scale:1.03}} whileTap={{scale:0.96}}
                  onClick={()=>{if(form.name&&form.email&&form.msg)setSent(true);}}
                  style={{padding:"11px 26px",background:t.btn.bg,color:t.btn.text,
                    border:"none",borderRadius:"8px",fontSize:"14.5px",
                    fontWeight:600,cursor:"pointer",fontFamily:F,letterSpacing:"-0.01em"}}>
                  Send Message
                </motion.button>
                <motion.button whileHover={{scale:1.02}} whileTap={{scale:0.96}}
                  onClick={()=>setForm({name:"",email:"",msg:""})}
                  style={{padding:"11px 20px",background:"transparent",color:t.textMuted,
                    border:`1px solid ${t.border}`,borderRadius:"8px",
                    fontSize:"14.5px",fontWeight:400,cursor:"pointer",fontFamily:F}}>
                  Clear
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Page>
  );
}

/* ══════════════════════════════════════════════════════
   FOOTER
══════════════════════════════════════════════════════ */
function Footer({ isMobile, t }) {
  return (
    <div style={{padding:isMobile?"16px 20px":"20px 64px",
      borderTop:`1px solid ${t.border}`,
      fontSize:"11.5px",color:t.textSub,fontFamily:F,
      display:"flex",flexDirection:isMobile?"column":"row",
      justifyContent:"space-between",flexWrap:"wrap",gap:"6px",
      letterSpacing:"0.01em"}}>
      <span>©{new Date().getFullYear()} {SITE} · Built with Next.js & Tailwind CSS</span>
      <span>Designed & developed by{" "}
        <a href="https://github.com/jnanjyotibhunia" target="_blank" rel="noreferrer"
          style={{color:t.textMuted,textDecoration:"none",borderBottom:`1px solid ${t.border}`}}>
          Jnanjyoti Bhunia 🧑‍💻
        </a>
      </span>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   ROOT APP
══════════════════════════════════════════════════════ */
export default function App() {
  const [dark, setDark]         = useState(true);
  const [page, setPage]         = useState("home");
  const [cmd, setCmd]           = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [sidebarOpen, setSidebar] = useState(true);
  const mainRef = useRef(null);
  const isMobile = useIsMobile(768);
  const t = dark ? T.dark : T.light;

  useEffect(() => { setSidebar(!isMobile); }, [isMobile]);

  useSmoothScroll(mainRef);

  useEffect(() => {
    const h = e => { if((e.metaKey||e.ctrlKey)&&e.key==="k"){ e.preventDefault(); setCmd(o=>!o); } };
    window.addEventListener("keydown",h); return ()=>window.removeEventListener("keydown",h);
  }, []);

  useEffect(() => {
    const el = mainRef.current; if(!el) return;
    const h = () => setScrolled(el.scrollTop>8);
    el.addEventListener("scroll",h,{passive:true});
    return ()=>el.removeEventListener("scroll",h);
  }, []);

  const goTo = useCallback(p => { setPage(p); mainRef.current?.scrollTo({top:0}); }, []);
  const toggleSidebar = useCallback(() => setSidebar(o=>!o), []);
  const mainLeft = isMobile ? "0px" : (sidebarOpen ? `${SIDEBAR_W}px` : "0px");

  return (
    <div className={`${dark?"grain":"grain grain-light"}`}
      style={{background:t.bg,height:"100vh",overflow:"hidden",
        display:"flex",flexDirection:"column",fontFamily:F}}>

      <Topbar dark={dark} toggleDark={()=>setDark(d=>!d)}
        openCmd={()=>setCmd(true)} goTo={goTo} scrolled={scrolled}
        sidebarOpen={sidebarOpen} toggleSidebar={toggleSidebar}
        isMobile={isMobile} t={t}/>

      <ScrollBar containerRef={mainRef} sidebarOpen={sidebarOpen} isMobile={isMobile}/>

      <Sidebar page={page} goTo={goTo} dark={dark} open={sidebarOpen}
        isMobile={isMobile} onClose={()=>setSidebar(false)} t={t}/>

      <motion.div
        ref={mainRef}
        animate={{marginLeft:mainLeft}}
        transition={{type:"spring",stiffness:320,damping:36}}
        style={{
          marginTop:"48px",flex:1,
          overflowY:"scroll",height:"calc(100vh - 48px)",
          scrollbarWidth:"thin",
          scrollbarColor:`${t.scrollbar} transparent`,
        }}>
        <HomePage       page={page} goTo={goTo} isMobile={isMobile} t={t} dark={dark}/>
        <AboutPage      page={page} goTo={goTo} isMobile={isMobile} t={t}/>
        <ProjectsPage   page={page} goTo={goTo} isMobile={isMobile} t={t} dark={dark}/>
        <SkillsPage     page={page} goTo={goTo} isMobile={isMobile} t={t}/>
        <ExperiencePage page={page} goTo={goTo} isMobile={isMobile} t={t}/>
        <EducationPage  page={page} goTo={goTo} isMobile={isMobile} t={t}/>
        <ContactPage    page={page} goTo={goTo} isMobile={isMobile} t={t} dark={dark}/>
        <Footer isMobile={isMobile} t={t}/>
      </motion.div>

      <CommandPalette open={cmd} onClose={()=>setCmd(false)} onGo={goTo} t={t}/>
    </div>
  );
}