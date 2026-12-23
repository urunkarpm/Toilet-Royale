import type { Choice, Scenario, StatKey } from "@/data/scenarios";

export type Stats = Record<StatKey, number>;
export type Answer = { scenarioId: string; choiceId: string };
export type Archetype = { name: string; subtitle: string; description: string; roast: string; min: number; max: number };

export const statLabels: Record<StatKey, string> = {
  dignity: "Dignity",
  broCode: "Bro Code",
  survival: "Survival",
  confidence: "Confidence"
};

export const emptyStats: Stats = { dignity: 50, broCode: 50, survival: 50, confidence: 50 };

export const archetypes: Archetype[] = [
  { name: "The Restroom Royalty", subtitle: "A sovereign of the porcelain kingdom.", description: "You understand the unspoken rules. You move with purpose, preserve your dignity and leave the room better than you found it.", roast: "Your crown is imaginary. Your standards are not.", min: 86, max: 100 },
  { name: "The Silent Ninja", subtitle: "In, out, no witnesses.", description: "You value efficiency and privacy. You have perfected the art of being present without becoming part of the story.", roast: "Your friends have started checking if you're still in the building.", min: 72, max: 85 },
  { name: "The Diplomatic Gentleman", subtitle: "Tact is your greatest accessory.", description: "You navigate awkward encounters with grace. You could negotiate a peace treaty beside a hand dryer.", roast: "You say 'no worries' when there are, in fact, several worries.", min: 60, max: 71 },
  { name: "The Tactical Escapist", subtitle: "Every exit is an opportunity.", description: "You see the situation, calculate the risk and disappear before anyone can ask a follow-up question.", roast: "Your fight-or-flight response has a very strong preference.", min: 48, max: 59 },
  { name: "The Urinal Philosopher", subtitle: "You think. Perhaps too much.", description: "You examine every angle, every social convention and every possible outcome. Sometimes the simplest choice takes a committee.", roast: "You have spent longer choosing a spot than some people spend in therapy.", min: 36, max: 47 },
  { name: "The Overthinker", subtitle: "Four options. Seventeen scenarios in your head.", description: "You can turn a routine pit stop into a complex ethical dilemma. Your brain has 38 tabs open and one is playing music.", roast: "The restroom has a faster decision-making process than you.", min: 24, max: 35 },
  { name: "The Fearless Warrior", subtitle: "Boundaries are merely suggestions.", description: "You act decisively, sometimes recklessly. You don't wait for the room to make sense. You make the room deal with you.", roast: "Confidence is not the same thing as good judgement. Just saying.", min: 0, max: 23 },
  { name: "The Chaos Consultant", subtitle: "Nobody knows what you just did.", description: "Your choices defy conventional wisdom. You have not mastered the rules. You may have invented several new problems.", roast: "The incident report has been forwarded to management.", min: -100, max: -1 }
];

export function findChoice(scenario: Scenario, choiceId: string): Choice | undefined {
  return scenario.choices.find((choice) => choice.id === choiceId);
}

export function calculateStats(scenarios: Scenario[], answers: Answer[]): Stats {
  const totals: Record<StatKey, number> = { dignity: 0, broCode: 0, survival: 0, confidence: 0 };
  answers.forEach((answer) => {
    const scenario = scenarios.find((item) => item.id === answer.scenarioId);
    const choice = scenario && findChoice(scenario, answer.choiceId);
    if (!choice) return;
    (Object.keys(totals) as StatKey[]).forEach((key) => { totals[key] += choice.scores[key]; });
  });
  const keys = Object.keys(totals) as StatKey[];
  return Object.fromEntries(keys.map((key) => [key, Math.max(0, Math.min(100, Math.round(50 + (totals[key] / 50) * 50)))])) as Stats;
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
