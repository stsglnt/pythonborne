// The Celestial Clocktower: frontend architecture and delivery. Patterns, state management, builds,
// monorepos and micro-frontends, CI/CD, Node basics and working with AI.
import type { Region } from '../types';
import { mc, hard, order, camp, boss } from '../dsl';

const S = 'specialist' as const, X = 'expert' as const;

const patterns = camp('ar-patterns', 'The Pattern-Weaver', 'Design patterns and principles in the frontend', ['Design / Architecture'], 'golem', [
  'SOLID in components and services; composition over inheritance',
  'Patterns you meet daily: observer, facade, adapter, strategy, decorator, singleton (DI)',
  'Container/presentational split; feature, UI, data-access and util layers',
  'Separation of concerns: keep business logic out of components',
], [
  mc('1', 'A "facade" service in front of a store and several APIs gives components…', ['One simple API that hides how state is fetched and stored', 'Faster rendering', 'A database', 'Global CSS'], 'Components stay ignorant of NgRx vs signals vs HTTP details.'),
  mc('2', 'RxJS observables are an implementation of which pattern?', ['Observer', 'Singleton', 'Factory', 'Adapter'], 'Subscribers are notified of new values pushed by the subject.'),
  mc('3', 'Wrapping a third-party chart library behind your own small interface is the…', ['Adapter (or anti-corruption layer) pattern', 'Singleton', 'Prototype', 'Visitor'], 'Swap the library later by rewriting one adapter.'),
  mc('4', 'Single Responsibility for an Angular component means…', ['It does one job (e.g. render a list), and data loading or business rules live elsewhere', 'It has one method', 'It is one file only', 'It has no inputs'], 'Fat components are hard to test and reuse.'),
  mc('5', 'Choosing a discount algorithm at runtime from interchangeable implementations is the…', ['Strategy pattern', 'Observer pattern', 'Facade', 'Builder'], 'Provide strategies with DI and pick by token or config.'),
  mc('6', 'Why "composition over inheritance" for UI components?', ['Small components combined through inputs, content projection and host directives stay flexible; deep inheritance trees are rigid', 'Inheritance is not allowed in TypeScript', 'Composition is faster at runtime', 'It is only a style preference'], 'Directive composition and content projection are Angular\'s composition tools.'),
  mc('7', 'Dependency Inversion in Angular looks like…', ['Components depend on an abstraction (an InjectionToken or abstract class), and DI provides the concrete implementation', 'Components create their dependencies with new', 'Importing implementations directly everywhere', 'Avoiding services'], 'It makes testing and swapping implementations easy.'),
  mc('8', 'Where should "an order over 1000 needs approval" logic live?', ['In a domain/service layer, not inside a template or component', 'In the CSS', 'In the router', 'In the HTTP interceptor'], 'Business rules belong where they can be tested without a browser.'),
], S);

const state = camp('ar-state', 'The Keeper of the Single Truth', 'State management', ['State management: services with signals, NgRx'], 'imp', [
  'Kinds of state: server cache, UI state, form state, URL state; where each should live',
  'Services with signals for simple shared state',
  'NgRx Store: actions, reducers, selectors, effects; unidirectional data flow',
  'NgRx Signal Store / component store for local feature state',
  'When a global store is overkill',
], [
  mc('1', 'In NgRx, reducers must be…', ['Pure functions: (state, action) => new state, with no side effects', 'Async functions that call APIs', 'Classes with injected services', 'Allowed to mutate state'], 'Side effects (HTTP) belong in effects.'),
  mc('2', 'What are NgRx selectors for?', ['Reading and deriving slices of state, memoised', 'Dispatching actions', 'Calling APIs', 'Routing'], 'Memoisation avoids recomputing derived data.'),
  mc('3', 'The current page and filters are best kept in…', ['The URL (route and query params), so they survive reloads and can be shared', 'localStorage only', 'A global variable', 'A cookie'], 'URL state gives deep links and back-button support for free.'),
  mc('4', 'When is a full NgRx Store overkill?', ['Small apps or features whose state is local or simple; a service with signals is enough', 'Never', 'When using signals', 'Always'], 'Adopt global store patterns when many distant parts need coordinated state.'),
  mc('5', 'Unidirectional data flow means…', ['State flows down to views; views send actions/events up; only reducers/updaters change state', 'Data can be changed anywhere', 'Two-way binding everywhere', 'The server pushes all state'], 'Predictable updates make debugging (and time-travel tools) possible.'),
  mc('6', 'Server data (lists from an API) is mostly…', ['A cache of the server\'s state, needing loading, error and refresh handling', 'Pure UI state', 'Form state', 'Constant'], 'resource()/httpResource or query libraries model this explicitly.'),
  mc('7', 'An NgRx effect typically…', ['Listens for an action, calls an API, and dispatches a success or failure action', 'Renders a component', 'Holds state', 'Replaces the router'], 'Effects isolate side effects from reducers.'),
  mc('8', 'A shared service exposing `readonly items = signal<Item[]>([])` publicly lets any component call items.set(...). Better:', ['Keep the writable signal private and expose items.asReadonly() plus methods that change it', 'Make it a global variable', 'Use any', 'Copy the array in every component'], 'Encapsulation keeps state changes in one place.'),
], S);

const build = camp('ar-build', 'The Bundler in the Gears', 'Build tools, bundling and optimisation', ['CI/CD: build', 'Configuration'], 'snake', [
  'Angular CLI builders: esbuild + Vite dev server (application builder) vs legacy webpack',
  'Tree shaking, code splitting, lazy chunks, minification, source maps',
  'Environment configuration and build-time vs runtime config',
  'Analysing bundles (source-map-explorer, esbuild metafile)',
], [
  mc('1', 'What is tree shaking?', ['Removing code that is never imported or used from the final bundle', 'Sorting imports', 'Compressing images', 'Deleting tests'], 'It relies on static ES module imports; side-effectful modules are harder to shake.'),
  mc('2', 'Modern Angular CLI builds use…', ['esbuild (with a Vite-based dev server) via the application builder', 'Only webpack', 'Grunt', 'Babel alone'], 'Builds got several times faster than the old webpack setup.'),
  mc('3', 'Code splitting means…', ['Breaking the app into chunks loaded on demand (lazy routes, @defer, dynamic import)', 'Splitting files by language', 'Using microservices', 'Minification'], 'Smaller initial download, faster first load.'),
  mc('4', 'Why ship source maps to an error tracker but maybe not publicly?', ['They let you read minified stack traces, but also expose your original source', 'They speed up the app', 'They are required by browsers', 'They contain passwords always'], 'Hidden source maps: generated but not referenced from the bundle.'),
  mc('5', 'Build-time environment files vs runtime config:', ['Build-time values are baked into the bundle (one build per environment); runtime config (e.g. a config.json fetched at startup) allows one build for all environments', 'They are identical', 'Runtime config is unsafe always', 'Build-time config can change after deploy'], 'Build once, deploy many is easier with runtime config.'),
  mc('6', 'A bundle suddenly grew by 300 KB. First step?', ['Analyse the bundle (stats/metafile) to see which import pulled it in', 'Delete random packages', 'Disable minification', 'Ignore it'], 'Often one convenience import drags in a whole library.'),
  mc('7', 'Why do built files get content hashes in their names (main.3fa9c1.js)?', ['So they can be cached forever; a change produces a new name', 'For security', 'To hide the code', 'Because of TypeScript'], 'index.html stays uncached and points to the current hashed files.'),
  mc('8', 'Minification does…', ['Shorten names, remove whitespace and dead code to shrink JavaScript', 'Encrypt the code', 'Convert TS to JS', 'Bundle CSS into JS'], 'Compression (gzip/brotli) on the server shrinks it further over the wire.'),
], S);

const mono = camp('ar-mono', 'The Federated Bell', 'Monorepos, libraries and micro-frontends', ['Design / Architecture'], 'golem', [
  'Monorepos (Nx): apps and libs, affected builds, caching, enforced module boundaries',
  'Library types: feature, UI, data-access, util',
  'Micro-frontends: module federation / native federation; when they help and their costs',
  'Versioning shared code; publishing libraries to npm',
], [
  mc('1', 'Main advantage of an Nx-style monorepo for several Angular apps?', ['Shared code with atomic changes, plus affected-only builds/tests and caching', 'Each app gets its own Git history', 'No CI needed', 'Faster browsers'], 'Module boundary rules stop libraries from importing each other in a tangle.'),
  mc('2', '"affected" commands (nx affected -t test) run…', ['Only the projects impacted by the current changes', 'Everything always', 'Only E2E tests', 'Only the app that failed last time'], 'Big repos stay fast in CI.'),
  mc('3', 'Micro-frontends make most sense when…', ['Several independent teams must deploy parts of one product separately', 'One small team builds a small app', 'You want fewer moving parts', 'You need SEO'], 'Costs: duplicated dependencies, consistency, version skew, more infrastructure.'),
  mc('4', 'Module federation lets…', ['An app load code (remotes) built and deployed separately at runtime, sharing dependencies', 'Two apps share a database', 'Angular run on the server', 'CSS be federated'], 'Native federation brings the same idea to esbuild builds.'),
  mc('5', 'A "data-access" library typically contains…', ['Services, state and API clients for a domain, no UI', 'Buttons and inputs', 'Routes only', 'Images'], 'UI libs hold presentational components; util libs hold pure helpers.'),
  mc('6', 'Why enforce module boundaries with tags/lint rules?', ['To keep dependencies flowing one way (feature → data-access → util) and prevent cycles', 'For faster builds only', 'To hide code from developers', 'It is required by npm'], 'Architecture decays without automated rules.'),
  mc('7', 'Semantic versioning: going from 2.4.1 to 3.0.0 signals…', ['A breaking change', 'A bug fix', 'A new backwards-compatible feature', 'Nothing in particular'], 'MAJOR.MINOR.PATCH.'),
  mc('8', 'Biggest risk when micro-frontends each bundle their own Angular version?', ['Large downloads and runtime conflicts; share singletons or align versions', 'Better performance', 'Simpler debugging', 'None'], 'Shared dependency configuration is the hard part.'),
], X);

const cicd = camp('ar-cicd', 'The Conductor of Pipelines', 'CI/CD and release practices', ['CI/CD', 'Engineering processes'], 'imp', [
  'Pipeline stages: install (cached), lint, test, build, deploy; fail fast',
  'Preview environments per pull request; trunk-based development',
  'Feature flags, canary releases, blue-green deploys, rollbacks',
  'npm: lockfiles, npm ci, semver ranges',
  'Engineering process: code review, Definition of Done, small batches',
], [
  mc('1', 'Why use `npm ci` instead of `npm install` in CI?', ['It installs exactly what the lockfile says, from a clean state, and fails if they disagree', 'It is the only command that works offline', 'It updates all packages', 'It skips devDependencies always'], 'Reproducible builds.'),
  mc('2', 'A feature flag lets you…', ['Deploy code turned off, then enable it for some or all users without a new deploy', 'Skip tests', 'Remove code from the bundle', 'Encrypt features'], 'Clean up old flags, or they become permanent complexity.'),
  mc('3', 'A canary release means…', ['Rolling a new version out to a small share of users first and watching metrics', 'Releasing on Fridays', 'Releasing without tests', 'Deploying to all users at once'], 'Roll back fast if errors rise.'),
  mc('4', 'Preview deployments for each pull request help with…', ['Reviewing real behaviour (and running E2E) before merging', 'Saving money', 'Skipping code review', 'Avoiding builds'], 'Product and design can review the change, not just the code.'),
  mc('5', 'Blue-green deployment means…', ['Two identical environments; switch traffic to the new one, keep the old for instant rollback', 'Deploying twice a day', 'A colour scheme', 'Testing in production only'], 'It removes downtime during the switch.'),
  mc('6', '`"^2.4.0"` in package.json allows…', ['Any 2.x.y version at or above 2.4.0', 'Only 2.4.0', 'Any version', 'Only 2.4.x'], '~2.4.0 would allow only patch updates. The lockfile pins the exact version.'),
  mc('7', 'Trunk-based development means…', ['Everyone integrates small changes into the main branch often, behind flags if needed', 'Long-lived feature branches for months', 'No branches ever', 'Only the lead merges'], 'Fewer painful merges, faster feedback.'),
  mc('8', 'Why cache node_modules (or the npm cache) in CI?', ['To make installs much faster on every run', 'For security', 'To skip tests', 'Caching is forbidden in CI'], 'Key the cache on the lockfile hash.'),
], S);

const node = camp('ar-node', 'The Engine Beneath', 'Node.js basics for frontend engineers', ['NodeJS'], 'snake', [
  'Node runs JavaScript outside the browser: its event loop and libuv thread pool',
  'CommonJS vs ES modules in Node; package.json type, exports field',
  'npm scripts, npx, global vs local tools',
  'A Backend-for-Frontend (BFF) in Node; SSR servers (Angular SSR uses Express or a similar server)',
], [
  mc('1', 'What does Node.js give JavaScript that the browser doesn\'t?', ['File system, processes and network servers through its APIs', 'The DOM', 'CSS', 'window.alert'], 'It\'s V8 plus libuv plus system APIs.'),
  mc('2', '`"type": "module"` in package.json makes `.js` files…', ['ES modules (import/export) instead of CommonJS (require)', 'TypeScript', 'Browser-only', 'JSON'], '.mjs and .cjs force one or the other per file.'),
  mc('3', 'Why run tools through npm scripts (`npm run lint`)?', ['They use the project\'s local versions from node_modules/.bin, the same for everyone', 'They are faster than the binaries', 'They avoid installing anything', 'They run in the browser'], 'npx runs a local (or temporary) package binary directly.'),
  mc('4', 'A Backend-for-Frontend is…', ['A small server tailored to one frontend, shaping and aggregating APIs for it', 'A CSS framework', 'A database', 'A testing tool'], 'It can also keep secrets and tokens off the browser.'),
  mc('5', 'Blocking Node\'s event loop with a long synchronous loop…', ['Delays every other request the server is handling', 'Is fine, Node is multithreaded for JS', 'Only slows that one request', 'Crashes the browser'], 'Offload CPU-heavy work to worker threads or another service.'),
  mc('6', 'The `exports` field in a package.json…', ['Defines which entry points (and conditions like import/require) a package exposes', 'Lists the package authors', 'Exports environment variables', 'Is ignored by Node'], 'Deep imports not listed there are blocked.'),
  mc('7', 'Where does Angular SSR run your app on the server?', ['In a Node server (e.g. Express) that renders routes to HTML', 'In the browser', 'In a Web Worker', 'In the database'], 'Static prerendering runs at build time instead.'),
  mc('8', 'devDependencies vs dependencies for a frontend app:', ['devDependencies are build/test tools; dependencies end up in the shipped app', 'devDependencies are shipped to users', 'They are the same', 'dependencies are only for Node'], 'For apps, the bundler decides what actually ships; the split mainly matters for libraries.'),
], S);

const ai = camp('ar-ai', 'The Automaton Scribe', 'Working with GenAI as a frontend engineer', ['GenAI Productivity', 'Processes'], 'imp', [
  'Giving AI assistants context: relevant files, constraints, examples, the expected output',
  'Reviewing AI-written code like a junior colleague\'s: tests, security, licences',
  'Risks: hallucinated APIs, outdated framework versions, leaking secrets or private code',
  'Good uses: boilerplate, tests, refactoring with tests, explaining unfamiliar code',
], [
  mc('1', 'The best way to get useful code from an AI assistant:', ['Give it context (relevant code, versions, constraints) and say exactly what output you expect', 'Ask in one vague sentence', 'Never show it code', 'Ask it to "make it better"'], 'Specific requests with examples beat clever wording.'),
  mc('2', 'An AI suggests an Angular API you\'ve never seen. You should…', ['Check the official docs for your version before using it', 'Trust it, it is always right', 'Copy it into production', 'Rewrite your app around it'], 'Models can invent APIs or mix versions (NgModule-era vs standalone, old RxJS).'),
  mc('3', 'Pasting customer data or API keys into a public AI tool is…', ['A data leak risk: follow your company policy and keep secrets out', 'Fine if you delete the chat', 'Required for good answers', 'Encrypted automatically'], 'Use approved tools and redact sensitive data.'),
  mc('4', 'AI-written code should be reviewed…', ['Like any other code: run it, test it, check security and edge cases', 'Not at all', 'Only for formatting', 'Only by the AI itself'], 'You own what you merge.'),
  mc('5', 'A good task to hand to an AI assistant:', ['Writing unit tests for an existing, well-understood function, then reviewing them', 'Deciding the product strategy', 'Approving its own pull request', 'Choosing security policies alone'], 'Boilerplate and tests are a sweet spot; judgment calls stay with people.'),
  mc('6', 'The AI\'s refactor passes the existing tests. Is it safe to merge?', ['Only as safe as the tests are thorough; review the diff for behaviour changes', 'Always', 'Never', 'Only on Fridays'], 'Weak tests make every refactor (human or AI) risky.'),
  mc('7', 'Why mention your framework versions in a prompt (e.g. "Angular 20, standalone, signals")?', ['So the answer uses current APIs instead of outdated patterns', 'It makes answers shorter', 'It is required by law', 'It changes nothing'], 'Training data contains many older versions.'),
  mc('8', 'Using AI to understand an unfamiliar codebase works best when you…', ['Ask focused questions about specific files and verify answers by reading the code', 'Ask it to summarise everything at once and trust it', 'Avoid reading the code yourself', 'Only ask about naming'], 'Treat explanations as hypotheses to confirm.'),
], S);

export const clocktowerRegion: Region = {
  id: 'ar-clocktower',
  name: 'The Celestial Clocktower',
  subtitle: 'Architecture and Delivery',
  stat: 'Architecture',
  theme: 19, style: 'castle', scene: 'clocktower',
  subject: 'Frontend architecture: patterns, state, builds, monorepos, CI/CD, Node and AI-assisted work',
  tagline: 'Under a blood-red moon the great clock ticks for every team at once. Its gears were designed; nothing here grew by accident.',
  quests: [patterns, state, build, mono, cicd, node, ai],
  forges: [{
    id: 'ar-forge', name: 'The Clockwork Anvil', x: 0, y: 0,
    challenges: [
      { id: 'af-reducer', lang: 'js', title: 'The Pure Gear', prompt: 'Write a pure reducer `cartReducer(state, action)` for a cart `{ items: [] }` with actions:\n- { type: "add", item: { id, qty } }: adds the item, or increases qty if the id exists\n- { type: "remove", id }\n- anything else: return the same state object\nNever mutate the incoming state.',
        starter: 'function cartReducer(state, action) {\n  \n}\n',
        tests: 'const s0 = Object.freeze({ items: Object.freeze([]) });\nconst s1 = cartReducer(s0, { type: "add", item: { id: "a", qty: 1 } });\nassert(eq(s1.items, [{ id: "a", qty: 1 }]), "add");\nconst s2 = cartReducer(s1, { type: "add", item: { id: "a", qty: 2 } });\nassert(eq(s2.items, [{ id: "a", qty: 3 }]) && s1.items[0].qty === 1, "merge qty without mutating");\nconst s3 = cartReducer(s2, { type: "remove", id: "a" });\nassert(eq(s3.items, []), "remove");\nassert(cartReducer(s3, { type: "noop" }) === s3, "unknown actions return the same state");',
        hint: 'Use map/filter and spreads: { ...state, items: state.items.map(i => i.id === id ? { ...i, qty: i.qty + n } : i) }.',
        solution: 'function cartReducer(state, action) {\n  switch (action.type) {\n    case "add": {\n      const { id, qty } = action.item;\n      const exists = state.items.some(i => i.id === id);\n      const items = exists\n        ? state.items.map(i => (i.id === id ? { ...i, qty: i.qty + qty } : i))\n        : [...state.items, { id, qty }];\n      return { ...state, items };\n    }\n    case "remove":\n      return { ...state, items: state.items.filter(i => i.id !== action.id) };\n    default:\n      return state;\n  }\n}\n' },
      { id: 'af-semver', lang: 'js', title: 'Versions on the Dial', prompt: 'Write `satisfiesCaret(version, range)` for caret ranges like "^2.4.0": true if version has the same MAJOR and is >= the range version. (For a 0 major, keep it simple and still compare as above.)\n\nsatisfiesCaret("2.7.1", "^2.4.0") → true\nsatisfiesCaret("3.0.0", "^2.4.0") → false',
        starter: 'function satisfiesCaret(version, range) {\n  \n}\n',
        tests: 'assert(satisfiesCaret("2.7.1", "^2.4.0") === true, "newer minor");\nassert(satisfiesCaret("2.4.0", "^2.4.0") === true, "exact");\nassert(satisfiesCaret("2.3.9", "^2.4.0") === false, "too old");\nassert(satisfiesCaret("3.0.0", "^2.4.0") === false, "next major");\nassert(satisfiesCaret("2.10.0", "^2.9.5") === true, "numeric, not string, comparison");',
        hint: 'Parse both into numbers with split(".").map(Number), require equal major, then compare minor and patch.',
        solution: 'function satisfiesCaret(version, range) {\n  const [a, b, c] = version.split(".").map(Number);\n  const [x, y, z] = range.replace("^", "").split(".").map(Number);\n  if (a !== x) return false;\n  if (b !== y) return b > y;\n  return c >= z;\n}\n' },
      { id: 'af-flags', lang: 'js', title: 'The Canary\'s Share', prompt: 'Write `isEnabled(flag, userId)` for a percentage rollout. `flag` is `{ name, percent }`. Hash the string `flag.name + ":" + userId` to a number from 0 to 99 (any deterministic hash) and return hash < percent. The same user must always get the same answer.',
        starter: 'function isEnabled(flag, userId) {\n  \n}\n',
        tests: 'const f = { name: "new-cart", percent: 30 };\nassert(isEnabled(f, "u1") === isEnabled(f, "u1"), "deterministic");\nassert(isEnabled({ name: "x", percent: 0 }, "u1") === false, "0% is off");\nassert(isEnabled({ name: "x", percent: 100 }, "u1") === true, "100% is on");\nlet on = 0;\nfor (let i = 0; i < 2000; i++) if (isEnabled(f, "user" + i)) on++;\nassert(on > 400 && on < 800, "roughly 30% of users, got " + on);',
        hint: 'A simple string hash: let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 100 < percent.',
        solution: 'function isEnabled(flag, userId) {\n  let h = 0;\n  for (const ch of flag.name + ":" + userId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;\n  return h % 100 < flag.percent;\n}\n' },
    ],
  }],
  bosses: [boss('ar-boss', 'The Astral Architect', 'Who Drew the Clock Before the City', 'ng-astral',
    'At the top of the clocktower, among gears the size of houses, waits the one who designed the whole city. It wants to know whether you could have drawn it too.',
    ['ar-patterns', 'ar-state', 'ar-build', 'ar-mono', 'ar-cicd', 'ar-node', 'ar-ai'], [
      hard('h1', 'What is wrong with this reducer?', ['It mutates state, so change detection and memoised selectors won\'t notice the change', 'It should be async', 'Reducers can\'t use push', 'Nothing'], 'Return a new object: { ...state, items: [...state.items, action.item] }.', 'on(addItem, (state, { item }) => {\n  state.items.push(item);\n  return state;\n})', S),
      hard('h2', 'Three teams, one product, independent release cycles, different tech stacks for parts of the page. Which architecture fits?', ['Micro-frontends with a shared shell', 'One big NgModule', 'A single team monolith with weekly merges', 'Server-side templates only'], 'Pay the coordination cost only when team independence is worth it.', undefined, X),
      hard('h3', 'An app is built once per environment with secrets in environment.prod.ts. What is the problem?', ['Anything in the bundle is public: secrets don\'t belong in frontend code at all', 'The build is slower', 'TypeScript can\'t read it', 'Nothing'], 'Keep secrets on servers or a BFF; the browser can read every byte you ship.', undefined, S),
      hard('h4', 'An import pulls the whole of lodash into the bundle. Better?', ['Import specific functions (lodash-es with named imports) or write the small helper yourself', 'Disable tree shaking', 'Inline lodash in index.html', 'Nothing can be done'], 'Tree shaking needs ES module builds and named imports.', 'import _ from "lodash";\nconst x = _.debounce(fn, 300);', S),
      hard('h5', 'A feature lib imports from another feature lib, which imports back from the first. The fix?', ['Extract the shared part into a lower-level lib (data-access or util) both depend on', 'Merge everything into one lib', 'Use relative paths', 'Ignore the lint rule'], 'Dependencies should flow one way.', undefined, X),
      hard('h6', 'A canary release at 5% shows twice the error rate of the old version. Next step?', ['Roll back (or turn the flag off) and investigate before widening', 'Increase to 100% to get more data', 'Ignore it, 5% is small', 'Delete the logs'], 'Canaries exist exactly to catch this.', undefined, S),
      hard('h7', 'An AI assistant produced a component using NgModule declarations and *ngIf in your Angular 20 standalone codebase. Best response?', ['Ask again with the versions and conventions stated, or adapt it to standalone + @if yourself', 'Merge it as is', 'Convert the whole app to NgModules', 'Ban AI tools'], 'Stating versions and conventions up front avoids most of this.', undefined, S),
      order('h8', 'Order a sensible CI pipeline for a pull request.', ['Restore the dependency cache and run npm ci', 'Lint and type-check', 'Run unit tests', 'Build the production bundle', 'Deploy a preview environment', 'Run E2E smoke tests against the preview'], 'Cheapest, fastest checks first; expensive ones only once the basics pass.', S),
    ], 260, 35)],
};
