// One herald waits by every land's campfire and tells a wanderer what this land teaches:
// a little cryptic, never vague. Their last line hints at the roots under the world.

export interface Herald {
  region: string;
  name: string;
  /** character sheet (art/chars.ts) */
  sprite: string;
  /** shown one after another; the first time you come near they speak on their own */
  lines: string[];
}

export const HERALDS: Herald[] = [
  {
    region: 'python-core', name: 'Wren, Who Reads the Zen', sprite: 'Master',
    lines: [
      'Welcome, wanderer. This is the Cradle, where every Pythonista first opens their eyes. Beautiful is better than ugly; you will hear that again.',
      'The creatures here guard the language itself: lists and tuples, sets and dicts, functions and classes, the dunders that make objects speak, errors and files, comprehensions.',
      'Nothing here is advanced. All of it is used every day. Learn it until it bores you, and the rest of the world gets easier.',
      'They say the old city under the Cradle was never fully abandoned. Something down there still remembers how to reach every other land.',
    ],
  },
  {
    region: 'deep-python', name: 'Magister Thessaly', sprite: 'SorcererOrange',
    lines: [
      'You climbed to the Athenaeum. Here the stars are the parts of Python most people use without understanding.',
      'Functions that wrap functions. Generators that pause mid-breath. Objects that answer questions about themselves. An event loop that never truly sleeps, and a lock that only one thread may hold.',
      'This is specialist ground. If the Cradle felt easy, this is where you find out why it was built that way.',
      'Every land hides a way down. Beyond the trial below, the roots are close enough to touch.',
    ],
  },
  {
    region: 'web-services', name: 'Courier Anselm', sprite: 'Noble',
    lines: [
      'Welcome to the Citadel, where every word arrives as a request and leaves as a response.',
      'GET, POST, PUT, DELETE. Two hundred means yes, four hundred means you, five hundred means us. Tokens, handshakes, contracts written in YAML.',
      'No Python here, strictly speaking. Just the roads every Python service will travel.',
      'The gilded gates are not the only roads out. Couriers who know the trial below never use them.',
    ],
  },
  {
    region: 'fastapi', name: 'Stormwarden Ilse', sprite: 'SamuraiBlue',
    lines: [
      'The Thunderspire. Every bolt here is a route, and every route is a Python function with a decorator on its head.',
      'Pydantic shapes what comes in and what goes out. Dependencies are injected like current through copper. Below, an ORM talks to a database you never see.',
      'Learn this land and you can build an API from nothing: auth, tests, background work, deployment.',
      'The storm has a cellar. Find the hatch, outrun what lives in the pipes, and the roots will carry you anywhere.',
    ],
  },
  {
    region: 'rdbms', name: 'The Indexer', sprite: 'Inspector',
    lines: [
      'You have come down into the Relational Depths. Down here everything has a key, and everything belongs to a table.',
      'SELECT what you need, JOIN what belongs together, GROUP what repeats. Transactions keep their promises; isolation decides what others see.',
      'Every query you write in Python ends up here eventually. Speak the language of the depths.',
      'The old mine carts still run. Ride them to the end of the rails, and the rock opens onto roots older than any schema.',
    ],
  },
  {
    region: 'nosql', name: 'Shardkeeper Oda', sprite: 'NinjaEskimo',
    lines: [
      'Welcome to the Frostpeaks. Up here nobody agrees on a schema, and that is the point.',
      'Documents that nest. Keys that expire. Columns that go wide instead of deep. Three letters rule the mountain: C, A and P, and you only get to keep two.',
      'Learn when a cold, simple store beats a careful table, and when it doesn\'t.',
      'Where the glacier cracks, the caverns run deeper than any shard. Some say they reach the other lands.',
    ],
  },
  {
    region: 'workshop', name: 'Forewoman Brisk', sprite: 'Villager4',
    lines: [
      'The Emberworks. This is where Python code gets packed, checked and proven before anyone trusts it.',
      'Virtual environments, pip and pyproject. Linters that nag, formatters that don\'t ask. And tests: fixtures, parameters, mocks, coverage.',
      'Not glamorous. Every serious codebase runs on it.',
      'Behind the loading bay the belts never stop. Survive the factory floor and the floor gives way to roots.',
    ],
  },
  {
    region: 'design', name: 'Draughtsman Corvin', sprite: 'Shaman',
    lines: [
      'The Bloomwood grows in patterns. Look closely and every tree is a class, every branch a dependency.',
      'Coupling and cohesion. Five letters of SOLID. Patterns with old names, antipatterns with worse ones. How fast things grow when n grows. How big systems are cut into pieces.',
      'Here you stop asking "does it work" and start asking "will it still work next year".',
      'A blueprint door, chalk lines climbing into the sky. Climb it and you will find the roots run under every blueprint.',
    ],
  },
  {
    region: 'sky', name: 'Signalman Petra', sprite: 'RobotGrey',
    lines: [
      'The Cloudreach. Your code leaves your machine here and starts living on other people\'s.',
      'Packets and ports, names that resolve, containers built from layers. Two great clouds and their many services. And everyone who would like to get in uninvited.',
      'Learn where your program runs, how it is reached, and how it is kept safe.',
      'Through the rift the storm goes on forever. Fly through it, and the roots will bring you home, or anywhere else.',
    ],
  },
  // ── The Angular path ──
  {
    region: 'js-core', name: 'The Porcelain Maiden of the Ward', sprite: 'Princess',
    lines: [
      'Ah, a wanderer of the night. Welcome to the Lamplit Ward, where every lamp burns on JavaScript and nothing else.',
      'The beasts here are the language itself: values that change type when no one is looking, closures that remember, prototypes, the event loop and its two queues, promises that resolve one tick too late.',
      'Every framework you will meet later is built on what lives in these streets. Learn them by heart and nothing upstairs will surprise you.',
      'The gas pipes under the cobbles run to every other land, hunter. Some say a grate here is warm because something below is still burning.',
    ],
  },
  {
    region: 'ts-cathedral', name: 'Sister Annotata', sprite: 'Monk2',
    lines: [
      'Hush. This is the Cathedral of Strict Types, where every value must confess what it is.',
      'Interfaces and unions, generics that take any shape, utility types, conditional types that pray in ternaries, narrowing, and the tsconfig that holds the whole liturgy together.',
      'The compiler is the only priest here, and it forgives nothing. That is a mercy, in time.',
      'Not every confessional has a priest behind it. Some have stairs.',
    ],
  },
  {
    region: 'hc-quarter', name: 'Madame Cascade', sprite: 'Woman',
    lines: [
      'Welcome to the Painted Quarter, dear. Everything here is markup underneath, and paint on top.',
      'Semantic elements and the DOM, the cascade and specificity, flexbox and grid, responsive layout, how the browser lays out and paints, animation, and the people who browse without a mouse.',
      'A senior frontend developer is judged here more than they think. Ugly, slow, unreadable pages are always someone\'s fault.',
      'They keep painting over the walls in this quarter. Sometimes over doors.',
    ],
  },
  {
    region: 'ng-cathedral', name: 'Choir Elder Decorus', sprite: 'SorcererBlack',
    lines: [
      'You hear it? The Choir sings in components. This is the heart of the path: Angular itself.',
      'Templates and control flow, lifecycle, dependency injection, the router, forms, HttpClient and interceptors, change detection with and without zones, standalone architecture, performance.',
      'Most interview questions you will ever face about Angular are sung somewhere in this cathedral. Listen to all of them.',
      'The organ has a chord nobody plays any more. Play it, and see what moves behind the pipes.',
    ],
  },
  {
    region: 'rx-hamlet', name: 'The Tidewatcher', sprite: 'Eskimo',
    lines: [
      'You came down to the hamlet. Here everything arrives in waves, and some waves never stop.',
      'Observables and their operators, higher-order mapping, combining streams, subjects, errors and retries, and the newer tide: signals, computed and effect, and how the two meet.',
      'You need not worship every operator. Know which wave to ride, and when to unsubscribe.',
      'One trapdoor on the pier is rotten through. The water drains under it as if something below were drinking.',
    ],
  },
  {
    region: 'wp-wharf', name: 'Harbour Clerk Mott', sprite: 'Inspector',
    lines: [
      'Papers, please. This is the Fogbound Wharf, where everything the browser sends goes out to sea.',
      'HTTP and REST, WebSockets and server-sent events, CORS and its preflights, XSS and CSRF, tokens and cookies, and what the browser lets you keep.',
      'Frontend developers who never come here write apps that leak, break and get blamed on the backend.',
      'The customs shed is never locked at night. Smugglers know why.',
    ],
  },
  {
    region: 'qa-clinic', name: 'Nurse Assertia', sprite: 'Villager5',
    lines: [
      'Another patient? This is the Clinic of the Last Vigil. We examine code here until it stops lying.',
      'Unit tests and mocks, testing Angular components, end-to-end runs, linting, refactoring safely, and the devtools you diagnose with.',
      'Nobody likes the clinic. Everybody needs it the night before a release.',
      'One ward door is always left ajar. The staff pretend not to notice.',
    ],
  },
  {
    region: 'ar-clocktower', name: 'The Astral Watchman', sprite: 'Spirit',
    lines: [
      'You climbed the Clocktower. From here you can see the whole city, and how its parts were put together.',
      'Architecture patterns and state management, build tools and monorepos, CI/CD and deployment, Node on the server, and the newest gears: AI in your daily work.',
      'This is where a senior is told apart from a strong mid. Not by syntax, but by trade-offs.',
      'At midnight the clock face is not as solid as it looks.',
    ],
  },
];

import { HERALDS_LLM } from './llm/npcs';
import { HERALDS_FOREST } from './forest/npcs';
HERALDS.push(...HERALDS_LLM, ...HERALDS_FOREST);

export const heraldFor = (region: string) => HERALDS.find(h => h.region === region);
