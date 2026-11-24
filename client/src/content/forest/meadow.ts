// Lanternmeadow: the second realm of Hearthwood. A summer meadow of fireflies and market stalls.
// The frontend: React and Angular side by side, then testing and Playwright.
import type { Region, Boss } from '../types';
import { mc, hard, order, camp, boss } from '../dsl';
import { critter } from './hollow';

const S = 'specialist' as const;

const react1 = critter('ButterflyBlue', camp('lm-react', 'Flutter, the Butterfly of Many Parts', 'React basics', ['Components and JSX', 'Props', 'useState', 'Lists and keys', 'Events'], 'slime', [
  'A React component is a function that returns JSX describing the UI',
  'Props flow down from parent to child and are read-only inside the child',
  'const [count, setCount] = useState(0): calling setCount re-renders with the new value',
  'Lists need a stable key on each item (an id, not the index if the list can change)',
  'Events use camelCase: onClick={() => …}',
], [
  { ...mc('1', 'What is a React component?', ['A function that returns JSX describing a piece of UI', 'A CSS file', 'A database table', 'A browser extension'], 'Components compose into the whole page.'), why: ['A component is a stylesheet that React applies to one part of the page.', 'A component is a browser extension that React loads to draw the page.'] },
  { ...mc('2', 'Inside a child component, props are…', ['Read-only: the parent owns them', 'Freely editable', 'Global variables', 'Saved in localStorage'], 'To change them, the parent changes its state and passes new props.'), why: ['Props are editable inside the child, and the changes flow back up to the parent.', 'Props are global variables, so any component can read and change them.'] },
  { ...mc('3', 'What does useState(0) return?', ['A pair: the current value and a function to update it', 'Only the number 0', 'A promise', 'A DOM element'], 'const [count, setCount] = useState(0).'), why: ['useState(0) returns just the number 0; React updates it for you behind the scenes.', 'useState returns a promise that resolves to the value once the component renders.'] },
  { ...mc('4', 'Why does React want a key on items rendered from a list?', ['To match each item to its element between renders', 'For SEO', 'To sort the list', 'To style the items'], 'Stable keys keep state and focus attached to the right item.'), why: ['Keys help search engines read the list, so they matter mostly for SEO.', 'React sorts the list by key before drawing it, so keys set the order.'] },
  { ...mc('5', 'Which JSX attaches a click handler correctly?', ['<button onClick={() => setOpen(true)}>Open</button>', '<button onclick="setOpen(true)">Open</button>', '<button click={setOpen(true)}>Open</button>', '<button onClick={setOpen(true)}>Open</button>'], 'The last one calls setOpen during render, not on click.'), why: ['Lowercase onclick with a string is the React way, just like plain HTML.', 'Passing setOpen(true) straight to onClick is fine, because React waits for the click to run it.'] },
  { ...mc('6', 'In JSX, how do you set a CSS class?', ['className="card"', 'class="card"', 'css="card"', 'styleClass="card"'], 'class is a reserved word in JavaScript, so JSX uses className.'), why: ['JSX uses className because CSS files cannot read the word class.', 'class works in JSX too; className is just an older habit.'] },
  { ...mc('7', 'You call setCount(count + 1) twice in one click handler (count was 0). What is count after the re-render?', ['1', '2', '0', 'It throws'], 'Both calls read the same old count. Use setCount(c => c + 1) to add twice.', undefined, S), why: ['React adds both updates together, so count ends up as 2.', 'Calling setCount twice in one handler is not allowed, so React keeps 0.'] },
  { ...mc('8', 'How do you show something only when a condition is true?', ['{isOpen && <Menu />}', '<if isOpen><Menu /></if>', '{isOpen ? <Menu />}', '<Menu v-if="isOpen" />'], 'Plain JavaScript expressions inside braces.'), why: ['JSX has a built-in <if> tag that hides its children when the condition is false.', 'A ternary without the : part is allowed in JSX and shows the menu only when true.'] },
]));

const react2 = critter('Butterfly', camp('lm-hooks', 'Hook, the Dragonfly Who Remembers', 'React effects and data', ['useEffect and dependencies', 'Cleanup', 'Lifting state up', 'Context', 'useMemo and useCallback'], 'imp', [
  'useEffect runs after render; its dependency array says when to run it again',
  'Return a cleanup function from an effect to stop timers and subscriptions',
  'When two components need the same state, move it up to their closest common parent',
  'Context passes a value deep down the tree without threading props through every level',
  'useMemo caches a computed value; useCallback caches a function between renders',
], [
  { ...mc('1', 'useEffect(() => { … }, []) with an empty array runs…', ['Once after the first render (and cleanup on unmount)', 'On every render', 'Never', 'Before the component renders'], 'In development, Strict Mode runs it twice on purpose to find missing cleanups.'), why: ['An empty array means the effect has no limits, so it runs on every render.', 'An empty array runs the effect before the first render, to prepare the data.'] },
  { ...mc('2', 'Why return a function from useEffect?', ['To clean up: clear timers, unsubscribe, abort requests', 'To render children', 'To set the dependency array', 'React requires every effect to return JSX'], 'Cleanup runs before the next effect and on unmount.'), why: ['The returned function renders the children once the effect is done.', 'React needs every effect to return something, and returning a function sets the dependency array.'] },
  { ...mc('3', 'Two sibling components need the same selected item. What is the usual fix?', ['Lift the state to their parent and pass it down as props', 'Copy the state into both', 'Use a global variable', 'Store it in the URL hash only'], 'One source of truth.'), why: ['Copying the state into both siblings keeps them in sync automatically.', 'A global variable is the usual React way to share state between siblings.'] },
  { ...mc('4', 'What problem does React Context solve?', ['Passing a value to deeply nested components without prop drilling', 'Making components render faster', 'Fetching data from a server', 'Styling components'], 'Themes, the signed-in user and locale are typical uses.'), why: ['Context makes components render faster by skipping props.', 'Context is React\'s built-in way to fetch data from a server.'] },
  { ...mc('5', 'An effect uses userId but its dependency array is empty. What goes wrong?', ['It never re-runs when userId changes, so it shows stale data', 'It runs forever', 'It crashes at once', 'Nothing'], 'List every value from the component that the effect reads.', undefined, S), why: ['An empty array makes the effect run forever, over and over.', 'React crashes at once when an effect reads a value missing from the array.'] },
  { ...mc('6', 'When does useMemo help?', ['When an expensive calculation would otherwise rerun on every render', 'Always: wrap everything in it', 'To fetch data', 'To store state between page loads'], 'Measure first; memoising cheap work only adds noise.', undefined, S), why: ['useMemo helps everywhere, so it is best to wrap every value in it.', 'useMemo stores state between page loads, like localStorage.'] },
  { ...mc('7', 'A controlled input is one where…', ['Its value comes from React state and onChange updates that state', 'The browser alone keeps its value', 'It cannot be edited', 'It is disabled'], 'React state is the single source of truth for the field.'), why: ['A controlled input lets the browser keep the value, and React only reads it on submit.', 'A controlled input cannot be edited by the user, only by code.'] },
  { ...mc('8', 'You fetch data in an effect and the component unmounts before the reply. A clean fix is…', ['Abort the request (AbortController) in the effect\'s cleanup', 'Ignore it', 'Reload the page', 'Put the fetch in render'], 'Or use a data library (like TanStack Query) that handles it.', undefined, S), why: ['Ignoring it is fine, because React drops replies for unmounted components on its own.', 'Putting the fetch in render makes sure it finishes before the component unmounts.'] },
]));

const ng1 = critter('LanternGreen', camp('lm-angular', 'Glimmer, the Lantern-Bearer', 'Angular basics', ['Components and templates', 'Control flow (@if, @for)', 'Inputs and outputs', 'Services and dependency injection', 'Standalone components'], 'wizard', [
  'An Angular component is a class with a template and styles, declared with @Component',
  'Templates use @if, @for (with track) and @switch for control flow',
  'Data goes in through inputs and comes out through outputs (events)',
  'Services hold shared logic; Angular injects them with inject() or the constructor',
  'Standalone components import what they need directly, without NgModules',
], [
  { ...mc('1', 'How do you loop over items in a modern Angular template?', ['@for (item of items; track item.id) { … }', '<li v-for="item in items">', '{items.map(i => …)}', '@loop items'], 'track tells Angular how to keep each item\'s identity.'), why: ['Modern Angular templates use v-for, the same as Vue.', 'Angular templates loop with items.map inside braces, like JSX.'] },
  { ...mc('2', 'How does a parent pass data into a child component?', ['Through an input on the child', 'Through a global variable', 'Through localStorage', 'Through an output'], 'Outputs go the other way: child to parent.'), why: ['A parent passes data down through an output on the child.', 'A parent shares data with its child by saving it in localStorage.'] },
  { ...mc('3', 'What is a service usually for?', ['Shared logic or data, like calling an API, used by several components', 'Styling', 'The page title only', 'Unit test files'], 'Keep components thin; move logic into services.'), why: ['A service mainly holds the styles that several components share.', 'A service is where unit test files live in an Angular project.'] },
  { ...mc('4', 'Which line injects a service in a modern Angular component?', ['private api = inject(ApiService);', 'private api = new ApiService();', 'import api from ApiService;', 'private api = ApiService.get();'], 'The injector creates and shares instances for you.'), why: ['Creating it with new ApiService() is the modern way, because it skips the injector.', 'ApiService.get() returns the shared copy that Angular keeps for each service.'] },
  { ...mc('5', 'What is a standalone component?', ['A component that imports its own dependencies without an NgModule', 'A component with no template', 'A component that runs on the server only', 'A component that cannot have inputs'], 'Standalone is the default in recent Angular versions.'), why: ['A standalone component has no template, only logic.', 'A standalone component runs only on the server, apart from the browser.'] },
  { ...mc('6', 'Which template shows a message only when the list is empty?', ['@if (items.length === 0) { <p>Nothing yet</p> }', '<p *show="empty">Nothing yet</p>', '{items.length === 0 && <p>Nothing yet</p>}', '<p if="empty">Nothing yet</p>'], 'Built-in control flow blocks replaced *ngIf in new code.'), why: ['*show is the new built-in directive for hiding elements.', 'Angular templates use JSX expressions in braces to show things conditionally.'] },
  { ...mc('7', 'How does a child tell its parent that a button was clicked?', ['It emits an output, and the parent listens with (eventName)="…"', 'It changes the parent\'s input', 'It reloads the page', 'It writes to the console'], 'Data down, events up.'), why: ['The child changes the parent\'s input, and the parent notices the new value.', 'The child writes to the console, and the parent reads the console log.'] },
  { ...mc('8', '{{ price }} in a template is called…', ['Interpolation', 'Two-way binding', 'An output', 'A pipe'], 'It shows the value as text and updates when it changes.'), why: ['{{ price }} is two-way binding, so typing in it changes price.', '{{ price }} is a pipe that formats the price as money.'] },
]));

const ng2 = critter('LanternRed', camp('lm-signals', 'Ripple, the Pond Skater', 'Angular signals and RxJS', ['signal, computed, effect', 'RxJS Observables', 'HttpClient', 'The async pipe and toSignal', 'Change detection'], 'golem', [
  'signal(0) holds a value; read it by calling it; change it with set or update',
  'computed(() => …) derives a value and recalculates only when its signals change',
  'An Observable is a stream of values over time; nothing happens until someone subscribes',
  'HttpClient returns Observables; the async pipe or toSignal subscribes and cleans up for you',
  'OnPush and signals let Angular check only the components whose data changed',
], [
  { ...mc('1', 'How do you read the value of count = signal(3)?', ['count()', 'count.value', 'count.get', 'await count'], 'Calling the signal reads it and tracks the dependency.'), why: ['A signal is read through its .value property, like a Vue ref.', 'You await a signal to read it, because signals are asynchronous.'] },
  { ...mc('2', 'What does computed(() => price() * qty()) do?', ['Derives a value that updates when price or qty change', 'Runs once and never again', 'Sends an HTTP request', 'Creates a new component'], 'It is lazy and cached.'), why: ['computed runs once when created and then keeps that first value.', 'computed sends an HTTP request whenever price or qty change.'] },
  { ...mc('3', 'An Observable from HttpClient does nothing until…', ['Something subscribes to it', 'The page reloads', 'You call it like a function', 'The component is destroyed'], 'Observables are lazy; each subscription starts the request.'), why: ['An HttpClient Observable starts its request when the page reloads.', 'You start the request by calling the Observable like a function.'] },
  { ...mc('4', 'Why use the async pipe in a template?', ['It subscribes and unsubscribes automatically', 'It makes HTTP faster', 'It converts JSON to XML', 'It is required for every binding'], 'No forgotten subscriptions, no leaks.'), why: ['The async pipe makes HTTP requests faster by running them in parallel.', 'Every binding needs the async pipe, so Angular can read the value.'] },
  { ...mc('5', 'Which RxJS operator cancels the previous request when a new search term arrives?', ['switchMap', 'mergeMap', 'concatMap', 'tap'], 'switchMap keeps only the latest inner request.', undefined, S), why: ['mergeMap cancels the old request, since it merges only the newest one.', 'concatMap drops older requests and runs only the latest one.'] },
  { ...mc('6', 'What does count.update(n => n + 1) do?', ['Sets the signal to its old value plus one', 'Logs the value', 'Creates a second signal', 'Throws if count is 0'], 'update computes the next value from the current one.'), why: ['update logs the current value and then keeps it as it was.', 'update creates a second signal that holds the new value.'] },
  { ...mc('7', 'With OnPush change detection, a component is checked when…', ['Its inputs change, a signal it reads changes, or an event fires inside it', 'Every millisecond', 'Never', 'Only on page reload'], 'Fewer checks, faster apps.', undefined, S), why: ['OnPush checks the component every millisecond, but faster.', 'OnPush components are checked only when the page reloads.'] },
  { ...mc('8', 'toSignal(this.http.get(url)) gives you…', ['A signal that holds the latest value from the Observable', 'A Promise', 'A new HttpClient', 'A component'], 'Handy for using HTTP results in signal-based templates.', undefined, S), why: ['toSignal turns the Observable into a Promise that the template awaits.', 'toSignal creates a new HttpClient that keeps the latest value.'] },
], S));

const tests = critter('HeartGreen', camp('lm-tests', 'Doctor Clover, the Careful Frog', 'Testing and Playwright', ['The testing pyramid', 'Unit and end-to-end tests', 'Mocks and fakes', 'Playwright locators and auto-waiting', 'Flaky tests'], 'snake', [
  'Many fast unit tests, fewer integration tests, a few end-to-end tests',
  'A unit test checks one small piece in isolation; an end-to-end test drives the real app like a user',
  'Mocks and fakes stand in for slow or external things (APIs, time, payments)',
  'Playwright finds elements by role and text (getByRole, getByText) and waits for them automatically',
  'A flaky test sometimes passes and sometimes fails without code changes; fix the cause, do not just retry',
], [
  { ...mc('1', 'In the testing pyramid, which tests should you have the most of?', ['Fast unit tests', 'Manual tests', 'End-to-end tests', 'Load tests'], 'They are cheap to run and pinpoint failures.'), why: ['Manual tests should be the most common, because people notice more than code.', 'End-to-end tests should be the most common, as they cover everything at once.'] },
  { ...mc('2', 'What does an end-to-end test do?', ['Drives the whole app like a real user, through the browser', 'Checks one function alone', 'Measures CPU temperature', 'Formats the code'], 'Slow but the closest to reality.'), why: ['An end-to-end test checks one function alone, from start to end.', 'An end-to-end test formats the code from the first line to the last.'] },
  { ...mc('3', 'Why replace a payment API with a fake in tests?', ['Tests stay fast, free and predictable', 'Fakes are more correct than real APIs', 'Real APIs are illegal in tests', 'To make the tests fail'], 'Test your code, not someone else\'s server.'), why: ['Fakes are more correct than real APIs, so the tests become more accurate.', 'Calling real payment APIs is not allowed in tests by law.'] },
  { ...mc('4', 'Which Playwright locator is the most robust for a "Save" button?', ['page.getByRole("button", { name: "Save" })', 'page.locator("div > div:nth-child(3) > button")', 'page.locator("#btn-1234")', 'page.locator("xpath=/html/body/div[2]/button")'], 'Roles and names follow what the user sees and survive layout changes.'), why: ['An id like #btn-1234 is most robust, because ids never change.', 'A full XPath is most robust, since it points to one exact place in the page.'] },
  { ...mc('5', 'Why do Playwright tests rarely need manual sleeps?', ['Actions and web-first assertions wait automatically until elements are ready', 'Browsers are instant', 'Sleeps are forbidden by the browser', 'Tests run without a browser'], 'Fixed sleeps make tests slow and still flaky.'), why: ['Browsers are instant now, so elements are always ready at once.', 'Browsers forbid sleeps inside tests, so Playwright had to remove them.'] },
  { ...mc('6', 'Which assertion waits until a toast appears?', ['await expect(page.getByText("Saved")).toBeVisible()', 'expect(page.getByText("Saved")).toBe(true)', 'assert page.saved', 'await page.waitForTimeout(5000)'], 'Web-first assertions retry until the condition holds or time runs out.', undefined, S), why: ['toBe(true) waits for the toast, since getByText returns true once it is found.', 'A fixed waitForTimeout is the most reliable way to wait for a toast.'] },
  { ...mc('7', 'A test fails one run in ten with no code change. It is…', ['Flaky: find the cause (timing, shared state, order) and fix it', 'Fine: just add retries forever', 'A compiler bug', 'Proof the feature is broken'], 'Flaky tests teach people to ignore red builds.'), why: ['A test that fails one run in ten is fine as long as retries make it green.', 'A test that fails now and then proves the feature is broken every time.'] },
  { ...mc('8', 'Which Playwright tool lets you replay a failed run step by step, with snapshots?', ['The trace viewer', 'The linter', 'npm audit', 'The package lock'], 'Record traces on failure in CI and open them locally.', undefined, S), why: ['The linter replays failed runs step by step and shows a snapshot per line.', 'The package lock records each test run so you can replay it later.'] },
]));

export const meadow: Region = {
  id: 'hw-meadow',
  name: 'Lanternmeadow',
  subtitle: 'React, Angular and Testing',
  stat: 'Glow',
  theme: 24, style: 'wild', scene: 'meadow',
  subject: 'Frontend development with React and Angular, and testing (unit tests, end-to-end, Playwright)',
  tagline: 'Long grass, warm evenings, and a market of little stalls lit by jars of fireflies. Everything here is built to be seen.',
  quests: [react1, react2, ng1, ng2, tests],
  forges: [{
    id: 'lm-forge', name: 'The Firefly Stall', x: 0, y: 0,
    challenges: [
      { id: 'lmf-cart', lang: 'js', title: 'The Market Basket', prompt: 'Market stalls list items as { name, price, qty }.\n\nWrite `basketTotal(items)` returning the total price (price × qty, summed), rounded to 2 decimals as a number.\n\nbasketTotal([{ name: "jam", price: 2.5, qty: 2 }, { name: "bun", price: 1.2, qty: 1 }]) → 6.2',
        starter: 'function basketTotal(items) {\n  \n}\n',
        tests: 'assert(basketTotal([]) === 0, "empty basket is 0");\nassert(basketTotal([{ name: "jam", price: 2.5, qty: 2 }, { name: "bun", price: 1.2, qty: 1 }]) === 6.2, "jam and bun");\nassert(basketTotal([{ name: "pear", price: 0.1, qty: 3 }]) === 0.3, "rounded to cents");',
        hint: 'items.reduce((sum, i) => sum + i.price * i.qty, 0), then Math.round(total * 100) / 100.',
        solution: 'function basketTotal(items) {\n  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);\n  return Math.round(total * 100) / 100;\n}\n' },
      { id: 'lmf-group', lang: 'js', title: 'Sorting the Stalls', prompt: 'Write `groupBy(items, key)` returning an object that maps each value of item[key] to the array of items with that value, in their original order.\n\ngroupBy([{ k: "a" }, { k: "b" }, { k: "a" }], "k") → { a: [{ k: "a" }, { k: "a" }], b: [{ k: "b" }] }',
        starter: 'function groupBy(items, key) {\n  \n}\n',
        tests: 'assert(eq(groupBy([], "k"), {}), "empty");\nconst g = groupBy([{ k: "a", n: 1 }, { k: "b", n: 2 }, { k: "a", n: 3 }], "k");\nassert(eq(g, { a: [{ k: "a", n: 1 }, { k: "a", n: 3 }], b: [{ k: "b", n: 2 }] }), "grouped in order: " + JSON.stringify(g));',
        hint: 'Start with out = {}. For each item: (out[item[key]] ??= []).push(item).',
        solution: 'function groupBy(items, key) {\n  const out = {};\n  for (const item of items) (out[item[key]] ??= []).push(item);\n  return out;\n}\n' },
    ],
  }],
  bosses: [
    { ...boss('lm-flaky', 'Flicker', 'the Firefly Who Only Sometimes Glows', 'fw-firefly',
      'A firefly as big as a lantern hangs over the stalls. It glows. It does not. It glows again. Nobody can tell whether the market is open, and Flicker cannot tell either.',
      ['lm-tests', 'lm-hooks'], [
        { ...hard('h1', 'A Playwright test clicks "Buy" before the button is enabled and fails now and then. The best fix?', ['Use a locator action (it waits for the button to be enabled) instead of a raw timeout', 'Add waitForTimeout(3000)', 'Retry the whole suite three times', 'Delete the test'], 'Auto-waiting removes the race.'), why: ['A fixed waitForTimeout(3000) is the best fix, as it gives the button time to enable.', 'Retrying the whole suite three times removes the race for good.'] },
        { ...hard('h2', 'Two tests pass alone but fail when run together. Most likely cause?', ['They share state, like the same database row or a global variable', 'The computer is too fast', 'Playwright is broken', 'The tests are too short'], 'Isolate each test\'s data.'), why: ['The computer runs too fast, so tests overtake each other.', 'Short tests finish before Playwright is ready, so they fail together.'] },
        { ...hard('h3', 'An effect starts setInterval but never clears it. What happens after navigating away and back a few times?', ['Several intervals run at once, doing the work many times', 'Nothing', 'The interval stops by itself', 'React throws an error at once'], 'Return () => clearInterval(id) from the effect.'), why: ['An interval stops by itself when the component leaves the page.', 'React throws an error at once when an interval is not cleared.'] },
        { ...order('h4', 'Order a solid end-to-end test.', ['Arrange: open the page with known test data', 'Act: fill the form by role and label', 'Act: click "Save"', 'Assert: expect the success message to be visible'], 'Arrange, act, assert.'), why: ['You assert first, so you know the page is ready before acting.', 'Clicking Save comes before filling the form, so the test starts clean.'] },
      ], 140, 18), field: true, x: 30, y: 33 } as Boss,
    boss('lm-boss', 'Madame Lumina', 'the Moth Who Keeps the Lanterns', 'fw-moth',
      'Above the market, on a crescent of paper lanterns, rests a moth with wings like stained glass. She has lit every lantern by hand for a hundred summers, and she will not let a clumsy builder near them without a test.',
      ['lm-react', 'lm-hooks', 'lm-angular', 'lm-signals', 'lm-tests'], [
        { ...hard('h1', 'A React list uses the array index as key, and items can be removed. What can go wrong?', ['State (like a typed input) can stay with the wrong row after a removal', 'Nothing at all', 'The list renders twice as fast', 'React refuses to render it'], 'Use a stable id from the data.', undefined, S), why: ['Index keys make the list render twice as fast, with no downside.', 'React refuses to render lists that use the index as key.'] },
        { ...hard('h2', 'Which React snippet adds one to count twice in a single click?', ['setCount(c => c + 1); setCount(c => c + 1);', 'setCount(count + 1); setCount(count + 1);', 'count += 2;', 'setCount(count++);'], 'Updater functions see the latest pending value.', undefined, S), why: ['Calling setCount(count + 1) twice adds two, since each call reads the new count.', 'count += 2 changes the state directly, and React re-renders right away.'] },
        { ...hard('h3', 'In Angular, total = computed(() => price() * qty()). You call qty.set(3). When is total recalculated?', ['The next time total() is read', 'Never', 'Immediately on a timer', 'Only after a page reload'], 'computed is lazy and memoised.', undefined, S), why: ['computed recalculates at once on a timer as soon as qty changes.', 'computed values never recalculate after the first read.'] },
        { ...hard('h4', 'A search box fires a request on every keystroke and old replies overwrite new ones. Which RxJS pipe fixes it?', ['debounceTime then switchMap to the request', 'mergeMap only', 'tap only', 'map then concatMap with no debounce'], 'Wait for a pause, and cancel stale requests.', undefined, S), why: ['mergeMap alone keeps only the latest reply, so stale ones cannot arrive.', 'concatMap without debounce cancels the old request when a new key is pressed.'] },
        { ...hard('h5', 'Which Playwright line is most resistant to markup changes?', ['page.getByLabel("Email").fill("a@b.c")', 'page.locator("form > div:nth-child(2) input").fill("a@b.c")', 'page.locator("#input-17").fill("a@b.c")', 'page.mouse.click(310, 220)'], 'Labels are what users see.'), why: ['An id like #input-17 never changes, so it is the safest choice.', 'Clicking at fixed screen coordinates works on any layout.'] },
        { ...hard('h6', 'React and Angular both ask you to keep shared state…', ['In one place (a parent, a store or a service) and pass it to whoever needs it', 'Copied into every component', 'In the DOM', 'In CSS variables'], 'One source of truth, in any framework.'), why: ['Both frameworks copy state into every component so each one is independent.', 'Both frameworks keep shared state in the DOM, where every component can read it.'] },
      ], 200, 22),
  ],
};
