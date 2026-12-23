"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Droplets, Gauge, History, Info, RotateCcw, Share2, Sparkles, Trophy } from "lucide-react";
import { scenarios, type Scenario, type StatKey } from "@/data/scenarios";
import { calculateOverall, calculateStats, calculateTimingStats, DECISION_WINDOW_MS, getArchetype, getAnswer, statLabels, type Answer, type Stats, type TimingStats } from "@/lib/game";

type Screen = "home" | "game" | "result";
type SavedResult = { score: number; archetype: string; date: string; stats: Stats; timing?: TimingStats };

function SceneArt({ scene, className = "" }: { scene: Scenario["scene"]; className?: string }) {
  const accent = scene === "office" || scene === "cafe" ? "#D7F36A" : scene === "club" || scene === "concert" ? "#B7A4FF" : "#F4B77D";
  const people = scene === "wedding" ? ["#E5A05D", "#7894A4", "#B8A0CE"] : scene === "office" ? ["#738B76", "#D6A078"] : ["#7894A4", "#D6A078", "#8E9A75"];
  return (
    <svg className={className} viewBox="0 0 680 360" role="img" aria-label="Illustrated restroom scene" xmlns="http://www.w3.org/2000/svg">
      <rect width="680" height="360" rx="24" fill="#191e24"/>
      <path d="M0 275H680V360H0z" fill="#242a31"/>
      <path d="M0 90H680" stroke="#3a414a" strokeWidth="3"/>
      {[35, 205, 375, 545].map((x) => <path key={x} d={`M${x} 0V275`} stroke="#313841" strokeWidth="2"/>)}
      <rect x="42" y="30" width="180" height="12" rx="6" fill="#343a43"/>
      <rect x="470" y="28" width="160" height="14" rx="7" fill="#343a43"/>
      <rect x="250" y="36" width="178" height="96" rx="10" fill="#12171d" stroke="#d7f36a" strokeWidth="2"/>
      <rect x="263" y="49" width="152" height="70" rx="5" fill="#1d3036"/>
      <text x="339" y="79" textAnchor="middle" fill="#d7f36a" fontSize="11" fontWeight="900" letterSpacing="2">NO SMALL</text>
      <text x="339" y="99" textAnchor="middle" fill="#ff80bd" fontSize="15" fontWeight="900" letterSpacing="2">TALK.</text>
      <rect x="270" y="143" width="138" height="9" rx="4" fill="#525a64"/>
      {people.map((color, i) => {
        const x = 120 + i * 180;
        return <g key={i} transform={`translate(${x} 0)`}>
          <ellipse cx="0" cy="264" rx="38" ry="8" fill="#525a64" opacity=".45"/>
          <path d="M-24 190Q-29 153 0 150Q29 153 24 190L31 250H-31z" fill={color}/>
          <circle cx="0" cy="126" r="25" fill="#B77F5E"/>
          <path d="M-23 119Q-19 91 5 99Q24 101 25 119Q8 110 -2 114Q-13 120 -23 119" fill="#3E3831"/>
          <path d="M-11 154L-34 192M11 154L34 192" stroke="#B77F5E" strokeWidth="11" strokeLinecap="round"/>
          <path d="M-13 248L-17 272M13 248L17 272" stroke="#494943" strokeWidth="12" strokeLinecap="round"/>
        </g>;
      })}
      <rect x="512" y="176" width="112" height="91" rx="12" fill={accent} opacity=".9"/>
      <rect x="528" y="190" width="80" height="62" rx="7" fill="#252c33"/>
      <path d="M543 222H593" stroke="#71817a" strokeWidth="5" strokeLinecap="round"/>
      <path d="M561 205V239" stroke="#C7BBA8" strokeWidth="5" strokeLinecap="round"/>
      <circle cx="590" cy="145" r="25" fill="#292f36" stroke="#3a414a" strokeWidth="3"/>
      <path d="M580 145H600M590 135V155" stroke="#77796F" strokeWidth="3" strokeLinecap="round"/>
      <path d="M45 305H635" stroke="#414852" strokeWidth="2" strokeDasharray="6 9"/>
      <text x="42" y="338" fill="#77796F" fontSize="12" fontFamily="Arial" letterSpacing="2">{scene.toUpperCase()} / PUBLIC RESTROOM</text>
    </svg>
  );
}

function InteractiveRestroom({ scenario, selected, onSelect }: { scenario: Scenario; selected: string | null; onSelect: (id: string) => void }) {
  const choices = scenario.choices;
  // Four equal columns, sharing the same fixture baseline and label baseline.
  const positions = [95, 258, 422, 585];
  const occupantNames: Record<string, [string, string]> = {
    "office-politics": ["THE MANAGER", "KEVIN / ACCOUNTS"],
    "mall-urinal": ["MALL DAD", "LOST TOURIST"],
    airport: ["GATE 27 GUY", "NECK-PILLOW NINJA"],
    wedding: ["BRIDE'S DAD", "OLD PRINCIPAL"],
    stadium: ["HOME FAN", "AWAY FAN"],
    nightclub: ["THE GHOSTED EX", "MYSTERY REGULAR"],
    "petrol-pump": ["HIGHWAY UNCLE", "NIGHT-SHIFT LEGEND"],
    cafe: ["DATE'S FRIEND", "MIRROR GUY"],
    concert: ["FRONT-ROW FAN", "THE ROADIE"],
    "final-boss": ["YOUR NEIGHBOUR", "GYM TRAINER"],
  };
  const [firstOccupant, secondOccupant] = occupantNames[scenario.id] ?? ["GUY #1", "GUY #2"];
  return (
    <div className="overflow-hidden rounded-[26px] border border-[#2b3038] bg-[#191e24] p-2 shadow-card sm:p-3">
      <svg viewBox="0 0 680 440" className="block h-auto w-full rounded-[20px]" role="group" aria-label="Interactive restroom. Click one of the four urinals to choose your spot." xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="restroom-wall" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#252b32"/><stop offset="1" stopColor="#151a20"/></linearGradient>
          <linearGradient id="porcelain" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#d8e0d9"/></linearGradient>
          <filter id="selected-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <rect width="680" height="440" rx="22" fill="url(#restroom-wall)"/>
        <path d="M0 0H680V74H0z" fill="#1b2027"/>
        {[0,170,340,510,680].map((x) => <path key={x} d={`M${x} 0V300`} stroke="#343a43" strokeWidth="3"/>)}
        <path d="M0 300H680V440H0z" fill="#11161c"/>
        <path d="M0 306H680" stroke="#414852" strokeWidth="4"/>
        {[40,210,380,550].map((x) => <path key={x} d={`M${x} 330l-28 110M${x+90} 330l28 110`} stroke="#2f3740" strokeWidth="2" opacity=".65"/>)}
        <rect x="24" y="24" width="632" height="42" rx="12" fill="#14191f" stroke="#d7f36a" strokeOpacity=".48" strokeWidth="1.5"/><path d="M42 24H638" stroke="#d7f36a" strokeWidth="2" opacity=".75"/>
        <text x="340" y="51" textAnchor="middle" fill="#d7f36a" fontSize="12" fontWeight="900" letterSpacing="3">THE LINEUP OF POOR DECISIONS</text>

        <g transform="translate(340 119)" opacity=".9">
          <path d="M-77 -22l154 0 0 43 -154 0z" fill="#101419" stroke="#a52e72" strokeWidth="2" transform="rotate(-2)"/>
          <text x="0" y="-3" textAnchor="middle" fill="#ff80bd" fontSize="10" fontWeight="900" letterSpacing="1.5">AIM LOW.</text>
          <text x="0" y="11" textAnchor="middle" fill="#d7f36a" fontSize="10" fontWeight="900" letterSpacing="1.5">DREAM BIG.</text>
        </g>
        {/* Every occupant is centred on an occupied fixture. Draw people first so the porcelain visibly sits in front of them. */}
        {[
          { index: 0, name: firstOccupant, shirt: "#7c9181", pants: "#454a43", delay: "0s" },
          { index: 2, name: secondOccupant, shirt: "#b68b70", pants: "#4b4c55", delay: "-.8s" },
        ].map((person) => {
          const x = positions[person.index];
          return (
            <g key={person.name} transform={`translate(${x} 0)`}>
              <ellipse cx="0" cy="310" rx="25" ry="6" fill="#8d877b" opacity=".22"/>
              <g className="restroom-person" style={{ transformOrigin: "0px 190px", animationDelay: person.delay }}>
                <circle cx="0" cy="105" r="18" fill="#b77f5e"/>
                <path d="M-17 99q1-23 19-20q14 2 15 20q-13-9-34 0" fill="#3e3831"/>
                <path d="M-23 132q-2-8 9-13h28q11 5 9 13l8 126h-60z" fill={person.shirt}/>
                <path d="M-18 248h36l-4 58h-11l-3-39-3 39h-11z" fill={person.pants}/>
                <path d="M-20 145l-8 42m48-42 8 42" stroke="#b77f5e" strokeWidth="8" strokeLinecap="round"/>
                <path d="M-13 304h12m6 0h12" stroke="#383b37" strokeWidth="7" strokeLinecap="round"/>
              </g>
              <path className="pee-stream" d="M0 214q-7 10 0 25" fill="none" stroke="#77bfc7" strokeWidth="3.5" strokeLinecap="round" style={{ animationDelay: person.delay }}/>
              <rect x="-66" y="70" width="132" height="20" rx="10" fill="#182019" stroke="#d7f36a" strokeOpacity=".45"/>
              <text x="0" y="84" textAnchor="middle" fill="#fff" fontSize="7.3" fontWeight="900" letterSpacing=".55">{person.name}</text>
            </g>
          );
        })}

        {choices.map((choice, index) => {
          const x = positions[index];
          const active = selected === choice.id;
          const occupied = index === 0 || index === 2;
          return (
            <g key={choice.id}>
              <rect x={x-39} y="214" width="78" height="17" rx="8.5" fill={occupied ? "#42182e" : "#172116"} stroke={occupied ? "#b83f79" : "#a9d83e"} strokeWidth="1.2"/>
              <text x={x} y="225.5" textAnchor="middle" fill={occupied ? "#ffc0dd" : "#d7f36a"} fontSize="7.5" fontWeight="900" letterSpacing=".8">{occupied ? "OCCUPIED" : "VACANT"}</text>
              <ellipse cx={x} cy="365" rx="31" ry="7" fill="#8d877b" opacity=".2"/>
              <g filter={active ? "url(#selected-glow)" : undefined}>
                <path
                  d={`M${x-30} 244h60l-5 18q-1 5-7 8v53q0 19-18 19t-18-19v-53q-6-3-7-8z`}
                  fill={active ? "#eff7d0" : "url(#porcelain)"} stroke={active ? "#d7f36a" : "#74817b"} strokeWidth={active ? "5" : "3"}
                  className="urinal-target" role="button" tabIndex={0} focusable="true" aria-label={`Choose spot ${index + 1}: ${choice.label}`} aria-pressed={active}
                  onClick={() => onSelect(choice.id)}
                  onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(choice.id); } }}
                >
                  <title>{choice.label}</title>
                </path>
                <path d={`M${x-17} 269h34v48q0 10-17 10t-17-10z`} fill={active ? "#344923" : "#c9d5d0"} opacity=".9" pointerEvents="none"/>
                <path d={`M${x-14} 282h28`} stroke="#788f89" strokeWidth="3" strokeLinecap="round" pointerEvents="none"/>
                <path d={`M${x-8} 343v9m16-9v9`} stroke="#74817b" strokeWidth="4" strokeLinecap="round" pointerEvents="none"/>
              </g>
              <circle cx={x} cy="238" r="12" fill={active ? "#d7f36a" : "#222a30"} stroke={active ? "#d7f36a" : "#65716d"} strokeWidth="1.5" pointerEvents="none"/>
              <text x={x} y="242" textAnchor="middle" fill="#10150c" fontSize="10" fontWeight="900" pointerEvents="none">{index+1}</text>
              <text x={x} y="376" textAnchor="middle" fill="#f2f1e8" fontSize="10" fontWeight="900" pointerEvents="none">{`0${index+1}`}</text>
            </g>
          );
        })}
        <text x="340" y="430" textAnchor="middle" fill="#a1a6ae" fontSize="10" fontWeight="800" letterSpacing="2">CHOOSE YOUR PORCELAIN DESTINY</text>
      </svg>
      <div className="grid grid-cols-4 gap-1 border-t border-[#242a31] px-1 pt-3 sm:gap-3 sm:px-3">{choices.map((choice, index) => <div key={choice.id} className={`min-h-[42px] px-1 text-center text-[9px] font-extrabold leading-tight sm:text-[11px] ${selected === choice.id ? "text-[#d7f36a]" : "text-[#b8bbc2]"}`}><span className="mb-1 block text-[8px] tracking-[.12em] text-[#7b838d]">SPOT 0{index+1}</span>{choice.label}</div>)}</div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-[10px] font-bold tracking-[.12em] text-[#a1a6ae]">
        <span>{selected ? choices.find((choice) => choice.id === selected)?.label : "FOUR BOWLS. ZERO GOOD OPTIONS."}</span>
        <span className="text-[#c0eb4b]">CHOOSE YOUR PORCELAIN DESTINY</span>
      </div>
    </div>
  );
}

function formatDecisionTime(ms: number): string {
  return `${(Math.max(0, ms) / 1000).toFixed(1)}s`;
}

function BladderMeter({ elapsedMs, burst = false }: { elapsedMs: number; burst?: boolean }) {
  const pressure = Math.min(1, Math.max(0, elapsedMs / DECISION_WINDOW_MS));
  const fillY = 88 - pressure * 64;
  const fillColor = burst || pressure >= 0.86 ? "#ff4e91" : pressure >= 0.62 ? "#ffad55" : pressure >= 0.34 ? "#d7f36a" : "#64d8cb";
  const status = burst ? "BLADDER EXPLODED" : pressure >= 0.96 ? "ABOUT TO EXPLODE" : pressure >= 0.82 ? "DIGNITY IN DANGER" : pressure >= 0.62 ? "LEGS ARE SHAKING" : pressure >= 0.34 ? "GETTING DESPERATE" : "CALM. FOR NOW.";
  return (
    <div className={`flex w-full min-w-[190px] items-center gap-3 rounded-2xl border px-3 py-2.5 sm:w-auto ${burst || pressure >= 0.82 ? "border-[#9d355f] bg-[#29131f]" : "border-[#353d43] bg-[#151b20]"}`} aria-label={`Bladder pressure ${Math.round(pressure * 100)} percent: ${status}`}>
      <motion.svg viewBox="0 0 100 100" className="h-12 w-12 shrink-0" animate={burst ? { scale: [1, 1.28, 0.82, 1.08], rotate: [0, -14, 12, -8, 0] } : pressure >= 0.72 ? { scale: [1, 1.06, 1], rotate: [0, -2, 2, 0] } : { scale: 1, rotate: 0 }} transition={burst ? { duration: 0.65, repeat: 2, ease: "easeOut" } : pressure >= 0.72 ? { duration: pressure >= 0.9 ? 0.55 : 1.15, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}>
        <defs>
          <clipPath id="bladder-fill-clip">
            <path d="M37 15 C28 6 13 15 14 35 C15 59 28 82 50 88 C72 82 85 59 86 35 C87 15 72 6 63 15 C56 23 44 23 37 15Z"/>
          </clipPath>
        </defs>
        <path d="M39 10 C39 17 40 22 44 25 M61 10 C61 17 60 22 56 25" fill="none" stroke="#9da9a5" strokeWidth="5" strokeLinecap="round"/>
        <path d="M37 15 C28 6 13 15 14 35 C15 59 28 82 50 88 C72 82 85 59 86 35 C87 15 72 6 63 15 C56 23 44 23 37 15Z" fill="#202b30" stroke="#a6b4ae" strokeWidth="4"/>
        <g clipPath="url(#bladder-fill-clip)">
          <motion.rect x="10" width="80" animate={{ y: fillY, height: 95 - fillY }} transition={{ duration: 0.22, ease: "linear" }} fill={fillColor}/>
          <motion.path d={`M12 ${fillY + 3} Q30 ${fillY - 2} 50 ${fillY + 3} T88 ${fillY + 3}`} fill="none" stroke="#f4ffe1" strokeWidth="2.2" opacity={pressure > 0.08 ? 0.85 : 0}/>
          {pressure > 0.58 && <g fill="#f6ffe8" opacity=".7"><circle cx="31" cy="60" r="2"/><circle cx="69" cy="48" r="1.7"/><circle cx="55" cy="71" r="1.5"/></g>}
        </g>
        {burst && <g stroke="#ff80bd" strokeWidth="4" strokeLinecap="round" fill="none"><path d="M12 24L3 16M9 47L1 47M18 72L10 80M88 22L97 14M91 47L99 47M82 72L90 80"/><path d="M50 91v7M29 7l-3-5M71 7l3-5"/></g>}
        <path d="M37 15 C28 6 13 15 14 35 C15 59 28 82 50 88 C72 82 85 59 86 35 C87 15 72 6 63 15 C56 23 44 23 37 15Z" fill="none" stroke="#dce5dc" strokeWidth="3"/>
      </motion.svg>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[8px] font-black tracking-[.18em] text-[#a1a6ae]">BLADDER PRESSURE</span>
          <span className="text-[10px] font-black tabular-nums" style={{ color: fillColor }}>{Math.round(pressure * 100)}%</span>
        </div>
        <div className="mt-1 text-[10px] font-black tracking-[.08em]" style={{ color: fillColor }}>{status}</div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#303740]">
          <motion.div className="h-full rounded-full" animate={{ width: `${pressure * 100}%`, backgroundColor: fillColor }} transition={{ duration: 0.2 }} />
        </div>
      </div>
    </div>
  );
}

function Logo() {
  return <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#d7f36a] text-[#11150d]"><Droplets size={22} strokeWidth={2.6}/></div><div><div className="display text-xl font-bold leading-none">TOILET ROYALE</div><div className="mt-1 text-[9px] font-bold tracking-[.24em] text-[#a1a6ae]">THE LAST PLACE YOU WANT SMALL TALK</div></div></div>;
}

function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  return <div><div className="mb-2 flex items-center justify-between text-xs font-bold"><span>{label}</span><span className="tabular-nums text-[#a1a6ae]">{value}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#303740]"><motion.div initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: .65, ease: "easeOut" }} className="h-full rounded-full" style={{ backgroundColor: color }}/></div></div>;
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>("home");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [decisionTimeMs, setDecisionTimeMs] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const selectedRef = useRef<string | null>(null);
  const [history, setHistory] = useState<SavedResult[]>([]);
  const [copied, setCopied] = useState(false);
  const scenario = scenarios[index];
  const currentChoice = scenario.choices.find((choice) => choice.id === selected);
  const stats = useMemo(() => calculateStats(scenarios, answers), [answers]);
  const timing = useMemo(() => calculateTimingStats(answers), [answers]);
  const overall = calculateOverall(stats);
  const archetype = getArchetype(overall);
  const progress = (index / scenarios.length) * 100;

  useEffect(() => {
    try {
      const saved = localStorage.getItem("toilet-royale-history");
      if (saved) setHistory(JSON.parse(saved) as SavedResult[]);
    } catch { /* Ignore unavailable or malformed local storage. */ }
  }, []);

  useEffect(() => {
    if (screen !== "game" || revealed) return;
    const startedAt = window.performance.now();
    const intervalId = window.setInterval(() => {
      const elapsed = window.performance.now() - startedAt;
      if (elapsed >= DECISION_WINDOW_MS) {
        window.clearInterval(intervalId);
        setElapsedMs(DECISION_WINDOW_MS);
        setDecisionTimeMs(DECISION_WINDOW_MS);
        setTimedOut(true);
        // Keep a spot already selected; otherwise the bladder bursts without inventing a choice.
        setSelected(selectedRef.current);
        setRevealed(true);
        return;
      }
      setElapsedMs(elapsed);
    }, 100);
    return () => window.clearInterval(intervalId);
  }, [screen, index, revealed, scenario]);

  const startGame = useCallback(() => {
    setIndex(0); setAnswers([]); setSelected(null); selectedRef.current = null; setRevealed(false); setElapsedMs(0); setDecisionTimeMs(null); setTimedOut(false); setScreen("game");
  }, []);

  const finishGame = useCallback((finalAnswers: Answer[]) => {
    const finalStats = calculateStats(scenarios, finalAnswers);
    const score = calculateOverall(finalStats);
    const finalTiming = calculateTimingStats(finalAnswers);
    const result = { score, archetype: getArchetype(score).name, date: new Date().toISOString(), stats: finalStats, timing: finalTiming };
    setHistory((old) => {
      const next = [result, ...old].slice(0, 8);
      try { localStorage.setItem("toilet-royale-history", JSON.stringify(next)); } catch { /* Storage is optional. */ }
      return next;
    });
    setScreen("result");
  }, []);

  const commitChoice = () => {
    if (!selected || revealed) return;
    setDecisionTimeMs(elapsedMs);
    setTimedOut(false);
    setRevealed(true);
  };

  const nextScenario = () => {
    if (!selected && !timedOut) return;
    const nextAnswer: Answer = {
      scenarioId: scenario.id,
      choiceId: selected,
      decisionTimeMs: decisionTimeMs ?? elapsedMs,
      timedOut
    };
    const nextAnswers = [...answers.filter((answer) => answer.scenarioId !== scenario.id), nextAnswer];
    setAnswers(nextAnswers);
    if (index === scenarios.length - 1) {
      finishGame(nextAnswers);
    } else {
      setIndex((value) => value + 1);
      setSelected(null); selectedRef.current = null; setRevealed(false); setElapsedMs(0); setDecisionTimeMs(null); setTimedOut(false);
    }
  };

  const shareResult = async () => {
    const text = `I scored ${overall}/100 in Toilet Royale and got "${archetype.name}". Average decision: ${formatDecisionTime(timing.averageMs)}. Bladder bursts: ${timing.bustCount}. ${archetype.roast} Play: ${window.location.origin}`;
    try {
      if (navigator.share) await navigator.share({ title: "My Toilet Royale verdict", text });
      else if (navigator.clipboard) { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 2200); }
    } catch { /* User cancelled the native share sheet. */ }
  };

  const restart = () => { setScreen("home"); setIndex(0); setAnswers([]); setSelected(null); selectedRef.current = null; setRevealed(false); setElapsedMs(0); setDecisionTimeMs(null); setTimedOut(false); };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#080a0d] text-[#f2f1e8]">
      <div className="grain absolute inset-0 opacity-[.12]"/>
      <div className="relative mx-auto flex min-h-screen w-full max-w-[1240px] flex-col px-5 pb-8 pt-5 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between border-b border-[#2b3038] pb-5">
          <Logo/>
          <div className="flex items-center gap-2 text-[10px] font-bold tracking-[.2em] text-[#a1a6ae]"><span className="h-2 w-2 rounded-full bg-[#a4c53e]"/> BROWSER GAME / VOL. 01</div>
        </header>

        <AnimatePresence mode="wait">
          {screen === "home" && <motion.section key="home" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .35 }} className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
            <div className="max-w-[620px]">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#353b44] bg-[#171c22]/85 px-3 py-2 text-[10px] font-bold tracking-[.18em]"><Sparkles size={13}/> A QUESTIONABLE TEST OF CHARACTER</div>
              <h1 className="display text-[clamp(4rem,10vw,8.5rem)] font-bold leading-[.82]">CHOOSE<br/><span className="text-[#c0eb4b]">YOUR</span><br/>SPOT.</h1>
              <p className="mt-8 max-w-md text-lg leading-relaxed text-[#c0c1bb]">Ten awkward restroom scenarios. Forty questionable decisions. One verdict on your bathroom instincts.</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button onClick={startGame} className="group inline-flex items-center gap-4 rounded-xl bg-[#d7f36a] px-6 py-4 text-sm font-bold text-[#11150d] shadow-lg transition hover:-translate-y-1 hover:bg-[#c2e957]">START THE ROYALE <ArrowRight size={17} className="transition group-hover:translate-x-1"/></button>
                <div className="inline-flex items-center gap-2 rounded-xl border border-[#353b44] bg-[#171c22]/85 px-4 py-4 text-xs font-bold text-[#d7f36a]"><Droplets size={15}/> BLADDER MODE: ALWAYS ON</div>
              </div>
              <div className="mt-10 flex items-center gap-6 border-t border-[#2b3038] pt-6 text-[10px] font-bold tracking-[.16em] text-[#a1a6ae]"><span>10 SCENARIOS</span><span>·</span><span>2–5 MINUTES</span><span>·</span><span>NO SIGN-UP</span></div>
            </div>
            <div className="relative mx-auto w-full max-w-[570px]">
              <div className="absolute -right-3 top-4 z-10 rotate-6 rounded-lg bg-[#d7f36a] px-4 py-3 shadow-lg text-[#11150d]"><div className="text-[9px] font-black tracking-[.2em]">DIGNITY LEFT THE BUILDING</div><div className="display text-2xl font-bold">YOU ARE NEXT.</div></div>
              <div className="panel-shadow overflow-hidden rounded-[28px] border border-white/10 bg-[#191e24] p-2">
                <SceneArt scene="office" className="h-auto w-full rounded-[22px]"/>
                <div className="flex items-center justify-between px-4 py-4"><div><div className="text-[9px] font-bold tracking-[.2em] text-[#a1a6ae]">RESTROOM CONFESSIONAL</div><div className="display mt-1 text-2xl font-bold">THE ROOM IS FULL. SO IS YOUR REGRET.</div></div><div className="grid h-12 w-12 place-items-center rounded-full bg-[#d7f36a] text-[#11150d]"><Gauge size={22}/></div></div>
              </div>
              <div className="absolute -bottom-6 -left-5 rounded-xl border border-[#3b424c] bg-[#171c22] px-4 py-3 shadow-xl"><div className="text-[9px] font-bold tracking-[.16em] text-[#a1a6ae]">YOUR FINAL VERDICT</div><div className="display text-lg font-bold">RESTROOM ROYALTY?</div></div>
            </div>
          </motion.section>}

          {screen === "game" && <motion.section key="game" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="mx-auto w-full max-w-[980px] flex-1 py-8">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-3"><button onClick={restart} className="inline-flex items-center gap-2 text-xs font-bold text-[#a1a6ae] hover:text-[#f1f2eb]"><ArrowLeft size={15}/> QUIT ROUND</button><div className="text-[10px] font-black tracking-[.2em] text-[#a1a6ae]">SCENARIO <span className="text-[#f1f2eb]">{String(index + 1).padStart(2, "0")}</span> / 10</div><BladderMeter elapsedMs={elapsedMs} burst={timedOut}/></div>
            <div className="mb-8 h-1.5 overflow-hidden rounded-full bg-[#252b32]"><motion.div className="h-full rounded-full bg-[#d7f36a] shadow-[0_0_14px_rgba(215,243,106,.6)]" animate={{ width: `${((index + (revealed ? 1 : 0)) / scenarios.length) * 100}%` }} transition={{ duration: .45 }}/></div>
            <div className="mx-auto max-w-[900px]">
              <div className="mb-5">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-black tracking-[.2em] text-[#c0eb4b]">ROUND {String(index + 1).padStart(2, "0")} / {scenario.category}</span>
                  <span className="rounded-full border border-[#2b3038] bg-[#171c22]/85 px-2.5 py-1 text-[9px] font-black tracking-[.14em] text-[#a1a6ae]">{scenario.difficulty}</span>
                </div>
                <h2 className="display text-3xl font-bold leading-[.98] sm:text-4xl">{scenario.title}</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-[1.2fr_.8fr]">
                  <div className="rounded-2xl border border-[#353b44] bg-[#171c22]/90 p-4 sm:p-5">
                    <div className="mb-2 flex items-center gap-2 text-[9px] font-black tracking-[.2em] text-[#a1a6ae]"><Info size={13}/> THE SITUATION</div>
                    <p className="text-sm leading-6 text-[#e7e7de]">{scenario.setup}</p>
                  </div>
                  <div className="rounded-2xl border border-[#586b2c] bg-[#1c2414] p-4 sm:p-5">
                    <div className="mb-2 flex items-center gap-2 text-[9px] font-black tracking-[.2em] text-[#c4ef57]"><Sparkles size={13}/> THE TWIST</div>
                    <p className="text-sm font-semibold leading-6 text-[#e4edcf]">{scenario.twist}</p>
                  </div>
                </div>
                <p className="mt-4 text-center text-[10px] font-bold tracking-[.12em] text-[#a1a6ae]">NOW CHOOSE YOUR SPOT — CLICK THE PORCELAIN</p>
              </div>
              {!revealed ? <div>
                <InteractiveRestroom scenario={scenario} selected={selected} onSelect={(choiceId) => { selectedRef.current = choiceId; setSelected(choiceId); }}/>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-[10px] font-bold tracking-[.14em] text-[#989fa8]">{selected ? "SPOT SELECTED — READY?" : "PICK ONE OF THE FOUR SPOTS"}</span>
                  <button disabled={!selected} onClick={commitChoice} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#d7f36a] px-5 py-3.5 text-xs font-bold text-[#11150d] transition hover:bg-[#c2e957] disabled:cursor-not-allowed disabled:opacity-35">LOCK IT IN <ArrowRight size={15}/></button>
                </div>
              </div> : <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-[#586b2c] bg-[#1c2414] p-5">
                <div className="flex items-center gap-2 text-[9px] font-black tracking-[.2em] text-[#c4ef57]"><Sparkles size={13}/> CONSEQUENCE UNLOCKED</div>
                <div className={`mt-3 inline-flex rounded-full px-3 py-1 text-[9px] font-black tracking-[.16em] ${timedOut ? "bg-[#42182e] text-[#ff9bc2]" : "bg-[#26351a] text-[#d7f36a]"}`}>{timedOut ? "BLADDER BURST — TOO SLOW" : "DECISION LOCKED"}</div>
                <h3 className="display mt-3 text-2xl font-bold">{timedOut && !currentChoice ? "THE BLADDER HAS LEFT THE CHAT." : currentChoice?.outcomeTitle ?? "Your decision is in."}</h3>
                <p className="mt-2 text-sm leading-6 text-[#c0c1bb]">{timedOut && !currentChoice ? "You stared into the porcelain abyss for too long. No spot was chosen, so the bladder took the final decision. You lose points for hesitation." : currentChoice?.outcome ?? "The bladder burst before you could pick a spot. The restroom will remember this."}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#353b44] bg-[#11161c] px-3 py-3 text-[10px] font-black tracking-[.12em]">
                  <span className="text-[#a1a6ae]">DECISION TIME</span>
                  <span className="text-[#d7f36a]">{formatDecisionTime(decisionTimeMs ?? elapsedMs)}</span>
                  <span className={timedOut ? "text-[#ff80bd]" : "text-[#a1a6ae]"}>{timedOut ? "PANIC / NO TIME LEFT" : decisionTimeMs != null && decisionTimeMs <= 9_000 ? "QUICK REFLEXES" : decisionTimeMs != null && decisionTimeMs <= 16_000 ? "MEASURED CALL" : "LAST-SECOND CALL"}</span>
                </div>
                {currentChoice && <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{(Object.keys(statLabels) as StatKey[]).map((key) => <div key={key} className="rounded-lg bg-[#171c22]/90 p-2.5"><div className="text-[9px] font-bold text-[#a1a6ae]">{statLabels[key]}</div><div className={`mt-1 text-sm font-black ${currentChoice.scores[key] >= 0 ? "text-[#d7f36a]" : "text-[#ff8b83]"}`}>{currentChoice.scores[key] > 0 ? "+" : ""}{currentChoice.scores[key]}</div></div>)}</div>}
                <button onClick={nextScenario} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#d7f36a] px-5 py-4 text-sm font-bold text-[#11150d] hover:bg-[#c2e957]">{index === 9 ? "REVEAL MY VERDICT" : "NEXT SCENARIO"} <ArrowRight size={16}/></button>
              </motion.div>}
            </div>
          </motion.section>}

          {screen === "result" && <motion.section key="result" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mx-auto w-full max-w-[900px] flex-1 py-10">
            <div className="text-center"><div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[#d7f36a] text-[#11150d]"><Trophy size={27}/></div><div className="text-[10px] font-black tracking-[.25em] text-[#a1a6ae]">THE ROYALE RESULTS ARE IN</div><h1 className="display mt-3 text-5xl font-bold sm:text-7xl">YOUR DIGNITY.<br/><span className="text-[#c0eb4b]">OUR VERDICT.</span></h1></div>
            <div className="panel-shadow mx-auto mt-9 max-w-[700px] overflow-hidden rounded-[26px] border border-white/10 bg-[#171c22]/90">
              <div className="bg-[#11161c] px-6 py-8 text-center text-[#f2f1e8] sm:px-10"><div className="text-[9px] font-black tracking-[.25em] text-[#d7f36a]">YOUR RESTROOM PERSONA</div><div className="display mt-3 text-4xl font-bold sm:text-5xl">{archetype.name}</div><p className="mt-2 text-sm text-[#a1a6ae]">{archetype.subtitle}</p><div className="mt-7 flex items-end justify-center gap-2"><span className="display text-7xl font-bold text-[#d7f36a]">{overall}</span><span className="mb-2 text-sm font-bold text-[#a1a6ae]">/ 100</span></div><div className="mt-5 inline-flex rounded-full border border-white/15 px-4 py-2 text-xs italic text-[#d9dcd2]">"{archetype.roast}"</div></div>
              <div className="grid gap-8 p-6 sm:grid-cols-[1fr_1fr] sm:p-9"><div><div className="mb-4 text-[10px] font-black tracking-[.2em] text-[#a1a6ae]">YOUR STATS</div><div className="space-y-5"><Meter label="DIGNITY" value={stats.dignity} color="#d7f36a"/><Meter label="BRO CODE" value={stats.broCode} color="#54d4df"/><Meter label="SURVIVAL" value={stats.survival} color="#ffad73"/><Meter label="CONFIDENCE" value={stats.confidence} color="#c08aff"/></div></div><div className="flex flex-col justify-between"><div><div className="mb-3 text-[10px] font-black tracking-[.2em] text-[#a1a6ae]">THE OFFICIAL ASSESSMENT</div><p className="text-sm leading-7 text-[#c0c1bb]">{archetype.description}</p></div><div className="mt-6 rounded-xl bg-[#20262d] p-4"><div className="text-[9px] font-black tracking-[.18em] text-[#a1a6ae]">YOUR CAMPAIGN</div><div className="display mt-1 text-2xl font-bold">10 / 10</div><div className="text-xs text-[#a1a6ae]">Scenarios survived. Mostly.</div></div></div></div>
              <div className="grid gap-3 border-t border-[#303740] p-5 sm:grid-cols-4">
                <div className="rounded-xl bg-[#20262d] p-3"><div className="text-[8px] font-black tracking-[.15em] text-[#a1a6ae]">AVG. DECISION</div><div className="display mt-1 text-2xl font-bold text-[#d7f36a]">{formatDecisionTime(timing.averageMs)}</div></div>
                <div className="rounded-xl bg-[#20262d] p-3"><div className="text-[8px] font-black tracking-[.15em] text-[#a1a6ae]">FASTEST</div><div className="display mt-1 text-2xl font-bold text-[#54d4df]">{formatDecisionTime(timing.fastestMs)}</div></div>
                <div className="rounded-xl bg-[#20262d] p-3"><div className="text-[8px] font-black tracking-[.15em] text-[#a1a6ae]">SLOWEST</div><div className="display mt-1 text-2xl font-bold text-[#ffad73]">{formatDecisionTime(timing.slowestMs)}</div></div>
                <div className="rounded-xl bg-[#20262d] p-3"><div className="text-[8px] font-black tracking-[.15em] text-[#a1a6ae]">BLADDER BURSTS</div><div className="display mt-1 text-2xl font-bold text-[#ff80bd]">{timing.bustCount}</div></div>
              </div><div className="flex flex-col gap-3 border-t border-[#303740] p-5 sm:flex-row"><button onClick={shareResult} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#d7f36a] px-5 py-4 text-sm font-bold text-[#11150d] hover:bg-[#c2e957]"><Share2 size={16}/>{copied ? "COPIED TO CLIPBOARD" : "SHARE MY VERDICT"}</button><button onClick={restart} className="flex items-center justify-center gap-2 rounded-xl border border-[#353b44] px-5 py-4 text-sm font-bold hover:bg-[#080a0d] text-[#f2f1e8]"><RotateCcw size={16}/> PLAY AGAIN</button></div>
            </div>
            {history.length > 0 && <div className="mx-auto mt-8 max-w-[700px]"><div className="mb-3 flex items-center gap-2 text-[10px] font-black tracking-[.2em] text-[#a1a6ae]"><History size={14}/> RECENT VERDICTS</div><div className="space-y-2">{history.slice(0, 3).map((item, i) => <div key={item.date + i} className="flex items-center justify-between rounded-xl border border-[#353b44] bg-[#171c22]/80 px-4 py-3 text-xs"><span className="font-bold">{item.archetype}</span><span className="tabular-nums text-[#a1a6ae]">{item.score}/100 · {new Date(item.date).toLocaleDateString()}</span></div>)}</div></div>}
          </motion.section>}
        </AnimatePresence>
        <footer className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[#2b3038] pt-5 text-[9px] font-bold tracking-[.18em] text-[#858b93]"><span>TOILET ROYALE © 2026</span><span>MADE FOR MEN WITH IMPOSSIBLE DECISIONS.</span><span>NO LOGIN. NO DATABASE. JUST BAD DECISIONS.</span></footer>
      </div>
    </main>
  );
}
