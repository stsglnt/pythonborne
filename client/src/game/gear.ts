// "Path of the Full-Stack": you start as a frontend developer (Angular + TypeScript) and earn
// backend gear as you clear sections. Gear is drawn on your character (map + arena) and has a
// small effect tied to what you learned.

import type { SaveState } from './state';
import { unlock } from './rules';
import type { Palette } from '../art/pixel';
import { heroLayerStrip } from '../art/hero';
import { activePath } from '../content';

export type Unlock = { quest: string } | { boss: string } | { region: string };
export interface GearDef {
  id: string;
  name: string;
  slot: 'cape' | 'head' | 'offhand' | 'belt' | 'weapon' | 'companion' | 'feet' | 'body';
  /** How it's earned; "region" = a future region, shown locked */
  unlock: Unlock | 'start';
  how: string;
  effect: string;
  lore: string;
}

export const GEAR: GearDef[] = [
  { id: 'frontend-cape', name: 'Frontend Cape', slot: 'cape', unlock: 'start', how: 'Your origin',
    effect: 'None. It reminds you where you came from.', lore: 'Woven from components, templates and strict TypeScript. You know the browser inside out. Now you want to know what happens behind the API.' },
  { id: 'try-shield', name: 'Try/Except Shield', slot: 'offhand', unlock: { quest: 'pc-exc' }, how: 'Clear the Traceback Troll (exceptions, files & I/O)',
    effect: 'Catches the first wrong answer of every battle.', lore: 'Errors should never pass silently, but they don\'t have to hit you either.' },
  { id: 'satchel', name: "Collector's Satchel", slot: 'belt', unlock: { boss: 'pc-hoarder' }, how: 'Fell the Hoarder (data structures)',
    effect: '+1 flask.', lore: 'Lists, dicts and sets, packed by reference. Mind the aliasing.' },
  { id: 'py-hat', name: 'Pythonista Hat', slot: 'head', unlock: { boss: 'pc-ouroboros' }, how: 'Fell Ouroboros (Python Core)',
    effect: '+10% embers from every correct answer. Also unlocks the hat in your wardrobe.', lore: 'Blue and gold. Proof you speak Python, not just read it.' },
  { id: 'steed', name: 'Yieldmane', slot: 'companion', unlock: { boss: 'pc-ouroboros' }, how: 'Fell Ouroboros (Python Core)',
    effect: 'A spectral steed. Press H to ride: almost twice as fast.', lore: 'It appears when you need to iterate over great distances.' },
  { id: 'dragon', name: 'Ashwing', slot: 'companion', unlock: { boss: 'pc-wyrm' }, how: 'Find the hidden grove in the Cradle and fell Pyrrhax',
    effect: 'A young dragon. Press F to fly: three times faster, over trees, water and walls.', lore: 'Hatched from the embers of a gotcha nobody saw coming.' },
  { id: 'decorator-cloak', name: 'Decorator Cloak', slot: 'body', unlock: { boss: 'dp-boss' }, how: 'Fell Metamora (Deep Python)',
    effect: '+10% damage against bosses: it wraps every strike.', lore: '@functools.wraps keeps your name intact underneath.' },
  { id: 'messenger-boots', name: 'Messenger Boots', slot: 'feet', unlock: { boss: 'ws-boss' }, how: 'Fell Restorius (Web Services)',
    effect: 'Walk 20% faster.', lore: 'Request, response, repeat. Stateless and quick.' },
  { id: 'fastapi-staff', name: 'Staff of Swift Routes', slot: 'weapon', unlock: { boss: 'fa-boss' }, how: 'Fell Routhgar (FastAPI)',
    effect: 'Critical hits after 2 correct answers in a row instead of 3.', lore: 'Lightning-tipped. Type hints become spells; Depends() channels them.' },
  { id: 'pack-mule', name: 'Pack Mule', slot: 'companion', unlock: { boss: 'db-boss' }, how: 'Fell the Deadlock Twins (SQL)',
    effect: 'A companion that follows you and carries +2 flasks.', lore: 'Everything in its proper table. Normalized, indexed, never loses a thing (ACID).' },
  { id: 'replica-amulet', name: 'Replica Amulet', slot: 'body', unlock: { boss: 'ns-boss' }, how: 'Fell Shardalis (NoSQL)',
    effect: 'Every battle starts with a Ward already active.', lore: 'A copy of you stands ready on another node.' },
  { id: 'lantern', name: 'Lantern of Coverage', slot: 'offhand', unlock: { boss: 'tl-boss' }, how: 'Fell the Flaky Colossus (Testing)',
    effect: 'Hollow trees glitter so you can find hidden loot.', lore: '100% coverage does not mean bug-free, but it does light the way.' },
  { id: 'compass', name: 'Architect\'s Compass', slot: 'offhand', unlock: { boss: 'ds-boss' }, how: 'Fell Solidra (Design)',
    effect: 'Resting at a campfire grants a Skip Flask II (up to 3).', lore: 'It always points away from the God object.' },
  { id: 'fullstack-armor', name: 'Full-Stack Armor', slot: 'body', unlock: { boss: 'sk-boss' }, how: 'Fell Nimbrax (Networking, Cloud & Security)',
    effect: 'Unlocks the Full-Stack Armor look. You are the full stack now.', lore: 'Angular in one hand, FastAPI in the other, a database at your back.' },
  { id: 'golden-sword', name: 'Golden Blade of the Full Stack', slot: 'weapon', unlock: { region: 'the-end' }, how: 'Fell every great enemy',
    effect: 'Your sword sweeps twice as wide and leaves a golden glow.', lore: 'Forged from every question you answered and every death you rose from.' },
];


/**
 * The Angular path's gear: the same ids (so every effect works unchanged), but its own names,
 * unlocks and art. A hunter's kit, earned land by land in the lamplit city.
 */
export const GEAR_ANGULAR: GearDef[] = [
  { id: 'frontend-cape', name: 'Backend Mantle', slot: 'cape', unlock: 'start', how: 'Your origin',
    effect: 'None. It reminds you where you came from.', lore: 'Stitched from routes, schemas and SQL. You know what the server sends. Now you want to know what the browser does with it.' },
  { id: 'try-shield', name: 'Parrying Pistol', slot: 'offhand', unlock: { quest: 'js-async' }, how: 'Clear the camp of promises and the event loop',
    effect: 'Catches the first wrong answer of every battle.', lore: 'A .catch() fired at the right moment turns a rejection into an opening.' },
  { id: 'satchel', name: 'Vial Bandolier', slot: 'belt', unlock: { boss: 'js-coercer' }, how: 'Fell the Coercer (types and coercion)',
    effect: '+1 flask.', lore: 'Every vial strictly equal to the last. No coercion, no surprises.' },
  { id: 'py-hat', name: 'Lamplighter\'s Tricorn', slot: 'head', unlock: { boss: 'js-boss' }, how: 'Fell Vicar Hoistwell (the Lamplit Ward)',
    effect: '+10% embers from every correct answer. Also unlocks the tricorn in your wardrobe.', lore: 'Three corners, like the three parts of a for loop. Proof you speak JavaScript, not just copy it.' },
  { id: 'steed', name: 'Hollowhoof', slot: 'companion', unlock: { boss: 'js-boss' }, how: 'Fell Vicar Hoistwell (the Lamplit Ward)',
    effect: 'A black carriage-horse. Press H to ride: almost twice as fast.', lore: 'It pulls the night carriage through every street of the city, never waiting on a callback.' },
  { id: 'dragon', name: 'Lampwing', slot: 'companion', unlock: { boss: 'js-leech' }, how: 'Find the hidden grove in the Lamplit Ward and fell the Main-Thread Leech',
    effect: 'A pale winged beast. Press F to fly: three times faster, over roofs, water and walls.', lore: 'Freed from the Leech, it never blocks again. It flies off the main thread entirely.' },
  { id: 'decorator-cloak', name: 'Cloak of Decorators', slot: 'body', unlock: { boss: 'ts-boss' }, how: 'Fell Bishop Narrowmere (TypeScript)',
    effect: '+10% damage against bosses: it wraps every strike.', lore: 'Embroidered with @Component and @Injectable. Metadata, worn on the outside.' },
  { id: 'messenger-boots', name: 'Reflowless Boots', slot: 'feet', unlock: { boss: 'hc-boss' }, how: 'Fell the Painter of Reflows (HTML and CSS)',
    effect: 'Walk 20% faster.', lore: 'Their steps change only transform and opacity, so nothing is laid out twice.' },
  { id: 'fastapi-staff', name: 'Signal Scepter', slot: 'weapon', unlock: { boss: 'ng-boss' }, how: 'Fell Saint Zoneward (Angular)',
    effect: 'Critical hits after 2 correct answers in a row instead of 3.', lore: 'Change one thing and only what depends on it moves. No zone has to wake the whole cathedral.' },
  { id: 'pack-mule', name: 'Replay Hound', slot: 'companion', unlock: { boss: 'rx-boss' }, how: 'Fell the Tide That Never Completes (reactivity)',
    effect: 'A companion that follows you and carries +2 flasks.', lore: 'Late to the hunt? It remembers the last scent and hands it to every new subscriber.' },
  { id: 'replica-amulet', name: 'Preflight Charm', slot: 'body', unlock: { boss: 'wp-boss' }, how: 'Fell the Harbormaster of the Preflight (the network)',
    effect: 'Every battle starts with a Ward already active.', lore: 'It asks OPTIONS before anything dangerous is allowed through.' },
  { id: 'lantern', name: 'Examiner\'s Lamp', slot: 'offhand', unlock: { boss: 'qa-boss' }, how: 'Fell the Flaky One (testing)',
    effect: 'Hollow trees glitter so you can find hidden loot.', lore: 'Under its light, a test that passes for the wrong reason casts no shadow.' },
  { id: 'compass', name: 'Astral Astrolabe', slot: 'offhand', unlock: { boss: 'ar-boss' }, how: 'Fell the Astral Architect (architecture)',
    effect: 'Resting at a campfire grants a Skip Flask II (up to 3).', lore: 'Its rings turn like modules with clean boundaries: each in its own orbit.' },
  { id: 'fullstack-armor', name: 'Full-Stack Hunter\'s Garb', slot: 'body', unlock: { boss: 'ar-boss' }, how: 'Fell the Astral Architect (architecture)',
    effect: 'Unlocks the Hunter\'s Garb look. You are the full stack now.', lore: 'A browser in one hand, the server in the other. Nothing between them is a mystery any more.' },
  { id: 'golden-sword', name: 'Moonlit Blade of the Full Stack', slot: 'weapon', unlock: { region: 'the-end' }, how: 'Fell every great enemy of the city',
    effect: 'Your sword sweeps twice as wide and leaves a pale glow.', lore: 'Tempered in every question you answered under the red moon.' },
];
/**
 * The Neon Path's gear: the same ids (so every effect works unchanged), earned across three districts
 * of the rain-soaked city. A Tracer's kit.
 */
export const GEAR_LLM: GearDef[] = [
  { id: 'frontend-cape', name: 'Full-Stack Trenchcoat', slot: 'cape', unlock: 'start', how: 'Your origin',
    effect: 'None. It reminds you where you came from.', lore: 'Frontend in one pocket, backend in the other. You can build anything. Now you want to build with minds that are not yours.' },
  { id: 'try-shield', name: 'Grounding Shield', slot: 'offhand', unlock: { quest: 'nr-limits' }, how: 'Clear the camp of hallucinations and jagged intelligence',
    effect: 'Catches the first wrong answer of every battle.', lore: 'Etched with a single rule: answer only from the source, and say when you do not know.' },
  { id: 'satchel', name: 'Token Pouch', slot: 'belt', unlock: { boss: 'nr-hawker' }, how: 'Fell the Token Hawker (tokens, sampling, the API)',
    effect: '+1 flask.', lore: 'Every coin inside is worth about four characters.' },
  { id: 'py-hat', name: 'Tracer\'s Visor', slot: 'head', unlock: { boss: 'nr-boss' }, how: 'Fell Mirrorface (the Rainline)',
    effect: '+10% embers from every correct answer. Also unlocks the visor in your wardrobe.', lore: 'A neon slit that shows confidence and correctness as two different colours.' },
  { id: 'steed', name: 'Neon Courser', slot: 'companion', unlock: { boss: 'nr-boss' }, how: 'Fell Mirrorface (the Rainline)',
    effect: 'A hover-bike. Press H to ride: almost twice as fast.', lore: 'It streams down the skyway one token at a time, and never waits for the full answer.' },
  { id: 'dragon', name: 'Glidecar', slot: 'companion', unlock: { boss: 'nr-jagged' }, how: 'Find the hidden courtyard in the Rainline and fell the Jagged One',
    effect: 'A flying car. Press F to fly: three times faster, over towers, water and walls.', lore: 'It was idling in the rain behind the Jagged One. Nobody has come back for it.' },
  { id: 'decorator-cloak', name: 'Context Cloak', slot: 'body', unlock: { boss: 'mv-middle' }, how: 'Fell the Drowned Middle (context)',
    effect: '+10% damage against bosses: it wraps every strike.', lore: 'Lined with exactly the tokens you need, and not one more.' },
  { id: 'messenger-boots', name: 'Streaming Boots', slot: 'feet', unlock: { quest: 'mv-tools' }, how: 'Clear the camp of tool use',
    effect: 'Walk 20% faster.', lore: 'Each step lands before the last one has finished echoing.' },
  { id: 'fastapi-staff', name: 'Orchestrator\'s Baton', slot: 'weapon', unlock: { boss: 'mv-boss' }, how: 'Fell Mnemos (the Memory Vaults)',
    effect: 'Critical hits after 2 correct answers in a row instead of 3.', lore: 'One flick and the workers fan out; another and their answers come back in order.' },
  { id: 'pack-mule', name: 'Subagent Drone', slot: 'companion', unlock: { quest: 'mv-agents' }, how: 'Clear the camp of agent patterns',
    effect: 'A companion that follows you and carries +2 flasks.', lore: 'It works in its own context and only tells you what matters.' },
  { id: 'replica-amulet', name: 'Guardrail Charm', slot: 'body', unlock: { boss: 'zs-hacker' }, how: 'Fell the Reward Hacker (post-training, security)',
    effect: 'Every battle starts with a Ward already active.', lore: 'Layer upon layer. No single one is perfect; together they hold.' },
  { id: 'lantern', name: 'Interpretability Lamp', slot: 'offhand', unlock: { quest: 'zs-attn' }, how: 'Clear the camp of transformer internals',
    effect: 'Hollow trees glitter so you can find hidden loot.', lore: 'Shine it on the weights and, for a moment, you can see which head is looking where.' },
  { id: 'compass', name: 'Router\'s Compass', slot: 'offhand', unlock: { boss: 'zs-boss' }, how: 'Fell Paragon (the Maker\'s Ziggurat)',
    effect: 'Resting at a campfire grants a Skip Flask II (up to 3).', lore: 'It always points to the cheapest model that can do the job.' },
  { id: 'fullstack-armor', name: 'AI Engineer\'s Duster', slot: 'body', unlock: { boss: 'zs-boss' }, how: 'Fell Paragon (the Maker\'s Ziggurat)',
    effect: 'Unlocks the AI Engineer\'s Duster look. You build with minds now.', lore: 'Long, dark and wet with neon rain. Every pocket holds an eval.' },
  { id: 'golden-sword', name: 'Neon Blade of the Last Token', slot: 'weapon', unlock: { region: 'the-end' }, how: 'Fell every great enemy of the city',
    effect: 'Your sword sweeps twice as wide and leaves a cyan glow.', lore: 'It ends every sequence it touches.' },
];
/**
 * Hearthwood's gear: the same ids (so every effect works unchanged), earned across four realms of a
 * cosy forest. A traveller's satchel of small, useful things.
 */
export const GEAR_FOREST: GearDef[] = [
  { id: 'frontend-cape', name: 'Patchwork Scarf', slot: 'cape', unlock: 'start', how: 'Knitted by someone who loves you',
    effect: 'None. It keeps your neck warm.', lore: 'Every square is a different wool. Some of them do not match. It is perfect.' },
  { id: 'try-shield', name: 'Acorn-Cap Shield', slot: 'offhand', unlock: { quest: 'hh-funcs' }, how: 'Help the squirrel who hoards keys (functions, dicts and errors)',
    effect: 'Catches the first wrong answer of every battle.', lore: 'An enormous acorn cap with a leather strap. Mistakes bounce off it, gently.' },
  { id: 'satchel', name: 'Berry Satchel', slot: 'belt', unlock: { boss: 'hh-tangle' }, how: 'Befriend Thistlewick, the tangled hedgehog',
    effect: '+1 flask.', lore: 'Room for one more jar of elderflower cordial.' },
  { id: 'py-hat', name: 'Thinking Cap', slot: 'head', unlock: { boss: 'hh-boss' }, how: 'Befriend Bramwell, the grumpy badger',
    effect: '+10% embers from every correct answer.', lore: 'A knitted hat with a pompom. Bramwell says it helps him think. It does not, but he looks lovely in it.' },
  { id: 'steed', name: 'Clover the Pony', slot: 'companion', unlock: { boss: 'hh-boss' }, how: 'Befriend Bramwell, the grumpy badger',
    effect: 'A shaggy pony. Press H to ride: almost twice as fast.', lore: 'Bramwell\'s old pony. She likes apples, slow mornings and fast gallops.' },
  { id: 'dragon', name: 'Goosey, the Wild Goose', slot: 'companion', unlock: { boss: 'sx-fw-door' }, how: 'Find the hidden glade of Lanternmeadow and reach the far end of its trial',
    effect: 'A great grey goose. Press F to fly: three times faster, over trees, water and walls.', lore: 'She honks at everything, and flies like a dream.' },
  { id: 'decorator-cloak', name: 'Firefly Lantern', slot: 'body', unlock: { boss: 'lm-flaky' }, how: 'Befriend Flicker, the firefly',
    effect: '+10% damage against bosses.', lore: 'Flicker\'s cousin lives inside now. It glows every time, without fail.' },
  { id: 'messenger-boots', name: 'Puddle-Jumper Boots', slot: 'feet', unlock: { quest: 'lm-hooks' }, how: 'Help the dragonfly who remembers (React effects and data)',
    effect: 'Walk 20% faster.', lore: 'Yellow, waterproof, and very good at jumping in puddles.' },
  { id: 'fastapi-staff', name: 'Willow Wand', slot: 'weapon', unlock: { boss: 'lm-boss' }, how: 'Befriend Madame Lumina, the lantern moth',
    effect: 'Critical hits after 2 correct answers in a row instead of 3.', lore: 'A springy willow twig with a ribbon. Madame Lumina lit every lantern with it.' },
  { id: 'pack-mule', name: 'Pebble the Tortoise', slot: 'companion', unlock: { quest: 'rc-queues' }, how: 'Help the ferry newts (RabbitMQ and Kafka)',
    effect: 'A companion that follows you and carries +2 flasks.', lore: 'Slow, steady, and never drops a message.' },
  { id: 'replica-amulet', name: 'Toad\'s Lucky Pebble', slot: 'body', unlock: { boss: 'rc-croak' }, how: 'Befriend Old Croak, the queue toad',
    effect: 'Every battle starts with a Ward already active.', lore: 'Smooth, grey, and warm from a hundred years in a toad\'s pocket.' },
  { id: 'lantern', name: 'Glow-Mushroom Lamp', slot: 'offhand', unlock: { quest: 'rc-pg' }, how: 'Help the bat who counts in the dark (Postgres and MySQL)',
    effect: 'Hollow trees glitter so you can find hidden treasure.', lore: 'A little mushroom in a jar. It shines brightest near secrets.' },
  { id: 'compass', name: 'Weathervane Compass', slot: 'offhand', unlock: { boss: 'wh-boss' }, how: 'Befriend Captain Nimbus, the heron',
    effect: 'Resting at the hearth grants a Skip Flask II (up to 3).', lore: 'A tiny brass cockerel that always points home.' },
  { id: 'fullstack-armor', name: 'Engineer\'s Cosy Jumper', slot: 'body', unlock: { boss: 'wh-boss' }, how: 'Befriend Captain Nimbus, the heron',
    effect: 'Unlocks the Engineer\'s Cosy Jumper look. You are a software engineer now.', lore: 'Knitted from four wools: oak brown, meadow gold, mushroom red and sky blue.' },
  { id: 'golden-sword', name: 'Golden Acorn Wand', slot: 'weapon', unlock: { region: 'the-end' }, how: 'Befriend every grump in Hearthwood',
    effect: 'Your swing sweeps twice as wide and leaves a trail of golden leaves.', lore: 'Grown from the very first acorn of the great oak.' },
];
/**
 * The Blueprint Path's gear: the same ids (so every effect works unchanged) plus the pets small bosses leave
 * behind. Milestone 1 has only the Cellar, so gear meant for later lands shows as locked.
 */
export const GEAR_SD: GearDef[] = [
  { id: 'frontend-cape', name: 'Draughtsman\'s Coat', slot: 'cape', unlock: 'start', how: 'Your origin',
    effect: 'None. It reminds you where you came from.', lore: 'Ink on the cuffs, a pencil behind the ear. You can build an app. Now you want to know how the whole system holds together.' },
  { id: 'try-shield', name: 'Rollback Buckler', slot: 'offhand', unlock: { quest: 'sd-tx' }, how: 'Clear the Half-Written Scribe (transactions)',
    effect: 'Catches the first wrong answer of every battle.', lore: 'All or nothing: the blow either lands whole or not at all.' },
  { id: 'satchel', name: 'Hot-Key Satchel', slot: 'belt', unlock: { quest: 'sd-cache' }, how: 'Clear the Hoarding Wisp (caching)',
    effect: '+1 flask.', lore: 'What you reach for most sits on top.' },
  { id: 'messenger-boots', name: 'Seek-Fast Boots', slot: 'feet', unlock: { quest: 'sd-index' }, how: 'Clear the Catalogue Wraith (indexes)',
    effect: 'Walk 20% faster.', lore: 'They never scan the whole road; they know where to step.' },
  { id: 'replica-amulet', name: 'Standby Locket', slot: 'body', unlock: { quest: 'sd-replica' }, how: 'Clear the Mirror Warden (replication)',
    effect: 'Every battle starts with a Ward already active.', lore: 'A second you, a heartbeat behind, ready to be promoted.' },
  { id: 'lantern', name: 'Inverted Lantern', slot: 'offhand', unlock: { quest: 'sd-search' }, how: 'Clear the Seeker Wisp (search engines)',
    effect: 'Hollow trees glitter so you can find hidden loot.', lore: 'It lights every place a word appears.' },
  { id: 'pet-memo', name: 'Memo, the Cache Sprite', slot: 'companion', unlock: { boss: 'sd-crush' }, how: 'Fell the Morning Crush (a decision duel)',
    effect: 'A pet that follows you. On the design board it blocks the first blow you would take.', lore: 'Warm, quick and a little forgetful: it remembers what you asked for last.' },
  { id: 'pet-quill', name: 'Quill, the Index Owl', slot: 'companion', unlock: { boss: 'sd-archivist' }, how: 'Fell the Hundred-Mawed Archivist (a decision duel)',
    effect: 'A pet that follows you. On the design board it strikes out one wrong option per phase.', lore: 'It knows where everything is filed, and which drawer is a lie.' },
  { id: 'pet-brick', name: 'Brick, the Shard Mole', slot: 'companion', unlock: { boss: 'sd-flood' }, how: 'Fell the Write Flood (a decision duel)',
    effect: 'A pet that follows you. On the design board it digs up 3 spare coins.', lore: 'It splits every heap into smaller heaps, and finds things in all of them.' },
  { id: 'decorator-cloak', name: 'Cloak of Many Drawers', slot: 'body', unlock: { boss: 'sd-archivist' }, how: 'Fell the Hundred-Mawed Archivist',
    effect: '+10% damage against bosses: it wraps every strike.', lore: 'Each pocket holds the right store for the right data.' },
  { id: 'fastapi-staff', name: 'Batching Baton', slot: 'weapon', unlock: { boss: 'sd-flood' }, how: 'Fell the Write Flood',
    effect: 'Critical hits after 2 correct answers in a row instead of 3.', lore: 'One wave of the baton and a thousand small writes become one.' },
  { id: 'py-hat', name: 'Draughtsman\'s Cap', slot: 'head', unlock: { boss: 'sd-boss' }, how: 'Fell the Link Reaper (the Cellar)',
    effect: '+10% embers from every correct answer.', lore: 'Brass goggles on a tweed cap: the mark of someone who has defended a design.' },
  { id: 'steed', name: 'The Car', slot: 'companion', unlock: { boss: 'sd-boss' }, how: 'Fell the Link Reaper (the Cellar)',
    effect: 'A car you build yourself: the Rattletrap. Press H to drive. Every great enemy of this path makes it better (Brass Roadster, then Streamliner).', lore: 'It started as an engine block and four wheels in the Reaper\'s vault.' },
  { id: 'dragon', name: 'The Airship', slot: 'companion', unlock: { region: 'sd-later' }, how: 'A later land of Ironvale',
    effect: 'Fly over everything.', lore: 'Somewhere above the Watchtower, a mooring mast stands empty.' },
  { id: 'pack-mule', name: 'Clockwork Porter', slot: 'companion', unlock: { region: 'sd-later' }, how: 'A later land of Ironvale',
    effect: 'A companion that follows you and carries +2 flasks.', lore: 'It queues your things and never drops one.' },
  { id: 'compass', name: 'Load Balancer\'s Compass', slot: 'offhand', unlock: { region: 'sd-later' }, how: 'A later land of Ironvale',
    effect: 'Resting at a campfire grants a Skip Flask II (up to 3).', lore: 'It always points to the least busy road.' },
  { id: 'fullstack-armor', name: 'Architect\'s Greatcoat', slot: 'body', unlock: { region: 'the-end' }, how: 'Fell every great enemy of Ironvale',
    effect: 'Unlocks the Architect\'s Greatcoat look.', lore: 'Blueprint blue, brass buttons, every pocket full of trade-offs.' },
  { id: 'golden-sword', name: 'Golden Blade of the Architect', slot: 'weapon', unlock: { region: 'the-end' }, how: 'Fell every great enemy of Ironvale',
    effect: 'Your sword sweeps twice as wide and leaves a golden glow.', lore: 'Forged from every design that held.' },
];
/** the gear of the path being played */
export const gearList = (): GearDef[] => (activePath() === 'angular' ? GEAR_ANGULAR : activePath() === 'llm' ? GEAR_LLM : activePath() === 'forest' ? GEAR_FOREST : activePath() === 'sd' ? GEAR_SD : GEAR);
/** texture key for a gear layer on the path being played (the Neon Path wears the Python path's layers) */
export const gearTex = (id: string) => (activePath() === 'angular' ? 'gear-ng-' : 'gear-') + id;

export const owned = (s: SaveState, id: string) => !!s.gear?.[id];

/** Grants gear whose conditions are met. Returns the newly earned items. */
export function checkGear(s: SaveState): GearDef[] {
  s.gear ??= {};
  const earned: GearDef[] = [];
  for (const g of gearList()) {
    if (s.gear[g.id]) continue;
    let ok = false;
    if (g.unlock === 'start') ok = true;
    else if ('quest' in g.unlock) ok = !!s.quests[g.unlock.quest]?.cleared;
    else if ('boss' in g.unlock) ok = !!s.bosses[g.unlock.boss]?.defeated;
    if (!ok) continue;
    unlock(s, { kind: 'gear', id: g.id, source: 'boss' });
    if (g.unlock !== 'start') earned.push(g);
  }
  return earned;
}

// ---------- overlay art (16 frames, same order as the hero strip; see art/hero.ts) ----------
// Python and Neon paths: the satchel. The Try/Except Shield has no layer any more: shields are a
// wardrobe slot now (look.shield). The Angular path keeps its flintlock in the off hand.
const pal: Palette = { k: '#2b1d2e', S: '#d0d8e4', s: '#8b9bb4', w: '#8a5a2e', W: '#b07a40', r: '#c0392b' };
const satchel = {
  down: { x: 5, y: 15, rows: ['.kk.', 'kwWk', 'kwwk', '.kk.'] },
  up: { x: 15, y: 15, rows: ['.kk.', 'kwWk', 'kwwk', '.kk.'] },
  side: { x: 6, y: 15, rows: ['.kk.', 'kwWk', 'kwwk', '.kk.'] },
};
const pistol = {
  down: { x: 15, y: 15, rows: ['kkkkk', 'kSSSk', '.kwk.', '..k..'] },
  up: { x: 4, y: 15, rows: ['kkkkk', 'ksSSk', '..kwk', '...k.'] },
  side: { x: 12, y: 15, rows: ['kkkkk.', 'kSSSSk', '.kkwk.', '...k..'] },
};
const vials = {
  down: { x: 8, y: 16, rows: ['kkkkkkkk', 'kwrkrkwk'] },
  up: { x: 8, y: 16, rows: ['kkkkkkkk', 'kwwwwwwk'] },
  side: { x: 8, y: 16, rows: ['kkkkkk', 'kwrkrk'] },
};
const LAYERS: Record<string, typeof satchel> = { satchel };
const LAYERS_NG: Record<string, typeof satchel> = { 'try-shield': pistol, satchel: vials };

export function makeGearStrip(id: string, path: 'python' | 'angular' | 'llm' = 'python'): HTMLCanvasElement | null {
  const l = (path === 'angular' ? LAYERS_NG : LAYERS)[id];
  return l ? heroLayerStrip(l, pal) : null;
}

/** Layers drawn on the hero, in draw order. 'behindSide': drawn under the body when facing sideways; 'offhand': hidden while a shield is worn. */
export const LAYER_ORDER: { id: string; behindSide?: boolean; offhand?: boolean }[] = [
  { id: 'satchel' }, { id: 'try-shield', offhand: true },
];
