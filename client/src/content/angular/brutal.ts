// The Angular path's brutal sets: what a great enemy asks a hunter who walks in unprepared.
// Correct but obscure. Every JavaScript snippet is checked to log exactly the first option.
import type { Question } from '../types';
import { hard } from '../dsl';

const B = (boss: string) => (n: number) => `brutal.${boss}.${n}`;
const js = B('js-boss'), ts = B('ts-boss'), hc = B('hc-boss'), ng = B('ng-boss');
const rx = B('rx-boss'), wp = B('wp-boss'), qa = B('qa-boss'), ar = B('ar-boss');

export const ANGULAR_BRUTAL: Record<string, Question[]> = {
  'js-boss': [
    hard(js(1), 'Predict the output.', ['[1, 10, 3]', '[1, 3, 10]', '[10, 1, 3]', '[3, 10, 1]'], 'Without a compare function, sort compares elements as strings: "1" < "10" (a prefix sorts first) < "3". Pass (a, b) => a - b to sort numbers.', 'console.log(JSON.stringify([10, 1, 3].sort()).replace(/,/g, ", "));'),
    hard(js(2), 'Predict the output.', ['"object" false', '"null" true', '"object" true', '"undefined" false'], 'typeof null is "object" (a bug from the first JavaScript engine), and null is not an instance of Object.', 'console.log(JSON.stringify(typeof null), null instanceof Object);'),
    hard(js(3), 'Predict the output.', ['2', '1', '3', 'undefined'], 'The finally block\'s return overrides the try block\'s return.', 'function f() { try { return 1; } finally { return 2; } }\nconsole.log(f());'),
    hard(js(4), 'Predict the output.', ['false true', 'true true', 'false false', 'true false'], 'NaN is never equal to itself with ===, but Object.is treats NaN as the same value.', 'console.log(NaN === NaN, Object.is(NaN, NaN));'),
    hard(js(5), 'Predict the output.', ['3', '2', '1', 'ReferenceError'], 'Function declarations are hoisted completely; the later declaration with the same name wins.', 'function f() {\n  function a() { return 1; }\n  console.log(a());\n  function a() { return 3; }\n}\nf();'),
    hard(js(6), 'Predict the output.', ['"b" "a"', '"a" "b"', '"a" "a"', '"b" "b"'], 'Ordinary string keys keep insertion order: b was added before a. (Only integer-like keys get sorted to the front.)', 'const o = {};\no.b = 1; o.a = 2;\nconsole.log(...Object.keys(o).map(k => JSON.stringify(k)));'),
    hard(js(7), 'Predict the output.', ['["1", "2", "b"]', '["b", "1", "2"]', '["2", "1", "b"]', '["b", "2", "1"]'], 'Integer-like keys come first in ascending numeric order, then other string keys in insertion order.', 'const o = { b: 0, 2: 0, 1: 0 };\nconsole.log(JSON.stringify(Object.keys(o)).replace(/,/g, ", "));'),
    hard(js(8), 'Predict the output.', ['0 1', '1 1', '0 0', '1 0'], '`x++` returns the old value, then increments; by the second log x is 1.', 'let x = 0;\nconsole.log(x++, x);'),
  ],
  'ts-boss': [
    hard(ts(1), 'With strict on, what is the type of `x` after `const x = [1, "a"] as const`?', ['readonly [1, "a"]', '(string | number)[]', '[number, string]', 'readonly (1 | "a")[]'], 'as const makes a readonly tuple of the literal types.'),
    hard(ts(2), 'What does `keyof any` evaluate to?', ['string | number | symbol', 'never', 'string', 'unknown'], 'Any property key type is allowed on any.'),
    hard(ts(3), 'Given `type F<T> = T extends string ? "s" : "n"`, what is `F<string | number>`?', ['"s" | "n"', '"n"', '"s"', 'never'], 'Conditional types distribute over naked type parameters in unions.'),
    hard(ts(4), 'How do you stop a conditional type from distributing over a union?', ['Wrap both sides in a tuple: [T] extends [string] ? A : B', 'Use infer', 'Add readonly', 'Use NonNullable'], 'Only a naked type parameter distributes.'),
    hard(ts(5), 'Which flag makes `obj[key]` on an index signature return `T | undefined`?', ['noUncheckedIndexedAccess', 'strictNullChecks', 'exactOptionalPropertyTypes', 'noImplicitAny'], 'It is not part of strict, but catches many real bugs.'),
    hard(ts(6), 'With exactOptionalPropertyTypes, may you assign `{ a: undefined }` to `{ a?: number }`?', ['No: optional means "may be missing", not "may be undefined"', 'Yes, always', 'Only in strict mode', 'Only with a cast to unknown'], 'Write a?: number | undefined if you really mean both.'),
    hard(ts(7), 'What is `never` in a union, e.g. `string | never`?', ['It disappears: the result is string', 'never', 'unknown', 'A compile error'], 'never is the empty set, so it adds nothing to a union.'),
    hard(ts(8), 'What does the `satisfies` operator do?', ['Checks a value against a type without widening the value\'s inferred type', 'Casts the value to the type', 'Declares a runtime check', 'Creates a branded type'], 'You keep the precise literal types while still getting the check.'),
  ],
  'hc-boss': [
    hard(hc(1), 'Specificity of `#nav .item a:hover`?', ['(1, 2, 1)', '(1, 1, 2)', '(0, 3, 1)', '(1, 2, 0)'], 'One id; one class plus one pseudo-class; one element.'),
    hard(hc(2), 'Which of these creates a new stacking context?', ['opacity: 0.99', 'position: relative alone', 'display: flex alone', 'margin: auto'], 'opacity below 1, transform, filter, isolation: isolate and positioned elements with a z-index all do.'),
    hard(hc(3), 'Why can a child with `z-index: 9999` still sit under a sibling of its parent?', ['Its parent forms a stacking context with a lower z-index; children can never escape it', 'z-index is capped at 999', 'Only position: fixed respects z-index', 'Browsers ignore z-index on children'], 'z-index only compares within the same stacking context.'),
    hard(hc(4), 'Two siblings with margin-bottom: 20px and margin-top: 30px. The gap?', ['30px: vertical margins collapse to the larger one', '50px', '20px', '25px'], 'Margins of flex and grid items never collapse; block siblings do.'),
    hard(hc(5), 'What does `min-width: 0` fix on a flex item?', ['It lets the item shrink below its content\'s width (flex items default to min-width: auto)', 'Nothing, 0 is the default', 'It hides overflow', 'It disables flex-grow'], 'Long words or wide children otherwise overflow the container.'),
    hard(hc(6), 'What does `1fr` mean in grid-template-columns exactly?', ['A share of the leftover space after fixed tracks, but never less than the track\'s minimum content size', 'Exactly 1 / n of the width', '1 em', '100%'], 'Use minmax(0, 1fr) to allow shrinking below the content.'),
    hard(hc(7), 'Which property change can skip layout AND paint entirely?', ['transform (on a composited layer)', 'width', 'top', 'color'], 'transform and opacity can run on the compositor.'),
    hard(hc(8), 'What does `content-visibility: auto` do?', ['Skips rendering work for off-screen content until it nears the viewport', 'Hides content from screen readers', 'Lazy-loads images only', 'Turns off CSS for the element'], 'Pair it with contain-intrinsic-size to keep scrollbars stable.'),
  ],
  'ng-boss': [
    hard(ng(1), 'What does `providedIn: "root"` give you that a provider in a component does not?', ['One app-wide instance, tree-shakable if unused', 'A new instance per component', 'Automatic lazy loading', 'Nothing'], 'Component providers create an instance per component instance.'),
    hard(ng(2), 'Where may `inject()` be called?', ['In an injection context: field initialisers, constructors, factory functions, or inside runInInjectionContext', 'Anywhere, at any time', 'Only in ngOnInit', 'Only in services'], 'Calling it later (e.g. in a click handler) throws NG0203.'),
    hard(ng(3), 'An OnPush component\'s input object is mutated in place. What happens?', ['It is not re-rendered: OnPush checks inputs by reference', 'It re-renders', 'Angular throws', 'Only the template\'s pipes update'], 'Emit a new object, use signals, or mark it for check.'),
    hard(ng(4), 'What does `@defer (on viewport)` need to work?', ['A placeholder block (the element to observe)', 'A loading block', 'An NgModule', 'zone.js'], 'Viewport and interaction triggers watch the placeholder by default.'),
    hard(ng(5), 'In which order do these run for a component: constructor, ngOnChanges, ngOnInit, ngAfterViewInit?', ['constructor → ngOnChanges → ngOnInit → ngAfterViewInit', 'constructor → ngOnInit → ngOnChanges → ngAfterViewInit', 'ngOnInit → constructor → ngOnChanges → ngAfterViewInit', 'constructor → ngAfterViewInit → ngOnInit → ngOnChanges'], 'ngOnChanges runs before the first ngOnInit when there are bound inputs.'),
    hard(ng(6), 'What is ExpressionChangedAfterItHasBeenCheckedError telling you?', ['A binding changed during the dev-mode verification pass, i.e. state was updated after it was checked', 'A template syntax error', 'An HTTP error', 'A memory leak'], 'Often caused by updating parent state in a child\'s ngAfterViewInit.'),
    hard(ng(7), 'What does `linkedSignal` give you?', ['A writable signal that resets from a source signal when the source changes', 'A read-only computed', 'An Observable', 'A two-way binding'], 'Useful for "selected item" state that should reset when the list changes.'),
    hard(ng(9), 'With zone.js, which of these triggered change detection automatically?', ['setTimeout, Promise resolution, DOM events and XHR completion: everything zone.js patched', 'Only DOM events', 'Only signals', 'Nothing; you always called detectChanges'], 'That convenience is exactly what zoneless gives up in exchange for fewer, targeted checks.'),
    hard(ng(8), 'What does `withComponentInputBinding()` do?', ['Binds route params, query params and data to component inputs', 'Enables two-way binding', 'Creates input signals', 'Adds lazy loading'], 'Configured in provideRouter.'),
  ],
  'rx-boss': [
    hard(rx(1), 'What does `share()` do by default when the subscriber count drops to zero?', ['Unsubscribes from the source and resets, so a new subscriber restarts it', 'Keeps the source running forever', 'Replays the last value', 'Throws'], 'shareReplay with refCount: false keeps running; share resets.'),
    hard(rx(2), 'What is the danger of `shareReplay(1)` without `{ refCount: true }`?', ['The source subscription can live forever after all subscribers leave', 'It replays every value', 'It never emits', 'It completes immediately'], 'Prefer shareReplay({ bufferSize: 1, refCount: true }) for long-lived sources.'),
    hard(rx(3), 'Which operator ignores new source values while an inner Observable is still running?', ['exhaustMap', 'switchMap', 'concatMap', 'mergeMap'], 'Ideal for "submit" buttons.'),
    hard(rx(4), '`combineLatest([a$, b$])` where b$ never emits. What do you get?', ['Nothing, ever: it waits for every source to emit at least once', 'a$ values paired with undefined', 'An error', 'Only a$ values'], 'Add startWith to sources that might be silent.'),
    hard(rx(5), 'What does `toSignal(obs$)` return before obs$ emits, without options?', ['undefined', 'null', 'It throws', 'The Observable itself'], 'Pass initialValue, or requireSync for synchronous sources.'),
    hard(rx(6), 'When is a `computed()` signal\'s function executed?', ['Lazily, when read after one of its dependencies changed', 'Eagerly on every dependency change', 'Once only', 'On every change detection cycle'], 'Computed values are memoised and pulled.'),
    hard(rx(7), 'Inside an `effect()`, how do you read a signal without tracking it?', ['untracked(() => sig())', 'sig.peek()', 'sig.value', 'sig(false)'], 'untracked reads without adding a dependency.'),
    hard(rx(8), 'What does `catchError(() => EMPTY)` inside a switchMap\'s inner Observable protect?', ['The outer stream: it survives a failed inner request', 'Nothing', 'Only the inner value', 'It retries the request'], 'Placed on the outer stream, the error would end it for good.'),
  ],
  'wp-boss': [
    hard(wp(1), 'Which request is "simple" and skips the CORS preflight?', ['GET with no custom headers', 'PUT with JSON', 'POST with Content-Type: application/json', 'DELETE with an Authorization header'], 'Custom headers, non-simple methods or a JSON content type trigger a preflight.'),
    hard(wp(2), 'What does `SameSite=Lax` allow?', ['Sending the cookie on top-level GET navigations from other sites, not on cross-site POSTs or iframes', 'Sending it everywhere', 'Never sending it cross-site', 'Only over HTTP'], 'Lax is the default in modern browsers.'),
    hard(wp(3), 'What does the `Vary: Origin` response header prevent?', ['A cache serving one origin\'s CORS response to another origin', 'Clickjacking', 'XSS', 'Gzip compression'], 'Needed when Access-Control-Allow-Origin echoes the request origin.'),
    hard(wp(4), 'Which status code says "use the cached copy you already have"?', ['304 Not Modified', '204 No Content', '302 Found', '412 Precondition Failed'], 'Sent in reply to If-None-Match or If-Modified-Since.'),
    hard(wp(5), 'Which header stops your site from being framed by others?', ['Content-Security-Policy: frame-ancestors \'none\' (or X-Frame-Options: DENY)', 'Access-Control-Allow-Origin', 'Referrer-Policy', 'Strict-Transport-Security'], 'Protects against clickjacking.'),
    hard(wp(6), 'Where should a refresh token live in a browser app?', ['In an HttpOnly, Secure, SameSite cookie scoped to the refresh endpoint', 'In localStorage', 'In a JS variable', 'In the URL'], 'JavaScript (and XSS) can\'t read HttpOnly cookies.'),
    hard(wp(7), 'What does HTTP/2 multiplexing fix compared with HTTP/1.1?', ['Many requests share one connection without waiting in line behind each other', 'It encrypts traffic', 'It removes headers', 'It caches automatically'], 'It removes HTTP-level head-of-line blocking; HTTP/3 also removes it at the TCP level.'),
    hard(wp(8), 'What is a "trusted type" in the browser?', ['A typed object required (by CSP) before a string may reach a dangerous sink like innerHTML', 'A TypeScript feature', 'A cookie flag', 'A JSON schema'], 'Angular supports Trusted Types policies.'),
  ],
  'qa-boss': [
    hard(qa(1), 'In Angular tests, what does `fakeAsync` + `tick(1000)` do?', ['Advances a virtual clock, running due timers synchronously', 'Waits one real second', 'Mocks HTTP', 'Skips the test'], 'flush() runs all pending timers.'),
    hard(qa(2), 'Which HttpTestingController call fails the test if an unexpected request was made?', ['verify()', 'expectNone()', 'match()', 'flush()'], 'Call it in afterEach.'),
    hard(qa(3), 'Why is `getByRole("button", { name: "Save" })` preferred over a CSS selector?', ['It finds elements the way users and assistive tech do, and survives markup refactors', 'It is faster', 'It works without a DOM', 'Selectors are deprecated'], 'Testing Library\'s guiding principle.'),
    hard(qa(4), 'What is mutation testing?', ['Changing the code slightly and checking that some test fails', 'Testing that state is immutable', 'Randomising test order', 'Testing database migrations'], 'Surviving mutants reveal weak tests.'),
    hard(qa(5), 'In Jest/Vitest, what is the difference between `mockReturnValue` and `mockImplementation`?', ['The first returns a fixed value; the second runs a function you supply on each call', 'None', 'The second is async only', 'The first works only on modules'], 'mockResolvedValue is the Promise version.'),
    hard(qa(6), 'Your component test passes but the real app breaks. A likely cause?', ['The test shallow-mocked a child or service whose real behaviour differs', 'Tests can\'t be wrong', 'The browser is outdated', 'TypeScript'], 'Prefer real collaborators where cheap.'),
    hard(qa(7), 'Playwright\'s auto-waiting means…', ['Actions wait until the element is attached, visible, stable and enabled', 'Tests sleep 1 second per step', 'It retries failed tests', 'It never times out'], 'Avoid manual waits for timeouts.'),
    hard(qa(8), 'What does `test.each` (or it.each) help with?', ['Running the same test body over a table of inputs', 'Parallel test files', 'Snapshot updating', 'Coverage'], 'Keeps parametrised tests readable.'),
  ],
  'ar-boss': [
    hard(ar(1), 'Module Federation lets you…', ['Load separately built and deployed bundles into one app at runtime', 'Compile TypeScript faster', 'Share CSS only', 'Run Node in the browser'], 'The usual base of webpack/rspack micro-frontends.'),
    hard(ar(2), 'In an Nx workspace, what does `nx affected -t test` do?', ['Runs tests only for projects affected by the changes', 'Runs every test', 'Updates dependencies', 'Generates a library'], 'Based on the project graph and git diff.'),
    hard(ar(3), 'Which esbuild-based builder does the Angular CLI use by default for new apps?', ['@angular/build:application', '@angular-devkit/build-angular:browser', 'webpack-dev-server', 'rollup'], 'The application builder supports SSR and is much faster.'),
    hard(ar(4), 'Why does tree shaking need ES modules?', ['Their static import/export lets the bundler see what is unused', 'CommonJS is slower to parse', 'ESM is smaller', 'It doesn\'t'], 'require() can be dynamic, so it can\'t be analysed safely.'),
    hard(ar(5), 'What does the Node.js event loop phase "check" run?', ['setImmediate callbacks', 'setTimeout callbacks', 'I/O callbacks only', 'process.nextTick'], 'Timers run in the "timers" phase; nextTick runs between phases.'),
    hard(ar(6), 'In the Flux/Redux pattern, reducers must be…', ['Pure: same state + action → same new state, no side effects', 'Async', 'Allowed to call APIs', 'Mutable for speed'], 'Side effects go in effects/middleware.'),
    hard(ar(7), 'A blue-green deployment…', ['Runs the new version beside the old and switches traffic at once, keeping instant rollback', 'Deploys to 5% of users first', 'Rebuilds on every request', 'Deploys only at night'], 'A canary sends a small slice of traffic first.'),
    hard(ar(8), 'Why put an LLM call for your frontend behind your own backend endpoint?', ['To keep the API key secret and to add rate limits, logging and validation', 'Because browsers can\'t make HTTPS calls', 'For better fonts', 'It is required by the model'], 'Never ship provider keys to the browser.'),
  ],
};
