"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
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
      <rect width="680" height="360" rx="24" fill="#e8e1d3"/>
      <path d="M0 275H680V360H0z" fill="#d2c9b8"/>
      <path d="M0 90H680" stroke="#c9c0b1" strokeWidth="3"/>
      {[35, 205, 375, 545].map((x) => <path key={x} d={`M${x} 0V275`} stroke="#d8d0c2" strokeWidth="2"/>)}
      <rect x="42" y="30" width="180" height="12" rx="6" fill="#d1c8b8"/>
      <rect x="470" y="28" width="160" height="14" rx="7" fill="#d1c8b8"/>
      <rect x="250" y="36" width="178" height="96" rx="10" fill="#e3dccf" stroke="#d7f36a" strokeWidth="2"/>
      <rect x="263" y="49" width="152" height="70" rx="5" fill="#1d3036"/>
      <text x="339" y="79" textAnchor="middle" fill="#d7f36a" fontSize="11" fontWeight="900" letterSpacing="2">NO SMALL</text>
      <text x="339" y="99" textAnchor="middle" fill="#ff80bd" fontSize="15" fontWeight="900" letterSpacing="2">TALK.</text>
      <rect x="270" y="143" width="138" height="9" rx="4" fill="#b6aa98"/>
      {people.map((color, i) => {
        const x = 120 + i * 180;
        return <g key={i} transform={`translate(${x} 0)`}>
          <ellipse cx="0" cy="264" rx="38" ry="8" fill="#b6aa98" opacity=".45"/>
          <path d="M-24 190Q-29 153 0 150Q29 153 24 190L31 250H-31z" fill={color}/>
          <circle cx="0" cy="126" r="25" fill="#B77F5E"/>
          <path d="M-23 119Q-19 91 5 99Q24 101 25 119Q8 110 -2 114Q-13 120 -23 119" fill="#3E3831"/>
          <path d="M-11 154L-34 192M11 154L34 192" stroke="#B77F5E" strokeWidth="11" strokeLinecap="round"/>
          <path d="M-13 248L-17 272M13 248L17 272" stroke="#494943" strokeWidth="12" strokeLinecap="round"/>
        </g>;
      })}
      <rect x="512" y="176" width="112" height="91" rx="12" fill={accent} opacity=".9"/>
      <rect x="528" y="190" width="80" height="62" rx="7" fill="#e3ddcf"/>
      <path d="M543 222H593" stroke="#71817a" strokeWidth="5" strokeLinecap="round"/>
      <path d="M561 205V239" stroke="#C7BBA8" strokeWidth="5" strokeLinecap="round"/>
      <circle cx="590" cy="145" r="25" fill="#f7f3ea" stroke="#c9c0b1" strokeWidth="3"/>
      <path d="M580 145H600M590 135V155" stroke="#77796F" strokeWidth="3" strokeLinecap="round"/>
      <path d="M45 305H635" stroke="#b9ae9d" strokeWidth="2" strokeDasharray="6 9"/>
      <text x="42" y="338" fill="#77796F" fontSize="12" fontFamily="Arial" letterSpacing="2">{scene.toUpperCase()} / PUBLIC RESTROOM</text>
    </svg>
  );
}

type RestroomPerson = {
  name: string;
  shirt: string;
  pants: string;
  skin: string;
  hair: string;
  accessory: "glasses" | "cap" | "phone" | "none";
  delay: string;
  duration: string;
  phrase: string;
};

type RestroomSlot = {
  x: number;
  physicalNumber: number;
  choice?: Scenario["choices"][number];
  person?: RestroomPerson;
};

function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function createRestroomLayout(scenario: Scenario, seed: number) {
  const random = createRandom(seed);
  const cast: Record<string, { names: string[]; minimum: number }> = {
    "office-politics": { names: ["THE MANAGER", "KEVIN / ACCOUNTS", "INTERN ON PROBATION"], minimum: 2 },
    "mall-urinal": { names: ["MALL DAD", "LOST TOURIST", "SECURITY UNCLE"], minimum: 2 },
    airport: { names: ["GATE 27 GUY", "NECK-PILLOW NINJA", "FREQUENT FLYER"], minimum: 1 },
    wedding: { names: ["BRIDE'S DAD", "OLD PRINCIPAL", "RELATIVE FROM PUNE"], minimum: 2 },
    stadium: { names: ["HOME FAN", "AWAY FAN", "OVEREXCITED REF"], minimum: 2 },
    nightclub: { names: ["THE GHOSTED EX", "MYSTERY REGULAR", "DANCE-FLOOR PHILOSOPHER"], minimum: 1 },
    "petrol-pump": { names: ["HIGHWAY UNCLE", "NIGHT-SHIFT LEGEND"], minimum: 0 },
    cafe: { names: ["DATE'S FRIEND", "MIRROR GUY"], minimum: 1 },
    concert: { names: ["FRONT-ROW FAN", "THE ROADIE", "MERCH QUEUE LEGEND"], minimum: 1 },
    "final-boss": { names: ["YOUR NEIGHBOUR", "GYM TRAINER", "THE LEG-DAY GUY"], minimum: 2 },
  };
  const palette = [
    { wall: "#e3ddcf", floor: "#cfc5b4", grid: "#d1c8b8", neon: "#d7f36a", hot: "#ff80bd", water: "#62d9df" },
    { wall: "#e8e1ee", floor: "#e8e1ee", grid: "#d4c8e2", neon: "#c7a3ff", hot: "#ff79a8", water: "#73dbed" },
    { wall: "#d5e0da", floor: "#d7e8e5", grid: "#c4d9d7", neon: "#64e6cb", hot: "#ffc078", water: "#8de7f0" },
    { wall: "#e9d9ca", floor: "#e3d6c8", grid: "#e0cfbe", neon: "#ffcb62", hot: "#ff83a8", water: "#72d9dc" },
  ][Math.floor(random() * 4)];
  const signLines = [
    ["YOUR DIGNITY", "DIED IN HERE."],
    ["NO WITNESSES.", "NO PROMISES."],
    ["WE HAVE", "SEEN WORSE."],
    ["THE FLOOR", "KEEPS SECRETS."],
    ["THIS TOO", "SHALL PASS."],
    ["WASH UP.", "MOVE ON."],
  ][Math.floor(random() * 6)];
  const props = ["mirror", "sink", "vent", "wet-floor", "pipe"][Math.floor(random() * 5)];
  const castConfig = cast[scenario.id] ?? { names: ["MYSTERY GUY", "REGULAR GUY"], minimum: 1 };
  const peopleCount = castConfig.minimum + Math.floor(random() * (castConfig.names.length - castConfig.minimum + 1));
  const namePool = shuffled(castConfig.names, random).slice(0, peopleCount);
  const shirts = ["#7c9181", "#b68b70", "#7e83a9", "#bd9b54", "#568d95", "#a66f83", "#768cbd"];
  const pants = ["#d8dbe2", "#4b4c55", "#d4ded3", "#554338", "#dcd9e6"];
  const skins = ["#b77f5e", "#d29a72", "#98694f", "#e0ad84", "#a87459"];
  const hair = ["#24211f", "#463329", "#17191b", "#6d5542", "#292c3f"];
  const accessories: RestroomPerson["accessory"][] = ["glasses", "cap", "phone", "none", "none"];
  const phrases = ["HR KNOWS.", "THIS IS YOUR LEGACY.", "THOUGHTS & PRAYERS.", "THE FLOOR REMEMBERS.", "WE ALL END HERE.", "NO WITNESSES.", "IT'S IN THE REPORT."];
  const people = namePool.map((name, index) => ({
    name,
    shirt: shirts[Math.floor(random() * shirts.length)],
    pants: pants[Math.floor(random() * pants.length)],
    skin: skins[Math.floor(random() * skins.length)],
    hair: hair[Math.floor(random() * hair.length)],
    accessory: accessories[Math.floor(random() * accessories.length)],
    delay: `${(random() * -1.8).toFixed(2)}s`,
    duration: `${(2.3 + random() * 1.8).toFixed(2)}s`,
    phrase: phrases[Math.floor(random() * phrases.length)],
  }));
  const totalFixtures = scenario.choices.length + people.length;
  const occupiedSlots = new Set(shuffled(Array.from({ length: totalFixtures }, (_, i) => i), random).slice(0, people.length));
  const choicePool = shuffled(scenario.choices, random);
  const slots: RestroomSlot[] = [];
  let personIndex = 0;
  let choiceIndex = 0;
  for (let i = 0; i < totalFixtures; i += 1) {
    const x = totalFixtures === 1 ? 360 : 54 + (612 / (totalFixtures - 1)) * i;
    if (occupiedSlots.has(i)) {
      slots.push({ x, physicalNumber: i + 1, person: people[personIndex++] });
    } else {
      slots.push({ x, physicalNumber: i + 1, choice: choicePool[choiceIndex++] });
    }
  }
  return { slots, palette, signLines, props, peopleCount, totalFixtures };
}

const InteractiveRestroom = memo(function InteractiveRestroom({ scenario, seed, selected, onSelect }: { scenario: Scenario; seed: number; selected: string | null; onSelect: (id: string) => void }) {
  const layout = useMemo(() => createRestroomLayout(scenario, seed), [scenario, seed]);
  const { slots, palette, signLines, props } = layout;
  const choices = slots.filter((slot) => slot.choice);

  return (
    <div className="overflow-hidden rounded-[26px] border border-[#d9d2c4] bg-[#e8e1d3] p-2 shadow-card sm:p-3">
      <svg viewBox="0 0 720 470" className="block h-auto w-full rounded-[20px]" role="group" aria-label={`Dynamic restroom with ${layout.totalFixtures} fixtures and ${layout.peopleCount} people. Click a vacant fixture to choose your spot.`} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="restroom-wall" x1="0" y1="0" x2="0" y2="1"><stop stopColor={palette.wall}/><stop offset="1" stopColor={palette.floor}/></linearGradient>
          <linearGradient id="porcelain" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#c5d4cf"/></linearGradient>
          <filter id="selected-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <rect width="720" height="470" rx="22" fill="url(#restroom-wall)"/>
        <path d="M0 0H720V82H0z" fill="#cfc5b4" opacity=".56"/>
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${i * 104 - 18} 0V370`} stroke={palette.grid} strokeWidth="2" opacity=".72"/>)}
        {Array.from({ length: 4 }, (_, i) => <path key={i} d={`M0 ${92 + i * 68}H720`} stroke={palette.grid} strokeWidth="1.5" opacity=".44"/>)}
        <path d="M0 370H720V470H0z" fill={palette.floor}/>
        <path d="M0 376H720" stroke={palette.grid} strokeWidth="4"/>
        {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${48 + i * 145} 390l-24 80m94-80 24 80`} stroke={palette.grid} strokeWidth="2" opacity=".58"/>)}
        <rect x="24" y="18" width="672" height="43" rx="12" fill="#39443b" stroke={palette.neon} strokeOpacity=".62" strokeWidth="1.5"/>
        <path d="M42 18H678" stroke={palette.neon} strokeWidth="2" opacity=".85"/>
        <text x="360" y="45" textAnchor="middle" fill={palette.neon} fontSize="12" fontWeight="900" letterSpacing="3">THE LINEUP OF POOR DECISIONS</text>

        <g transform="translate(360 112)" opacity=".96">
          <path d="M-88 -22l176 0 0 45 -176 0z" fill="#39443b" stroke={palette.hot} strokeWidth="2" transform="rotate(-2)"/>
          <text x="0" y="-3" textAnchor="middle" fill={palette.hot} fontSize="10" fontWeight="900" letterSpacing="1.5">{signLines[0]}</text>
          <text x="0" y="12" textAnchor="middle" fill={palette.neon} fontSize="10" fontWeight="900" letterSpacing="1.4">{signLines[1]}</text>
        </g>

        {props === "mirror" && <g transform="translate(48 112)"><rect width="92" height="60" rx="6" fill="#ded6c7" stroke={palette.neon} strokeOpacity=".5" strokeWidth="2"/><rect x="8" y="8" width="76" height="44" rx="4" fill="#d5e0da"/><path d="M8 39Q36 22 84 39" fill="none" stroke="#9ee1df" strokeWidth="2" opacity=".5"/></g>}
        {props === "sink" && <g transform="translate(565 108)"><path d="M0 16h100v17q0 15-15 15H15Q0 48 0 33z" fill="#d3ded8" stroke="#65746e" strokeWidth="3"/><path d="M35 0q15-13 30 0v13H35z" fill="none" stroke={palette.neon} strokeWidth="4"/><path d="M50 18v15" stroke="#76dce3" strokeWidth="3" strokeDasharray="3 4"/></g>}
        {props === "vent" && <g transform="translate(567 110)"><rect width="92" height="58" rx="7" fill="#e3dccf" stroke={palette.hot} strokeWidth="2"/>{[12,27,42].map((y) => <path key={y} d={`M12 ${y}H80`} stroke="#79868a" strokeWidth="5" strokeLinecap="round"/>)}</g>}
        {props === "wet-floor" && <g transform="translate(586 300)"><path d="M0 0l35 0 22 54H-22z" fill="#e6b94c" stroke="#171a1d" strokeWidth="3"/><text x="17" y="26" textAnchor="middle" fill="#171a1d" fontSize="8" fontWeight="900">WET</text><text x="17" y="36" textAnchor="middle" fill="#171a1d" fontSize="7" fontWeight="900">FLOOR</text></g>}
        {props === "pipe" && <g><path d="M18 80V190q0 15 15 15h22" fill="none" stroke="#889398" strokeWidth="7"/><circle cx="55" cy="205" r="7" fill={palette.hot}/></g>}

        {slots.map((slot) => {
          const x = slot.x;
          if (!slot.person) return null;
          const person = slot.person;
          return (
            <g key={`person-${slot.physicalNumber}`} transform={`translate(${x} 0)`}>
              <ellipse cx="0" cy="366" rx="24" ry="5" fill="#000" opacity=".3"/>
              <g className="restroom-person" style={{ transformOrigin: "0px 255px", animationDelay: person.delay, animationDuration: person.duration }}>
                <circle cx="0" cy="177" r="17" fill={person.skin}/>
                <path d="M-16 172q0-22 18-20q14 2 15 20q-13-8-33 0" fill={person.hair}/>
                {person.accessory === "cap" && <path d="M-18 164q18-16 36 0v5h-36z" fill={person.shirt}/>}
                {person.accessory === "glasses" && <g fill="none" stroke="#17191c" strokeWidth="2"><circle cx="-7" cy="178" r="5"/><circle cx="7" cy="178" r="5"/><path d="M-2 178H2"/></g>}
                <path d="M-21 201q-2-8 8-12h26q10 4 8 12l8 107h-58z" fill={person.shirt}/>
                <path d="M-20 214l-11 37m42-37 11 37" stroke={person.skin} strokeWidth="8" strokeLinecap="round"/>
                <path d="M-17 303h34l-4 56h-10l-3-40-3 40h-10z" fill={person.pants}/>
                {person.accessory === "phone" && <g transform="translate(24 237) rotate(-12)"><rect width="12" height="22" rx="2" fill="#cfc5b4" stroke={palette.neon} strokeWidth="1.2"/><circle cx="6" cy="18" r="1" fill="#fff"/></g>}
                <path d="M-6 185q6 5 12 0" fill="none" stroke="#5b342b" strokeWidth="1.5" strokeLinecap="round"/>
              </g>
              <path className="pee-stream" d="M0 272q-7 10 0 24" fill="none" stroke={palette.water} strokeWidth="3.5" strokeLinecap="round" style={{ animationDelay: person.delay }}/>
              <rect x="-45" y="140" width="90" height="17" rx="8.5" fill="#39443b" stroke={palette.neon} strokeOpacity=".6"/>
              <text x="0" y="152" textAnchor="middle" fill="#fff" fontSize="6.6" fontWeight="900" letterSpacing=".35">{person.name}</text>
              <g opacity=".9"><path d="M-41 132q-4-9 6-12h74q10 3 6 12l-4 4h-78z" fill="#39443b" stroke={palette.hot} strokeWidth="1"/><text x="0" y="132" textAnchor="middle" fill={palette.hot} fontSize="5.7" fontWeight="900">{person.phrase}</text></g>
            </g>
          );
        })}

        {slots.map((slot) => {
          const x = slot.x;
          const choice = slot.choice;
          const active = !!choice && selected === choice.id;
          const occupied = !!slot.person;
          return (
            <g key={`fixture-${slot.physicalNumber}`}>
              <rect x={x-32} y="284" width="64" height="16" rx="8" fill={occupied ? "#f3dce7" : "#edf4d9"} stroke={occupied ? palette.hot : palette.neon} strokeWidth="1.1"/>
              <text x={x} y="295" textAnchor="middle" fill={occupied ? "#ffc0dd" : palette.neon} fontSize="6.7" fontWeight="900" letterSpacing=".4">{occupied ? "OCCUPIED" : "YOUR SPOT"}</text>
              <ellipse cx={x} cy="423" rx="25" ry="6" fill="#000" opacity=".24"/>
              <g filter={active ? "url(#selected-glow)" : undefined}>
                <path
                  d={`M${x-24} 306h48l-4 17q-1 5-6 7v57q0 18-14 18t-14-18v-57q-5-2-6-7z`}
                  fill={active ? "#eff7d0" : "url(#porcelain)"} stroke={active ? palette.neon : "#74817b"} strokeWidth={active ? "4.5" : "2.5"}
                  className={choice ? "urinal-target" : ""} role={choice ? "button" : undefined} tabIndex={choice ? 0 : -1} focusable={choice ? "true" : "false"} aria-label={choice ? `Choose spot ${slot.physicalNumber}: ${choice.label}` : `Occupied by ${slot.person?.name}`} aria-pressed={choice ? active : undefined}
                  onClick={choice ? () => onSelect(choice.id) : undefined}
                  onKeyDown={choice ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(choice.id); } } : undefined}
                  style={{ cursor: choice ? "pointer" : "default" }}
                >
                  {choice && <title>{choice.label}</title>}
                </path>
                <path d={`M${x-14} 329h28v49q0 10-14 10t-14-10z`} fill={active ? "#dcebb0" : "#c9d5d0"} opacity=".92" pointerEvents="none"/>
                <path d={`M${x-11} 344h22`} stroke="#788f89" strokeWidth="3" strokeLinecap="round" pointerEvents="none"/>
                <path d={`M${x-7} 397v8m14-8v8`} stroke="#74817b" strokeWidth="3.5" strokeLinecap="round" pointerEvents="none"/>
              </g>
              <circle cx={x} cy="306" r="10" fill={active ? palette.neon : "#d2c9b8"} stroke={active ? palette.neon : "#65716d"} strokeWidth="1.2" pointerEvents="none"/>
              <text x={x} y="309.5" textAnchor="middle" fill="#10150c" fontSize="8.5" fontWeight="900" pointerEvents="none">{slot.physicalNumber}</text>
              {choice && <text x={x} y="447" textAnchor="middle" fill={active ? palette.neon : "#d5d9d2"} fontSize="8.2" fontWeight="900" pointerEvents="none">{choice.label.length > 19 ? `${choice.label.slice(0, 17)}…` : choice.label}</text>}
            </g>
          );
        })}
        <text x="360" y="464" textAnchor="middle" fill="#77796f" fontSize="9" fontWeight="800" letterSpacing="2">{layout.totalFixtures} FIXTURES · {layout.peopleCount} PEOPLE · ONE BAD DECISION</text>
      </svg>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 px-2 pt-3 sm:grid-cols-4 sm:px-3">
        {choices.map((slot) => {
          const choice = slot.choice!;
          const active = selected === choice.id;
          return <div key={choice.id} className="min-w-0 border-l-2 pl-2" style={{ borderColor: active ? "#d7f36a" : "#b9ae9d" }}>
            <span className={`block text-[8px] font-black tracking-[.15em] ${active ? "text-[#d7f36a]" : "text-[#8d969f]"}`}>SPOT {String(slot.physicalNumber).padStart(2, "0")}</span>
            <span className="mt-1 block text-[10px] font-bold leading-tight text-[#e2e5dc]">{choice.label}</span>
          </div>;
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d2c9b8] px-2 pt-3 sm:px-3">
        <span className="text-[9px] font-black tracking-[.12em] text-[#8d969f]">{layout.totalFixtures} FIXTURES / {layout.peopleCount} OCCUPANTS</span>
        <span className="text-[9px] font-black tracking-[.12em] text-[#8ca72d]">CLICK AN EMPTY URINAL</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-[10px] font-bold tracking-[.08em] text-[#77796f]">
        <span>{selected ? scenario.choices.find((choice) => choice.id === selected)?.label : "THE ROOM CHANGES. YOUR BLADDER DOESN'T."}</span>
        <span className="text-[#8ca72d]">NO TWO ROUNDS LOOK ALIKE</span>
      </div>
    </div>
  );
});

function formatDecisionTime(ms: number): string {
  return `${(Math.max(0, ms) / 1000).toFixed(1)}s`;
}

function BladderMeter({ elapsedMs, burst = false }: { elapsedMs: number; burst?: boolean }) {
  const pressure = Math.min(1, Math.max(0, elapsedMs / DECISION_WINDOW_MS));
  const fillY = 88 - pressure * 64;
  const fillColor = burst || pressure >= 0.86 ? "#ff4e91" : pressure >= 0.62 ? "#ffad55" : pressure >= 0.34 ? "#d7f36a" : "#64d8cb";
  const status = burst ? "BLADDER EXPLODED" : pressure >= 0.96 ? "ABOUT TO EXPLODE" : pressure >= 0.82 ? "DIGNITY IN DANGER" : pressure >= 0.62 ? "LEGS ARE SHAKING" : pressure >= 0.34 ? "GETTING DESPERATE" : "CALM. FOR NOW.";
  return (
    <div className={`flex w-full min-w-[190px] items-center gap-3 rounded-2xl border px-3 py-2.5 sm:w-auto ${burst || pressure >= 0.82 ? "border-[#9d355f] bg-[#f4e2e9]" : "border-[#c9c0b1] bg-[#ded6c7]"}`} aria-label={`Bladder pressure ${Math.round(pressure * 100)} percent: ${status}`}>
      <motion.svg viewBox="0 0 100 100" className="h-12 w-12 shrink-0" animate={burst ? { scale: [1, 1.28, 0.82, 1.08], rotate: [0, -14, 12, -8, 0] } : pressure >= 0.72 ? { scale: [1, 1.06, 1], rotate: [0, -2, 2, 0] } : { scale: 1, rotate: 0 }} transition={burst ? { duration: 0.65, repeat: 2, ease: "easeOut" } : pressure >= 0.72 ? { duration: pressure >= 0.9 ? 0.55 : 1.15, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}>
        <defs>
          <clipPath id="bladder-fill-clip">
            <path d="M37 15 C28 6 13 15 14 35 C15 59 28 82 50 88 C72 82 85 59 86 35 C87 15 72 6 63 15 C56 23 44 23 37 15Z"/>
          </clipPath>
        </defs>
        <path d="M39 10 C39 17 40 22 44 25 M61 10 C61 17 60 22 56 25" fill="none" stroke="#9da9a5" strokeWidth="5" strokeLinecap="round"/>
        <path d="M37 15 C28 6 13 15 14 35 C15 59 28 82 50 88 C72 82 85 59 86 35 C87 15 72 6 63 15 C56 23 44 23 37 15Z" fill="#d5e0da" stroke="#a6b4ae" strokeWidth="4"/>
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
          <span className="text-[8px] font-black tracking-[.18em] text-[#77796f]">BLADDER PRESSURE</span>
          <span className="text-[10px] font-black tabular-nums" style={{ color: fillColor }}>{Math.round(pressure * 100)}%</span>
        </div>
        <div className="mt-1 text-[10px] font-black tracking-[.08em]" style={{ color: fillColor }}>{status}</div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#d9d2c4]">
          <motion.div className="h-full rounded-full" animate={{ width: `${pressure * 100}%`, backgroundColor: fillColor }} transition={{ duration: 0.2 }} />
        </div>
      </div>
    </div>
  );
}

function Logo() {
  return <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#d7f36a] text-[#171914]"><Droplets size={22} strokeWidth={2.6}/></div><div><div className="display text-xl font-bold leading-none">TOILET ROYALE</div><div className="mt-1 text-[9px] font-bold tracking-[.24em] text-[#77796f]">THE LAST PLACE YOU WANT SMALL TALK</div></div></div>;
}

function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  return <div><div className="mb-2 flex items-center justify-between text-xs font-bold"><span>{label}</span><span className="tabular-nums text-[#77796f]">{value}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#d9d2c4]"><motion.div initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: .65, ease: "easeOut" }} className="h-full rounded-full" style={{ backgroundColor: color }}/></div></div>;
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>("home");
  const [index, setIndex] = useState(0);
  const [roomSeed, setRoomSeed] = useState(0);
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
    }, 500);
    return () => window.clearInterval(intervalId);
  }, [screen, index, revealed, scenario]);

  const startGame = useCallback(() => {
    setIndex(0); setRoomSeed(Math.floor(Math.random() * 2_147_483_647)); setAnswers([]); setSelected(null); selectedRef.current = null; setRevealed(false); setElapsedMs(0); setDecisionTimeMs(null); setTimedOut(false); setScreen("game");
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
      setIndex((value) => value + 1); setRoomSeed(Math.floor(Math.random() * 2_147_483_647));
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

  const handleSpotSelect = useCallback((choiceId: string) => { selectedRef.current = choiceId; setSelected(choiceId); }, []);

  const restart = () => { setScreen("home"); setIndex(0); setAnswers([]); setSelected(null); selectedRef.current = null; setRevealed(false); setElapsedMs(0); setDecisionTimeMs(null); setTimedOut(false); };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f4f0e7] text-[#171914]">
      <div className="grain absolute inset-0 opacity-[.12]"/>
      <div className="relative mx-auto flex min-h-screen w-full max-w-[1240px] flex-col px-5 pb-8 pt-5 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between border-b border-[#d9d2c4] pb-5">
          <Logo/>
          <div className="flex items-center gap-2 text-[10px] font-bold tracking-[.2em] text-[#77796f]"><span className="h-2 w-2 rounded-full bg-[#a4c53e]"/> BROWSER GAME / VOL. 01</div>
        </header>

        <AnimatePresence mode="wait">
          {screen === "home" && <motion.section key="home" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .35 }} className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
            <div className="max-w-[620px]">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#ded7c9] bg-[#fff]/85 px-3 py-2 text-[10px] font-bold tracking-[.18em]"><Sparkles size={13}/> A QUESTIONABLE TEST OF CHARACTER</div>
              <h1 className="display text-[clamp(4rem,10vw,8.5rem)] font-bold leading-[.82]">CHOOSE<br/><span className="text-[#8ca72d]">YOUR</span><br/>SPOT.</h1>
              <p className="mt-8 max-w-md text-lg leading-relaxed text-[#62645b]">Ten public-restroom nightmares. Forty bad options. One tiny room where your dignity goes to die.</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button onClick={startGame} className="group inline-flex items-center gap-4 rounded-xl bg-[#d7f36a] px-6 py-4 text-sm font-bold text-[#171914] shadow-lg transition hover:-translate-y-1 hover:bg-[#c2e957]">START THE ROYALE <ArrowRight size={17} className="transition group-hover:translate-x-1"/></button>
                <div className="inline-flex items-center gap-2 rounded-xl border border-[#ded7c9] bg-[#fff]/85 px-4 py-4 text-xs font-bold text-[#d7f36a]"><Droplets size={15}/> BLADDER MODE: ALWAYS ON</div>
              </div>
              <div className="mt-10 flex items-center gap-6 border-t border-[#d9d2c4] pt-6 text-[10px] font-bold tracking-[.16em] text-[#77796f]"><span>10 SCENARIOS</span><span>·</span><span>2–5 MINUTES</span><span>·</span><span>NO SIGN-UP</span></div>
            </div>
            <div className="relative mx-auto w-full max-w-[570px]">
              <div className="absolute -right-3 top-4 z-10 rotate-6 rounded-lg bg-[#d7f36a] px-4 py-3 shadow-lg text-[#171914]"><div className="text-[9px] font-black tracking-[.2em]">DIGNITY LEFT THE BUILDING</div><div className="display text-2xl font-bold">YOU ARE NEXT.</div></div>
              <div className="panel-shadow overflow-hidden rounded-[28px] border border-[#d9d2c4] bg-[#e8e1d3] p-2">
                <SceneArt scene="office" className="h-auto w-full rounded-[22px]"/>
                <div className="flex items-center justify-between px-4 py-4"><div><div className="text-[9px] font-bold tracking-[.2em] text-[#77796f]">RESTROOM CONFESSIONAL</div><div className="display mt-1 text-2xl font-bold">THE ROOM IS FULL. SO IS YOUR REGRET.</div></div><div className="grid h-12 w-12 place-items-center rounded-full bg-[#d7f36a] text-[#171914]"><Gauge size={22}/></div></div>
              </div>
              <div className="absolute -bottom-6 -left-5 rounded-xl border border-[#c9c0b1] bg-[#fff] px-4 py-3 shadow-xl"><div className="text-[9px] font-bold tracking-[.16em] text-[#77796f]">YOUR FINAL VERDICT</div><div className="display text-lg font-bold">RESTROOM ROYALTY?</div></div>
            </div>
          </motion.section>}

          {screen === "game" && <motion.section key="game" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="mx-auto w-full max-w-[980px] flex-1 py-8">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-3"><button onClick={restart} className="inline-flex items-center gap-2 text-xs font-bold text-[#77796f] hover:text-[#171914]"><ArrowLeft size={15}/> QUIT ROUND</button><div className="text-[10px] font-black tracking-[.2em] text-[#77796f]">SCENARIO <span className="text-[#171914]">{String(index + 1).padStart(2, "0")}</span> / 10</div><BladderMeter elapsedMs={elapsedMs} burst={timedOut}/></div>
            <div className="mb-8 h-1.5 overflow-hidden rounded-full bg-[#e3ddcf]"><motion.div className="h-full rounded-full bg-[#d7f36a] shadow-[0_0_14px_rgba(215,243,106,.6)]" animate={{ width: `${((index + (revealed ? 1 : 0)) / scenarios.length) * 100}%` }} transition={{ duration: .45 }}/></div>
            <div className="mx-auto max-w-[900px]">
              <div className="mb-5">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-black tracking-[.2em] text-[#8ca72d]">ROUND {String(index + 1).padStart(2, "0")} / {scenario.category}</span>
                  <span className="rounded-full border border-[#d9d2c4] bg-[#fff]/85 px-2.5 py-1 text-[9px] font-black tracking-[.14em] text-[#77796f]">{scenario.difficulty}</span>
                </div>
                <h2 className="display text-3xl font-bold leading-[.98] sm:text-4xl">{scenario.title}</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-[1.2fr_.8fr]">
                  <div className="rounded-2xl border border-[#ded7c9] bg-[#fff]/90 p-4 sm:p-5">
                    <div className="mb-2 flex items-center gap-2 text-[9px] font-black tracking-[.2em] text-[#77796f]"><Info size={13}/> THE SITUATION</div>
                    <p className="text-sm leading-6 text-[#41443b]">{scenario.setup}</p>
                  </div>
                  <div className="rounded-2xl border border-[#cbd99b] bg-[#edf4d9] p-4 sm:p-5">
                    <div className="mb-2 flex items-center gap-2 text-[9px] font-black tracking-[.2em] text-[#70851f]"><Sparkles size={13}/> THE TWIST</div>
                    <p className="text-sm font-semibold leading-6 text-[#414b2b]">{scenario.twist}</p>
                  </div>
                </div>
                <p className="mt-4 text-center text-[10px] font-bold tracking-[.12em] text-[#77796f]">NOW CHOOSE YOUR SPOT — CLICK THE PORCELAIN</p>
              </div>
              {!revealed ? <div>
                <InteractiveRestroom scenario={scenario} seed={roomSeed + index * 7919} selected={selected} onSelect={handleSpotSelect}/>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-[10px] font-bold tracking-[.14em] text-[#999487]">{selected ? "SPOT SELECTED — READY?" : "PICK ONE OF THE FOUR SPOTS"}</span>
                  <button disabled={!selected} onClick={commitChoice} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#d7f36a] px-5 py-3.5 text-xs font-bold text-[#171914] transition hover:bg-[#c2e957] disabled:cursor-not-allowed disabled:opacity-35">LOCK IT IN <ArrowRight size={15}/></button>
                </div>
              </div> : <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-[#cbd99b] bg-[#edf4d9] p-5">
                <div className="flex items-center gap-2 text-[9px] font-black tracking-[.2em] text-[#70851f]"><Sparkles size={13}/> CONSEQUENCE UNLOCKED</div>
                <div className={`mt-3 inline-flex rounded-full px-3 py-1 text-[9px] font-black tracking-[.16em] ${timedOut ? "bg-[#f3dce7] text-[#ff9bc2]" : "bg-[#e9f2ca] text-[#d7f36a]"}`}>{timedOut ? "BLADDER BURST — TOO SLOW" : "DECISION LOCKED"}</div>
                <h3 className="display mt-3 text-2xl font-bold">{timedOut && !currentChoice ? "THE BLADDER HAS LEFT THE CHAT." : currentChoice?.outcomeTitle ?? "Your decision is in."}</h3>
                <p className="mt-2 text-sm leading-6 text-[#62645b]">{timedOut && !currentChoice ? "You stared into the porcelain abyss for too long. No spot was chosen, so the bladder took the final decision. You lose points for hesitation." : currentChoice?.outcome ?? "The bladder burst before you could pick a spot. The restroom will remember this."}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#ded7c9] bg-[#cfc5b4] px-3 py-3 text-[10px] font-black tracking-[.12em]">
                  <span className="text-[#77796f]">DECISION TIME</span>
                  <span className="text-[#d7f36a]">{formatDecisionTime(decisionTimeMs ?? elapsedMs)}</span>
                  <span className={timedOut ? "text-[#ff80bd]" : "text-[#77796f]"}>{timedOut ? "PANIC / NO TIME LEFT" : decisionTimeMs != null && decisionTimeMs <= 9_000 ? "QUICK REFLEXES" : decisionTimeMs != null && decisionTimeMs <= 16_000 ? "MEASURED CALL" : "LAST-SECOND CALL"}</span>
                </div>
                {currentChoice && <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{(Object.keys(statLabels) as StatKey[]).map((key) => <div key={key} className="rounded-lg bg-[#fff]/90 p-2.5"><div className="text-[9px] font-bold text-[#77796f]">{statLabels[key]}</div><div className={`mt-1 text-sm font-black ${currentChoice.scores[key] >= 0 ? "text-[#d7f36a]" : "text-[#ff8b83]"}`}>{currentChoice.scores[key] > 0 ? "+" : ""}{currentChoice.scores[key]}</div></div>)}</div>}
                <button onClick={nextScenario} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#d7f36a] px-5 py-4 text-sm font-bold text-[#171914] hover:bg-[#c2e957]">{index === 9 ? "REVEAL MY VERDICT" : "NEXT SCENARIO"} <ArrowRight size={16}/></button>
              </motion.div>}
            </div>
          </motion.section>}

          {screen === "result" && <motion.section key="result" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mx-auto w-full max-w-[900px] flex-1 py-10">
            <div className="text-center"><div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[#d7f36a] text-[#171914]"><Trophy size={27}/></div><div className="text-[10px] font-black tracking-[.25em] text-[#77796f]">THE ROYALE RESULTS ARE IN</div><h1 className="display mt-3 text-5xl font-bold sm:text-7xl">YOUR DIGNITY.<br/><span className="text-[#8ca72d]">OUR VERDICT.</span></h1></div>
            <div className="panel-shadow mx-auto mt-9 max-w-[700px] overflow-hidden rounded-[26px] border border-[#d9d2c4] bg-[#fff]/90">
              <div className="bg-[#cfc5b4] px-6 py-8 text-center text-[#171914] sm:px-10"><div className="text-[9px] font-black tracking-[.25em] text-[#d7f36a]">YOUR RESTROOM PERSONA</div><div className="display mt-3 text-4xl font-bold sm:text-5xl">{archetype.name}</div><p className="mt-2 text-sm text-[#77796f]">{archetype.subtitle}</p><div className="mt-7 flex items-end justify-center gap-2"><span className="display text-7xl font-bold text-[#d7f36a]">{overall}</span><span className="mb-2 text-sm font-bold text-[#77796f]">/ 100</span></div><div className="mt-5 inline-flex rounded-full border border-[#d9d2c4] px-4 py-2 text-xs italic text-[#d9dcd2]">"{archetype.roast}"</div></div>
              <div className="grid gap-8 p-6 sm:grid-cols-[1fr_1fr] sm:p-9"><div><div className="mb-4 text-[10px] font-black tracking-[.2em] text-[#77796f]">YOUR STATS</div><div className="space-y-5"><Meter label="DIGNITY" value={stats.dignity} color="#d7f36a"/><Meter label="BRO CODE" value={stats.broCode} color="#54d4df"/><Meter label="SURVIVAL" value={stats.survival} color="#ffad73"/><Meter label="CONFIDENCE" value={stats.confidence} color="#c08aff"/></div></div><div className="flex flex-col justify-between"><div><div className="mb-3 text-[10px] font-black tracking-[.2em] text-[#77796f]">THE OFFICIAL ASSESSMENT</div><p className="text-sm leading-7 text-[#62645b]">{archetype.description}</p></div><div className="mt-6 rounded-xl bg-[#f0ecdf] p-4"><div className="text-[9px] font-black tracking-[.18em] text-[#77796f]">YOUR CAMPAIGN</div><div className="display mt-1 text-2xl font-bold">10 / 10</div><div className="text-xs text-[#77796f]">Scenarios survived. Mostly.</div></div></div></div>
              <div className="grid gap-3 border-t border-[#d9d2c4] p-5 sm:grid-cols-4">
                <div className="rounded-xl bg-[#f0ecdf] p-3"><div className="text-[8px] font-black tracking-[.15em] text-[#77796f]">AVG. DECISION</div><div className="display mt-1 text-2xl font-bold text-[#d7f36a]">{formatDecisionTime(timing.averageMs)}</div></div>
                <div className="rounded-xl bg-[#f0ecdf] p-3"><div className="text-[8px] font-black tracking-[.15em] text-[#77796f]">FASTEST</div><div className="display mt-1 text-2xl font-bold text-[#54d4df]">{formatDecisionTime(timing.fastestMs)}</div></div>
                <div className="rounded-xl bg-[#f0ecdf] p-3"><div className="text-[8px] font-black tracking-[.15em] text-[#77796f]">SLOWEST</div><div className="display mt-1 text-2xl font-bold text-[#ffad73]">{formatDecisionTime(timing.slowestMs)}</div></div>
                <div className="rounded-xl bg-[#f0ecdf] p-3"><div className="text-[8px] font-black tracking-[.15em] text-[#77796f]">BLADDER BURSTS</div><div className="display mt-1 text-2xl font-bold text-[#ff80bd]">{timing.bustCount}</div></div>
              </div><div className="flex flex-col gap-3 border-t border-[#d9d2c4] p-5 sm:flex-row"><button onClick={shareResult} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#d7f36a] px-5 py-4 text-sm font-bold text-[#171914] hover:bg-[#c2e957]"><Share2 size={16}/>{copied ? "COPIED TO CLIPBOARD" : "SHARE MY VERDICT"}</button><button onClick={restart} className="flex items-center justify-center gap-2 rounded-xl border border-[#ded7c9] px-5 py-4 text-sm font-bold hover:bg-[#f4f0e7] text-[#171914]"><RotateCcw size={16}/> PLAY AGAIN</button></div>
            </div>
            {history.length > 0 && <div className="mx-auto mt-8 max-w-[700px]"><div className="mb-3 flex items-center gap-2 text-[10px] font-black tracking-[.2em] text-[#77796f]"><History size={14}/> RECENT VERDICTS</div><div className="space-y-2">{history.slice(0, 3).map((item, i) => <div key={item.date + i} className="flex items-center justify-between rounded-xl border border-[#ded7c9] bg-[#fff]/80 px-4 py-3 text-xs"><span className="font-bold">{item.archetype}</span><span className="tabular-nums text-[#77796f]">{item.score}/100 · {new Date(item.date).toLocaleDateString()}</span></div>)}</div></div>}
          </motion.section>}
        </AnimatePresence>
        <footer className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[#d9d2c4] pt-5 text-[9px] font-bold tracking-[.18em] text-[#89897f]"><span>TOILET ROYALE © 2026</span><span>MADE FOR MEN WITH IMPOSSIBLE DECISIONS.</span><span>NO LOGIN. NO DATABASE. JUST BAD DECISIONS.</span></footer>
      </div>
    </main>
  );
}
