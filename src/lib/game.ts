import type { Choice, Scenario, StatKey } from "@/data/scenarios";

export type Stats = Record<StatKey, number>;
export const DECISION_WINDOW_MS = 24_000;

export type Answer = {
  scenarioId: string;
  choiceId: string | null;
  decisionTimeMs?: number;
  timedOut?: boolean;
  waitedForOccupant?: boolean;
  waitedMs?: number;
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

// Decision time is captured at the click; waiting for an occupied fixture is measured separately.
export function getEffectiveDecisionTime(answer: Answer): number {
  const elapsed = answer.decisionTimeMs ?? 0;
  return Math.max(0, Math.min(DECISION_WINDOW_MS, Number.isFinite(elapsed) ? elapsed : 0));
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

  const elapsed = getEffectiveDecisionTime(answer);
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

  if (answer.waitedForOccupant) {
    // Respecting an occupied fixture is social awareness, not indecision.
    adjustment.broCode += 1;
    if ((answer.waitedMs ?? 0) <= 8_000) adjustment.dignity += 1;
    else adjustment.confidence -= 1;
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
    .map((answer) => answer.decisionTimeMs == null ? undefined : getEffectiveDecisionTime(answer))
    .filter((time): time is number => typeof time === "number");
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


export type HumanVerdict = {
  name: string;
  read: string;
  roast: string;
  tells: string[];
  signature: string;
};

export function getHumanVerdict(scenarios: Scenario[], answers: Answer[], stats: Stats, timing: TimingStats): HumanVerdict {
  const completed = answers.flatMap((answer) => {
    const scenario = scenarios.find((item) => item.id === answer.scenarioId);
    const choice = scenario && !answer.timedOut ? findChoice(scenario, answer.choiceId) : undefined;
    return choice ? [{ answer, choice }] : [];
  });
  const count = Math.max(1, completed.length);
  const average = (key: StatKey) => completed.reduce((sum, item) => sum + item.choice.scores[key], 0) / count;
  const dignity = average("dignity");
  const broCode = average("broCode");
  const survival = average("survival");
  const confidence = average("confidence");
  const fast = completed.filter(({ answer }) => getEffectiveDecisionTime(answer) <= 4_000).length;
  const slow = completed.filter(({ answer }) => getEffectiveDecisionTime(answer) >= 16_000).length;
  const tactical = completed.filter(({ choice }) => choice.scores.dignity + choice.scores.survival >= 6).length;
  const sociallyAware = completed.filter(({ choice }) => choice.scores.broCode >= 4 || choice.scores.dignity >= 4).length;
  const questionable = completed.filter(({ choice }) => choice.scores.dignity + choice.scores.survival <= 1 && choice.scores.confidence >= 2).length;
  const escapeArtist = completed.filter(({ choice }) => choice.scores.survival >= 4 && choice.scores.confidence <= 1).length;
  const timedOut = answers.filter((answer) => answer.timedOut).length;
  const answered = completed.length;
  const variance = Math.max(dignity, broCode, survival, confidence) - Math.min(dignity, broCode, survival, confidence);

  let name = "The Unreadable One";
  let read = "You kept everyone guessing, including the scoring system. Your decisions suggest a person who refuses to be reduced to a simple bathroom stereotype.";
  let roast = "Even your own reflection needs a second opinion.";
  let signature = "An unpredictable mix of instinct, caution and questionable timing.";

  if (timedOut >= 2) {
    name = "The Bladder's Intern";
    read = "You let the pressure make the decisions. You weren't choosing a spot so much as negotiating with your own operating system.";
    roast = "Your bladder has requested a performance review. You are not invited.";
    signature = "Pressure builds. Decisions don't.";
  } else if (slow >= Math.max(3, Math.ceil(answered * 0.45))) {
    name = "The Committee of One";
    read = "You consider every angle, every consequence and at least one outcome that hasn't happened in this universe. Thoughtful? Absolutely. Efficient? The queue has questions.";
    roast = "You could turn choosing a urinal into a six-month procurement process.";
    signature = "Thinks deeply. Moves eventually.";
  } else if (questionable >= 3 && confidence >= 2.5) {
    name = "The Main Character";
    read = "You don't always read the room. Sometimes you assume the room is waiting for your entrance. Your confidence is real; the evidence is still under review.";
    roast = "You didn't break the social rules. You made them watch.";
    signature = "Maximum conviction. Optional situational awareness.";
  } else if (sociallyAware >= Math.ceil(answered * 0.65) && broCode >= 3 && dignity >= 2) {
    name = "The Accidental Diplomat";
    read = "You notice the people around you and make space without turning it into a grand performance. You're socially switched on, even when the situation is deeply unserious.";
    roast = "You probably say 'you go ahead' to an automatic door.";
    signature = "Reads the room before entering the room.";
  } else if (escapeArtist >= Math.max(3, Math.ceil(answered * 0.35))) {
    name = "The Exit Strategist";
    read = "You specialise in survival through elegant disappearance. You don't need to win the situation if you can leave it before it becomes a story.";
    roast = "Your emergency contact is probably an exit sign.";
    signature = "If awkwardness appears, you have already left.";
  } else if (tactical >= Math.ceil(answered * 0.65) && survival >= 2.8 && fast >= 2) {
    name = "The Quiet Operator";
    read = "You make practical calls without needing an audience. You know when to act, when to wait and when the best move is simply not making things worse.";
    roast = "You are so low-drama that even your chaos has a calendar invite.";
    signature = "Calm under pressure. Suspiciously competent.";
  } else if (variance >= 2.5) {
    name = "The Beautiful Contradiction";
    read = "Your stats are pulling in different directions. You can be considerate in one room and an absolute menace in the next. Context changes you. Apparently, so does the plumbing.";
    roast = "Your personality has more plot twists than this restroom has plumbing issues.";
    signature = "A different operating system every round.";
  } else if (confidence >= 3 && survival < 2) {
    name = "The Confidence Liability";
    read = "You commit hard, even when the plan is held together by optimism and a loose screw. You don't lack courage. You may lack a risk assessment.";
    roast = "You bring CEO confidence to intern-level decisions.";
    signature = "Decisive first. Consequences later.";
  } else if (stats.dignity >= 68 && stats.broCode >= 65) {
    name = "The Porcelain Gentleman";
    read = "You consistently protect your dignity and respect the unspoken social contract. A rare combination in a room with questionable acoustics.";
    roast = "You hold the door for people who are still three buildings away.";
    signature = "Good manners in deeply bad circumstances.";
  }

  const tells = [
    timing.averageMs > 0 && timing.averageMs <= 4_000 ? "Trusts first instincts" : timing.averageMs >= 16_000 ? "Thinks before committing" : "Adapts to the pressure",
    sociallyAware >= Math.ceil(answered * 0.6) ? "Notices other people" : questionable >= 2 ? "Occasionally ignores the room" : "Keeps social distance",
    escapeArtist >= 2 ? "Has a reliable exit plan" : tactical >= Math.ceil(answered * 0.5) ? "Usually chooses the practical route" : "Enjoys an unnecessary plot twist",
  ];

  return { name, read, roast, tells, signature };
}

export function getAnswer(scenario: Scenario, answer?: Answer) {
  if (!answer) return undefined;
  return findChoice(scenario, answer.choiceId);
}
