// Souls-style wanderers, one per region. Each speaks in riddles about a shrine (named exactly as
// it appears on the map) and a monster (described so you can recognise it). Finish the shrine with
// any medal, defeat that camp, then return. Fell the region's great enemy first and most of them
// will not survive it.

export interface Charm { id: string; name: string; effect: string; lore: string }
export const CHARMS: Charm[] = [
  { id: 'hourglass', name: 'Steady Hourglass', effect: '+5 seconds on every question clock.', lore: 'Its sand falls a little slower when you are afraid.' },
  { id: 'bell', name: 'Bell of Non-Blocking', effect: '15% chance that a wrong answer deals no damage.', lore: 'It rings, and for a moment nothing waits on you.' },
  { id: 'seal', name: 'Seal of Two Hundred', effect: '+15% embers from every fight.', lore: 'Stamped on every reply that ever said "OK".' },
  { id: 'flask', name: 'Plumber\'s Flask', effect: 'Flasks heal 60% instead of 40%.', lore: 'It never leaks. The pipes it came from always did.' },
  { id: 'ring', name: 'Ring of Matching Keys', effect: 'The first wrong answer in each fight deals half damage.', lore: 'Two keys, forged to fit each other and nothing else.' },
  { id: 'frost', name: 'Frost Charm', effect: 'Phantoms hit half as hard.', lore: 'Cold enough that old mistakes lose their edge.' },
  { id: 'coal', name: 'Ember of Green Builds', effect: 'Every correct answer restores 4 HP.', lore: 'Still warm from a forge where every test passed.' },
  { id: 'petal', name: 'Petal of Swiftness', effect: 'You walk 15% faster.', lore: 'It drifts ahead of you and you follow without thinking.' },
  { id: 'eye', name: 'Mapmaker\'s Eye', effect: 'Hidden groves are marked on your map.', lore: 'It sees through bark as if it were glass.' },
];
export const charmById = (id: string | null | undefined) => CHARMS.find(c => c.id === id);

export interface Npc {
  id: string;
  region: string;
  name: string;
  /** character sheet id (see art/chars.ts) */
  sprite: string;
  mini: string;
  camp: string;
  charm: string;
  /** dies if the region's great enemy falls before the quest is done */
  fragile: boolean;
  lines: { intro: string[]; waiting: string[]; miniDone: string[]; campDone: string[]; reward: string[]; after: string[]; dead: string[] };
}

export const NPCS: Npc[] = [
  {
    id: 'abel', region: 'python-core', name: 'Abel, the Ledger-Keeper', sprite: 'OldMan', mini: 'type-catcher', camp: 'pc-map', charm: 'hourglass', fragile: true,
    lines: {
      intro: [
        'You walk upright. Good. Most who wake here only crawl.',
        'I kept the Ledger of Types. Every value had its page: whole numbers, floating ones, words in quotes, lists in brackets, and None, who owns nothing.',
        'Then they began to fall from the sky at the Shrine of Falling Values, and my hands... my hands shook. I sorted them all wrong.',
        'And the many-headed serpent in the purple lake, the one that hashes everything it swallows, ate my Ledger whole.',
        'Sort what falls. Silence the serpent. Then come back to me. If I am still here.',
      ],
      waiting: ['The values still fall at the Shrine of Falling Values... and the many-headed serpent still hashes in its purple lake. I hear its heads arguing over keys.'],
      miniDone: ['You sorted them. The shrine is quiet tonight. But the serpent in the purple lake still has my Ledger.'],
      campDone: ['The purple lake is still. Thank you. But the values keep falling at the Shrine of Falling Values. Someone must sort them.'],
      reward: ['My Ledger! Wet, but whole.', 'Here. This hourglass kept my hands steady when the questions came too fast. May it give you a few more breaths.'],
      after: ['Every value has its page again. Go on. The Endless Loop will not wait forever... though it does go round and round.'],
      dead: ['Abel lies still beside a pile of mis-sorted values. In his hand, a cracked hourglass, its sand spilled.'],
    },
  },
  {
    id: 'oriel', region: 'deep-python', name: 'Sister Oriel', sprite: 'Monk', mini: 'loop-juggler', camp: 'dp-async', charm: 'bell', fragile: true,
    lines: {
      intro: [
        'Shh. Do you hear the singing?',
        'Somewhere in these halls a Siren sings of the event loop. Every student who listens freezes mid-thought, waiting on a future that never resolves.',
        'I was her student once. I learned to keep many plates spinning without ever stopping to stare at one.',
        'Prove you can do the same at the Shrine of Spinning Plates. Then silence the Siren of the Loop.',
        'I will be here. Meditating. Not blocking.',
      ],
      waiting: ['The plates still spin at the Shrine of Spinning Plates, and the Siren still sings of her event loop. Do not stop to listen too long.'],
      miniDone: ['You kept them spinning. I felt it. Now the Siren... her song still freezes the students.'],
      campDone: ['The singing has stopped. Blessed silence. But can you juggle? The Shrine of Spinning Plates will tell.'],
      reward: ['You never blocked. Not once.', 'Take my bell. When it rings, the world forgives you a little.'],
      after: ['Await what matters. Let the rest run.'],
      dead: ['Sister Oriel sits frozen mid-prayer, a future in her hands that will never resolve. A small bell lies at her feet, cracked and silent.'],
    },
  },
  {
    id: 'bram', region: 'web-services', name: 'Bram, the Old Herald', sprite: 'Noble', mini: 'status-archery', camp: 'ws-methods', charm: 'seal', fragile: true,
    lines: {
      intro: [
        'Thirty years I carried replies for the Citadel. Every reply bore a number.',
        'Two hundreds for joy. Three hundreds for "look elsewhere". Four hundreds for the sender\'s folly. Five hundreds for ours.',
        'Now my eyes fail and I mistake them all. At the Archers\' Shrine of Replies the numbers still fly. Hit them true, for an old man.',
        'And the stone beast on the walls, the one that shouts verbs at everyone who passes, GET! POST! DELETE!, tore my satchel apart.',
        'Quiet it, and I will give you the seal I carried all those years.',
      ],
      waiting: ['The numbers fly at the Archers\' Shrine of Replies, and the stone beast still shouts its verbs from the walls.'],
      miniDone: ['Two hundreds, three, four, five... you read them like I once did. Now, that shouting stone on the walls.'],
      campDone: ['The walls are quiet. No more GET and DELETE at dawn. But the numbers... will you shoot them true at the Archers\' Shrine?'],
      reward: ['Two hundred. OK. Everything is OK.', 'Take my seal. Replies stamped with it always paid a little more.'],
      after: ['Every request deserves an honest answer, traveller. Even a 404.'],
      dead: ['Bram lies on the steps, surrounded by unsent replies. All of them stamped 500. His seal is gone.'],
    },
  },
  {
    id: 'hettie', region: 'fastapi', name: 'Hettie, Who Laid the Pipes', sprite: 'Villager3', mini: 'dep-plumber', camp: 'fa-di', charm: 'flask', fragile: true,
    lines: {
      intro: [
        'Rain everywhere, and still the endpoints go thirsty. Funny, isn\'t it?',
        'I laid the pipes that carried the database to every handler in this castle. Every request got its connection, fresh, and gave it back after.',
        'Then a djinn moved in. A creature of injected dependencies. It twisted my pipes until nothing reached anything.',
        'Turn the pipes at the Shrine of Pipes until the water reaches the endpoint. And drive out that Dependency Djinn.',
        'My old knees won\'t take the stairs any more.',
      ],
      waiting: ['The Shrine of Pipes is still a tangle, and the djinn still twists whatever it is given. Depends on you now, dear.'],
      miniDone: ['I heard the water reach the endpoint! Lovely. Now that djinn, the one made of dependencies.'],
      campDone: ['The djinn is gone, the halls feel lighter. But the pipes at the Shrine of Pipes are still all turned round.'],
      reward: ['Listen. Water, flowing all the way through.', 'Here, my old flask. Never leaked once. You\'ll get more from every sip.'],
      after: ['Ask for what you need, and it will be given. That\'s all dependency injection ever was.'],
      dead: ['Hettie lies at the foot of the stairs she could not climb. The pipes above her drip onto an empty hand.'],
    },
  },
  {
    id: 'unmatched', region: 'rdbms', name: 'The Unmatched Row', sprite: 'Spirit', mini: 'join-matcher', camp: 'db-join', charm: 'ring', fragile: false,
    lines: {
      intro: [
        'You can see me? Most joins look straight through me.',
        'I am a row without a match. My key points to someone deleted long ago. An inner join simply forgets I exist.',
        'At the Shrine of Pairs they still match rows by their keys. Show me it can be done properly.',
        'And the hydra in the purple water, the Join Hydra, devours every row it cannot pair. While it lives, I hide.',
        'Do both, and I will give you what I was holding when my partner vanished.',
      ],
      waiting: ['The Shrine of Pairs waits, and the Join Hydra still devours what it cannot match. I will wait too. Rows are patient.'],
      miniDone: ['Every pair found its partner... I watched. Now the hydra.'],
      campDone: ['The hydra is gone. I don\'t have to hide. Will you match the rows at the Shrine of Pairs, so I know it still works?'],
      reward: ['Matched, at last. Even if not with me.', 'Two rings, forged to fit only each other. Take them. One mistake will hurt you only half as much.'],
      after: ['A LEFT JOIN would have kept me, you know. With NULLs where my partner was. That would have been enough.'],
      dead: [],
    },
  },
  {
    id: 'yuki', region: 'nosql', name: 'Yuki of the Cold Store', sprite: 'Eskimo', mini: 'cache-keeper', camp: 'ns-redis', charm: 'frost', fragile: true,
    lines: {
      intro: [
        'Everything I store here melts. Ten seconds, maybe less, unless someone asks for it again.',
        'The trick is knowing what to keep cold and what to let melt. Keep what the crowd wants. Let the rest go.',
        'Learn it at the Shrine of Melting Keys.',
        'And the revenant serpent that coils around my ice, the Redis Revenant, keeps setting my keys to expire before their time.',
        'Put it down, and you can have my charm. It keeps old mistakes from cutting too deep.',
      ],
      waiting: ['Keys are melting at the Shrine of Melting Keys, and the Redis Revenant is still coiled around my ice.'],
      miniDone: ['Hits, hits, hits. You understand the cold. Now the serpent.'],
      campDone: ['My keys last as long as they should again. But have you learned what to keep? The Shrine of Melting Keys will tell.'],
      reward: ['Cold and fast. Just right.', 'Take this. Phantoms of old mistakes will find you colder, and weaker.'],
      after: ['Cache invalidation is one of the two hard problems. The other is naming things. I am called Yuki. That one was easy.'],
      dead: ['Yuki has melted into the snow, her keys expired one by one. Only a puddle and a faint chill remain.'],
    },
  },
  {
    id: 'rusty', region: 'workshop', name: 'Rusty the Smith', sprite: 'Hunter', mini: 'flaky-whack', camp: 'tl-pytest', charm: 'coal', fragile: true,
    lines: {
      intro: [
        'Red, green, red, green. That flicker will drive a smith mad.',
        'A test that fails only sometimes is worse than one that always fails. You stop believing any of them.',
        'At the Shrine of Flickering Tests, smash the flickering ones. But leave the honest red ones alone. They are telling you the truth.',
        'And there is a fiend in my forge that sets up shared state no test ever asked for. The Fixture Fiend. Burn it out.',
        'Then my forge will be green again, and I will give you an ember from it.',
      ],
      waiting: ['Still flickering at the Shrine of Flickering Tests, and that Fixture Fiend still leaves its state all over my anvils.'],
      miniDone: ['You found the flaky ones and spared the honest failures. Good hands. Now, the Fixture Fiend.'],
      campDone: ['No more leaked state in my forge! But the flicker at the Shrine of Flickering Tests... I can still see it.'],
      reward: ['Green. All green. Honest green.', 'Take this ember. Every right answer will warm you a little.'],
      after: ['If a test fails, believe it first. Doubt yourself second. Doubt the test last.'],
      dead: ['Rusty slumps over his anvil. On the wall, the last test run, half red, half green. Nobody ever found out which was true.'],
    },
  },
  {
    id: 'lin', region: 'design', name: 'Archivist Lin', sprite: 'Princess', mini: 'pattern-memory', camp: 'ds-gof', charm: 'petal', fragile: true,
    lines: {
      intro: [
        'The blossoms remember everything. I remember nothing.',
        'Each pattern I designed, the one who builds without naming, the one who listens for changes, the one who stands between two worlds... I can see their shapes but not their names.',
        'The Shrine of Remembered Patterns pairs them again. Please. Remind me.',
        'And a phantom wears my patterns like masks, the Pattern Phantom, using each one where it doesn\'t belong.',
        'Banish it, and I will give you what is left of my garden.',
      ],
      waiting: ['The Shrine of Remembered Patterns is still scattered, and the Pattern Phantom still wears my masks.'],
      miniDone: ['Factory... Observer... Adapter... Yes. Yes! Now the phantom who misuses them.'],
      campDone: ['The masks are back on their hooks. But their names... help me at the Shrine of Remembered Patterns.'],
      reward: ['I remember. All of it.', 'A petal from the last tree that bloomed for me. Follow it; it always knows the shortest path.'],
      after: ['A pattern is not a rule. It is a name for something people kept inventing anyway.'],
      dead: ['Archivist Lin lies among fallen blossoms, a page of unnamed diagrams in her hand. The petals have all blown away.'],
    },
  },
  {
    id: 'nox', region: 'sky', name: 'Nox, the Last Wall', sprite: 'Samurai', mini: 'firewall', camp: 'sc-owasp', charm: 'eye', fragile: false,
    lines: {
      intro: [
        'I am the last wall. Packets rain on me day and night.',
        'Most are honest. Some carry quotes that end a string and begin a command. Some carry scripts in angle brackets. Some come ten thousand at a time from a single throat.',
        'I let the honest ones through and stop the rest. My eyes are failing. Stand the wall for me at the Shrine of the Last Wall.',
        'And the hydra with ten heads, one for each of the great threats, the OWASP Hydra, grows a new head every year. Cut it down.',
        'Then take my eye. It sees what hides behind the trees.',
      ],
      waiting: ['The Shrine of the Last Wall needs a defender, and the ten-headed OWASP Hydra still grows. I hold. For now.'],
      miniDone: ['You stood the wall and spared the honest. Now the hydra of ten threats.'],
      campDone: ['The hydra is down... it will grow back, they always do. Stand the wall for me at the Shrine of the Last Wall.'],
      reward: ['The wall holds. You held it.', 'My eye. With it, every grove that hides behind the trees will be marked on your map.'],
      after: ['Never trust input. Not from users, not from partners. Not even from me.'],
      dead: [],
    },
  },
];

import { NPCS_NG } from './angular/npcs';
import { NPCS_LLM } from './llm/npcs';
import { NPCS_FOREST } from './forest/npcs';
NPCS.push(...NPCS_NG, ...NPCS_LLM, ...NPCS_FOREST);
