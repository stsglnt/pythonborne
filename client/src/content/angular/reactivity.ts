// The Tidewatch Hamlet: reactivity. RxJS (observables, operators, subjects) and Angular signals.
import type { Region } from '../types';
import { mc, hard, order, camp, boss } from '../dsl';

const S = 'specialist' as const, X = 'expert' as const;

const basics = camp('rx-basics', 'The Watcher on the Pier', 'Observables, observers and subscriptions', ['Essential concepts', 'Managing subscriptions'], 'slime', [
  'Observable = a lazy stream of values over time; nothing happens until subscribe',
  'Observer: next, error, complete; after error or complete, no more values',
  'Subscription and unsubscribe; cold (each subscriber gets its own run) vs hot (shared source)',
  'Observable vs Promise: many values, lazy, cancellable',
], [
  mc('1', 'When does `new Observable(...)` start producing values?', ['When something subscribes', 'Immediately when created', 'When the first operator is added', 'On the next change detection'], 'Observables are lazy, like functions you haven\'t called yet.'),
  mc('2', 'After an observable sends `error`, what can it still send?', ['Nothing: error and complete both end the stream', 'More next values', 'complete', 'Another error'], 'A stream terminates exactly once.'),
  mc('3', 'Observable vs Promise:', ['An observable can emit many values, is lazy and can be cancelled; a promise resolves once and starts eagerly', 'They are identical', 'Promises can emit many values', 'Observables always resolve once'], 'firstValueFrom/lastValueFrom convert an observable to a promise when you need one value.'),
  mc('4', 'Cold vs hot observable:', ['Cold: each subscriber triggers its own execution (HttpClient); hot: subscribers share one source (DOM events, subjects)', 'Cold observables are slow', 'Hot observables never complete', 'They differ only in name'], 'Two subscriptions to an HttpClient call means two HTTP requests.'),
  mc('5', 'What is logged?', ['1 2 3 done', '1 2 3', 'done 1 2 3', 'Nothing'], 'of emits its arguments synchronously, then completes.', 'of(1, 2, 3).subscribe({\n  next: v => console.log(v),\n  complete: () => console.log("done"),\n});'),
  mc('6', 'What does `subscription.unsubscribe()` do?', ['Stops receiving values and runs the producer\'s teardown (clears timers, aborts requests)', 'Completes all other subscribers', 'Throws an error', 'Restarts the stream'], 'Teardown logic is the function returned from the Observable constructor.'),
  mc('7', 'Which of these never completes on its own?', ['interval(1000)', 'of(1, 2)', 'from([1, 2])', 'this.http.get(url)'], 'Infinite sources need take, takeUntil, takeUntilDestroyed or an explicit unsubscribe.'),
  mc('8', 'A pipeable operator is…', ['A function that takes an observable and returns a new observable', 'A method that mutates the source', 'A promise', 'A subject'], 'source.pipe(map(...), filter(...)) composes them; the source stays unchanged.'),
]);

const create = camp('rx-create', 'The Net-Caster', 'Creation, filtering and utility operators', ['Creation operators', 'Filtering operators', 'Utility operators'], 'snake', [
  'of, from, interval, timer, fromEvent, defer, EMPTY, throwError',
  'filter, take, first, skip, debounceTime, throttleTime, distinctUntilChanged, takeUntil',
  'tap for side effects, delay, timeout, finalize',
], [
  mc('1', '`from([1, 2, 3])` vs `of([1, 2, 3])`:', ['from emits 1, 2, 3; of emits the whole array once', 'They are the same', 'of emits 1, 2, 3', 'from emits nothing'], 'from converts arrays, promises and iterables into streams of their items.'),
  mc('2', 'What does `debounceTime(300)` do on a search input stream?', ['Emits only after 300 ms without new values', 'Emits every 300 ms', 'Delays every value by 300 ms', 'Takes the first value per 300 ms'], 'throttleTime takes the first value then ignores for the window; debounceTime waits for silence.'),
  mc('3', 'What is logged?', ['1 3', '1 2 3', '2', '1 1 3'], 'distinctUntilChanged drops values equal to the previous one only.', 'of(1, 1, 3, 3).pipe(distinctUntilChanged()).subscribe(v => console.log(v));'),
  mc('4', 'What is `tap` for?', ['Side effects such as logging without changing the values', 'Transforming values', 'Filtering', 'Subscribing'], 'Keep tap free of logic the stream depends on.'),
  mc('5', 'What does `take(1)` do?', ['Emits the first value then completes (and unsubscribes upstream)', 'Waits 1 second', 'Skips the first value', 'Emits the last value'], 'first() is similar but errors if the source completes empty.'),
  mc('6', 'Why wrap a call in `defer(() => fetchThing())`?', ['So fetchThing runs freshly for each subscriber, at subscribe time', 'To delay by a fixed time', 'To retry', 'To make it hot'], 'Promises start immediately; defer makes the work lazy again.'),
  mc('7', 'What does `finalize(() => loading = false)` guarantee?', ['It runs when the stream completes, errors or is unsubscribed', 'It runs before the first value', 'It runs only on success', 'It cancels the stream'], 'Like finally for streams: perfect for hiding spinners.'),
  mc('8', '`fromEvent(button, "click")` is…', ['A hot stream of DOM events that never completes on its own', 'A cold stream that completes after one click', 'A promise', 'A subject you can call next() on'], 'Remember to unsubscribe or limit it with take/takeUntil.'),
]);

const higher = camp('rx-higher', 'The Flattening Tide', 'Transformation and higher-order mapping', ['Transformation operators', 'Higher-order observables'], 'imp', [
  'map, scan, reduce, buffer, pairwise',
  'Higher-order mapping: switchMap, mergeMap, concatMap, exhaustMap and when to use each',
  'Flattening: what happens to inner subscriptions',
], [
  mc('1', 'Autocomplete: new keystroke should cancel the previous search request. Use…', ['switchMap', 'mergeMap', 'concatMap', 'exhaustMap'], 'switchMap unsubscribes the previous inner observable when a new value arrives.'),
  mc('2', 'A "Save" button: ignore extra clicks while a save is in progress. Use…', ['exhaustMap', 'switchMap', 'mergeMap', 'concatMap'], 'exhaustMap ignores new outer values until the current inner observable completes.'),
  mc('3', 'Upload files one after another, in order, never in parallel. Use…', ['concatMap', 'mergeMap', 'switchMap', 'exhaustMap'], 'concatMap queues inner observables and runs them sequentially.'),
  mc('4', 'Fire independent requests in parallel and emit results as they arrive. Use…', ['mergeMap (optionally with a concurrency limit)', 'concatMap', 'exhaustMap', 'switchMap'], 'mergeMap(fn, 3) keeps at most 3 inner subscriptions running.'),
  mc('5', 'What is logged?', ['1 3 6', '6', '1 2 3', '0 1 3 6'], 'scan is reduce that emits every intermediate accumulator.', 'of(1, 2, 3).pipe(scan((acc, v) => acc + v, 0)).subscribe(v => console.log(v));'),
  mc('6', 'What is a higher-order observable?', ['An observable that emits observables', 'An observable with many subscribers', 'A subject', 'An observable of numbers above 100'], 'The *Map operators flatten them into one stream of values.'),
  mc('7', 'Using `map(id => this.http.get(url + id))` without flattening gives…', ['An Observable<Observable<T>>: the inner requests never run unless subscribed', 'The responses directly', 'An error', 'A promise'], 'Swap map for one of the flattening operators.'),
  mc('8', 'What does `pairwise()` emit for 1, 2, 3?', ['[1, 2] then [2, 3]', '[1, 2, 3]', '1, 2, 3', '[1, 1] [2, 2] [3, 3]'], 'Each emission pairs the previous and the current value.'),
], S);

const combine = camp('rx-combine', 'The Knot of Ropes', 'Combination operators', ['Combination operators', 'Conditional operators'], 'golem', [
  'combineLatest, forkJoin, zip, merge, concat, withLatestFrom, startWith',
  'When each one emits and when it completes',
  'Conditional: iif, defaultIfEmpty, every, takeWhile',
], [
  mc('1', 'Load user and settings in parallel and continue when BOTH HTTP calls finish. Use…', ['forkJoin', 'combineLatest', 'merge', 'zip with interval'], 'forkJoin emits once with the last value of each source after all complete: perfect for HTTP.'),
  mc('2', 'Filter + sort + page streams that keep changing; recompute on any change. Use…', ['combineLatest', 'forkJoin', 'concat', 'first'], 'combineLatest emits the latest of every source whenever any source emits (after each emitted once).'),
  mc('3', 'Why might `combineLatest([a$, b$])` emit nothing?', ['One of the sources hasn\'t emitted yet', 'combineLatest only emits on complete', 'It needs three sources', 'It only works with subjects'], 'Add startWith(...) to give sources an initial value.'),
  mc('4', 'What does `merge(a$, b$)` emit?', ['Values from both, interleaved as they arrive', 'Pairs [a, b]', 'Only a$ then b$', 'The last value of each'], 'concat would wait for a$ to complete before subscribing to b$.'),
  mc('5', 'A click should send the current form value. Use…', ['clicks$.pipe(withLatestFrom(formValue$))', 'combineLatest([clicks$, formValue$])', 'forkJoin', 'zip'], 'withLatestFrom only emits when the main stream (the click) emits.'),
  mc('6', 'What does `zip(a$, b$)` do?', ['Pairs the nth value of a$ with the nth value of b$', 'Merges them', 'Takes the latest of each', 'Compresses data'], 'zip waits for a partner value from every source.'),
  mc('7', 'What happens with `forkJoin([a$, interval(1000)])`?', ['It never emits, because interval never completes', 'It emits every second', 'It emits once after a second', 'It errors'], 'forkJoin needs every source to complete.'),
  mc('8', '`startWith(null)` is often used to…', ['Give a stream an immediate first value (e.g. so combineLatest can start)', 'Delay a stream', 'Filter nulls', 'Restart a completed stream'], 'It prepends the value synchronously on subscribe.'),
], S);

const subjects = camp('rx-subjects', 'The Many-Voiced Bell', 'Subjects and multicasting', ['Multicasting operators and subjects'], 'snake', [
  'Subject (no memory), BehaviorSubject (current value), ReplaySubject (last n), AsyncSubject (last on complete)',
  'Exposing subjects as observables (asObservable)',
  'share and shareReplay({ bufferSize: 1, refCount: true })',
], [
  mc('1', 'A late subscriber to a `BehaviorSubject(0)` that was set to 5 receives…', ['5 immediately, then future values', 'Nothing until the next value', '0', 'All past values'], 'BehaviorSubject always has a current value and replays it to new subscribers.'),
  mc('2', 'A late subscriber to a plain `Subject` receives…', ['Only values emitted after it subscribed', 'The last value', 'All past values', 'An error'], 'Subjects have no memory.'),
  mc('3', 'Two components subscribe to the same HTTP observable; you want ONE request and both to get the result (also later subscribers). Use…', ['shareReplay({ bufferSize: 1, refCount: true })', 'Subscribe twice', 'mergeMap', 'take(2)'], 'shareReplay multicasts and replays the last value. refCount lets it unsubscribe when nobody listens.'),
  mc('4', 'Why expose `state$ = this.state.asObservable()` instead of the subject?', ['So outside code can\'t call next() on your state', 'For performance', 'It completes the subject', 'It converts it to a promise'], 'Keep writes inside the service; let others only read.'),
  mc('5', 'ReplaySubject(3) gives a new subscriber…', ['The last 3 values, then future values', 'Only the first 3 values ever', '3 copies of each value', 'Nothing'], 'An optional time window limits how old replayed values may be.'),
  mc('6', 'AsyncSubject emits…', ['Only the last value, and only when it completes', 'Every value', 'The first value', 'Values asynchronously in order'], 'It behaves much like a promise.'),
  mc('7', 'What does `share()` do to a cold source?', ['Makes subscribers share one execution while at least one is subscribed', 'Replays all values forever', 'Copies values', 'Completes it'], 'Unlike shareReplay, late subscribers miss earlier values.'),
  mc('8', 'For simple synchronous component state in modern Angular, a lighter alternative to BehaviorSubject is…', ['A signal', 'A ReplaySubject', 'A promise', 'localStorage'], 'Signals hold a current value, are synchronous and integrate with change detection.'),
], S);

const errors = camp('rx-errors', 'The Drowned Reporter', 'Error handling and cleanup', ['Error handling', 'Managing subscriptions'], 'imp', [
  'catchError (replace, rethrow), retry with count and delay',
  'Where to place catchError so the outer stream survives',
  'Unsubscribing: async pipe, takeUntilDestroyed, take, toSignal',
  'throwError and EMPTY',
], [
  mc('1', 'A search stream dies after one failed request. Where should catchError go?', ['Inside the switchMap, on the inner HTTP observable', 'At the very end of the outer pipe', 'Before the source', 'Nowhere, errors are ignored'], 'An error that reaches the outer stream completes it forever. Catching inside keeps the outer stream alive.'),
  mc('2', 'What does `catchError(() => of([]))` do?', ['Replaces the error with an empty array and completes normally', 'Rethrows', 'Retries', 'Logs and stops'], 'Return EMPTY to complete without a value, or throwError to rethrow.'),
  mc('3', 'What does `retry({ count: 3, delay: 1000 })` do on error?', ['Resubscribes to the source up to 3 times, waiting 1 s between tries', 'Retries forever', 'Delays every value', 'Swallows errors'], 'Retrying resubscribes to the whole upstream, so an HTTP call is sent again.'),
  mc('4', 'Which needs no manual unsubscribe in a component?', ['A stream shown with the async pipe', 'interval(1000).subscribe(...)', 'fromEvent(window, "resize").subscribe(...)', 'A store selection subscribed in ngOnInit'], 'The async pipe (and toSignal) unsubscribe when the component is destroyed.'),
  mc('5', 'What does `toSignal(obs$)` give you?', ['A signal of the latest value, subscribed for the lifetime of the injection context', 'An observable', 'A promise', 'A subject'], 'Pass initialValue or requireSync to avoid undefined before the first value.'),
  mc('6', '`throwError(() => new Error("x"))` creates…', ['An observable that errors immediately on subscribe', 'An exception thrown at creation time', 'A subject', 'A retried stream'], 'Use it inside catchError to rethrow a mapped error.'),
  mc('7', 'Where does `takeUntilDestroyed()` go in a pipe?', ['Last (or near last), so it also cuts off inner subscriptions created above it', 'First', 'Anywhere, order never matters', 'Only inside switchMap'], 'Operators placed after it would keep running their own subscriptions.'),
  mc('8', 'Errors thrown inside a `map` callback…', ['Become error notifications in the stream', 'Crash the browser tab', 'Are ignored', 'Restart the stream'], 'Operators catch exceptions from your callbacks and forward them as errors.'),
], S);

const signals = camp('rx-signals', 'The Signal-Keeper', 'Angular signals', ['Signals: signal, computed, effect', 'linkedSignal, resource', 'Interop: toSignal, toObservable'], 'golem', [
  'signal(), set/update, reading as a function; computed() for derived values (lazy, memoised)',
  'effect() for side effects (logging, syncing to storage), not for deriving state',
  'linkedSignal for writable state that resets from a source; resource/httpResource for async data',
  'toSignal / toObservable interop; signals vs RxJS: state vs events over time',
], [
  mc('1', 'What does `computed(() => price() * qty())` do?', ['Derives a read-only value that recalculates only when price or qty change', 'Runs every change detection', 'Creates a writable signal', 'Subscribes to an observable'], 'Computed signals are lazy and memoised.'),
  mc('2', 'What is `effect()` meant for?', ['Side effects that react to signals: logging, saving to storage, calling a non-signal API', 'Deriving state for the template', 'Replacing all computed()', 'HTTP caching'], 'Writing to other signals from effects leads to tangled updates; prefer computed.'),
  mc('3', 'How do you change a signal\'s value based on the old one?', ['count.update(c => c + 1)', 'count = count + 1', 'count(count() + 1)', 'count.next(count() + 1)'], 'set replaces the value; update computes it from the previous one.'),
  mc('4', 'Signals vs RxJS, in short:', ['Signals model current state synchronously; RxJS models events and async flows over time', 'Signals replace RxJS completely', 'RxJS is only for forms', 'They cannot be used together'], 'Use toSignal/toObservable at the boundary.'),
  mc('5', 'What does `linkedSignal(() => options()[0])` give you?', ['A writable signal that resets to the first option whenever options changes', 'A read-only computed', 'An observable', 'A form control'], 'Handy for a selection that should follow a changing list.'),
  mc('6', 'Updating an array signal with `items().push(x)` doesn\'t update the view because…', ['The signal\'s value reference didn\'t change; use items.update(xs => [...xs, x])', 'Signals can\'t hold arrays', 'push is async', 'It needs markForCheck'], 'Signals notify on set/update with a new value (equality is checked with Object.is by default).'),
  mc('7', 'What is `resource()` (and `httpResource`) for?', ['Loading async data driven by signals, exposing value, status and error as signals', 'Defining routes', 'Injecting services', 'Styling components'], 'When its request signals change, it reloads; stale requests are cancelled.'),
  mc('8', 'Reading a signal inside `untracked(() => other())`…', ['Does not make the surrounding computed/effect depend on it', 'Throws', 'Writes to it', 'Clones it'], 'Use it when an effect should read a value without re-running when it changes.'),
], S);

const expert = camp('rx-expert', 'The Clockwork Lighthouse', 'Schedulers, backpressure, custom operators and marble testing', ['Schedulers', 'Back pressure', 'Marble testing', 'Custom operator and observable creation'], 'imp', [
  'Schedulers: asyncScheduler, asapScheduler, queueScheduler, animationFrameScheduler; observeOn',
  'Backpressure in RxJS: lossy (throttle, debounce, sample, audit) and lossless (buffer, concatMap) strategies',
  'Marble diagrams and TestScheduler.run with cold/hot and expectObservable',
  'Writing custom operators as functions of observables',
], [
  mc('1', 'How does RxJS deal with a producer faster than the consumer (backpressure)?', ['It has no built-in pull mechanism; you choose lossy (throttle, sample, debounce) or lossless (buffer, concatMap) operators', 'It slows the producer automatically', 'It throws an error', 'It drops the subscription'], 'RxJS is push-based; backpressure is handled by choosing operators.'),
  mc('2', 'In a marble string `--a--b--|`, what does `|` mean?', ['Completion', 'An error', 'A synchronous group', 'One frame of time'], '# means error, - is a frame, (ab) groups values in the same frame.'),
  mc('3', 'Why test streams with `TestScheduler.run(...)`?', ['Virtual time: debounceTime(300) passes instantly and deterministically', 'It runs tests in parallel', 'It mocks HTTP', 'It is required for every observable'], 'Write expectations as marble diagrams with expectObservable.'),
  mc('4', 'A custom operator is easiest written as…', ['A function returning (source) => source.pipe(...existing operators)', 'A class extending Observable', 'A subject', 'A decorator'], 'const filterNil = () => <T>(s: Observable<T | null | undefined>) => s.pipe(filter(v => v != null));'),
  mc('5', '`observeOn(animationFrameScheduler)` is useful for…', ['Delivering values in sync with the browser\'s repaint for smooth animations', 'Making HTTP faster', 'Server rendering', 'Retrying errors'], 'Schedulers control when notifications are delivered.'),
  mc('6', 'What does `sample(interval(1000))` do?', ['Emits the most recent value once per second (if there was a new one)', 'Emits every value with a delay', 'Buffers values into arrays', 'Counts values'], 'It is one of the lossy backpressure strategies.'),
  mc('7', 'What does `bufferTime(500)` emit?', ['Arrays of all values collected during each 500 ms window', 'The last value per 500 ms', 'One value per 500 ms', 'Nothing until completion'], 'A lossless way to batch fast events.'),
  mc('8', 'Default scheduling: does `of(1, 2)` emit synchronously on subscribe?', ['Yes', 'No, always on the next tick', 'Only in Angular', 'Only with a scheduler argument'], 'Most creation operators are synchronous unless they involve time.'),
], X);

export const reactivityRegion: Region = {
  id: 'rx-hamlet',
  name: 'The Tidewatch Hamlet',
  subtitle: 'Signals and RxJS',
  stat: 'Streams',
  theme: 16, style: 'wild', scene: 'hamlet',
  subject: 'Reactivity: Angular signals and RxJS',
  tagline: 'A drowned village where the tide never stops coming in. Every wave is an event; some of them you will want to cancel.',
  quests: [basics, create, higher, combine, subjects, errors, signals, expert],
  forges: [{
    id: 'rx-forge', name: 'The Tide Anvil', x: 0, y: 0,
    challenges: [
      { id: 'rf-emitter', lang: 'js', title: 'A Small Stream', prompt: 'Write `createStream()` returning `{ subscribe(fn), next(value), complete() }`. subscribe returns an unsubscribe function. After complete(), next() does nothing and new subscribers are not called.',
        starter: 'function createStream() {\n  \n}\n',
        tests: 'const s = createStream();\nconst a = [], b = [];\nconst offA = s.subscribe(v => a.push(v));\ns.subscribe(v => b.push(v));\ns.next(1); offA(); s.next(2); s.complete(); s.next(3);\nassert(eq(a, [1]), "unsubscribed listener stops: " + JSON.stringify(a));\nassert(eq(b, [1, 2]), "complete stops the stream: " + JSON.stringify(b));',
        hint: 'Keep a Set of listeners and a `done` flag.',
        solution: 'function createStream() {\n  const listeners = new Set();\n  let done = false;\n  return {\n    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },\n    next(v) { if (!done) listeners.forEach(l => l(v)); },\n    complete() { done = true; listeners.clear(); },\n  };\n}\n' },
      { id: 'rf-distinct', lang: 'js', title: 'Distinct Until Changed', prompt: 'Write `distinctUntilChanged(values, eqFn = (a, b) => a === b)` that takes an array and returns a new array without consecutive duplicates.\n\ndistinctUntilChanged([1, 1, 2, 2, 1]) → [1, 2, 1]',
        starter: 'function distinctUntilChanged(values, eqFn = (a, b) => a === b) {\n  \n}\n',
        tests: 'assert(eq(distinctUntilChanged([1, 1, 2, 2, 1]), [1, 2, 1]), "basic");\nassert(eq(distinctUntilChanged([]), []), "empty");\nassert(eq(distinctUntilChanged([{ id: 1 }, { id: 1 }, { id: 2 }], (a, b) => a.id === b.id), [{ id: 1 }, { id: 2 }]), "custom comparator");',
        hint: 'Keep an item when it is the first one, or when !eqFn(previous, item).',
        solution: 'function distinctUntilChanged(values, eqFn = (a, b) => a === b) {\n  return values.filter((v, i) => i === 0 || !eqFn(values[i - 1], v));\n}\n' },
      { id: 'rf-switch', lang: 'js', title: 'Only the Latest Wave', prompt: 'Write `latestOnly(fn)` where fn returns a promise. The returned function calls fn with its arguments, but only the most recent call\'s result is delivered; older results resolve to `undefined` (they are stale, like a cancelled switchMap inner request).',
        starter: 'function latestOnly(fn) {\n  \n}\n',
        tests: 'const wait = (ms, v) => new Promise(r => setTimeout(() => r(v), ms));\nconst search = latestOnly(q => wait(q === "a" ? 60 : 10, "result:" + q));\nconst p1 = search("a");\nconst p2 = search("ab");\nconst [r1, r2] = await Promise.all([p1, p2]);\nassert(r1 === undefined, "stale result must be dropped, got " + r1);\nassert(r2 === "result:ab", "latest result delivered");',
        hint: 'Keep a call counter. Capture const id = ++latest; then await fn(...args) and return id === latest ? result : undefined.',
        solution: 'function latestOnly(fn) {\n  let latest = 0;\n  return async (...args) => {\n    const id = ++latest;\n    const result = await fn(...args);\n    return id === latest ? result : undefined;\n  };\n}\n' },
    ],
  }],
  bosses: [boss('rx-boss', 'The Tide That Never Completes', 'Emitter of the Endless Flood', 'wyrm-frost',
    'Out past the last pier, something vast rises with every wave. It has never sent complete, and it never will.',
    ['rx-basics', 'rx-create', 'rx-higher', 'rx-combine', 'rx-subjects', 'rx-errors', 'rx-signals', 'rx-expert'], [
      hard('h1', 'What is logged?', ['0 1 2', '0 1 2 3', 'Nothing', '1 2 3'], 'interval starts at 0; take(3) completes after three values.', 'interval(10).pipe(take(3)).subscribe(v => console.log(v));', S),
      hard('h2', 'What is logged?', ['B C', 'A B C', 'C', 'A'], 'BehaviorSubject replays the current value ("B") to new subscribers, then later values.', 'const s = new BehaviorSubject("A");\ns.next("B");\ns.subscribe(v => console.log(v));\ns.next("C");', S),
      hard('h3', 'The user clicks "Pay" three times fast with `exhaustMap(() => pay$)`. How many payments are sent?', ['One (clicks during the running payment are ignored)', 'Three', 'Two', 'Zero'], 'exhaustMap is the guard against double submits.', undefined, S),
      hard('h4', 'What is logged?', ['1 2 then "fallback" then done', '1 2 then done', 'fallback only', 'An uncaught error'], 'catchError replaces the error with of("fallback"), then the stream completes.', 'concat(of(1, 2), throwError(() => new Error("x")))\n  .pipe(catchError(() => of("fallback")))\n  .subscribe({ next: v => console.log(v), complete: () => console.log("done") });', S),
      hard('h5', 'Why is this effect a smell?', ['It derives state by writing a signal from another; use computed()', 'effects can\'t read signals', 'set is not allowed', 'It runs only once'], 'total = computed(() => this.price() * this.qty()) is simpler and glitch-free.', 'effect(() => {\n  this.total.set(this.price() * this.qty());\n});', S),
      hard('h6', 'In TestScheduler, what does `"-a-(bc)-|"` describe?', ['a at frame 1, b and c together at frame 3, completion at frame 8', 'An error after c', 'Three separate frames for a, b, c', 'A hot observable only'], 'A group (bc) takes as many frames as its characters including parentheses.', undefined, X),
      hard('h7', 'combineLatest([a$, b$]) where a$ emits 1, 2 and only then b$ emits "x". First emission?', ['[2, "x"]', '[1, "x"]', '[1, 2, "x"]', 'Nothing'], 'combineLatest waits until each source has emitted, then uses the latest of each.', undefined, S),
      order('h8', 'Order the lines: a debounced search that cancels stale requests.', ['this.results$ = this.query$.pipe(', '  debounceTime(300),', '  distinctUntilChanged(),', '  switchMap(q => this.api.search(q).pipe(', '    catchError(() => of([])),', '  )),', ');'], 'Wait for a pause, skip repeats, switch to the newest request, and keep the outer stream alive on errors.', S),
    ], 240, 33)],
};
