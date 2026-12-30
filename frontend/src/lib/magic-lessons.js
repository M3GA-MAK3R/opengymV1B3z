// The Grimoire's teaching material: lessons and the Mach 5 problems. English only for now —
// everything around it goes through t(). General training education, not medical advice.
//
// Order is priority: lessonAfter() offers the first lesson whose situation (see mind.js)
// matches the session. The last five fit any day and are what Study serves first.

export const LESSONS = [
  {
    id: 'deload', title: 'Break down to rebuild',
    body: 'When a lift stalls session after session, fatigue may be hiding the strength you have built. A deload cuts the load on purpose, often by about 10 %, so you can recover and climb again with clean reps. It is a planned step back, not a failure.',
    q: 'You have missed your target three sessions in a row. What is the deload for?',
    options: ['Making up for the missed reps', 'Letting fatigue fade so you can build again', 'Testing a new maximum'], answer: 1,
    why: 'Lighter work keeps the skill while fatigue drops. Pushing harder into a stall usually deepens it.'
  },
  {
    id: 'missed-reps', title: 'When the reps run out',
    body: 'Missing a target once is ordinary. Sleep, food and stress all move your strength from day to day. Repeat the same weight next time. If you keep missing it, back off a little and build up again.',
    q: 'You planned 3 × 8 and got 8, 8, 5. What should happen next session?',
    options: ['Add weight to break through', 'Drop the exercise', 'Try the same weight again'], answer: 2,
    why: 'One short session says little. The same weight gives you a fair second try before anything changes.'
  },
  {
    id: 'overload', title: 'Small steps, long climb',
    body: 'Your body adapts to what you ask of it, so the request has to grow. That can be a little more weight, one more rep or another set. Small steps win, because you can keep repeating them.',
    q: 'You just set a record. What is the most useful next step?',
    options: ['A small increase you can repeat', 'The biggest jump you can survive', 'Staying at this weight for good'], answer: 0,
    why: 'Progress comes from many small increases. A huge jump often costs you the reps that build the next one.'
  },
  {
    id: 'effort', title: 'Leave a rep in the tank',
    body: 'Going to failure on every set adds a lot of fatigue for little extra growth. Stopping one to three reps short gives most of the benefit and leaves you fresh enough to do the next sets well.',
    q: 'Your first set of four hits failure. What is the likely cost?',
    options: ['Nothing, failure is always best', 'Your later sets get weaker', 'The first set stops counting'], answer: 1,
    why: 'Fatigue carries over. Holding back slightly early often means more good reps in total.'
  },
  {
    id: 'easy-sets', title: 'Close enough to count',
    body: 'Sets that end with many reps left give your muscles less reason to grow. Warm-ups should feel easy, but working sets do more when they finish within a few reps of your limit, with good form.',
    q: 'Every working set ends with about six reps left. What would help most?',
    options: ['Longer rests', 'More warm-up sets', 'A little more weight or a few more reps'], answer: 2,
    why: 'Bringing the set closer to your limit makes it more useful. You still do not need to reach failure.'
  },
  {
    id: 'volume', title: 'Count the week',
    body: 'Growth follows the hard sets a muscle gets over the week more than any single session. Very long sessions fade as you tire. Splitting the same work over two days often keeps every set stronger.',
    q: 'You want 14 hard sets for your back each week. Which plan suits most people?',
    options: ['Seven sets on two days', 'Fourteen sets in one go', 'Two sets every day, never harder'], answer: 0,
    why: 'Two sessions give the same weekly total with fresher sets.'
  },
  {
    id: 'rest-between', title: 'Rest is part of the set',
    body: 'Heavy, low-rep sets drain energy that takes minutes to return. Two to three minutes or more between them helps you keep the weight and the reps. Shorter rests save time, but usually cost performance.',
    q: 'Your heavy sets of five fall to 5, 3, 2 with one-minute rests. What do you try first?',
    options: ['Shorter rests to toughen up', 'Longer rests', 'Another set of two'], answer: 1,
    why: 'More rest lets you repeat the heavy work, and that is what the sets are for.'
  },
  {
    id: 'rep-ranges', title: 'More than one road',
    body: 'Muscle can grow from sets of about 5 to 30 reps when they end close to your limit. Heavier sets are better practice for strength. Lighter ones can be kinder to joints. Choose what you can do well and repeat.',
    q: 'Heavy presses bother you, but sets of 15 feel fine. Can they still build muscle?',
    options: ['No, only 8 to 12 reps works', 'Only if you never rest', 'Yes, if they end close to your limit'], answer: 2,
    why: 'Effort matters more than one magic number. Pain that keeps coming back still deserves a check.'
  },
  {
    id: 'aerobic', title: 'The slow engine',
    body: 'Easy cardio, where you can still speak in sentences, trains your heart and helps muscles use oxygen. It is gentle enough to do often. Hard intervals help too, but they need more recovery.',
    q: 'How should most easy cardio feel?',
    options: ['You can still hold a conversation', 'You can barely speak', 'Your legs burn throughout'], answer: 0,
    why: 'The talk test is a simple guide. Easy days let you do more and recover for the hard ones.'
  },
  {
    id: 'bracing', title: 'Build the pillar first',
    body: 'Before a heavy squat or hinge, breathe in and tighten your whole middle, as if someone were about to poke you. That pressure steadies your spine while your legs and hips do the work. Reset it before each rep. If you have high blood pressure, ask a doctor about holding your breath.',
    q: 'When should you brace?',
    options: ['Halfway up', 'Before the rep begins', 'Only if you wobble'], answer: 1,
    why: 'Steadiness has to be there before the load moves. It is hard to find halfway through.'
  },
  {
    id: 'balance', title: 'Push and pull',
    body: 'Pressing trains your chest, front shoulders and triceps. Rows and pull-ups train the muscles on the other side. Giving both real work builds more complete strength and keeps your training from leaning one way.',
    q: 'Your week has twelve pressing sets and two rows. What is a sensible change?',
    options: ['Stretch instead of rowing', 'Press more often', 'Swap or add some pulling'], answer: 2,
    why: 'It need not be perfectly equal, but pulling should not be an afterthought.'
  },
  {
    id: 'sleep', title: 'The night shift',
    body: 'Training is the request. Much of the answer comes while you rest. Most adults do best with at least seven hours of sleep. Too little can lower your strength and make the same weight feel harder.',
    q: 'You slept four hours and today feels heavy. What is a wise choice?',
    options: ['Train lighter or rest today', 'Add sets to wake up', 'Chase a record'], answer: 0,
    why: 'One lighter day costs almost nothing. The plan will still be there when you have slept.'
  },
  {
    id: 'protein', title: 'Bricks for the wall',
    body: 'Muscle is repaired with protein from food. People who lift often do well on roughly 1.6 grams per kilogram of body weight a day. The daily total matters most, and sharing it across meals makes it easier. People with kidney disease should ask their doctor first.',
    q: 'What matters most about protein?',
    options: ['Drinking it within minutes of training', 'Getting enough across the day', 'Eating it all at dinner'], answer: 1,
    why: 'Timing is a small detail. The total over the day does most of the work.'
  },
  {
    id: 'warm-up', title: 'Wake the seal gently',
    body: 'A good warm-up raises your temperature and rehearses the movement. A few minutes of easy activity, then a few lighter sets of the lift itself, prepares you without tiring you out.',
    q: 'You will squat 100 kg for sets of five. Which warm-up fits?',
    options: ['Straight to 100 kg', 'Sets to failure at 60 kg', 'A few easy sets, getting heavier'], answer: 2,
    why: 'Ramping up practises the lift and saves your energy for the sets that count.'
  },
  {
    id: 'specificity', title: 'You become what you practise',
    body: 'Your body improves at the exact things you ask of it. Running builds running, and heavy squats build heavy squats. Other work can support a goal, but the goal itself needs regular practice.',
    q: 'You want your first pull-up. What belongs in your week?',
    options: ['Pull-up practice, such as slow lowers', 'Only biceps curls', 'Only running'], answer: 0,
    why: 'Practise the movement, or an easier version of it. Curls can help, but cannot replace it.'
  },
  {
    id: 'pain', title: 'The warning rune',
    body: 'Tired, burning muscles and mild soreness a day or two later are common. Sharp or sudden pain, pain in a joint, or pain that gets worse is a signal to stop. If it stays or worries you, see a professional. Chest pain or fainting needs urgent help.',
    q: 'A sharp pain appears in your shoulder mid-set. What do you do?',
    options: ['Finish the set carefully', 'Stop the exercise', 'Lower the weight and push through'], answer: 1,
    why: 'No set is worth an injury. Stopping early is a skill, and it never costs you anything here.'
  }
]
// Fits any day; everything else has a situation in mind.js.
export const GENERAL = ['sleep', 'protein', 'warm-up', 'specificity', 'pain']

export const PROBLEMS = [
  {
    id: 'push', title: 'Reaching the speed',
    fact: 'Mach 5 is about 1,700 metres per second. At a push of 3 g, getting there takes about a minute.',
    pairs: [['lift', 'burst'], ['force', 'burst'], ['lift', 'force']],
    wrong: 'You rise, then drift. This needs two basics that drive you forward and up for a full minute.'
  },
  {
    id: 'debris', title: 'Bugs and debris',
    fact: 'At this speed a one-gram insect hits with roughly the energy of a rifle bullet.',
    pairs: [['force', 'hold'], ['force', 'steady'], ['draw', 'force']],
    wrong: 'The first beetle goes straight through. Something has to push the air clear, and something has to keep it there.'
  },
  {
    id: 'heat', title: 'The burning air',
    fact: 'Air piles up in front of you and passes 1,000 °C.',
    pairs: [['force', 'breath'], ['hold', 'breath'], ['draw', 'breath']],
    wrong: 'Your shield holds, and glows. Heat has to be carried away by moving air.'
  },
  {
    id: 'air', title: 'Something to breathe',
    fact: 'Air rushing past at Mach 5 cannot be breathed. You need a calm pocket that travels with you.',
    pairs: [['breath', 'hold'], ['breath', 'steady']],
    wrong: 'The pocket tears open. You need air, and you need it to stay still.'
  },
  {
    id: 'turn', title: 'Making the turn',
    fact: 'A 5 g turn at this speed is about 120 kilometres wide. You must sense the mountain long before you see it.',
    pairs: [['draw', 'steady'], ['breath', 'draw'], ['lift', 'steady']],
    wrong: 'You notice the mountain far too late. Feel further ahead, or hold a steadier line.'
  }
]
