// The Clinic of the Last Vigil: testing and code quality, from unit tests to E2E, linting,
// refactoring and the browser's developer tools.
import type { Region } from '../types';
import { mc, hard, order, camp, boss } from '../dsl';

const S = 'specialist' as const, X = 'expert' as const;

const basics = camp('qa-basics', 'The Orderly of Doubles', 'Testing fundamentals', ['Classical and mockist testing', 'Types of testing', 'BDD, TDD', 'Unit testing', 'Test coverage vs code coverage', 'Black box and white box', 'Smoke test', 'F.I.R.S.T principles'], 'slime', [
  'The test pyramid (many unit, fewer integration, few E2E) and the testing trophy',
  'Test doubles: dummy, stub, spy, mock, fake; classical vs mockist style',
  'TDD (red, green, refactor) and BDD (given/when/then)',
  'Code coverage vs test coverage; black box vs white box; smoke tests',
  'F.I.R.S.T: fast, isolated, repeatable, self-validating, timely',
], [
  mc('1', 'Stub vs mock:', ['A stub returns canned answers; a mock also verifies how it was called', 'They are identical', 'A mock is a real implementation', 'A stub records calls and fails tests'], 'Mockist tests verify interactions; classical tests verify resulting state.'),
  mc('2', 'The TDD cycle is…', ['Red (failing test), green (make it pass), refactor', 'Write code, then tests, then deploy', 'Green, red, refactor', 'Refactor first'], 'Small steps keep the design honest.'),
  mc('3', '100% code coverage proves…', ['Every line ran during tests, not that the behaviour is correct', 'There are no bugs', 'All requirements are tested', 'The code is fast'], 'Coverage shows what is not tested; it can\'t prove quality.'),
  mc('4', 'A smoke test is…', ['A quick check that the most important paths work at all after a deploy', 'A load test', 'A security audit', 'A test of CSS'], 'If the smoke test fails, deeper testing isn\'t worth running yet.'),
  mc('5', 'Black-box testing means…', ['Testing through the public interface without looking at the internals', 'Testing with the screen off', 'Testing private methods directly', 'Testing in production'], 'White-box tests use knowledge of the implementation.'),
  mc('6', 'The "I" in F.I.R.S.T stands for…', ['Isolated (independent): tests don\'t depend on each other or on order', 'Integrated', 'Immediate', 'Incremental'], 'A test that passes only after another test ran is a time bomb.'),
  mc('7', 'BDD-style test names read like…', ['Given a logged-out user, when they open /admin, then they are redirected to /login', 'test1, test2', 'adminTestFinal', 'checkStuff'], 'Behaviour-focused names double as documentation.'),
  mc('8', 'Why the test pyramid?', ['Unit tests are fast and cheap, so have many; E2E tests are slow and brittle, so have fewer', 'E2E tests should be most numerous', 'Only unit tests matter', 'It is about folder structure'], 'Some teams prefer the "trophy" with more integration tests; the cost logic is the same.'),
]);

const jest = camp('qa-jest', 'The Mock-Stitcher', 'Jest/Vitest: mocking, async code and debugging tests', ['Testing tools: Jest, Mocha, Karma, coverage (Istanbul)', 'Jest: mocking modules and functions, asynchronous code, debugging tests'], 'imp', [
  'describe/it/expect, toBe vs toEqual, beforeEach and test isolation',
  'jest.fn / vi.fn spies, mockReturnValue, mockResolvedValue, module mocking',
  'Testing async code: await, resolves/rejects, fake timers',
  'Snapshot tests: when they help and when they rot',
  'Karma is deprecated; Angular moved to Jest/Vitest-style runners',
], [
  mc('1', '`toBe` vs `toEqual`:', ['toBe checks identity (Object.is); toEqual checks deep equality', 'They are the same', 'toEqual checks identity', 'toBe only works on strings'], 'expect({ a: 1 }).toBe({ a: 1 }) fails; toEqual passes.'),
  mc('2', 'How do you test a function that waits 5 seconds without waiting 5 seconds?', ['Fake timers (jest.useFakeTimers / vi.useFakeTimers) and advance them', 'Increase the test timeout', 'Skip the test', 'Use setTimeout(0)'], 'Advance with advanceTimersByTime(5000).'),
  mc('3', 'What does `const fn = vi.fn().mockResolvedValue(42)` create?', ['A spy that returns a promise resolving to 42 and records its calls', 'A real network call', 'A constant 42', 'A fake timer'], 'Then expect(fn).toHaveBeenCalledWith(...).'),
  mc('4', 'Forgetting `await` (or return) on an async assertion makes the test…', ['Pass before the assertion runs, so it can miss failures', 'Fail always', 'Run twice', 'Timeout always'], 'await expect(promise).rejects.toThrow("...")'),
  mc('5', 'When do snapshot tests become a problem?', ['When they are huge and people update them without reading, so they assert nothing', 'Always', 'Never', 'Only for CSS'], 'Keep snapshots small and focused.'),
  mc('6', 'Why reset mocks between tests (beforeEach / restoreMocks)?', ['So call counts and fake behaviour don\'t leak from one test into another', 'For speed only', 'To delete files', 'It\'s required by TypeScript'], 'Isolation again.'),
  mc('7', 'Mocking a whole module (e.g. an API client) in Jest/Vitest:', ['jest.mock("./api") / vi.mock("./api") replaces its exports with mocks', 'Edit node_modules', 'Delete the import', 'Use a real server in every unit test'], 'Then configure the mocked functions per test.'),
  mc('8', 'Status of Karma for Angular projects:', ['Deprecated; new projects use other runners (Vitest or Jest-based setups, Web Test Runner)', 'The only supported runner', 'Required for E2E', 'Merged into Playwright'], 'Migrating usually means moving specs to a Jest/Vitest-compatible API.'),
], S);

const ng = camp('qa-angular', 'The TestBed Physician', 'Testing Angular', ['Angular: TestBed and fixtures, async logic, performance', 'Testing directives', 'Test Harness Angular CDK'], 'golem', [
  'TestBed.configureTestingModule, createComponent, fixture.detectChanges()',
  'Querying the DOM: fixture.nativeElement, debugElement.query(By.css(...))',
  'fakeAsync/tick/flush vs waitForAsync; testing signals',
  'HttpTestingController (provideHttpClientTesting) to flush fake responses',
  'Component harnesses from the CDK for robust tests',
], [
  mc('1', 'After changing an input in a component test, why call `fixture.detectChanges()`?', ['Tests don\'t run change detection automatically, so the DOM won\'t update until you do', 'It resets the component', 'It runs the HTTP calls', 'It is only needed in production'], 'ComponentFixtureAutoDetect or signals with await fixture.whenStable() are alternatives.'),
  mc('2', 'What does `fakeAsync` with `tick(300)` let you do?', ['Simulate the passing of time for timers and debounce inside the test zone', 'Run the test in a worker', 'Make HTTP calls real', 'Skip change detection'], 'flush() runs all pending timers.'),
  mc('3', 'How do you test a service that uses HttpClient without a server?', ['provideHttpClientTesting() and HttpTestingController: expectOne(url).flush(data)', 'Mock window.fetch only', 'Call the real API', 'You can\'t'], 'Finish with httpMock.verify() to catch unexpected requests.'),
  mc('4', 'Why use a CDK component harness (e.g. MatButtonHarness)?', ['Tests talk to the component through a stable API instead of fragile DOM selectors', 'They render faster', 'They are required for coverage', 'They mock HTTP'], 'Internal DOM changes in the library don\'t break your tests.'),
  mc('5', 'Testing an attribute directive is easiest by…', ['Declaring a small host component in the test that uses the directive', 'Instantiating the directive with new', 'Testing it only in E2E', 'Snapshotting the whole app'], 'The host component gives the directive a real element.'),
  mc('6', 'A component injects a service. In the test you want a fake. Use…', ['providers: [{ provide: RealService, useValue: fakeService }] in the testing module', 'Edit the component', 'Global variables', 'jest.mock("@angular/core")'], 'DI makes swapping implementations trivial.'),
  mc('7', 'How do you read the text rendered by a component in a test?', ['fixture.nativeElement.querySelector("h1").textContent', 'fixture.text()', 'component.template', 'document.title'], 'debugElement.query(By.css("h1")) gives an Angular-aware wrapper.'),
  mc('8', 'What should a good component test assert?', ['What the user sees and what the component emits, not private implementation details', 'Every private field', 'The exact CSS', 'That Angular works'], 'Tests that mirror behaviour survive refactoring.'),
], S);

const e2e = camp('qa-e2e', 'The Sleepwalker of Flows', 'End-to-end testing, flakiness and mutation testing', ['E2E testing in general', 'Cypress, Protractor, Playwright', 'Mutation testing', 'Project testing strategy: approach, types, release verification, CI/CD pipeline'], 'imp', [
  'E2E: drive a real browser through real user flows (Playwright, Cypress; Protractor is dead)',
  'Selectors that survive refactoring (roles, labels, data-testid)',
  'Flaky tests: causes (timing, shared data, order) and fixes (auto-waiting, isolation)',
  'Mutation testing (Stryker) to measure how good the tests are',
  'A testing strategy: what runs on every commit, before release, after deploy',
], [
  mc('1', 'Which selector is most robust in an E2E test?', ['page.getByRole("button", { name: "Save" })', '"div > div:nth-child(3) > span"', '".btn-x93fa"', 'XPath with absolute positions'], 'Role and label selectors match what users see and are good for accessibility too.'),
  mc('2', 'A test sometimes fails with no code change. Most common cause?', ['Timing: asserting before the app finished updating, or tests sharing data', 'The CPU is broken', 'TypeScript', 'Too many comments'], 'Use auto-waiting assertions and isolate test data.'),
  mc('3', 'What does mutation testing measure?', ['Whether tests fail when the code is deliberately broken (mutants killed)', 'Code coverage', 'Performance', 'Bundle size'], 'Surviving mutants reveal assertions that are too weak.'),
  mc('4', 'Protractor today:', ['Deprecated and unmaintained; use Playwright or Cypress', 'The Angular default', 'Required for zone.js', 'Built into the CLI'], 'ng e2e can be configured with other runners.'),
  mc('5', 'Why not cover every edge case with E2E tests?', ['They are slow and brittle; edge cases belong in unit/integration tests', 'Browsers can\'t test edge cases', 'E2E tests can\'t assert', 'They are too fast'], 'Keep E2E for critical user journeys.'),
  mc('6', 'Playwright auto-waiting means…', ['Actions wait for elements to be visible, enabled and stable before acting', 'Tests run in slow motion', 'You must add sleep() everywhere', 'Only waits for network'], 'Hard-coded sleeps are a flakiness smell.'),
  mc('7', 'A sensible pipeline order:', ['Lint and unit tests on every commit; integration/E2E before merge or release; smoke tests after deploy', 'E2E first, lint last', 'Only manual testing', 'Tests only on Fridays'], 'Fast feedback first, expensive checks later.'),
  mc('8', 'How should E2E tests get their data?', ['Each test creates (or seeds) its own data, so tests can run in any order', 'Share one admin account and its state', 'Use production data', 'Depend on the previous test'], 'Isolation again, now at the data level.'),
], S);

const lint = camp('qa-lint', 'The Linter of Souls', 'Linting, formatting, conventions and quality metrics', ['Code conventions', 'Static code analysis: ESLint', 'Code linting: eslint, stylelint', 'Static type checking', 'Code quality metrics', 'SonarQube'], 'snake', [
  'ESLint (with typescript-eslint, angular-eslint) vs Prettier: logic rules vs formatting',
  'Shared configs and team conventions; style guides (Angular style guide)',
  'Stylelint for CSS, pre-commit hooks (husky, lint-staged)',
  'Metrics: cyclomatic complexity, duplication, maintainability; SonarQube quality gates',
], [
  mc('1', 'ESLint vs Prettier:', ['ESLint finds code problems (bugs, bad patterns); Prettier only formats', 'They are the same', 'Prettier finds bugs', 'ESLint only formats'], 'Let Prettier own formatting and turn off ESLint\'s formatting rules.'),
  mc('2', 'Cyclomatic complexity counts…', ['Independent paths through a function (roughly, branches + 1)', 'Lines of code', 'Number of files', 'Comments'], 'High complexity means harder testing and understanding.'),
  mc('3', 'What does a SonarQube quality gate do?', ['Fails a build when new code breaks thresholds (coverage, bugs, duplication, smells)', 'Formats code', 'Deploys the app', 'Writes tests'], 'Focus gates on new code so legacy debt doesn\'t block every PR.'),
  mc('4', 'Why run linters in a pre-commit hook (husky + lint-staged)?', ['To catch problems before they reach the repository, only on changed files', 'To slow commits down', 'To push automatically', 'To skip CI'], 'CI still runs the full check; hooks just shorten the feedback loop.'),
  mc('5', 'What does Stylelint check?', ['CSS/SCSS: errors, bad patterns and conventions', 'TypeScript types', 'HTTP headers', 'Accessibility only'], 'E.g. invalid properties, duplicate selectors, disallowed units.'),
  mc('6', 'Static type checking (TypeScript strict) catches…', ['Whole classes of bugs before running the code, like calling a method on possibly undefined', 'All runtime bugs', 'Performance issues', 'Style issues only'], 'It complements tests; it doesn\'t replace them.'),
  mc('7', 'A team convention that "the linter decides" helps code review by…', ['Removing style debates so reviews focus on logic and design', 'Removing the need for review', 'Making code slower', 'Hiding bugs'], 'Automate everything that can be automated.'),
  mc('8', 'Duplication metrics flag…', ['Copy-pasted blocks that should probably share one implementation', 'Repeated variable names', 'Long files only', 'Unused imports only'], 'Duplication isn\'t always wrong, but every copy must be fixed separately.'),
], S);

const refactor = camp('qa-refactor', 'The Surgeon of Smells', 'Code smells, refactoring and code review', ['Refactoring: what and goals', 'Refactoring techniques: composing methods, moving features, organizing data, simplifying conditionals and method calls, generalization', 'Code smells', 'Code review process and tools', 'JavaScript best practices and anti-patterns'], 'golem', [
  'Refactoring = changing structure without changing behaviour, protected by tests',
  'Smells: long function, large class, feature envy, primitive obsession, shotgun surgery, duplicated code',
  'Techniques: extract function/variable, inline, move, replace conditional with polymorphism, guard clauses, introduce parameter object',
  'Code review: small PRs, review intent and risk, be kind and specific',
], [
  mc('1', 'Refactoring means…', ['Improving the code\'s structure without changing what it does', 'Adding features', 'Rewriting from scratch', 'Fixing bugs only'], 'Tests are the safety net that makes refactoring safe.'),
  mc('2', '"Feature envy" is when…', ['A method uses another object\'s data more than its own: it probably belongs there', 'Two teams want the same feature', 'A feature is copied', 'A class has too many features'], 'Fix: move the method.'),
  mc('3', 'Deeply nested if/else at the start of a function. A common refactoring:', ['Guard clauses: return early for the special cases', 'Add more else branches', 'Wrap it in try/catch', 'Convert to a switch inside a loop'], 'The happy path ends up un-indented and easy to read.'),
  mc('4', '"Shotgun surgery" means…', ['One change forces edits in many places', 'Deleting code at random', 'Large functions', 'Too many tests'], 'Often a sign that one concept is scattered; gather it.'),
  mc('5', 'A function takes seven related parameters. Refactor with…', ['Introduce a parameter object (e.g. one options object)', 'Add an eighth parameter', 'Use global variables', 'Use arguments[]'], 'Named fields also make call sites readable.'),
  mc('6', 'Primitive obsession example:', ['Passing money around as plain numbers and currency as strings everywhere instead of a Money type', 'Using const', 'Using enums', 'Using classes'], 'Small value types carry validation and meaning.'),
  mc('7', 'What makes a good pull request for review?', ['Small, focused, with a clear description of what and why', 'As large as possible', 'No description', 'Mixed refactors and features with no tests'], 'Large PRs get rubber-stamped; small ones get real review.'),
  mc('8', 'Replacing a big switch on a type field with polymorphism means…', ['Each type gets its own class/strategy implementing the behaviour', 'Adding more cases', 'Using if/else instead', 'Deleting the type field and guessing'], 'New types then don\'t require editing the switch everywhere.'),
], S);

const devtools = camp('qa-devtools', 'The Inspector in the Lamp', 'DevTools, debugging and performance profiling', ['Code debugging: methods, breakpoints, Chrome DevTools: elements, console, sources', 'DevTools advanced: network panel, device mode, storage', 'DevTools: runtime performance, memory/CPU profiling, audits, security', 'Web page performance: diagnostics, JS performance, CDN'], 'imp', [
  'Breakpoints: line, conditional, logpoints, DOM, XHR/fetch, event listener; debugger statement',
  'Network panel: waterfall, throttling, blocking, caching, HAR',
  'Performance panel: long tasks, flame charts; Memory panel: heap snapshots, detached nodes',
  'Lighthouse audits and Core Web Vitals (LCP, INP, CLS)',
  'Angular DevTools: component tree and change detection profiler',
], [
  mc('1', 'What does a logpoint do?', ['Logs a message when the line runs, without pausing or editing the code', 'Pauses always', 'Deletes the line', 'Records network traffic'], 'Like a console.log you don\'t have to commit by accident.'),
  mc('2', 'A conditional breakpoint…', ['Pauses only when an expression is true', 'Pauses on every line', 'Pauses on errors only', 'Is a CSS feature'], 'Great inside loops: i === 999.'),
  mc('3', 'Finding a memory leak in a SPA:', ['Take heap snapshots before and after repeating an action and compare what keeps growing (e.g. detached DOM nodes)', 'Reload the page', 'Look at the Network panel', 'Count console logs'], 'Retainers show what still references the leaked objects.'),
  mc('4', 'Long tasks (over 50 ms) on the main thread hurt…', ['Responsiveness, measured by INP (Interaction to Next Paint)', 'SEO only', 'Download speed', 'Nothing'], 'Break work up, defer it, or move it to a worker.'),
  mc('5', 'Network throttling in DevTools is for…', ['Simulating slow connections to see how the app behaves for real users', 'Making requests faster', 'Blocking ads', 'Caching'], 'Combine with CPU throttling to approximate mid-range phones.'),
  mc('6', 'What does Angular DevTools\' profiler show?', ['Which components change detection checked and how long each cycle took', 'CSS errors', 'Bundle size', 'HTTP headers'], 'It reveals components re-rendering far more than they should.'),
  mc('7', 'CLS (Cumulative Layout Shift) is mostly caused by…', ['Content moving after load: images without dimensions, late ads, injected banners, font swaps', 'Slow servers', 'Large JavaScript', 'Too many cookies'], 'Reserve space with width/height or aspect-ratio.'),
  mc('8', 'A CDN improves performance by…', ['Serving static assets from edge locations close to the user, with caching', 'Compiling JavaScript', 'Running the database', 'Replacing HTTPS'], 'Fingerprinted file names let assets be cached for a year.'),
], X);

export const clinicRegion: Region = {
  id: 'qa-clinic',
  name: 'The Clinic of the Last Vigil',
  subtitle: 'Testing and Code Quality',
  stat: 'Quality',
  theme: 18, style: 'cavern', scene: 'clinic',
  subject: 'Testing, code quality and debugging',
  tagline: 'Green lamps buzz over white tiles. The physicians here only trust what they have seen fail first.',
  quests: [basics, jest, ng, e2e, lint, refactor, devtools],
  forges: [{
    id: 'qa-forge', name: 'The Surgical Anvil', x: 0, y: 0,
    challenges: [
      { id: 'qf-spy', lang: 'js', title: 'Stitching a Spy', prompt: 'Write `spy(impl)` returning a function that calls `impl` (if given) and records every call. The spy has `.calls` (an array of argument arrays) and `.calledWith(...args)` which is true if any call had exactly those arguments.',
        starter: 'function spy(impl) {\n  \n}\n',
        tests: 'const s = spy((a, b) => a + b);\nassert(s(1, 2) === 3, "calls impl and returns its result");\ns("x");\nassert(eq(s.calls, [[1, 2], ["x"]]), "records calls");\nassert(s.calledWith(1, 2) && !s.calledWith(2, 1), "calledWith");\nconst noop = spy();\nnoop(); assert(noop.calls.length === 1, "works without impl");',
        hint: 'const f = (...args) => { f.calls.push(args); return impl?.(...args); }; f.calls = [];',
        solution: 'function spy(impl) {\n  const f = (...args) => {\n    f.calls.push(args);\n    return impl ? impl(...args) : undefined;\n  };\n  f.calls = [];\n  f.calledWith = (...args) => f.calls.some(c => JSON.stringify(c) === JSON.stringify(args));\n  return f;\n}\n' },
      { id: 'qf-expect', lang: 'js', title: 'The Little Assertion', prompt: 'Write `expect(actual)` returning `{ toBe(x), toEqual(x) }`. toBe uses Object.is; toEqual compares deeply (plain objects and arrays). Both throw an Error whose message contains "Expected" when they fail.',
        starter: 'function expect(actual) {\n  \n}\n',
        tests: 'expect(1).toBe(1);\nexpect({ a: [1, { b: 2 }] }).toEqual({ a: [1, { b: 2 }] });\nlet m = "";\ntry { expect({ a: 1 }).toBe({ a: 1 }); } catch (e) { m = e.message; }\nassert(m.includes("Expected"), "toBe on different objects must fail");\nm = "";\ntry { expect([1, 2]).toEqual([1, 3]); } catch (e) { m = e.message; }\nassert(m.includes("Expected"), "toEqual must fail on different arrays");\nexpect(NaN).toBe(NaN);',
        hint: 'For deep equality, a recursive function: same primitive via Object.is, arrays by length and items, objects by keys and values.',
        solution: 'function deepEqual(a, b) {\n  if (Object.is(a, b)) return true;\n  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;\n  if (Array.isArray(a) !== Array.isArray(b)) return false;\n  const ka = Object.keys(a), kb = Object.keys(b);\n  return ka.length === kb.length && ka.every(k => deepEqual(a[k], b[k]));\n}\n\nfunction expect(actual) {\n  return {\n    toBe(x) { if (!Object.is(actual, x)) throw new Error(`Expected ${JSON.stringify(actual)} to be ${JSON.stringify(x)}`); },\n    toEqual(x) { if (!deepEqual(actual, x)) throw new Error(`Expected ${JSON.stringify(actual)} to equal ${JSON.stringify(x)}`); },\n  };\n}\n' },
      { id: 'qf-guard', lang: 'js', title: 'Guard Clauses', prompt: 'Refactor-flavoured: write `shippingCost(order)` using guard clauses (no nested ifs needed):\n- no order or no items → throw Error("Empty order")\n- order.express → 25\n- total of item prices ≥ 100 → 0\n- otherwise → 10',
        starter: 'function shippingCost(order) {\n  \n}\n',
        tests: 'let threw = false;\ntry { shippingCost({ items: [] }); } catch (e) { threw = e.message === "Empty order"; }\nassert(threw, "empty order throws");\nassert(shippingCost({ express: true, items: [{ price: 500 }] }) === 25, "express wins");\nassert(shippingCost({ items: [{ price: 60 }, { price: 40 }] }) === 0, "free from 100");\nassert(shippingCost({ items: [{ price: 20 }] }) === 10, "standard");',
        hint: 'if (!order?.items?.length) throw ...; if (order.express) return 25; const total = order.items.reduce(...); return total >= 100 ? 0 : 10;',
        solution: 'function shippingCost(order) {\n  if (!order?.items?.length) throw new Error("Empty order");\n  if (order.express) return 25;\n  const total = order.items.reduce((sum, i) => sum + i.price, 0);\n  return total >= 100 ? 0 : 10;\n}\n' },
    ],
  }],
  bosses: [boss('qa-boss', 'The Flaky One', 'Who Passes on Tuesdays', 'ng-flaky',
    'In the deepest ward lies a patient who is sometimes well and sometimes not, and never for the same reason twice.',
    ['qa-basics', 'qa-jest', 'qa-angular', 'qa-e2e', 'qa-lint', 'qa-refactor', 'qa-devtools'], [
      hard('h1', 'This test always passes, even when fetchUser is broken. Why?', ['The promise isn\'t awaited or returned, so the test ends before the assertion runs', 'expect is synchronous', 'toBe is wrong here', 'Tests can\'t be async'], 'Add async/await (or return the promise).', 'it("loads the user", () => {\n  fetchUser(1).then(u => expect(u.name).toBe("Bo"));\n});', S),
      hard('h2', 'In a component test with `fakeAsync`, the debounced search hasn\'t fired. Missing?', ['tick(300) (or flush()) to advance the fake clock, then detectChanges()', 'A real wait', 'More providers', 'An E2E test'], 'Time doesn\'t pass by itself inside fakeAsync.', undefined, S),
      hard('h3', 'A mutation tool changes `>=` to `>` in your code and all tests still pass. What does that tell you?', ['No test checks the boundary value', 'The code is perfect', 'The tool is broken', 'Coverage is 0%'], 'Add a test exactly at the boundary.', undefined, X),
      hard('h4', 'Two E2E tests pass alone but fail when run together. Most likely cause?', ['They share state (data, storage, logged-in user) and one changes what the other expects', 'The browser is too slow', 'Too many assertions', 'Selectors are too precise'], 'Give each test its own data and a clean context.', undefined, S),
      hard('h5', 'Heap snapshots after opening and closing a dialog 10 times show 10 detached dialog trees. Likely cause?', ['Something still references them: a global listener, an unsubscribed stream or a service array', 'The dialog CSS', 'Too many breakpoints', 'Lighthouse'], 'Look at the retainers in the snapshot.', undefined, X),
      hard('h6', 'Why is this a weak test?', ['It asserts an implementation detail (a private method was called), not behaviour', 'spyOn is deprecated', 'It is too fast', 'It has no describe block'], 'Refactoring the internals breaks it even when behaviour is unchanged.', 'it("saves", () => {\n  const s = spyOn(component as any, "buildPayload");\n  component.save();\n  expect(s).toHaveBeenCalled();\n});', S),
      hard('h7', 'Which refactoring removes this smell: the same three fields (street, city, zip) passed together everywhere?', ['Introduce a parameter object / value type (Address)', 'Inline function', 'Add a global', 'Rename the fields'], 'This smell is called a data clump.', undefined, S),
      order('h8', 'Order a TDD cycle for a new rule.', ['Write a small failing test for the rule', 'Run it and watch it fail for the right reason', 'Write the simplest code that makes it pass', 'Run all tests: green', 'Refactor while keeping the tests green'], 'Seeing it fail first proves the test can catch the bug.', S),
    ], 240, 33)],
};
