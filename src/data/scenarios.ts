export type StatKey = "dignity" | "broCode" | "survival" | "confidence";

export type Choice = {
  id: string;
  label: string;
  detail: string;
  outcomeTitle: string;
  outcome: string;
  scores: Record<StatKey, number>;
};

export type Scenario = {
  id: string;
  category: string;
  difficulty: "MILD" | "SPICY" | "UNHINGED";
  title: string;
  setup: string;
  twist: string;
  scene: "office" | "mall" | "airport" | "wedding" | "stadium" | "club" | "petrol" | "cafe" | "concert" | "final";
  choices: Choice[];
};

export const scenarios: Scenario[] = [
  {
    id: "office-politics", category: "OFFICE POLITICS", difficulty: "SPICY", title: "The Management Meeting",
    setup: "The office restroom is busy. Your manager and a couple of colleagues are already in the lineup, leaving you to find a socially survivable gap. The only thing worse than a performance review is one with witnesses.",
    twist: "Your manager glances over: 'Got a minute?' Three words that have ended more careers than budget cuts.",
    scene: "office",
    choices: [
      { id: "middle", label: "MIDDLE", detail: "A bold move. A career-limiting move, perhaps.", outcomeTitle: "The quarterly review got personal.", outcome: "Your manager started discussing KPIs. You were trapped in a quarterly review with nowhere to put your hands. HR will call it a 'candid moment'.", scores: { dignity: -2, broCode: -3, survival: 1, confidence: 3 } },
      { id: "stall", label: "CUBICLE", detail: "Privacy is a workplace benefit. Technically.", outcomeTitle: "A strategic bathroom break.", outcome: "You bought yourself privacy and 90 seconds to prepare a response to 'where do you see yourself in five years?' The answer is apparently not here.", scores: { dignity: 4, broCode: 2, survival: 4, confidence: 0 } },
      { id: "wait", label: "WAIT OUT", detail: "Let the hierarchy clear the room first.", outcomeTitle: "You have become a lobbyist.", outcome: "You stood outside pretending to read a fire-safety notice. You now know the evacuation procedure by heart.", scores: { dignity: 2, broCode: 4, survival: 0, confidence: -2 } },
      { id: "retreat", label: "BAIL OUT", detail: "The tactical retreat. A classic.", outcomeTitle: "The cleanest exit in corporate history.", outcome: "You spun around with the urgency of a man who remembered an unsent email. Your manager will never know. You will never know peace.", scores: { dignity: 1, broCode: 1, survival: 5, confidence: -1 } }
    ]
  },
  {
    id: "mall-urinal", category: "PUBLIC PRESSURE", difficulty: "MILD", title: "The Shopping Mall Standoff",
    setup: "Saturday afternoon. The mall restroom is packed. Two men are standing at angles that would get a geometry teacher fired. The lineup has no obviously good opening, and none of the available spots feel particularly safe.",
    twist: "A child has started narrating the room like a wildlife documentary. You are apparently the prey.",
    scene: "mall",
    choices: [
      { id: "gap", label: "CLAIM IT", detail: "You respect the system. The system is not respecting you.", outcomeTitle: "Personal space has left the chat.", outcome: "The child asked why everyone was standing like that. Their parent said, 'Because society has rules.' Society is now crying.", scores: { dignity: 0, broCode: 2, survival: 3, confidence: 4 } },
      { id: "stall", label: "CUBICLE", detail: "The premium privacy package.", outcomeTitle: "You upgraded your experience.", outcome: "A cubicle was available. You entered like a customer who had read the terms and conditions. Excellent choice. No notes.", scores: { dignity: 4, broCode: 3, survival: 3, confidence: 1 } },
      { id: "wash", label: "FAKE WASH", detail: "You have decided this is a hand-washing visit.", outcomeTitle: "A masterclass in plausible deniability.", outcome: "Your hands were already clean. They are now immaculate. You have achieved nothing and somehow won.", scores: { dignity: 3, broCode: 1, survival: 4, confidence: 0 } },
      { id: "wait", label: "WAIT", detail: "Patience is a virtue. So is bladder management.", outcomeTitle: "The queue has accepted you.", outcome: "You waited. Three people entered. Two left. You are now emotionally invested in the room's occupancy rate.", scores: { dignity: 1, broCode: 4, survival: 1, confidence: -1 } }
    ]
  },
  {
    id: "airport", category: "TRAVEL CHAOS", difficulty: "SPICY", title: "Gate 27: Final Boarding",
    setup: "Every airport cubicle is occupied. At least one urinal is open beside a man in noise-cancelling headphones and a neck pillow. He looks like he has already left this plane emotionally.",
    twist: "Your boarding group is called. Gate 27 is an 11-minute walk. Your bladder has submitted a formal objection.",
    scene: "airport",
    choices: [
      { id: "go", label: "GO NOW", detail: "Efficiency is the name of the game.", outcomeTitle: "A pit stop worthy of Formula 1.", outcome: "You completed the mission with time to spare. The man beside you never noticed. The plane has no idea how close it came to leaving without you.", scores: { dignity: 1, broCode: 2, survival: 5, confidence: 4 } },
      { id: "wait", label: "WAIT", detail: "You paid for a flight, not a compromise.", outcomeTitle: "Your gate is now a memory.", outcome: "The cubicle finally opened. So did the boarding door. Your bladder got closure before you did.", scores: { dignity: 4, broCode: 3, survival: -3, confidence: 0 } },
      { id: "leave", label: "RELOCATE", detail: "There are other bathrooms in this airport. Probably.", outcomeTitle: "An ambitious side quest.", outcome: "You found another restroom, three terminals away. Your step counter is thrilled. Your airline is not.", scores: { dignity: 2, broCode: 1, survival: 0, confidence: 2 } },
      { id: "focus", label: "TUNNEL VISION", detail: "You are a professional. Allegedly.", outcomeTitle: "Tunnel vision unlocked.", outcome: "You moved with the precision of a military operation. You made your flight. You also forgot which pocket your passport is in.", scores: { dignity: 0, broCode: 1, survival: 5, confidence: 5 } }
    ]
  },
  {
    id: "wedding", category: "SPECIAL OCCASIONS", difficulty: "UNHINGED", title: "The Wedding Guest List",
    setup: "You're at a wedding. The restroom is full of both families: the bride's father, your old principal, and a relative whose name has been missing from your memory since 2009. Everyone remembers your childhood haircut.",
    twist: "The bride's father makes direct eye contact and says, 'Arre beta, how are you?' There is no exit from this conversation without an RSVP.",
    scene: "wedding",
    choices: [
      { id: "greet", label: "PLAY NICE", detail: "Folded hands. Full smile. Zero context.", outcomeTitle: "Campaign mode activated.", outcome: "You greeted six people, remembered two names and promised to visit someone in Pune. This is how family obligations reproduce.", scores: { dignity: 2, broCode: 4, survival: 1, confidence: 5 } },
      { id: "stall", label: "HIDE", detail: "The only private room at this wedding.", outcomeTitle: "A brief sabbatical.", outcome: "You took refuge. Outside, someone started looking for you to coordinate the group photo. You have never been more committed to a locked door.", scores: { dignity: 4, broCode: 2, survival: 3, confidence: -1 } },
      { id: "wave", label: "NOD", detail: "The universal language of 'we'll talk later'.", outcomeTitle: "Diplomacy without a treaty.", outcome: "A nod was exchanged. No one asked follow-up questions. Your social battery survives another hour.", scores: { dignity: 4, broCode: 4, survival: 4, confidence: 2 } },
      { id: "pretend", label: "FAKE CALL", detail: "There is no signal. There is no call.", outcomeTitle: "Oscar-worthy performance.", outcome: "You held a silent phone to your ear and nodded at absolutely nothing. A cousin asked who was calling. The lie now needs a sequel.", scores: { dignity: -1, broCode: 0, survival: 3, confidence: 1 } }
    ]
  },
  {
    id: "stadium", category: "CROWD CONTROL", difficulty: "SPICY", title: "Half-Time Stampede",
    setup: "It's half-time. Every man in the stadium had the same idea. The restroom queue now has its own political system and at least one unofficial spokesperson.",
    twist: "The second half starts in four minutes. Your friend has your seat and snacks. The snacks may already have defected.",
    scene: "stadium",
    choices: [
      { id: "queue", label: "QUEUE", detail: "A civilised society depends on this.", outcomeTitle: "You believe in institutions.", outcome: "The queue moved at the speed of municipal paperwork. You returned for the final whistle. Even the snacks had moved on.", scores: { dignity: 4, broCode: 5, survival: 0, confidence: 1 } },
      { id: "urinal", label: "SHORT LINE", detail: "Tactical queue selection.", outcomeTitle: "The scout has done his work.", outcome: "You identified the optimal lane. A rare victory for logistics. You made it back before the referee could disappoint you.", scores: { dignity: 2, broCode: 3, survival: 4, confidence: 4 } },
      { id: "return", label: "BACK TO SEAT", detail: "Priorities. Questionable, but priorities.", outcomeTitle: "A sporting sacrifice.", outcome: "You returned to your seat. Your friend has eaten your snacks and is now explaining a decision neither of you understands.", scores: { dignity: 1, broCode: 1, survival: 2, confidence: 3 } },
      { id: "other", label: "OTHER", detail: "A scenic route to personal peace.", outcomeTitle: "You have left the stadium ecosystem.", outcome: "You found a peaceful restroom outside the main concourse. You also missed the only goal of the match.", scores: { dignity: 5, broCode: 2, survival: -1, confidence: 0 } }
    ]
  },
  {
    id: "nightclub", category: "SOCIAL DISASTERS", difficulty: "UNHINGED", title: "The Nightclub Reunion",
    setup: "The club restroom is loud, crowded and suspiciously philosophical. At the sink is someone you ghosted three months ago, looking remarkably alive for a person you left on read.",
    twist: "They smile and say, 'We should catch up sometime.' The hand dryer roars like a courtroom objection.",
    scene: "club",
    choices: [
      { id: "honest", label: "TALK", detail: "Radical honesty. In a nightclub restroom.", outcomeTitle: "Emotional maturity detected.", outcome: "You had a surprisingly decent conversation. You both agreed to catch up. Neither of you will follow through, but the moment was nice.", scores: { dignity: 5, broCode: 4, survival: 2, confidence: 4 } },
      { id: "exit", label: "EXIT", detail: "A classic non-committal manoeuvre.", outcomeTitle: "The diplomatic vanishing act.", outcome: "You disappeared into the crowd. The hand dryer provided a dramatic soundtrack. A clean escape, if not a brave one.", scores: { dignity: 3, broCode: 2, survival: 5, confidence: 1 } },
      { id: "promise", label: "FAKE PLANS", detail: "The social equivalent of a rain cheque.", outcomeTitle: "A promise for the archives.", outcome: "You have scheduled coffee with someone who once couldn't reply to 'hey'. Somewhere, a calendar notification is already drafting its own disappearance.", scores: { dignity: 1, broCode: 1, survival: 4, confidence: 3 } },
      { id: "hide", label: "DENY", detail: "A bold strategy with a low success rate.", outcomeTitle: "Your acting career is over.", outcome: "You stared at the soap dispenser like it contained state secrets. They waved. You waved back. The plot has thickened.", scores: { dignity: -2, broCode: 0, survival: 1, confidence: -2 } }
    ]
  },
  {
    id: "petrol-pump", category: "ROAD TRIP LOGIC", difficulty: "UNHINGED", title: "The Highway Pit Stop",
    setup: "It's a highway petrol pump at 2 AM. One fluorescent tube is fighting for its life, the puddle has its own postcode, and the door closes only when it feels emotionally ready.",
    twist: "Your travel group is waiting outside. Someone has said, 'Bro, hurry up.' The door lock has quietly submitted its resignation.",
    scene: "petrol",
    choices: [
      { id: "inspect", label: "INSPECT", detail: "You are not a rookie. You have standards.", outcomeTitle: "Risk assessment: completed.", outcome: "You checked the lock, the floor and your life choices. A cautious win. The light flickered exactly once for dramatic effect.", scores: { dignity: 4, broCode: 3, survival: 4, confidence: 2 } },
      { id: "outside", label: "DRIVE ON", detail: "This establishment has failed the vibe check.", outcomeTitle: "Standards have been maintained.", outcome: "You found a cleaner stop 12 minutes away. Your group complained, then admitted it was worth it.", scores: { dignity: 5, broCode: 2, survival: 2, confidence: 3 } },
      { id: "quick", label: "SPEEDRUN", detail: "Speedrun the entire experience.", outcomeTitle: "Any-percent bathroom run.", outcome: "You were out before the motion sensor could commit. Your shoes have been added to the witness list. You decline to comment.", scores: { dignity: 0, broCode: 2, survival: 5, confidence: 4 } },
      { id: "skip", label: "DENIAL", detail: "Denial is a powerful travel companion.", outcomeTitle: "The longest 40 kilometres.", outcome: "You announced that you were good. You were not good. The next stop became a team objective.", scores: { dignity: 1, broCode: 1, survival: -2, confidence: 0 } }
    ]
  },
  {
    id: "cafe", category: "CASUAL ENCOUNTERS", difficulty: "MILD", title: "The First Date Detour",
    setup: "You're on a first date at a tiny café. The only cubicle is occupied, and the mirror makes you look like a man awaiting the results of a very small trial.",
    twist: "Your date's friend walks in, recognises you and says, 'Oh, you're the one.' A sentence that has never preceded good news.",
    scene: "cafe",
    choices: [
      { id: "friendly", label: "SAY HI", detail: "Nothing to hide. Except your nervousness.", outcomeTitle: "Social skills: operational.", outcome: "You made small talk. It was fine. You have no idea what 'the one' means, and you are choosing peace.", scores: { dignity: 4, broCode: 3, survival: 4, confidence: 4 } },
      { id: "mirror", label: "MIRROR", detail: "You are suddenly very interested in your hair.", outcomeTitle: "The mirror has become your alibi.", outcome: "You adjusted your collar for 40 seconds. Your reflection looks concerned. You look busy. Nobody wins.", scores: { dignity: 1, broCode: 1, survival: 2, confidence: -2 } },
      { id: "chat", label: "ASK WHY", detail: "You have chosen the dangerous dialogue option.", outcomeTitle: "Lore unlocked.", outcome: "You learned three stories, two of which should have stayed classified. You return to the table with new lore and the facial expression of a crime-scene investigator.", scores: { dignity: 2, broCode: 4, survival: 1, confidence: 5 } },
      { id: "leave", label: "RETURN", detail: "The date is the main quest.", outcomeTitle: "Quest priorities respected.", outcome: "You made a clean exit. Your date asks why you're smiling. You say 'nothing'. The friend is now texting.", scores: { dignity: 3, broCode: 2, survival: 4, confidence: 2 } }
    ]
  },
  {
    id: "concert", category: "EVENT HORIZON", difficulty: "SPICY", title: "The Encore Emergency",
    setup: "Your favourite band is about to return for the encore. The queue is long, the bass is shaking the hand dryer, and the person ahead of you has accepted this as their permanent address.",
    twist: "The opening notes of their biggest song hit the corridor. The queue has not moved since the previous government. This is not a drill.",
    scene: "concert",
    choices: [
      { id: "return", label: "RUN BACK", detail: "Some moments are bigger than bladder logistics.", outcomeTitle: "The encore has your full attention.", outcome: "You made it back for the chorus. You sang every word. Your friend saved your spot and is now a hero in your personal history.", scores: { dignity: 1, broCode: 3, survival: 4, confidence: 4 } },
      { id: "stay", label: "STAY", detail: "Commitment to the process.", outcomeTitle: "A completionist's tragedy.", outcome: "You finished the mission. The encore ended. You heard it through a wall. The wall got better acoustics than you.", scores: { dignity: 4, broCode: 4, survival: 0, confidence: 2 } },
      { id: "quick", label: "FAST LANE", detail: "You are now operating on concert time.", outcomeTitle: "A standing ovation for efficiency.", outcome: "You made a fast, sensible decision and returned during the final chorus. Your timing was suspiciously perfect.", scores: { dignity: 2, broCode: 2, survival: 5, confidence: 5 } },
      { id: "friend", label: "TEXT FRIEND", detail: "Delegation. The cornerstone of leadership.", outcomeTitle: "A beautiful friendship.", outcome: "Your friend held your place and sent a thumbs-up. You owe them a drink and probably a kidney.", scores: { dignity: 3, broCode: 5, survival: 3, confidence: 3 } }
    ]
  },
  {
    id: "final-boss", category: "FINAL BOSS", difficulty: "UNHINGED", title: "The Urinal Protocol",
    setup: "A pristine restroom. Five urinals. Four occupied. The only free one sits between your neighbour and your gym trainer, like a group interview you forgot to prepare for.",
    twist: "Your trainer catches your eye: 'Leg day tomorrow, don't skip.' Your neighbour nods, as if this is also part of your probation review.",
    scene: "final",
    choices: [
      { id: "commit", label: "OWN IT", detail: "You cannot keep running from your community.", outcomeTitle: "You have become the main character.", outcome: "You stepped in without hesitation. Your trainer approved. Your neighbour nodded. A new chapter in local civic life begins.", scores: { dignity: 3, broCode: 4, survival: 5, confidence: 5 } },
      { id: "stall", label: "CUBICLE", detail: "At this point, it's a lifestyle.", outcomeTitle: "The cubicle loyalist returns.", outcome: "You chose privacy. Your trainer called it 'active recovery'. You are not sure what that means, but you accept the support.", scores: { dignity: 5, broCode: 3, survival: 4, confidence: 1 } },
      { id: "talk", label: "NETWORK", detail: "If you can't avoid the moment, host it.", outcomeTitle: "Networking at the final frontier.", outcome: "You discussed squats, local parking and tomato prices in a room where nobody should be networking. You made two friends and lost the will to make eye contact.", scores: { dignity: 0, broCode: 5, survival: 2, confidence: 5 } },
      { id: "retreat", label: "VANISH", detail: "A legend is not required to explain himself.", outcomeTitle: "The myth of the missing man.", outcome: "You vanished. The restroom door swung shut behind you. Somewhere, a gym membership quietly expired.", scores: { dignity: 2, broCode: 0, survival: 3, confidence: -3 } }
    ]
  }
];
