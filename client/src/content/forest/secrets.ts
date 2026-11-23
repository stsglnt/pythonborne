// Hearthwood's hidden glades: one per realm. A little trial to cross, then a gentle spirit who asks
// about the craft around the code: rest, kindness, learning and looking after people and systems.
// Lighter than the souls-like paths: 8 questions and 4 harder ones each. Option 0 is right.
import type { Question } from '../types';
import { mc, hard } from '../dsl';
import type { SecretPlace } from '../secrets';

const Q = (p: string, list: Question[]) => list.map(q => ({ ...q, id: `${p}.${q.id}` }));

export const FOREST_SECRETS: SecretPlace[] = [
  {
    region: 'hw-hollow', door: 'A tiny round door in the roots', doorLine: 'Between two roots of the great oak, a door no bigger than a teacup swings open, and somehow you fit.',
    trial: { mode: 'runner', name: 'The Dandelion Run', line: 'A path of dandelion fluff and fallen twigs. Hop the twigs, duck the low branches, collect the seeds.', theme: 'dandelion' },
    boss: { id: 'sx-fw-kettle', name: 'The Spirit of the Kettle', title: 'Who Knows When to Stop', sprite: 'fw-kettle', hp: 160, hit: 16,
      intro: 'A copper kettle the size of a cottage hums on a bed of moss. Steam curls into a friendly face. "Sit," it says. "Before you learn more, tell me how you rest."',
      phase2Text: 'The kettle starts to whistle, softly. Now it asks about the habits that keep a builder going for years.' },
    reward: { look: 'fw-cardigan', name: 'Kettle-Warm Cardigan' }, hint: 0xffd890,
    qs: Q('sx-fw-kettle', [
      mc('q1', 'How much sleep do health agencies like the CDC recommend for most adults?', ['At least 7 hours a night', 'About 4 hours', '12 hours or more', 'Sleep does not matter if you drink coffee'], 'Too little sleep hurts memory, mood and focus.'),
      mc('q2', 'You have been stuck on a bug for an hour. A good next step?', ['Take a short walk or explain the problem out loud, then come back', 'Keep staring at the same line', 'Rewrite the whole project', 'Give up on programming'], 'A break or a "rubber duck" often unsticks the mind.'),
      mc('q3', 'The 20-20-20 rule for tired eyes says: every 20 minutes…', ['Look at something about 20 feet (6 m) away for 20 seconds', 'Close your eyes for 20 minutes', 'Blink 20 times', 'Turn the screen brightness to 20%'], 'Recommended by eye doctors to ease screen strain.'),
      mc('q4', 'The Pomodoro technique works in…', ['Focused blocks of about 25 minutes with short breaks', 'Four-hour sessions without breaks', 'One minute of work, one of rest', 'Only at night'], 'Named after a tomato-shaped kitchen timer.'),
      mc('q5', 'Why is a short walk after lunch a nice habit?', ['Light movement after a meal helps the body handle blood sugar and clears the head', 'It burns all the calories of the meal', 'It is required by law', 'It makes you hungrier'], 'Even 10 to 15 minutes helps.'),
      mc('q6', 'Working late every night to finish faster usually…', ['Leads to more mistakes and slower work over time', 'Doubles your speed forever', 'Has no effect', 'Is the only way to succeed'], 'A sustainable pace beats a sprint that never ends.'),
      mc('q7', 'Asking a teammate for help after trying on your own for a while is…', ['A normal, healthy part of the job', 'A sign you are not good enough', 'Against the rules', 'Only for beginners'], 'Seniors ask for help too; they just do it sooner.'),
      mc('q8', 'How much moderate activity a week does the World Health Organization suggest for adults?', ['At least 150 minutes', '10 minutes', '20 hours', 'None'], 'Brisk walks count.'),
    ]),
    hard: Q('sx-fw-kettle', [
      hard('h1', 'Which is a common early sign of burnout?', ['Feeling exhausted and detached from work you used to enjoy', 'Wanting to learn something new', 'Taking a holiday', 'Sleeping well'], 'Notice it early, talk about it, and rest.'),
      hard('h2', 'You notice you code worse after 6 pm every day. The wise plan?', ['Do the hardest work in your best hours and stop at a sensible time', 'Only code after 6 pm', 'Drink more coffee at 6 pm', 'Ignore it'], 'Use your energy where it counts.'),
      hard('h3', 'Timeboxing a problem means…', ['Deciding up front how long to try before changing approach or asking for help', 'Putting the laptop in a box', 'Never setting deadlines', 'Working until it is solved, however long'], 'It keeps one bug from eating a whole day.'),
      hard('h4', 'Why do many people solve problems in the shower or on a walk?', ['When the mind relaxes, it keeps working on the problem in the background', 'Water improves typing', 'Walking makes you smarter permanently', 'It is a coincidence every time'], 'Stepping away is part of thinking.'),
    ]),
  },
  {
    region: 'hw-meadow', door: 'A gap behind the tallest sunflower', doorLine: 'Behind the tallest sunflower, the hedge parts like a curtain onto a glade full of floating seeds.',
    trial: { mode: 'flyer', name: 'The Seed Drift', line: 'Ride a dandelion seed on the evening breeze. Rise and fall between the stems; do not touch the thistles.', theme: 'blossom' },
    boss: { id: 'sx-fw-door', name: 'The Spirit of the Open Door', title: 'Who Makes Room for Everyone', sprite: 'fw-door', hp: 160, hit: 16,
      intro: 'In the glade stands a round green door with no house around it. It opens as you come near, and a warm voice inside asks how you treat the people you build with.',
      phase2Text: 'The door swings wider. Now it asks what happens when things go wrong.' },
    reward: { look: 'fw-meadowscarf', name: 'Sunflower Scarf' }, hint: 0xffe070,
    qs: Q('sx-fw-door', [
      mc('q1', 'A blameless postmortem focuses on…', ['What in the system allowed the problem, and how to prevent it next time', 'Who to punish', 'Hiding the incident', 'Writing as little as possible'], 'People make mistakes; systems should catch them.'),
      mc('q2', 'Google\'s Project Aristotle found the strongest sign of an effective team was…', ['Psychological safety: people feel safe to speak up and take risks', 'The number of senior engineers', 'Free snacks', 'Working in the same room'], 'Teams learn faster when mistakes can be said out loud.'),
      mc('q3', 'A new teammate joins. What helps them most in the first week?', ['A working setup guide, a small first task and a buddy to ask', 'A huge pile of unread documents', 'Being left alone to figure it out', 'A production deploy on day one'], 'Good onboarding pays back for years.'),
      mc('q4', 'In code review, comment on…', ['The code and its effects, kindly and specifically', 'The person\'s intelligence', 'Only typos', 'Nothing: approve everything'], 'Review the work, respect the worker.'),
      mc('q5', 'Why write a short README for your project?', ['So others (and future you) can run and understand it quickly', 'Git refuses to work without it', 'It makes the code run faster', 'It is only for open source'], 'The best docs are the ones that exist.'),
      mc('q6', 'You disagree with a teammate\'s design. The best first step?', ['Ask questions to understand their reasons, then share yours with evidence', 'Merge your own version quietly', 'Complain to others', 'Say nothing and let it fail'], 'Curiosity before conviction.'),
      mc('q7', 'Alt text on images helps…', ['People using screen readers understand what the image shows', 'Images load faster', 'Search engines only', 'Nobody'], 'Accessibility is part of quality.'),
      mc('q8', 'A teammate fixed a nasty bug last night. A small, good thing to do?', ['Thank them, specifically, where others can see it', 'Nothing: it is their job', 'Point out a typo in their commit message', 'Take the credit'], 'Appreciation keeps teams kind.'),
    ]),
    hard: Q('sx-fw-door', [
      hard('h1', 'An outage happened because a script deleted the wrong table. The postmortem should mainly ask…', ['Why the system let one script do that without a safeguard', 'Which person ran it', 'How to keep it quiet', 'Whether to ban scripts forever'], 'Fix the guard rails, not the human.'),
      hard('h2', 'In a meeting, one quiet teammate never speaks. A thoughtful approach?', ['Invite their view directly, or ask for written input before the meeting', 'Assume they agree', 'Skip inviting them', 'Make them present first without warning'], 'Different people share ideas in different ways.'),
      hard('h3', 'The WCAG guidelines are about…', ['Making web content accessible to people with disabilities', 'Web caching', 'Writing CSS faster', 'Encrypting passwords'], 'Web Content Accessibility Guidelines, from the W3C.'),
      hard('h4', 'Your review comment was taken badly. The kind next step?', ['Talk it through, clarify your intent, and adjust your tone next time', 'Repeat it louder', 'Never review their code again', 'Escalate to the manager at once'], 'Text loses tone; a quick chat restores it.'),
    ]),
  },
  {
    region: 'hw-roots', door: 'A root with a doorknob', doorLine: 'You turn the doorknob on the old root. Warm light spills out from a library dug into the earth.',
    trial: { mode: 'climber', name: 'The Shelf Climb', line: 'Bookshelves rise up a hollow root, higher than you can see. Climb from shelf to shelf; some are only leaning.', theme: 'burrow' },
    boss: { id: 'sx-fw-ledger', name: 'The Spirit of the Ledger', title: 'Who Remembers What You Learn', sprite: 'fw-ledger', hp: 160, hit: 16,
      intro: 'An enormous open book rests on a lectern of roots. Its pages turn by themselves and a soft voice reads from them. "Everyone learns," it says. "Few learn well. How do you?"',
      phase2Text: 'The pages riffle faster. Now the book asks about growing in your craft.' },
    reward: { look: 'fw-mosscoat', name: 'Moss-Lined Coat' }, hint: 0xa0e090,
    qs: Q('sx-fw-ledger', [
      mc('q1', 'Spaced repetition means…', ['Reviewing something at growing intervals, just before you would forget it', 'Reading the same page ten times in a row', 'Studying only the night before', 'Never reviewing'], 'The phantoms in this game work the same way.'),
      mc('q2', 'Testing yourself (recalling an answer) compared with rereading notes is…', ['Usually better for long-term memory', 'Always worse', 'Exactly the same', 'Only for exams'], 'Researchers call it the testing effect, or retrieval practice.'),
      mc('q3', 'Deliberate practice means…', ['Practising just beyond your comfort zone, with clear goals and feedback', 'Repeating what you already know', 'Watching videos passively', 'Practising only when inspired'], 'Small, hard, focused steps.'),
      mc('q4', 'A great way to really understand a concept is to…', ['Explain it simply to someone else, or write it down in your own words', 'Memorise the definition only', 'Highlight every line', 'Skip the examples'], 'Gaps show up the moment you explain.'),
      mc('q5', 'When learning a new library, the most reliable first source is…', ['Its official documentation', 'A random old forum answer', 'A guess', 'The library\'s logo'], 'Official docs match the current version.'),
      mc('q6', 'A "T-shaped" engineer has…', ['Broad knowledge across many areas and deep skill in one or two', 'Only one skill', 'No specialities', 'Only management skills'], 'Breadth to collaborate, depth to deliver.'),
      mc('q7', 'In an interview, the STAR method structures an answer as…', ['Situation, Task, Action, Result', 'Start, Talk, Ask, Rest', 'Skills, Tools, Awards, References', 'Speed, Talent, Accuracy, Resilience'], 'Concrete stories beat vague claims.'),
      mc('q8', 'Keeping a short "work log" of what you learned and shipped helps…', ['In reviews, interviews and when you forget how you solved something', 'Nobody', 'Only managers', 'Make code run faster'], 'Future you will thank present you.'),
    ]),
    hard: Q('sx-fw-ledger', [
      hard('h1', 'You forget a topic a week after studying it once. The best fix?', ['Review it again after a day, then a few days, then a week', 'Study it for ten hours in one go', 'Accept it and move on', 'Read faster'], 'Spacing beats cramming.'),
      hard('h2', 'Mixing different kinds of problems in one practice session (interleaving) tends to…', ['Feel harder but improve long-term skill at picking the right method', 'Always slow learning', 'Make no difference', 'Only work for maths'], 'Desirable difficulty.'),
      hard('h3', 'A good side project for learning is…', ['Small enough to finish, using one or two new things at a time', 'A full clone of a big social network', 'Something you never show anyone', 'Built only by copying a tutorial line by line'], 'Finished and slightly hard beats huge and abandoned.'),
      hard('h4', 'In an interview you do not know an answer. The best response?', ['Say so honestly, then reason out loud about how you would find out', 'Make something up confidently', 'Stay silent', 'Change the subject'], 'Interviewers value honest problem-solving.'),
    ]),
  },
  {
    region: 'hw-heights', door: 'A path into a cloud that never moves', doorLine: 'Above the last windmill, a stair of mist curls up into a cloud that has not moved in a hundred years.',
    trial: { mode: 'platform', name: 'The Cloud Steps', line: 'Soft cloud steps over a long drop. Some drift, some fade. Jump light.', theme: 'clouds' },
    boss: { id: 'sx-fw-lighthouse', name: 'The Spirit of the Long View', title: 'Who Watches Over Everyone', sprite: 'fw-lighthouse', hp: 160, hit: 16,
      intro: 'On top of the cloud stands a little white lighthouse. Its beam sweeps over the whole of Hearthwood, keeping every burrow safe. "Building is half the job," it says. "Keeping things safe is the other half."',
      phase2Text: 'The beam turns to you. Now it asks about the people who trust what you build.' },
    reward: { look: 'fw-skycloak', name: 'Cloud-Grey Cloak' }, hint: 0xd0e8ff,
    qs: Q('sx-fw-lighthouse', [
      mc('q1', 'What is the safest way to manage many passwords?', ['A password manager with a unique password for every site', 'One strong password reused everywhere', 'A text file on the desktop', 'Short passwords you can remember'], 'Reused passwords fall together when one site leaks.'),
      mc('q2', 'Two-factor authentication (2FA) protects you because…', ['A stolen password alone is not enough to sign in', 'It makes passwords shorter', 'It speeds up login', 'It hides your username'], 'Turn it on for email and code hosting first.'),
      mc('q3', 'An email says "your account will be closed, click here to sign in". You should…', ['Not click; open the site yourself or check with the sender another way', 'Click quickly before it closes', 'Reply with your password', 'Forward it to everyone'], 'Urgency is a classic phishing trick.'),
      mc('q4', 'The principle of least privilege means…', ['Give each person or program only the access it needs', 'Give everyone admin rights', 'Never give anyone access', 'Share one account for the team'], 'Less access, smaller accidents.'),
      mc('q5', 'The 3-2-1 backup rule suggests…', ['3 copies of data, on 2 different kinds of storage, 1 kept off-site', '3 backups a day for 2 days', '1 copy is enough', 'Backups only for photos'], 'And test that you can restore them.'),
      mc('q6', 'You accidentally pushed an API key to a public repository. First step?', ['Revoke or rotate the key at once, then remove it from history', 'Delete the commit and hope', 'Make the repo private and forget it', 'Do nothing; nobody looks'], 'Bots scan public repos for keys within minutes.'),
      mc('q7', 'Why keep dependencies up to date?', ['Updates often fix known security holes', 'Old versions are always faster', 'It changes nothing', 'To make builds fail on purpose'], 'Tools like Dependabot help.'),
      mc('q8', 'Storing user passwords properly means…', ['Hashing them with a slow algorithm like bcrypt or Argon2, never storing plain text', 'Saving them in plain text for support', 'Encrypting them with a key in the code', 'Storing only the first letters'], 'Even you should not be able to read them.'),
    ]),
    hard: Q('sx-fw-lighthouse', [
      hard('h1', 'A colleague asks you to share your login "just for today". The right response?', ['Help them get their own access instead of sharing yours', 'Share it; it is only one day', 'Write it on a sticky note', 'Share it by email'], 'Shared accounts break auditing and trust.'),
      hard('h2', 'Why is "it works on my machine" not enough before shipping?', ['Other environments, users and data can behave differently; tests and CI check that', 'Your machine is always wrong', 'Machines cannot run code', 'It is enough'], 'Reproducible builds remove surprises.'),
      hard('h3', 'Which data should you collect about users?', ['Only what the product really needs, kept safely and deleted when no longer needed', 'Everything, just in case', 'Nothing ever', 'Whatever is easy to collect'], 'Data minimisation: less to leak, less to protect.'),
      hard('h4', 'A tested backup is one that…', ['You have actually restored successfully at least once', 'Exists somewhere', 'Is very large', 'Was made yesterday'], 'Untested backups are hopes, not backups.'),
    ]),
  },
];
