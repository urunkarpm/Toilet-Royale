import type { Choice, Scenario, StatKey } from "@/data/scenarios";

export type Stats = Record<StatKey, number>;
export const DECISION_WINDOW_MS = 24_000;

export type Answer = {
  scenarioId: string;
  choiceId: string | null;
  decisionTimeMs?: number;
  timedOut?: boolean;
};

export type TimingStats = {
  averageMs: number;
  fastestMs: number;
  slowestMs: number;
  bustCount: number;
};
export type Archetype = { name: string; subtitle: string; description: string; roast: string; min: number; max: number };

export const statLabels: Record<StatKey, string> = {
  dignity: "Dignity",
  broCode: "Bro Code",
  survival: "Survival",
  confidence: "Confidence"
};

export const emptyStats: Stats = { dignity: 50, broCode: 50, survival: 50, confidence: 50 };

export const archetypes: Archetype[] = [
  { name: "The Restroom Royalty", subtitle: "A sovereign of the porcelain kingdom.", description: "You understand the unspoken rules. You move with purpose, preserve your dignity and leave the room better than you found it.", roast: "Your crown is imaginary. The smell is not.", min: 90, max: 100 },
  { name: "The Silent Ninja", subtitle: "In, out, no witnesses.", description: "You value efficiency and privacy. You have perfected the art of being present without becoming part of the story.", roast: "Nobody noticed you leave. Including the people waiting for you.", min: 80, max: 89 },
  { name: "The Diplomatic Gentleman", subtitle: "Tact is your greatest accessory.", description: "You navigate awkward encounters with grace. You could negotiate a peace treaty beside a hand dryer.", roast: "You apologise to doors after walking into them.", min: 70, max: 79 },
  { name: "The Tactical Escapist", subtitle: "Every exit is an opportunity.", description: "You see the situation, calculate the risk and disappear before anyone can ask a follow-up question.", roast: "Your life is mostly exit signs and plausible deniability.", min: 60, max: 69 },
  { name: "The Urinal Philosopher", subtitle: "You think. Perhaps too much.", description: "You examine every angle, every social convention and every possible outcome. Sometimes the simplest choice takes a committee.", roast: "You turned a twelve-second task into a peer-reviewed crisis.", min: 50, max: 59 },
  { name: "The Overthinker", subtitle: "Four options. Seventeen scenarios in your head.", description: "You can turn a routine pit stop into a complex ethical dilemma. Your brain has 38 tabs open and one is playing music.", roast: "The hand dryer finished its shift before you made a choice.", min: 40, max: 49 },
  { name: "The Fearless Warrior", subtitle: "Boundaries are merely suggestions.", description: "You act decisively, sometimes recklessly. You don't wait for the room to make sense. You make the room deal with you.", roast: "You have confused confidence with an unexplained incident.", min: 30, max: 39 },
  { name: "The Chaos Consultant", subtitle: "Nobody knows what you just did.", description: "Your choices defy conventional wisdom. You have not mastered the rules. You may have invented several new problems.", roast: "Facilities has opened a case. Nobody wants to own it.", min: 0, max: 29 }
];

export function findChoice(scenario: Scenario, choiceId: string | null | undefined): Choice | undefined {
  if (!choiceId) return undefined;
  return scenario.choices.find((choice) => choice.id === choiceId);
}

function getTempoAdjustment(answer: Answer, choice: Choice | undefined): Stats {
  const adjustment: Stats = { dignity: 0, broCode: 0, survival: 0, confidence: 0 };

  if (answer.timedOut) {
    // A burst costs more than a slow choice: the player ignored the whole decision window.
    adjustment.dignity = -2;
    adjustment.broCode = -1;
    adjustment.survival = -4;
    adjustment.confidence = -3;
    return adjustment;
  }

  if (answer.decisionTimeMs == null) return adjustment;

  const elapsed = Math.max(0, Math.min(DECISION_WINDOW_MS, answer.decisionTimeMs));
  const tacticalQuality = choice ? choice.scores.dignity + choice.scores.survival : 0;

  if (elapsed <= 4_000) {
    // Fast thinking is rewarded only when the actual choice is sensible.
    if (tacticalQuality >= 5) {
      adjustment.survival = 1;
      adjustment.confidence = 1;
    } else if (tacticalQuality <= 0) {
      adjustment.dignity = -1;
      adjustment.confidence = -1;
    }
  } else if (elapsed <= 9_000) {
    if (tacticalQuality >= 4) adjustment.confidence = 1;
    else if (tacticalQuality <= 0) adjustment.confidence = -1;
  } else if (elapsed <= 16_000) {
    // This is the sweet spot: enough thought, no panic.
  } else if (elapsed <= 21_000) {
    adjustment.confidence = -1;
    adjustment.survival = -1;
  } else {
    // A good choice can still be made at the last second, but the panic is real.
    const panicPenalty = tacticalQuality >= 6 ? 1 : 2;
    adjustment.confidence = -panicPenalty;
    adjustment.survival = -panicPenalty;
  }

  return adjustment;
}

export function calculateStats(scenarios: Scenario[], answers: Answer[]): Stats {
  const totals: Record<StatKey, number> = { dignity: 0, broCode: 0, survival: 0, confidence: 0 };
  answers.forEach((answer) => {
    const scenario = scenarios.find((item) => item.id === answer.scenarioId);
    const choice = scenario && findChoice(scenario, answer.choiceId);
    const tempo = getTempoAdjustment(answer, choice);

    (Object.keys(totals) as StatKey[]).forEach((key) => {
      // A timeout is an unconfirmed attempt, so it receives no fixture points.
      if (choice && !answer.timedOut) totals[key] += choice.scores[key];
      totals[key] += tempo[key];
    });
  });
  const keys = Object.keys(totals) as StatKey[];
  return Object.fromEntries(keys.map((key) => [key, Math.max(0, Math.min(100, Math.round(50 + (totals[key] / 50) * 50)))])) as Stats;
}

export function calculateTimingStats(answers: Answer[]): TimingStats {
  const times = answers
    .map((answer) => answer.decisionTimeMs)
    .filter((time): time is number => typeof time === "number" && Number.isFinite(time));
  if (times.length === 0) return { averageMs: 0, fastestMs: 0, slowestMs: 0, bustCount: 0 };

  return {
    averageMs: Math.round(times.reduce((sum, time) => sum + time, 0) / times.length),
    fastestMs: Math.min(...times),
    slowestMs: Math.max(...times),
    bustCount: answers.filter((answer) => answer.timedOut).length
  };
}

export function calculateOverall(stats: Stats): number {
  return Math.round((stats.dignity * 0.3) + (stats.broCode * 0.25) + (stats.survival * 0.25) + (stats.confidence * 0.2));
}

export function getArchetype(score: number): Archetype {
  return archetypes.find((item) => score >= item.min && score <= item.max) ?? archetypes[0];
}

export function getAnswer(scenario: Scenario, answer?: Answer) {
  if (!answer) return undefined;
  return findChoice(scenario, answer.choiceId);
}
