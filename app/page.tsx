"use client";

import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Baby, Briefcase, BarChart3, Clock3, Coffee, Dumbbell, Droplets, Eye, Ghost, Gauge, History, Lightbulb, Megaphone, MessageCircle, Moon, Music2, Plane, RotateCcw, ScanFace, Share2, Timer, Trophy, Users, type LucideIcon } from "lucide-react";
import { scenarios, type Scenario } from "@/data/scenarios";
import { calculateOverall, calculateStats, calculateTimingStats, DECISION_WINDOW_MS, getHumanVerdict, type Answer, type Stats, type TimingStats } from "@/lib/game";

type Screen = "home" | "game" | "result";
type SavedResult = { score: number; archetype: string; date: string; stats: Stats; timing?: TimingStats };
function isSavedResult(value: unknown): value is SavedResult {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  const stats = item.stats;
  if (typeof item.score !== "number" || !Number.isFinite(item.score) || item.score < 0 || item.score > 100) return false;
  if (typeof item.archetype !== "string" || typeof item.date !== "string" || !Number.isFinite(Date.parse(item.date))) return false;
  if (!stats || typeof stats !== "object") return false;
  const statValues = stats as Record<string, unknown>;
  if (!(["dignity", "broCode", "survival", "confidence"] as const).every((key) => typeof statValues[key] === "number" && Number.isFinite(statValues[key]) && (statValues[key] as number) >= 0 && (statValues[key] as number) <= 100)) return false;
  if (item.timing !== undefined) {
    if (!item.timing || typeof item.timing !== "object") return false;
    const timing = item.timing as Record<string, unknown>;
    if (!(["averageMs", "fastestMs", "slowestMs", "bustCount"] as const).every((key) => typeof timing[key] === "number" && Number.isFinite(timing[key]) && (timing[key] as number) >= 0)) return false;
  }
  return true;
}


function SceneArt({ scene, className = "" }: { scene: Scenario["scene"]; className?: string }) {
  const accent = scene === "office" || scene === "cafe" ? "#6d8060" : scene === "club" || scene === "concert" ? "#a86d68" : "#b38a59";
  const people = scene === "wedding" ? ["#E5A05D", "#7894A4", "#B8A0CE"] : scene === "office" ? ["#738B76", "#D6A078"] : ["#7894A4", "#D6A078", "#8E9A75"];
  return (
    <svg className={className} viewBox="0 0 680 360" role="img" aria-label="Illustrated restroom scene" xmlns="http://www.w3.org/2000/svg">
      <rect width="680" height="360" rx="24" fill="#eee9df"/>
      <path d="M0 275H680V360H0z" fill="#dcd5c8"/>
      <path d="M0 90H680" stroke="#d4ccbe" strokeWidth="3"/>
      {[35, 205, 375, 545].map((x) => <path key={x} d={`M${x} 0V275`} stroke="#d8d1c5" strokeWidth="2"/>)}
      <rect x="42" y="30" width="180" height="12" rx="6" fill="#d4ccbe"/>
      <rect x="470" y="28" width="160" height="14" rx="7" fill="#d4ccbe"/>
      <rect x="250" y="36" width="178" height="96" rx="10" fill="#f9f6ef" stroke="#b8afa1" strokeWidth="2"/>
      <rect x="263" y="49" width="152" height="70" rx="5" fill="#e2e9e3"/>
      <text x="339" y="79" textAnchor="middle" fill="#a4c53e" fontSize="11" fontWeight="900" letterSpacing="2">NO SMALL</text>
      <text x="339" y="99" textAnchor="middle" fill="#a96560" fontSize="15" fontWeight="900" letterSpacing="2">TALK.</text>
      <rect x="270" y="143" width="138" height="9" rx="4" fill="#c9c0b2"/>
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
      <rect x="528" y="190" width="80" height="62" rx="7" fill="#f9f6ef"/>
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

type RestroomStation = "urinal" | "cubicle" | "sink" | "exit" | "queue" | "social";

type RestroomSlot = {
  x: number;
  physicalNumber: number;
  kind: RestroomStation;
  choice?: Scenario["choices"][number];
  person?: RestroomPerson;
  arriving?: boolean;
};

function getRestroomStation(choice?: Scenario["choices"][number]): RestroomStation {
  const label = choice?.label.toUpperCase() ?? "";
  if (/CUBICLE|HIDE/.test(label)) return "cubicle";
  if (/WASH|MIRROR|INSPECT/.test(label)) return "sink";
  if (/WAIT|QUEUE|STAY/.test(label)) return "queue";
  if (/BAIL|EXIT|RELOCATE|DRIVE ON|BACK TO SEAT|RUN BACK|VANISH|OTHER|RETURN|OUTSIDE|DENIAL/.test(label)) return "exit";
  if (/TALK|GREET|PLAY NICE|NOD|FAKE CALL|NETWORK|ASK WHY|TEXT FRIEND|SAY HI|FAKE PLANS|FRIEND/.test(label)) return "social";
  return "urinal";
}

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
    "final-boss": { names: ["YOUR NEIGHBOUR", "GYM TRAINER", "THE LEG-DAY GUY", "THE FITNESS INFLUENCER"], minimum: 4 },
  };
  const palette = {
    wall: "#e9e5dc",
    floor: "#d9d2c5",
    grid: "#d1cabd",
    neon: "#a4c53e",
    hot: "#a96560",
    water: "#6d9290",
  };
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
  const peopleCount = scenario.id === "final-boss" ? 4 : scenario.id === "office-politics" || scenario.id === "wedding" ? 3 : castConfig.minimum + Math.floor(random() * (castConfig.names.length - castConfig.minimum + 1));
  const namePool = scenario.id === "airport" ? ["NECK-PILLOW NINJA", ...shuffled(castConfig.names.filter((name) => name !== "NECK-PILLOW NINJA"), random).slice(0, peopleCount - 1)] : shuffled(castConfig.names, random).slice(0, peopleCount);
  const shirts = ["#748776", "#b47e70", "#8b9277", "#7d9098", "#9d7880", "#ad9566"];
  const pants = ["#4d514c", "#5c5148", "#4d5860", "#62594f", "#4a5146"];
  const skins = ["#b77f5e", "#d29a72", "#98694f", "#e0ad84", "#a87459"];
  const hair = ["#24211f", "#463329", "#17191b", "#6d5542", "#292c3f"];
  const accessories: RestroomPerson["accessory"][] = ["glasses", "cap", "phone", "none", "none"];
  const phrases = ["HR KNOWS.", "THIS IS YOUR LEGACY.", "THOUGHTS & PRAYERS.", "THE FLOOR REMEMBERS.", "WE ALL END HERE.", "NO WITNESSES.", "IT'S IN THE REPORT."];
  const people = namePool.map((name) => ({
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
  // Room size changes, but each scenario decision is represented exactly once.
  const totalFixtures = scenario.id === "final-boss" ? 5 : scenario.choices.length + 1 + Math.floor(random() * 2);
  const choicePool = shuffled(scenario.choices, random);
  const choiceSlotIndexes = scenario.id === "final-boss" ? [1, 2, 3, 4] : shuffled(Array.from({ length: totalFixtures }, (_, i) => i), random).slice(0, choicePool.length);
  const choiceBySlot = new Map<number, Scenario["choices"][number]>();
  choiceSlotIndexes.forEach((slotIndex, choiceIndex) => choiceBySlot.set(slotIndex, choicePool[choiceIndex]));
  const urinalIndexes = Array.from({ length: totalFixtures }, (_, i) => i).filter((slotIndex) => getRestroomStation(choiceBySlot.get(slotIndex)) === "urinal");
  const playerUrinalIndex = Array.from({ length: totalFixtures }, (_, i) => i).find((slotIndex) => !choiceBySlot.has(slotIndex) && getRestroomStation(choiceBySlot.get(slotIndex)) === "urinal") ?? urinalIndexes[0] ?? 0;
  const occupiedSlots = new Set(shuffled(urinalIndexes.filter((slotIndex) => slotIndex !== playerUrinalIndex), random).slice(0, Math.min(people.length, Math.max(0, urinalIndexes.length - 1))));
  const slots: RestroomSlot[] = [];
  let personIndex = 0;
  for (let i = 0; i < totalFixtures; i += 1) {
    const x = totalFixtures === 1 ? 360 : 84 + (552 / (totalFixtures - 1)) * i;
    const choice = choiceBySlot.get(i);
    slots.push({ x, physicalNumber: i + 1, kind: getRestroomStation(choice), person: occupiedSlots.has(i) ? people[personIndex++] : undefined, choice });
  }
  return { slots, palette, signLines, props, peopleCount, totalFixtures, playerUrinalIndex };
}

type LivePerson = { slotIndex: number; person: RestroomPerson; leavesAt: number; arriving: boolean };
const InteractiveRestroom = memo(function InteractiveRestroom({ scenario, seed, roundIndex, selected, onSelect, onLockDecision }: { scenario: Scenario; seed: number; roundIndex: number; selected: string | null; onSelect: (id: string, decisionElapsed: number, waitedMs?: number) => void; onLockDecision: () => number | null }) {
  const layout = useMemo(() => createRestroomLayout(scenario, seed), [scenario, seed]);
  const [livePeople, setLivePeople] = useState<LivePerson[]>([]);
  const [walkingTo, setWalkingTo] = useState<number | null>(null);
  const [peeingAt, setPeeingAt] = useState<number | null>(null);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const peopleRef = useRef<LivePerson[]>([]);
  const reservedSlotRef = useRef<number | null>(null);
  const walkingToRef = useRef<number | null>(null);
  const decisionElapsedRef = useRef(0);
  const waitStartedAtRef = useRef<number | null>(null);
  const waitedMsRef = useRef(0);
  const pendingChoiceRef = useRef<Scenario["choices"][number] | null>(null);
  const walkTimerRef = useRef<number | null>(null);
  const arrivalCount = Math.min(3, Math.floor(roundIndex / 3) + (roundIndex > 0 ? 1 : 0));
  const { slots: baseSlots, palette, signLines, props, playerUrinalIndex } = layout;
  const commitPeople = useCallback((next: LivePerson[]) => { peopleRef.current = next; setLivePeople(next); }, []);

  useEffect(() => {
    const timers: number[] = [];
    const initialPeople: LivePerson[] = baseSlots.flatMap((slot, slotIndex) => slot.person ? [{ slotIndex, person: slot.person, leavesAt: Date.now() + 5000 + Math.random() * 7000, arriving: false }] : []);
    peopleRef.current = initialPeople;
    setLivePeople(initialPeople);
    walkingToRef.current = null;
    reservedSlotRef.current = null;
    setWalkingTo(null);
    setPeeingAt(null);
    setActiveSlot(null);
    waitStartedAtRef.current = null;
    waitedMsRef.current = 0;
    pendingChoiceRef.current = null;

    const scheduleDeparture = (slotIndex: number, delay: number) => {
      timers.push(window.setTimeout(() => {
        const current = peopleRef.current;
        const next = current.filter((person) => person.slotIndex !== slotIndex);
        if (next.length !== current.length) commitPeople(next);
      }, delay));
    };
    initialPeople.forEach((person) => scheduleDeparture(person.slotIndex, person.leavesAt - Date.now()));

    const names = ["LATE FOR A MEETING", "QUEUE JUMPER", "UNCLE WITH OPINIONS", "NPC WITH PRIORITIES"];
    const shirts = ["#748776", "#b47e70", "#8b9277", "#7d9098"];
    const phrases = ["JUST ONE SECOND.", "I WAS HERE FIRST.", "NO EYE CONTACT."];
    for (let i = 0; i < arrivalCount; i += 1) {
      timers.push(window.setTimeout(() => {
        const occupied = new Set(peopleRef.current.map((person) => person.slotIndex));
        const available = baseSlots.map((slot, slotIndex) => slotIndex).filter((slotIndex) => baseSlots[slotIndex].kind === "urinal" && slotIndex !== playerUrinalIndex && !occupied.has(slotIndex) && reservedSlotRef.current !== slotIndex);
        if (!available.length) return;
        const slotIndex = available[Math.floor(Math.random() * available.length)];
        const person: RestroomPerson = { name: names[Math.floor(Math.random() * names.length)], shirt: shirts[Math.floor(Math.random() * shirts.length)], pants: "#4d514c", skin: "#b77f5e", hair: "#24211f", accessory: "none", delay: "0s", duration: "3s", phrase: phrases[Math.floor(Math.random() * phrases.length)] };
        const leaveDelay = 5000 + Math.random() * 7000;
        commitPeople([...peopleRef.current, { slotIndex, person, leavesAt: Date.now() + leaveDelay, arriving: true }]);
        scheduleDeparture(slotIndex, leaveDelay);
      }, 2200 + i * 4200 + Math.random() * 1800));
    }
    return () => { timers.forEach(window.clearTimeout); if (walkTimerRef.current !== null) window.clearTimeout(walkTimerRef.current); walkTimerRef.current = null; };
  }, [baseSlots, arrivalCount, commitPeople]);

  const beginWalkWhenClear = useCallback((slotIndex: number) => {
    if (walkTimerRef.current !== null || peopleRef.current.some((person) => person.slotIndex === slotIndex)) return;
    if (waitStartedAtRef.current !== null) { waitedMsRef.current = Date.now() - waitStartedAtRef.current; waitStartedAtRef.current = null; }
    walkTimerRef.current = window.setTimeout(() => {
      const chosenSlot = baseSlots[slotIndex];
      // Non-urinal decisions are a social detour. The player still has to reach a real urinal.
      if (chosenSlot?.kind !== "urinal" && slotIndex !== playerUrinalIndex) {
        walkTimerRef.current = null;
        walkingToRef.current = playerUrinalIndex;
        reservedSlotRef.current = playerUrinalIndex;
        setActiveSlot(playerUrinalIndex);
        setWalkingTo(playerUrinalIndex);
        return;
      }
      const choice = pendingChoiceRef.current;
      setPeeingAt(slotIndex);
      // Hold the scene long enough for the player to visibly relieve themselves before the outcome.
      walkTimerRef.current = window.setTimeout(() => {
        if (choice) onSelect(choice.id, decisionElapsedRef.current, waitedMsRef.current);
        pendingChoiceRef.current = null;
        reservedSlotRef.current = null;
        walkingToRef.current = null;
        walkTimerRef.current = null;
        setPeeingAt(null);
        setWalkingTo(null);
        setActiveSlot(null);
      }, 1900);
    }, 1150);
  }, [baseSlots, onSelect, playerUrinalIndex]);

  useEffect(() => { if (walkingTo !== null) beginWalkWhenClear(walkingTo); }, [walkingTo, livePeople, beginWalkWhenClear]);
  useEffect(() => () => { if (walkTimerRef.current !== null) window.clearTimeout(walkTimerRef.current); }, []);

  const chooseSlot = (slotIndex: number) => {
    if (walkingToRef.current !== null || !baseSlots[slotIndex]?.choice) return;
    const decisionElapsed = onLockDecision();
    if (decisionElapsed === null) return;
    decisionElapsedRef.current = decisionElapsed;
    waitedMsRef.current = 0;
    pendingChoiceRef.current = baseSlots[slotIndex].choice ?? null;
    reservedSlotRef.current = slotIndex;
    walkingToRef.current = slotIndex;
    waitStartedAtRef.current = peopleRef.current.some((person) => person.slotIndex === slotIndex) ? Date.now() : null;
    setActiveSlot(slotIndex);
    setWalkingTo(slotIndex);
  };

  const slots = baseSlots.map((slot, slotIndex) => {
    const livePerson = livePeople.find((person) => person.slotIndex === slotIndex);
    return { ...slot, person: livePerson?.person, arriving: livePerson?.arriving ?? false };
  });
  return (
    <div className="overflow-hidden rounded-[28px] border border-[#e1d9cb] bg-[#fffdf8] p-2.5 shadow-[0_18px_48px_rgba(67,58,42,.10)] sm:p-3">
      <svg viewBox="0 0 720 550" className="block h-auto w-full rounded-[20px]" role="group" aria-label={`Dynamic restroom with ${layout.totalFixtures} fixtures and ${livePeople.length} people. Click any fixture; occupied ones require waiting.`} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="restroom-wall" x1="0" y1="0" x2="0" y2="1"><stop stopColor={palette.wall}/><stop offset="1" stopColor={palette.floor}/></linearGradient>
          <linearGradient id="porcelain" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#c5d4cf"/></linearGradient>
        </defs>
        <rect width="720" height="520" rx="22" fill="url(#restroom-wall)"/>
        <path d="M0 0H720V82H0z" fill="#f7f4ed" opacity=".58"/>
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${i * 104 - 18} 0V370`} stroke={palette.grid} strokeWidth="2" opacity=".72"/>)}
        {Array.from({ length: 4 }, (_, i) => <path key={i} d={`M0 ${92 + i * 68}H720`} stroke={palette.grid} strokeWidth="1.5" opacity=".44"/>)}
        <path d="M0 380H720V550H0z" fill={palette.floor}/>
        <path d="M0 386H720" stroke={palette.grid} strokeWidth="4"/>
        {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${48 + i * 145} 400l-24 130m94-130 24 130`} stroke={palette.grid} strokeWidth="2" opacity=".58"/>)}
        <rect x="24" y="18" width="672" height="43" rx="12" fill="#5b7050" stroke="#718466" strokeWidth="1.2"/>
        <path d="M42 18H678" stroke="#a8b79d" strokeWidth="1.5" opacity=".7"/>
        <text x="360" y="45" textAnchor="middle" fill="#fffdf7" fontSize="11" fontWeight="800" letterSpacing="2">THE LINEUP OF POOR DECISIONS</text>

        <g transform="translate(360 112)" opacity=".96">
          <path d="M-88 -22l176 0 0 45 -176 0z" fill="#fbf8f1" stroke={palette.hot} strokeWidth="1.5" transform="rotate(-2)"/>
          <text x="0" y="-3" textAnchor="middle" fill="#9a5f59" fontSize="9.5" fontWeight="800" letterSpacing="1">{signLines[0]}</text>
          <text x="0" y="12" textAnchor="middle" fill="#a4c53e" fontSize="9.5" fontWeight="800" letterSpacing="1">{signLines[1]}</text>
        </g>

        {props === "mirror" && <g transform="translate(48 112)"><rect width="92" height="60" rx="6" fill="#ded6c7" stroke={palette.neon} strokeOpacity=".5" strokeWidth="2"/><rect x="8" y="8" width="76" height="44" rx="4" fill="#e2e9e3"/><path d="M8 39Q36 22 84 39" fill="none" stroke="#9ee1df" strokeWidth="2" opacity=".5"/></g>}
        {props === "sink" && <g transform="translate(565 108)"><path d="M0 16h100v17q0 15-15 15H15Q0 48 0 33z" fill="#d3ded8" stroke="#65746e" strokeWidth="3"/><path d="M35 0q15-13 30 0v13H35z" fill="none" stroke={palette.neon} strokeWidth="4"/><path d="M50 18v15" stroke="#76dce3" strokeWidth="3" strokeDasharray="3 4"/></g>}
        {props === "vent" && <g transform="translate(567 110)"><rect width="92" height="58" rx="7" fill="#e3dccf" stroke={palette.hot} strokeWidth="2"/>{[12,27,42].map((y) => <path key={y} d={`M12 ${y}H80`} stroke="#79868a" strokeWidth="5" strokeLinecap="round"/>)}</g>}
        {props === "wet-floor" && <g transform="translate(586 300)"><path d="M0 0l35 0 22 54H-22z" fill="#e6b94c" stroke="#171a1d" strokeWidth="3"/><text x="17" y="26" textAnchor="middle" fill="#171a1d" fontSize="8" fontWeight="900">WET</text><text x="17" y="36" textAnchor="middle" fill="#171a1d" fontSize="7" fontWeight="900">FLOOR</text></g>}
        {props === "pipe" && <g><path d="M18 80V190q0 15 15 15h22" fill="none" stroke="#889398" strokeWidth="7"/><circle cx="55" cy="205" r="7" fill={palette.hot}/></g>}

        {/* Urinals sit behind their occupants, making the occupied fixture unambiguous. */}
        {slots.map((slot) => (
          <g key={`urinal-bay-${slot.physicalNumber}`} transform={`translate(${slot.x} 0)`}>
            <rect x="-37" y="118" width="74" height="253" rx="12" fill={slot.person ? "#eee5dc" : "#f8f5ed"} stroke="#d1c8b9" strokeWidth="1.2"/>
            <path d="M-37 130V360M37 130V360" stroke="#c8c0b3" strokeWidth="2" opacity=".75"/>
            {slot.kind === "urinal" && <g>
              <path d="M-24 306h48l-4 17q-1 5-6 7v57q0 18-14 18t-14-18v-57q-5-2-6-7z" fill={selected === slot.choice?.id || activeSlot === slot.physicalNumber - 1 ? "#dff0b2" : "url(#porcelain)"} stroke={selected === slot.choice?.id || activeSlot === slot.physicalNumber - 1 ? palette.neon : "#93a19a"} strokeWidth={selected === slot.choice?.id || activeSlot === slot.physicalNumber - 1 ? 4 : 2}/>
              <path d="M-14 329h28v49q0 10-14 10t-14-10z" fill={selected === slot.choice?.id || activeSlot === slot.physicalNumber - 1 ? "#cde99a" : "#d6e0dc"} opacity=".95"/>
              <path d="M-11 344H11" stroke="#788f89" strokeWidth="3" strokeLinecap="round"/>
            </g>}
            {slot.kind === "cubicle" && <g>
              <rect x="-27" y="228" width="54" height="175" rx="5" fill="#d8c6aa" stroke="#8e806d" strokeWidth="3"/>
              <rect x="-19" y="238" width="38" height="155" rx="3" fill="#eee4d3" stroke="#b5a58d" strokeWidth="2"/>
              <circle cx="12" cy="318" r="3.5" fill="#8a785f"/>
              <path d="M-24 403H24" stroke="#8e806d" strokeWidth="4"/>
            </g>}
            {slot.kind === "sink" && <g>
              <path d="M-29 326H29L24 355Q22 366 10 366H-10Q-22 366-24 355Z" fill="#d7e3de" stroke="#788f89" strokeWidth="3"/>
              <path d="M-10 326V310Q-10 296 0 296Q10 296 10 310V318" fill="none" stroke="#788f89" strokeWidth="5" strokeLinecap="round"/>
              <path d="M0 321V337" stroke="#79b9c0" strokeWidth="3" strokeDasharray="3 4"/>
            </g>}
            {slot.kind === "exit" && <g>
              <rect x="-26" y="225" width="52" height="178" rx="5" fill="#b9c5b1" stroke="#687d61" strokeWidth="3"/>
              <rect x="-18" y="235" width="36" height="158" rx="3" fill="#e7eee2" stroke="#8b9d83" strokeWidth="2"/>
              <circle cx="11" cy="315" r="3.5" fill="#687d61"/>
              <path d="M-10 290H9M2 283l7 7-7 7" stroke="#789b45" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
            </g>}
            {slot.kind === "queue" && <g>
              {[ -17, 0, 17 ].map((x) => <g key={x} transform={`translate(${x} 0)`}><circle cx="0" cy="293" r="9" fill="#b77f5e"/><path d="M-10 307Q0 299 10 307L13 345H-13Z" fill="#83958a" stroke="#64796e" strokeWidth="1.5"/></g>)}
              <path d="M-29 352Q0 363 29 352" fill="none" stroke="#a96560" strokeWidth="3" strokeDasharray="4 4"/>
              <rect x="-26" y="370" width="52" height="18" rx="9" fill="#f4e7d0" stroke="#b58e5d"/>
              <text x="0" y="382" textAnchor="middle" fill="#85663e" fontSize="8" fontWeight="900">QUEUE</text>
            </g>}
            {slot.kind === "social" && <g>
              <path d="M-30 265Q-30 247-12 247H13Q30 247 30 265V300Q30 317 13 317H-7L-20 330V317Q-30 313-30 300Z" fill="#f7f0df" stroke="#a88d68" strokeWidth="3"/>
              {[-11,0,11].map((x) => <circle key={x} cx={x} cy="282" r="3.5" fill="#8b806d"/>)}
              <path d="M-22 344H22M-15 354H15" stroke="#8a9a81" strokeWidth="4" strokeLinecap="round"/>
            </g>}
            <ellipse cx="0" cy="423" rx="25" ry="6" fill="#000" opacity=".16"/>
          </g>
        ))}

        {slots.map((slot) => {
          const x = slot.x;
          if (!slot.person) return null;
          const person = slot.person;
          return (
            <motion.g key={`person-${slot.physicalNumber}`} transform={`translate(${x} 0)`} initial={slot.arriving ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: slot.arriving ? 0.75 : 0.2, ease: "easeOut" }}>
              <ellipse cx="0" cy="366" rx="24" ry="5" fill="#000" opacity=".3"/>
              <g className="restroom-person" style={{ animationDelay: person.delay, animationDuration: person.duration }}>
                {/* Back-facing silhouette: shoulders, hips and feet stay on the fixture centreline. */}
                <ellipse cx="0" cy="184" rx="16" ry="18" fill={person.skin}/>
                <path d="M-17 181q-2-22 17-22t17 22q-8-8-17-8t-17 8" fill={person.hair}/>
                {person.accessory === "cap" && <path d="M-17 166q17-13 34 0v7h-34z" fill={person.shirt}/>}
                <path d="M-23 211q-1-10 10-13h26q11 3 10 13l7 104h-60z" fill={person.shirt}/>
                <path d="M-20 222l-12 45m52-45 12 45" stroke={person.skin} strokeWidth="8" strokeLinecap="round"/>
                <path d="M-17 309h34l-3 57h-11l-3-40-3 40h-11z" fill={person.pants}/>
                <path d="M-14 218q14 5 28 0" fill="none" stroke="#ffffff" strokeOpacity=".18" strokeWidth="2"/>
              </g>
              {/* Stream runs down the centreline into the porcelain bowl, not beside it. */}
              <path className="pee-stream" d="M0 296Q1 322 0 354" fill="none" stroke={palette.water} strokeWidth="4" strokeLinecap="round" style={{ animationDelay: person.delay }}/>
              <rect x="-45" y="140" width="90" height="17" rx="8.5" fill="#53694a" stroke="#899b7a" strokeOpacity=".75"/>
              <text x="0" y="152" textAnchor="middle" fill="#fffdf7" fontSize="7" fontWeight="800" letterSpacing=".35">{person.name}</text>
              <g opacity=".9"><path d="M-41 132q-4-9 6-12h74q10 3 6 12l-4 4h-78z" fill="#fffaf4" stroke={palette.hot} strokeWidth="1"/><text x="0" y="132" textAnchor="middle" fill="#965a55" fontSize="6.2" fontWeight="800">{person.phrase}</text></g>
            </motion.g>
          );
        })}

        {walkingTo === null && peeingAt === null && <g transform="translate(360 326)" opacity=".96"><ellipse cx="0" cy="40" rx="24" ry="5" fill="#000" opacity=".28"/><g className="restroom-person"><ellipse cx="0" cy="0" rx="16" ry="18" fill="#b77f5e"/><path d="M-17 -3q-2-22 17-22t17 22q-8-8-17-8t-17 8" fill="#24211f"/><path d="M-23 27q-1-10 10-13h26q11 3 10 13l7 104h-60z" fill="#a4c53e"/><path d="M-20 38l-12 45m52-45 12 45" stroke="#b77f5e" strokeWidth="8" strokeLinecap="round"/><path d="M-17 125h34l-3 57h-11l-3-40-3 40h-11z" fill="#4d514c"/><path d="M-16 180h12m8 0h12" stroke="#343a34" strokeWidth="7" strokeLinecap="round"/></g></g>}
        {walkingTo !== null && peeingAt === null && <motion.g initial={{ x: 360, y: 520, opacity: 0 }} animate={livePeople.some((person) => person.slotIndex === walkingTo) ? { x: 360, y: 365, opacity: 1 } : { x: slots[walkingTo]?.x ?? 360, y: 184, opacity: 1 }} transition={{ duration: livePeople.some((person) => person.slotIndex === walkingTo) ? 0.2 : 1.05, ease: "easeInOut" }}><ellipse cx="0" cy="40" rx="24" ry="5" fill="#000" opacity=".28"/><g className="restroom-person"><ellipse cx="0" cy="0" rx="16" ry="18" fill="#b77f5e"/><path d="M-17 -3q-2-22 17-22t17 22q-8-8-17-8t-17 8" fill="#24211f"/><path d="M-23 27q-1-10 10-13h26q11 3 10 13l7 104h-60z" fill="#a4c53e"/><path d="M-20 38l-12 45m52-45 12 45" stroke="#b77f5e" strokeWidth="8" strokeLinecap="round"/><path d="M-17 125h34l-3 57h-11l-3-40-3 40h-11z" fill="#4d514c"/><path d="M-16 180h12m8 0h12" stroke="#343a34" strokeWidth="7" strokeLinecap="round"/></g>{livePeople.some((person) => person.slotIndex === walkingTo) && <g transform="translate(0 -34)"><rect x="-38" y="-16" width="76" height="15" rx="7" fill="#fffdf8" stroke="#a96560"/><text x="0" y="-5" textAnchor="middle" fontSize="7" fontWeight="900" fill="#965a55">WAITING...</text></g>}</motion.g>}
        {peeingAt !== null && <g transform={`translate(${slots[peeingAt]?.x ?? 360} 0)`}>
          <ellipse cx="0" cy="366" rx="24" ry="5" fill="#000" opacity=".3"/>
          <g className="restroom-person">
            <ellipse cx="0" cy="184" rx="16" ry="18" fill="#b77f5e"/>
            <path d="M-17 181q-2-22 17-22t17 22q-8-8-17-8t-17 8" fill="#24211f"/>
            <path d="M-23 211q-1-10 10-13h26q11 3 10 13l7 104h-60z" fill="#a4c53e"/>
            <path d="M-20 222l-12 45m52-45 12 45" stroke="#b77f5e" strokeWidth="8" strokeLinecap="round"/>
            <path d="M-17 309h34l-3 57h-11l-3-40-3 40h-11z" fill="#4d514c"/>
          </g>
          <path className="pee-stream" d="M0 296Q1 322 0 354" fill="none" stroke={palette.water} strokeWidth="5" strokeLinecap="round"/>
          <path d="M-13 360q13 6 26 0" fill="none" stroke="#83b7b0" strokeWidth="2" strokeDasharray="3 4"/>
          <rect x="-34" y="105" width="68" height="18" rx="9" fill="#526b48"/>
          <text x="0" y="117" textAnchor="middle" fill="#fffdf7" fontSize="8" fontWeight="900" letterSpacing=".8">FINALLY.</text>
        </g>}

        {slots.map((slot, slotIndex) => {
          const x = slot.x;
          const choice = slot.choice;
          const active = !!choice && (selected === choice.id || activeSlot === slotIndex);
          const occupied = !!slot.person;
          return (
            <g key={`fixture-overlay-${slot.physicalNumber}`}>
              <rect x={x - 30} y="410" width="60" height="16" rx="8" fill={occupied ? "#f8e5e1" : choice || slotIndex === playerUrinalIndex ? "#e7efdc" : "#e4e5e7"} stroke={occupied ? "#b96b62" : choice || slotIndex === playerUrinalIndex ? "#789b45" : "#737b86"} strokeWidth="1.2"/>
              {!choice && slotIndex !== playerUrinalIndex && <path d={`M${x - 23} 414l8 8m0-8-8 8m20-8 8 8m0-8-8 8m20-8 8 8m0-8-8 8`} stroke="#858d98" strokeWidth="1" opacity=".7"/>}
              <text x={x} y="421" textAnchor="middle" fill={occupied ? "#934b45" : choice || slotIndex === playerUrinalIndex ? "#526a38" : "#505965"} fontSize="7" fontWeight="900">{occupied ? "IN USE" : choice ? "AVAILABLE" : slotIndex === playerUrinalIndex ? "YOUR SPOT" : "CLOSED"}</text>
              {choice && <text x={x} y="447" textAnchor="middle" fill={active ? "#526b48" : "#4c5148"} fontSize="8.5" fontWeight="900">{choice.label.length > 16 ? `${choice.label.slice(0, 14)}…` : choice.label}</text>}
              {choice && <rect x={x - 38} y="112" width="76" height="300" fill="transparent" pointerEvents="all" role="button" tabIndex={walkingTo === null ? 0 : -1} focusable={walkingTo === null ? "true" : "false"} aria-label={`${occupied ? "Wait for occupant" : "Choose"} fixture ${slot.physicalNumber}: ${choice.label}`} aria-pressed={active} onClick={() => chooseSlot(slotIndex)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); chooseSlot(slotIndex); } }} style={{ cursor: walkingTo === null ? "pointer" : "default" }}/>}
            </g>
          );
        })}
        <text x="360" y="542" textAnchor="middle" fill="#77796f" fontSize="9" fontWeight="800" letterSpacing="2">{layout.totalFixtures} FIXTURES · {livePeople.length} PEOPLE INSIDE · {arrivalCount} WALK-INS THIS ROUND</text>
      </svg>
      <div className="flex items-center justify-between gap-3 border-t border-[#d2c9b8] px-3 py-3">
        <span className="text-[9px] font-black tracking-[.12em] text-[#77796f]">{layout.totalFixtures} SPOTS · {livePeople.length} OCCUPIED</span>
        <span className="text-[10px] font-extrabold tracking-[.1em] text-[#789b16]">{peeingAt !== null ? "RELIEVING YOURSELF · DIGNITY ON HOLD" : walkingTo !== null ? (livePeople.some((person) => person.slotIndex === walkingTo) ? "WAITING FOR THE OCCUPANT" : "CLAIMING YOUR SPOT") : `${arrivalCount} WALK-INS EXPECTED · PICK A MARKED FIXTURE`}</span>
      </div>
    </div>
  );
});

function formatDecisionTime(ms: number): string {
  return `${(Math.max(0, ms) / 1000).toFixed(1)}s`;
}

type ScenarioCue = { Icon: LucideIcon; eyebrow: string; title: string };
const scenarioClues: Record<string, [ScenarioCue, ScenarioCue]> = {
  "office-politics": [
    { Icon: Briefcase, eyebrow: "THE BOSS", title: "One urinal away" },
    { Icon: BarChart3, eyebrow: "TODAY'S AGENDA", title: "Performance review" },
  ],
  "mall-urinal": [
    { Icon: Baby, eyebrow: "FRONT ROW", title: "A child is watching" },
    { Icon: Megaphone, eyebrow: "LIVE AUDIO", title: "Play-by-play commentary" },
  ],
  airport: [
    { Icon: Plane, eyebrow: "GATE 27", title: "Boarding called" },
    { Icon: Clock3, eyebrow: "COUNTDOWN", title: "11 minutes away" },
  ],
  wedding: [
    { Icon: Users, eyebrow: "BOTH FAMILIES", title: "Everyone knows you" },
    { Icon: Eye, eyebrow: "EYE CONTACT", title: "Bride's dad spotted you" },
  ],
  stadium: [
    { Icon: Trophy, eyebrow: "HALF-TIME", title: "Crowd rush" },
    { Icon: Timer, eyebrow: "KICK-OFF", title: "4 minutes left" },
  ],
  nightclub: [
    { Icon: Ghost, eyebrow: "UNFINISHED BUSINESS", title: "Your ex is here" },
    { Icon: MessageCircle, eyebrow: "OPENING LINE", title: "Wants to catch up" },
  ],
  "petrol-pump": [
    { Icon: Moon, eyebrow: "02:00 AM", title: "Highway pit stop" },
    { Icon: Lightbulb, eyebrow: "FACILITIES", title: "One light still works" },
  ],
  cafe: [
    { Icon: Coffee, eyebrow: "FIRST DATE", title: "You left the table" },
    { Icon: ScanFace, eyebrow: "RECOGNISED", title: "Their friend knows you" },
  ],
  concert: [
    { Icon: Music2, eyebrow: "ENCORE", title: "Your favourite song" },
    { Icon: Timer, eyebrow: "THE QUEUE", title: "Nobody is moving" },
  ],
  "final-boss": [
    { Icon: Dumbbell, eyebrow: "GYM TRAINER", title: "Leg day tomorrow" },
    { Icon: Users, eyebrow: "NEIGHBOUR", title: "Witness to everything" },
  ],
};

function ScenarioClues({ scenarioId }: { scenarioId: string }) {
  const clues = scenarioClues[scenarioId] ?? [
    { Icon: Droplets, eyebrow: "PUBLIC RESTROOM", title: "Choose your spot" },
    { Icon: Eye, eyebrow: "SOCIAL PRESSURE", title: "Everyone is watching" },
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3" aria-label="Scenario visual cues">
      {clues.map(({ Icon, eyebrow, title }) => (
        <div key={eyebrow} className="flex min-h-[76px] items-center gap-3 rounded-2xl border border-[#e5ded1] bg-[#fffdf8] px-3 py-3 shadow-[0_4px_14px_rgba(67,58,42,.045)] sm:gap-3.5 sm:px-4">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-[#edf0e8] text-[#5b7050] sm:h-12 sm:w-12">
            <Icon size={22} strokeWidth={1.8}/>
          </div>
          <div className="min-w-0">
            <div className="text-[8px] font-extrabold tracking-[.16em] text-[#8a897e]">{eyebrow}</div>
            <div className="mt-1 text-[12px] font-bold leading-tight text-[#383d34] sm:text-[13px]">{title}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

type BladderTimerHandle = { getElapsed: () => number };

const BladderMeter = memo(forwardRef<BladderTimerHandle, { active: boolean; burst?: boolean; onTimeout: (elapsed: number) => void }>(
  function BladderMeter({ active, burst = false, onTimeout }, ref) {
    const [elapsedMs, setElapsedMs] = useState(0);
    const startedAtRef = useRef<number | null>(null);
    const accumulatedRef = useRef(0);
    const expiredRef = useRef(false);
    const elapsedRef = useRef(0);
    const getCurrentElapsed = () => Math.min(DECISION_WINDOW_MS, accumulatedRef.current + (startedAtRef.current === null ? 0 : Math.max(0, window.performance.now() - startedAtRef.current)));
    useImperativeHandle(ref, () => ({ getElapsed: getCurrentElapsed }), []);
    useEffect(() => {
      if (!active) return;
      accumulatedRef.current = 0;
      startedAtRef.current = document.hidden ? null : window.performance.now();
      expiredRef.current = false;
      elapsedRef.current = 0;
      const onVisibilityChange = () => {
        if (document.hidden) {
          if (startedAtRef.current !== null) accumulatedRef.current = getCurrentElapsed();
          startedAtRef.current = null;
        } else if (startedAtRef.current === null) {
          startedAtRef.current = window.performance.now();
        }
      };
      const tick = () => {
        const elapsed = getCurrentElapsed();
        elapsedRef.current = elapsed;
        setElapsedMs(elapsed);
        if (elapsed >= DECISION_WINDOW_MS && !expiredRef.current) { expiredRef.current = true; onTimeout(DECISION_WINDOW_MS); }
      };
      document.addEventListener("visibilitychange", onVisibilityChange);
      const intervalId = window.setInterval(tick, 200);
      tick();
      return () => { document.removeEventListener("visibilitychange", onVisibilityChange); window.clearInterval(intervalId); };
    }, [active, onTimeout]);
    const pressure = Math.min(1, Math.max(0, elapsedMs / DECISION_WINDOW_MS));
    const fillY = 88 - pressure * 64;
    const fillColor = burst || pressure >= 0.86 ? "#b56b63" : pressure >= 0.62 ? "#c18e5a" : pressure >= 0.34 ? "#95a66e" : "#6d9290";
    const status = burst ? "BURST" : pressure >= 0.96 ? "CRITICAL" : pressure >= 0.82 ? "PANIC" : pressure >= 0.62 ? "URGENT" : pressure >= 0.34 ? "TENSE" : "CALM";
    return (
      <div className={`flex w-[148px] min-w-0 items-center gap-2 rounded-2xl border px-2.5 py-2 sm:w-[194px] sm:gap-3 sm:px-3 sm:py-2.5 ${burst || pressure >= 0.82 ? "border-[#d7b8b1] bg-[#f3e7e2]" : "border-[#d8d0c4] bg-[#fffdf8]"}`} role="progressbar" aria-label="Bladder pressure" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pressure * 100)} aria-valuetext={status}>
        <motion.svg viewBox="0 0 100 100" className="h-9 w-9 shrink-0 sm:h-11 sm:w-11" animate={burst ? { scale: [1, 1.28, 0.82, 1.08], rotate: [0, -14, 12, -8, 0] } : pressure >= 0.72 ? { scale: [1, 1.06, 1], rotate: [0, -2, 2, 0] } : { scale: 1, rotate: 0 }} transition={burst ? { duration: 0.65, repeat: 2, ease: "easeOut" } : pressure >= 0.72 ? { duration: pressure >= 0.9 ? 0.55 : 1.15, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}>
          <defs><clipPath id="bladder-fill-clip"><path d="M37 15 C28 6 13 15 14 35 C15 59 28 82 50 88 C72 82 85 59 86 35 C87 15 72 6 63 15 C56 23 44 23 37 15Z"/></clipPath></defs>
          <path d="M39 10 C39 17 40 22 44 25 M61 10 C61 17 60 22 56 25" fill="none" stroke="#9da9a5" strokeWidth="5" strokeLinecap="round"/>
          <path d="M37 15 C28 6 13 15 14 35 C15 59 28 82 50 88 C72 82 85 59 86 35 C87 15 72 6 63 15 C56 23 44 23 37 15Z" fill="#d5e0da" stroke="#a6b4ae" strokeWidth="4"/>
          <g clipPath="url(#bladder-fill-clip)">
            <motion.rect x="10" width="80" animate={{ y: fillY, height: 95 - fillY }} transition={{ duration: 0.18, ease: "linear" }} fill={fillColor}/>
            <motion.path d={`M12 ${fillY + 3} Q30 ${fillY - 2} 50 ${fillY + 3} T88 ${fillY + 3}`} fill="none" stroke="#f4ffe1" strokeWidth="2.2" opacity={pressure > 0.08 ? 0.85 : 0}/>
            {pressure > 0.58 && <g fill="#f6ffe8" opacity=".7"><circle cx="31" cy="60" r="2"/><circle cx="69" cy="48" r="1.7"/><circle cx="55" cy="71" r="1.5"/></g>}
          </g>
          {burst && <g stroke="#b56b63" strokeWidth="4" strokeLinecap="round" fill="none"><path d="M12 24L3 16M9 47L1 47M18 72L10 80M88 22L97 14M91 47L99 47M82 72L90 80"/><path d="M50 91v7M29 7l-3-5M71 7l3-5"/></g>}
          <path d="M37 15 C28 6 13 15 14 35 C15 59 28 82 50 88 C72 82 85 59 86 35 C87 15 72 6 63 15 C56 23 44 23 37 15Z" fill="none" stroke="#657d1d" strokeWidth="3"/>
        </motion.svg>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2"><span className="text-[7px] font-black tracking-[.1em] text-[#77796f] sm:text-[8px] sm:tracking-[.16em]">PRESSURE</span><span className="text-[9px] font-black tabular-nums sm:text-[10px]" style={{ color: fillColor }}>{Math.round(pressure * 100)}%</span></div>
          <div className="mt-1 text-[8px] font-black tracking-[.05em] sm:text-[10px] sm:tracking-[.08em]" style={{ color: fillColor }}>{status}</div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#e4dfd5] sm:mt-2"><motion.div className="h-full rounded-full" animate={{ width: `${pressure * 100}%`, backgroundColor: fillColor }} transition={{ duration: 0.18 }}/></div>
        </div>
      </div>
    );
  }
));
function Logo() {
  return <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#a4c53e] text-[#26320f]"><Droplets size={22} strokeWidth={2.6}/></div><div><div className="display text-xl font-bold leading-none">TOILET ROYALE</div><div className="mt-1 text-[9px] font-bold tracking-[.24em] text-[#77796f]">THE LAST PLACE YOU WANT SMALL TALK</div></div></div>;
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
  const [decisionLocked, setDecisionLocked] = useState(false);
  const [roundFeedback, setRoundFeedback] = useState<{ headline: string; caption: string; busted: boolean } | null>(null);
  const decisionLockedRef = useRef(false);
  const bladderRef = useRef<BladderTimerHandle>(null);
  const screenHeadingRef = useRef<HTMLHeadingElement>(null);
  const [history, setHistory] = useState<SavedResult[]>([]);
  const [copied, setCopied] = useState(false);
  const scenario = scenarios[index];
  const stats = useMemo(() => calculateStats(scenarios, answers), [answers]);
  const timing = useMemo(() => calculateTimingStats(answers), [answers]);
  const overall = calculateOverall(stats);
  const humanVerdict = useMemo(() => getHumanVerdict(scenarios, answers, stats, timing), [answers, stats, timing]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("toilet-royale-history");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setHistory(parsed.filter(isSavedResult).slice(0, 8));
      }
    } catch { /* Ignore unavailable or malformed local storage. */ }
  }, []);

  const roundCompletedRef = useRef(false);

  const finishGame = useCallback((finalAnswers: Answer[]) => {
    const finalStats = calculateStats(scenarios, finalAnswers);
    const score = calculateOverall(finalStats);
    const finalTiming = calculateTimingStats(finalAnswers);
    const result = { score, archetype: getHumanVerdict(scenarios, finalAnswers, finalStats, finalTiming).name, date: new Date().toISOString(), stats: finalStats, timing: finalTiming };
    setHistory((old) => {
      const next = [result, ...old].slice(0, 8);
      try { localStorage.setItem("toilet-royale-history", JSON.stringify(next)); } catch { /* Storage is optional. */ }
      return next;
    });
    setScreen("result");
  }, []);

  const recordRound = useCallback((choiceId: string | null, elapsed: number, didTimeout: boolean, waitedMs = 0) => {
    if (roundCompletedRef.current) return;
    roundCompletedRef.current = true;
    decisionLockedRef.current = false;
    setDecisionLocked(false);
    const answer: Answer = { scenarioId: scenario.id, choiceId, decisionTimeMs: elapsed, timedOut: didTimeout, waitedForOccupant: waitedMs > 0, waitedMs };
    const nextAnswers = [...answers.filter((item) => item.scenarioId !== scenario.id), answer];
    setAnswers(nextAnswers);
    setSelected(null);
    const selectedChoice = scenario.choices.find((choice) => choice.id === choiceId);
    setRoundFeedback({
      headline: didTimeout ? "DIGNITY: DEPARTED." : selectedChoice?.outcomeTitle ?? selectedChoice?.label ?? "DECISION MADE.",
      caption: didTimeout ? "Your bladder has filed a formal complaint." : selectedChoice?.outcome ?? (waitedMs > 0 ? "You waited. The room noticed. Nobody said a word." : "The room will remember this. Unfortunately."),
      busted: didTimeout,
    });
    window.setTimeout(() => {
      setRoundFeedback(null);
      if (index === scenarios.length - 1) {
        finishGame(nextAnswers);
      } else {
        setIndex(index + 1);
        setRoomSeed(Math.floor(Math.random() * 2_147_483_647));
      }
    }, didTimeout ? 1900 : 1350);
  }, [answers, finishGame, index, scenario.id]);

  useEffect(() => { roundCompletedRef.current = false; decisionLockedRef.current = false; setDecisionLocked(false); }, [index]);

  const handleTimeout = useCallback((elapsed: number) => {
    recordRound(null, elapsed, true);
  }, [recordRound]);

  useEffect(() => {
    if (screen === "home") return;
    const focusTimer = window.setTimeout(() => screenHeadingRef.current?.focus(), 450);
    return () => window.clearTimeout(focusTimer);
  }, [screen]);

  const startGame = useCallback(() => {
    setIndex(0); setRoomSeed(Math.floor(Math.random() * 2_147_483_647)); setAnswers([]); setSelected(null); setRoundFeedback(null); decisionLockedRef.current = false; setDecisionLocked(false); roundCompletedRef.current = false; setScreen("game");
  }, []);



  const shareResult = async () => {
    const text = `I scored ${overall}/100 in Toilet Royale and got "${humanVerdict.name}". ${humanVerdict.signature} Average decision: ${formatDecisionTime(timing.averageMs)}. Bladder bursts: ${timing.bustCount}. ${humanVerdict.roast} Play: ${window.location.origin}`;
    try {
      if (navigator.share) await navigator.share({ title: "My Toilet Royale verdict", text });
      else if (navigator.clipboard) { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 2200); }
    } catch { /* User cancelled the native share sheet. */ }
  };

  const handleLockDecision = useCallback((): number | null => {
    if (roundCompletedRef.current || decisionLockedRef.current) return null;
    const elapsed = bladderRef.current?.getElapsed() ?? 0;
    if (elapsed >= DECISION_WINDOW_MS) { handleTimeout(DECISION_WINDOW_MS); return null; }
    decisionLockedRef.current = true;
    setDecisionLocked(true);
    return elapsed;
  }, [handleTimeout]);

  const handleSpotSelect = useCallback((choiceId: string, decisionElapsed: number, waitedMs = 0) => {
    if (roundCompletedRef.current) return;
    recordRound(choiceId, decisionElapsed, false, waitedMs);
  }, [recordRound]);

  const restart = () => { setScreen("home"); setIndex(0); setAnswers([]); setSelected(null); setRoundFeedback(null); decisionLockedRef.current = false; setDecisionLocked(false); roundCompletedRef.current = false; };

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#f4f0e7] text-[#171914]">
      <div className="grain absolute inset-0 opacity-[.12]"/>
      <div className="relative mx-auto flex min-h-screen w-full max-w-[1240px] flex-col px-5 pb-8 pt-5 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between border-b border-[#d9d2c4] pb-5">
          <Logo/>
        </header>

        <AnimatePresence mode="wait">
          {screen === "home" && <motion.section key="home" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .35 }} className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
            <div className="max-w-[620px]">
              <h1 ref={screenHeadingRef} tabIndex={-1} className="display text-[clamp(4rem,10vw,8.5rem)] font-bold leading-[.82]">CHOOSE<br/><span className="text-[#789b16]">YOUR</span><br/>SPOT.</h1>
              <div className="mt-7 grid max-w-md grid-cols-3 gap-3">
                {[[ "10", "ROOMS" ], [ "40", "BAD OPTIONS" ], [ "1", "FINAL VERDICT" ]].map(([value, label]) => <div key={label} className="rounded-2xl border border-[#ded7c9] bg-white/75 px-3 py-3"><div className="display text-3xl font-bold text-[#789b16]">{value}</div><div className="mt-1 text-[8px] font-black tracking-[.12em] text-[#77796f]">{label}</div></div>)}
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button onClick={startGame} className="group inline-flex items-center gap-4 rounded-xl bg-[#a4c53e] px-6 py-4 text-sm font-extrabold text-[#202b12] shadow-[0_8px_20px_rgba(66,84,57,.18)] transition hover:-translate-y-1 hover:bg-[#b5dc55]">START THE ROYALE <ArrowRight size={17} className="transition group-hover:translate-x-1"/></button>
                <div className="inline-flex items-center gap-2 rounded-xl border border-[#ded7c9] bg-[#fff]/85 px-4 py-4 text-xs font-bold text-[#789b16]"><Droplets size={15}/> BLADDER MODE: ALWAYS ON</div>
              </div>
              
            </div>
            <div className="relative mx-auto w-full max-w-[570px]">
              <div className="absolute -right-3 top-4 z-10 rotate-6 rounded-lg bg-[#e4ebde] px-4 py-3 shadow-[0_10px_24px_rgba(59,77,50,.14)] text-[#465a40] border border-[#cfd9c8]"><div className="text-[9px] font-black tracking-[.2em]">DIGNITY LEFT THE BUILDING</div><div className="display text-2xl font-bold">YOU ARE NEXT.</div></div>
              <div className="panel-shadow overflow-hidden rounded-[28px] border border-[#d9d2c4] bg-[#e8e1d3] p-2">
                <SceneArt scene="office" className="h-auto w-full rounded-[22px]"/>
                <div className="flex items-center justify-between px-4 py-4"><div><div className="text-[9px] font-bold tracking-[.2em] text-[#77796f]">RESTROOM CONFESSIONAL</div><div className="display mt-1 text-2xl font-bold">THE ROOM IS FULL. SO IS YOUR REGRET.</div></div><div className="grid h-12 w-12 place-items-center rounded-full bg-[#dfe8d8] text-[#526b48]"><Gauge size={22}/></div></div>
              </div>
              <div className="absolute -bottom-6 -left-5 rounded-xl border border-[#c9c0b1] bg-[#fff] px-4 py-3 shadow-xl"><div className="text-[9px] font-bold tracking-[.16em] text-[#77796f]">YOUR FINAL VERDICT</div><div className="display text-lg font-bold">RESTROOM ROYALTY?</div></div>
            </div>
          </motion.section>}

          {screen === "game" && <motion.section key="game" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="mx-auto w-full max-w-[980px] flex-1 py-8">
            <div className="game-hud sticky top-0 z-40 -mx-5 mb-5 px-5 py-3 sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12"><div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:gap-4"><button onClick={restart} aria-label="Quit round" className="inline-flex items-center gap-1.5 rounded-xl px-2 py-2 text-[10px] font-extrabold tracking-[.08em] text-[#77796f] transition hover:bg-white/70 hover:text-[#465a40] sm:gap-2 sm:px-3 sm:text-xs"><ArrowLeft size={15}/> <span>QUIT</span></button><div className="min-w-0 text-center"><div className="text-[8px] font-black tracking-[.16em] text-[#8a897e] sm:text-[9px] sm:tracking-[.2em]">ROUND</div><div className="display text-xl font-bold leading-none text-[#465a40] sm:text-2xl">{String(index + 1).padStart(2, "0")}<span className="mx-1 text-sm font-medium text-[#b0a99d]">/</span><span className="text-sm font-semibold text-[#8a897e]">10</span></div></div><BladderMeter key={index} ref={bladderRef} active={screen === "game" && !decisionLocked && !roundFeedback} onTimeout={handleTimeout} burst={!!roundFeedback?.busted}/></div></div>
            <div className="mb-8 h-1.5 overflow-hidden rounded-full bg-[#e3ddcf]"><motion.div className="h-full rounded-full bg-[#a4c53e] shadow-none" animate={{ width: `${(index / scenarios.length) * 100}%` }} transition={{ duration: .45 }}/></div>
            <div className="mx-auto max-w-[900px]">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="mb-1 text-[9px] font-black tracking-[.2em] text-[#607451]">ROUND {String(index + 1).padStart(2, "0")} / {scenario.category}</div>
                  <h2 ref={screenHeadingRef} tabIndex={-1} className="display text-2xl font-bold leading-none sm:text-3xl">{scenario.title}</h2>
                </div>
                <span className="rounded-full border border-[#d9d2c4] bg-white/80 px-2.5 py-1 text-[9px] font-black tracking-[.14em] text-[#77796f]">{scenario.difficulty}</span>
              </div>
              <div className="mb-3"><ScenarioClues scenarioId={scenario.id}/></div>
              <InteractiveRestroom key={`${scenario.id}-${roomSeed}`} scenario={scenario} seed={roomSeed + index * 7919} roundIndex={index} selected={selected} onSelect={handleSpotSelect} onLockDecision={handleLockDecision}/>
              <AnimatePresence>
                {roundFeedback && <motion.div key="round-feedback" initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }} className={`mt-3 flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-sm ${roundFeedback.busted ? "border-[#d9aaa2] bg-[#f5e5e1]" : "border-[#dce5cb] bg-[#f4f7ec]"}`}>
                  <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg font-black ${roundFeedback.busted ? "bg-[#a96560] text-white" : "bg-[#dce9bd] text-[#526b24]"}`}>{roundFeedback.busted ? "!" : "✓"}</div>
                  <div className="min-w-0"><div className="display text-lg font-bold leading-tight">{roundFeedback.headline}</div><div className="line-clamp-2 text-xs text-[#66685e]">{roundFeedback.caption}</div></div>
                  <div className="ml-auto shrink-0 text-[8px] font-black tracking-[.12em] text-[#77796f]">NEXT...</div>
                </motion.div>}
              </AnimatePresence>
              <div className="mt-4 flex items-center justify-center gap-2 text-[10px] font-black tracking-[.14em] text-[#526b24]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#a4c53e]"/>
                {`PICK A SPOT. OCCUPIED? WAIT YOUR TURN.`}
              </div>
            </div>
          </motion.section>}

          {screen === "result" && <motion.section key="result" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mx-auto w-full max-w-[900px] flex-1 py-10">
            <div className="text-center"><div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[#dfe8d8] text-[#526b48]"><Trophy size={27}/></div><div className="text-[10px] font-black tracking-[.25em] text-[#77796f]">THE ROYALE RESULTS ARE IN</div><h1 ref={screenHeadingRef} tabIndex={-1} className="display mt-3 text-5xl font-bold sm:text-7xl">YOUR DIGNITY.<br/><span className="text-[#607451]">OUR VERDICT.</span></h1></div>
            <div className="panel-shadow mx-auto mt-9 max-w-[700px] overflow-hidden rounded-[26px] border border-[#d9d2c4] bg-[#fff]/90">
              <div className="bg-[#465a40] px-6 py-8 text-center text-[#fffdf7] sm:px-10"><div className="text-[9px] font-black tracking-[.25em] text-[#dce8d5]">YOUR RESTROOM PERSONA</div><div className="display mt-3 text-4xl font-bold sm:text-5xl">{humanVerdict.name}</div><div className="mt-7 flex items-end justify-center gap-2"><span className="display text-7xl font-bold text-[#fffdf7]">{overall}</span><span className="mb-2 text-sm font-bold text-white/50">/ 100</span></div><div className="mt-5 inline-flex rounded-full border border-white/15 px-4 py-2 text-xs italic text-white/75">&quot;{humanVerdict.roast}&quot;</div></div>
              <div className="border-t border-[#d9d2c4] bg-[#f8f5ed] px-6 py-6 sm:px-9"><div className="text-[9px] font-black tracking-[.22em] text-[#789b16]">THE HUMAN READ</div><p className="display mt-2 text-2xl font-bold leading-tight text-[#263320]">{humanVerdict.signature}</p><p className="mt-3 max-w-2xl text-sm leading-6 text-[#5f6258]">{humanVerdict.read}</p><div className="mt-5 flex flex-wrap gap-2">{humanVerdict.tells.map((tell) => <span key={tell} className="rounded-full border border-[#d9d2c4] bg-white px-3 py-1.5 text-[10px] font-bold text-[#526b48]">{tell}</span>)}</div></div><div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto] sm:p-9"><div><div className="mb-4 text-[10px] font-black tracking-[.2em] text-[#77796f]">YOUR STATS</div><div className="space-y-5"><Meter label="DIGNITY" value={stats.dignity} color="#607451"/><Meter label="BRO CODE" value={stats.broCode} color="#6d9290"/><Meter label="SURVIVAL" value={stats.survival} color="#ad8955"/><Meter label="CONFIDENCE" value={stats.confidence} color="#c08aff"/></div></div><div className="flex min-w-[120px] items-center justify-center rounded-2xl bg-[#f0ecdf] p-5 text-center"><div><div className="text-[9px] font-black tracking-[.18em] text-[#77796f]">SURVIVED</div><div className="display mt-1 text-3xl font-bold">10 / 10</div></div></div></div>
              <div className="grid gap-3 border-t border-[#d9d2c4] p-5 sm:grid-cols-4">
                <div className="rounded-xl bg-[#f0ecdf] p-3"><div className="text-[8px] font-black tracking-[.15em] text-[#77796f]">AVG. DECISION</div><div className="display mt-1 text-2xl font-bold text-[#607451]">{formatDecisionTime(timing.averageMs)}</div></div>
                <div className="rounded-xl bg-[#f0ecdf] p-3"><div className="text-[8px] font-black tracking-[.15em] text-[#77796f]">FASTEST</div><div className="display mt-1 text-2xl font-bold text-[#6d9290]">{formatDecisionTime(timing.fastestMs)}</div></div>
                <div className="rounded-xl bg-[#f0ecdf] p-3"><div className="text-[8px] font-black tracking-[.15em] text-[#77796f]">SLOWEST</div><div className="display mt-1 text-2xl font-bold text-[#ad8955]">{formatDecisionTime(timing.slowestMs)}</div></div>
                <div className="rounded-xl bg-[#f0ecdf] p-3"><div className="text-[8px] font-black tracking-[.15em] text-[#77796f]">BLADDER BURSTS</div><div className="display mt-1 text-2xl font-bold text-[#a96560]">{timing.bustCount}</div></div>
              </div><div className="flex flex-col gap-3 border-t border-[#d9d2c4] p-5 sm:flex-row"><button onClick={shareResult} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#a4c53e] px-5 py-4 text-sm font-extrabold text-[#202b12] hover:bg-[#465d3c]"><Share2 size={16}/>{copied ? "COPIED TO CLIPBOARD" : "SHARE MY VERDICT"}</button><button onClick={restart} className="flex items-center justify-center gap-2 rounded-xl border border-[#ded7c9] px-5 py-4 text-sm font-bold hover:bg-[#f4f0e7] text-[#171914]"><RotateCcw size={16}/> PLAY AGAIN</button></div>
            </div>
            {history.length > 0 && <div className="mx-auto mt-8 max-w-[700px]"><div className="mb-3 flex items-center gap-2 text-[10px] font-black tracking-[.2em] text-[#77796f]"><History size={14}/> RECENT VERDICTS</div><div className="space-y-2">{history.slice(0, 3).map((item, i) => <div key={item.date + i} className="flex items-center justify-between rounded-xl border border-[#ded7c9] bg-[#fff]/80 px-4 py-3 text-xs"><span className="font-bold">{item.archetype}</span><span className="tabular-nums text-[#77796f]">{item.score}/100 · {new Date(item.date).toLocaleDateString()}</span></div>)}</div></div>}
          </motion.section>}
        </AnimatePresence>
        <footer className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[#d9d2c4] pt-5 text-[9px] font-bold tracking-[.18em] text-[#89897f]"><span>TOILET ROYALE © 2026</span><span>MADE FOR MEN WITH IMPOSSIBLE DECISIONS.</span><span>NO LOGIN. NO DATABASE. JUST BAD DECISIONS.</span></footer>
      </div>
    </main>
  );
}
