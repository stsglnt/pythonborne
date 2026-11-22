// The Choir Cathedral: Angular core, from templates to change detection, DI, routing, forms and SSR.
import type { Region } from '../types';
import { mc, hard, order, camp, boss } from '../dsl';

const S = 'specialist' as const, X = 'expert' as const;

const comp = camp('ng-comp', 'The Templated Choirboy', 'Components, templates and bindings', ['Introduction', 'Frameworks common: SPA, smart vs dumb, AOT vs JIT', 'Templates: interpolation, bindings, template reference variables, ng-template'], 'slime', [
  'A component = TypeScript class + template + styles, declared with @Component',
  'Interpolation {{ }}, property binding [prop], event binding (event), two-way [(ngModel)] / model()',
  'Template reference variables (#ref) and <ng-template>',
  'SPA, smart (container) vs dumb (presentational) components',
  'AOT compilation (the default) vs JIT',
], [
  mc('1', 'Which binding sets a DOM property from a component field?', ['<img [src]="url">', '<img (src)="url">', '<img {{src}}="url">', '<img #src="url">'], 'Square brackets bind data into a property; parentheses listen to events.'),
  mc('2', 'What does `(click)="save()"` do?', ['Calls save() whenever the element emits a click event', 'Binds the click property to save', 'Runs save() once at startup', 'Creates a template variable'], 'Event bindings run a template statement; $event holds the event object.'),
  mc('3', '`[(value)]="name"` is shorthand for…', ['[value]="name" plus (valueChange)="name = $event"', 'Two property bindings', 'A pipe', 'A structural directive'], 'The "banana in a box" pairs an input with an output named <input>Change. model() inputs create that pair.'),
  mc('4', 'What does `#nameInput` on an element give you?', ['A template reference variable pointing at that element (or component/directive)', 'A CSS id', 'A route parameter', 'A required input'], 'Use it elsewhere in the template: (click)="greet(nameInput.value)".'),
  mc('5', 'What is AOT compilation in Angular?', ['Templates are compiled to JavaScript at build time, not in the browser', 'Compilation every time a component changes', 'A testing mode', 'Server-side rendering'], 'AOT is the default: smaller bundles, faster startup and template errors caught at build time.'),
  mc('6', 'A "dumb" (presentational) component should…', ['Receive data through inputs and report through outputs, with no service calls', 'Fetch its own data from HTTP', 'Hold the global state', 'Navigate the router'], 'Smart containers load data and handle actions; dumb components just render and emit.'),
  mc('7', '`<ng-template>` content is…', ['Not rendered until something (a directive or ngTemplateOutlet) instantiates it', 'Always rendered', 'Rendered on the server only', 'Rendered twice'], 'It is a blueprint. Structural directives and @if/@for are built on templates.'),
  mc('8', 'Why does an SPA need a router?', ['To map URLs to views without full page reloads', 'To render on the server', 'To bundle CSS', 'To connect to databases'], 'The router swaps components and updates history; the server sends one HTML page.'),
]);

const flow = camp('ng-flow', 'Keeper of the Control Flow', 'Directives, control flow, @defer and pipes', ['Directives: attribute and structural, built-in', 'New (ng17+) template control flow, deferrable views', 'Pipes'], 'imp', [
  '@if / @else, @for with track and @empty, @switch (built-in control flow)',
  '@defer with triggers (on viewport, on idle, on interaction, when) and @placeholder/@loading/@error',
  'Attribute directives (change behaviour/looks) vs structural (add/remove DOM)',
  'Pipes: built-in (date, currency, async, json), pure vs impure, custom pipes',
  '@let for template variables',
], [
  mc('1', 'Why is `track` required in `@for (item of items; track item.id)`?', ['So Angular can tell items apart and reuse DOM nodes instead of rebuilding them', 'To sort the list', 'For accessibility', 'It enables @empty'], 'Tracking by a stable id keeps DOM (and component state) when the list changes.'),
  mc('2', 'What shows when the list is empty?', ['The @empty block', 'Nothing, @for has no empty case', 'An error', 'The @else block of the nearest @if'], '@for (x of xs; track x.id) { ... } @empty { <p>No items</p> }'),
  mc('3', 'What does `@defer (on viewport) { <heavy-chart /> }` do?', ['Lazy-loads the chart\'s code and renders it when the placeholder scrolls into view', 'Renders the chart twice', 'Delays rendering by a fixed time', 'Renders on the server only'], 'Deferred blocks split their dependencies into separate chunks automatically.'),
  mc('4', 'Attribute vs structural directive:', ['Attribute changes an element\'s look/behaviour; structural adds or removes elements', 'They are the same', 'Structural only styles elements', 'Attribute directives need a *'], 'NgClass and NgStyle are attribute directives; *ngIf and *ngFor were structural (now mostly replaced by @if/@for).'),
  mc('5', 'A pure pipe re-runs when…', ['Its input reference (or arguments) changes', 'Every change detection cycle', 'Only once ever', 'Only on click'], 'Mutating an array in place won\'t re-run a pure pipe; give it a new array. Impure pipes run every cycle.'),
  mc('6', 'What does `{{ user$ | async }}` do?', ['Subscribes to the observable, renders the latest value and unsubscribes on destroy', 'Converts the value to JSON', 'Delays rendering', 'Makes an HTTP call'], 'The async pipe handles subscription lifecycle and marks OnPush components for check.'),
  mc('7', 'In `@defer`, which block shows while the deferred chunk is being fetched?', ['@loading', '@placeholder', '@error', '@empty'], '@placeholder shows before the trigger fires; @loading while loading; @error if loading fails.'),
  mc('8', 'What does `@let total = price() * qty();` do in a template?', ['Declares a read-only template variable you can reuse below', 'Creates a component field', 'Starts a loop', 'Defines a pipe'], '@let (Angular 18.1+) avoids repeating long expressions or async pipes.'),
]);

const life = camp('ng-life', 'The Hook-Bearer', 'Lifecycle, inputs/outputs and queries', ['Lifecycle events', 'View vs content, ViewChild/ViewChildren, ContentChild/ContentChildren', 'Signal inputs, model, output'], 'golem', [
  'Lifecycle order: constructor, ngOnChanges, ngOnInit, ngDoCheck, ngAfterContentInit, ngAfterViewInit, ngOnDestroy',
  'Signal-based input(), input.required(), model(), output()',
  'View (your template) vs content (projected with <ng-content>)',
  'viewChild()/contentChild() signal queries and the older @ViewChild decorators',
  'DestroyRef and afterNextRender',
], [
  mc('1', 'Where should you start loading data that depends on inputs?', ['ngOnInit (inputs are set by then), or a computed/effect on signal inputs', 'The constructor', 'ngOnDestroy', 'ngAfterViewChecked'], 'Inputs are not set yet when the constructor runs.'),
  mc('2', 'When are @ViewChild / viewChild() results first available?', ['After the view is initialised (ngAfterViewInit for decorator queries)', 'In the constructor', 'In ngOnChanges', 'Only after a click'], 'Signal queries update automatically; read them in effects, computed or after render.'),
  mc('3', 'View vs content:', ['View = elements in the component\'s own template; content = what the parent projects via <ng-content>', 'They mean the same', 'Content is CSS only', 'View is the URL'], 'Use contentChild for projected children, viewChild for your own template.'),
  mc('4', 'What does `name = input.required<string>()` give you?', ['A required input exposed as a signal: read it with name()', 'A form control', 'An output', 'A mutable field'], 'Signal inputs are read-only from inside; the template errors if the parent leaves a required input out.'),
  mc('5', 'Which hook is the place to clean up subscriptions and timers?', ['ngOnDestroy (or DestroyRef.onDestroy / takeUntilDestroyed)', 'ngOnInit', 'ngAfterViewInit', 'ngDoCheck'], 'Missed cleanup is the classic Angular memory leak.'),
  mc('6', 'What does `model()` create?', ['A two-way bindable signal: the parent can use [(value)] and the child can set it', 'A data model class', 'A form group', 'A route model'], 'model() is an input plus an implicit valueChange output.'),
  mc('7', 'ngOnChanges runs…', ['Before ngOnInit, and again whenever an input gets a new value (by reference)', 'Only once', 'After every click', 'Only when a signal changes inside the component'], 'It fires for decorator and signal inputs alike, but with signal inputs you usually reach for computed/effect instead.'),
  mc('8', 'How do you emit an event to the parent in modern Angular?', ['saved = output<Item>(); then this.saved.emit(item)', 'this.parent.saved(item)', 'window.dispatchEvent', 'return item from a method'], 'output() replaces @Output() + EventEmitter with the same template syntax.'),
], S);

const di = camp('ng-di', 'The Injector Saint', 'Dependency injection, providers and tokens', ['DI basic', 'Providers: services, tokens', 'Dependency resolution modifiers', 'Module injection tree', 'Resolving circular dependency'], 'snake', [
  '@Injectable({ providedIn: "root" }) and inject() vs constructor injection',
  'useClass, useValue, useFactory, useExisting; InjectionToken for non-class values',
  'Hierarchy: environment injectors (root, route) and element injectors (component providers)',
  'Resolution modifiers: optional, self, skipSelf, host',
  'Breaking circular dependencies (forwardRef, restructuring, inject() inside methods)',
], [
  mc('1', 'What does `providedIn: "root"` mean?', ['One app-wide singleton, tree-shaken away if nobody injects it', 'A new instance per component', 'Only available to the root component', 'Created on the server'], 'It is the default for most services.'),
  mc('2', 'How do you provide a plain config object (not a class)?', ['Create an InjectionToken and provide it with useValue', 'Inject the object directly by its interface', 'Put it on window', 'Use @Injectable on the object'], 'Interfaces vanish at runtime, so they can\'t be DI tokens. InjectionToken<T> can.'),
  mc('3', 'A service listed in a component\'s `providers: [...]`:', ['Gets a new instance for that component and its children', 'Is a global singleton', 'Is ignored', 'Is shared with sibling components'], 'Element injectors scope services to a component subtree (per-widget state).'),
  mc('4', 'What does `inject(Logger, { optional: true })` return when nothing provides Logger?', ['null', 'It throws', 'undefined', 'A default Logger'], 'Without optional, a missing provider throws NullInjectorError.'),
  mc('5', 'Where can you call `inject()`?', ['In an injection context: constructors, field initialisers, provider factories, guards/resolvers', 'Anywhere, including setTimeout callbacks', 'Only in templates', 'Only in modules'], 'Outside an injection context it throws; runInInjectionContext can help.'),
  mc('6', '`useFactory` is for…', ['Building a value with logic and other dependencies (deps or inject() inside the factory)', 'Aliasing another provider', 'Providing a constant', 'Lazy routes'], 'useExisting aliases one token to another instance; useClass swaps the implementation.'),
  mc('7', 'What does `skipSelf` do?', ['Starts the lookup from the parent injector, ignoring the current element\'s providers', 'Skips injection entirely', 'Injects lazily', 'Only searches the root'], 'Used e.g. to prevent a module or service from being provided twice.'),
  mc('8', 'Service A injects B and B injects A. Best fix?', ['Restructure: extract the shared logic into a third service', 'Add more providers', 'Use any', 'Make both components'], 'forwardRef or lazy inject() can paper over it, but a cycle usually means a missing abstraction.'),
], S);

const router = camp('ng-router', 'The Wayfinder of Halls', 'Routing, guards, resolvers and lazy loading', ['Routing: defining/nesting routes, guards, lazy loading, resolve data, redirects, location strategy', 'Lazy loading'], 'imp', [
  'Routes, child routes, <router-outlet>, routerLink, route params (and withComponentInputBinding)',
  'Functional guards: CanActivateFn, CanMatchFn, CanDeactivateFn',
  'Resolvers to load data before activation',
  'Lazy loading with loadComponent / loadChildren',
  'redirectTo, pathMatch: "full", wildcard **; PathLocationStrategy vs HashLocationStrategy',
], [
  mc('1', 'How do you lazy-load a standalone component for a route?', ['loadComponent: () => import("./admin.component").then(m => m.AdminComponent)', 'component: AdminComponent with lazy: true', 'import AdminComponent at the top of the routes file', 'loadModule: "./admin"'], 'The dynamic import becomes a separate chunk loaded on first navigation.'),
  mc('2', 'What does a CanActivateFn return to block navigation and send the user to /login?', ['A UrlTree, e.g. inject(Router).createUrlTree(["/login"])', 'undefined', 'A string "/login"', 'An HTTP request'], 'Returning false just blocks; returning a UrlTree redirects. Observables/promises of these work too.'),
  mc('3', 'Why `pathMatch: "full"` on `{ path: "", redirectTo: "home" }`?', ['Otherwise the empty path prefix matches every URL and redirects everything', 'It is required on every route', 'It makes the route lazy', 'It enables guards'], '"full" means the whole remaining URL must be empty.'),
  mc('4', 'What is a resolver for?', ['Fetching data before the route activates, so the component starts with it', 'Resolving DNS', 'Merging routes', 'Handling 404s'], 'Use it sparingly: the screen waits. Often a loading state in the component feels faster.'),
  mc('5', 'CanMatch vs CanActivate:', ['CanMatch decides whether the route config is considered at all (and prevents loading its lazy code)', 'They are identical', 'CanActivate runs before CanMatch', 'CanMatch is for forms'], 'With CanMatch false the router tries the next matching route.'),
  mc('6', 'How does a component read `:id` with `withComponentInputBinding()`?', ['Declare id = input<string>() and the router sets it', 'window.location.id', 'this.route.id', 'It cannot'], 'Without it, inject ActivatedRoute and read paramMap.'),
  mc('7', 'HashLocationStrategy (URLs like /#/users):', ['Works without server rewrites because the server only sees "/"', 'Is required for SEO', 'Is the default', 'Breaks routerLink'], 'PathLocationStrategy (the default) needs the server to send index.html for deep links.'),
  mc('8', 'A form with unsaved changes should warn before leaving. Use…', ['A CanDeactivateFn guard', 'A resolver', 'An interceptor', 'CanMatchFn'], 'It receives the component instance and can ask for confirmation.'),
], S);

const forms = camp('ng-forms', 'The Formwright', 'Template-driven, reactive and typed forms', ['Types of forms handling', 'Reactive forms', 'Typed forms'], 'golem', [
  'Template-driven (ngModel) vs reactive (FormControl/FormGroup/FormArray)',
  'Validators (built-in, custom, async) and status (valid, touched, dirty, pending)',
  'Typed forms (Angular 14+), nonNullable controls, FormBuilder',
  'valueChanges, updateOn, ControlValueAccessor for custom inputs',
], [
  mc('1', 'Reactive forms vs template-driven:', ['Reactive: the form model lives in the class (explicit, testable); template-driven: built from directives in the template', 'Template-driven are always faster', 'Reactive forms can\'t validate', 'They are the same API'], 'Reactive forms suit complex, dynamic forms; template-driven suits small ones.'),
  mc('2', 'What is `form.value.email` typed as for `new FormGroup({ email: new FormControl("") })`?', ['string | null', 'string', 'any', 'unknown'], 'Typed controls can be reset to null. nonNullable: true (or fb.nonNullable) removes the null.'),
  mc('3', 'How do you add a custom validator?', ['A function (control) => ValidationErrors | null passed in the validators list', 'A CSS class', 'A pipe', 'An interceptor'], 'Return null when valid, or an error object such as { forbidden: true }.'),
  mc('4', 'Which status means an async validator is still running?', ['PENDING', 'INVALID', 'DIRTY', 'TOUCHED'], 'control.status is VALID, INVALID, PENDING or DISABLED.'),
  mc('5', 'touched vs dirty:', ['touched = the user focused and left it; dirty = the user changed the value', 'They are the same', 'dirty = focused', 'touched = valid'], 'Show errors on touched to avoid shouting at users before they type.'),
  mc('6', 'A dynamic list of phone fields belongs in a…', ['FormArray', 'FormGroup with numbered keys only', 'Plain array of strings', 'Template variable'], 'FormArray adds and removes controls at runtime.'),
  mc('7', 'Why implement ControlValueAccessor?', ['To make a custom component work with formControl/ngModel like a native input', 'To style forms', 'To submit forms over HTTP', 'To validate passwords'], 'It wires writeValue, registerOnChange, registerOnTouched and setDisabledState.'),
  mc('8', '`updateOn: "blur"` on a control:', ['Updates value and validity only when the field loses focus', 'Disables the control', 'Submits on blur', 'Validates on every keystroke'], 'Useful for expensive validation such as async uniqueness checks.'),
], S);

const http = camp('ng-http', 'The Interceptor', 'HttpClient and interceptors', ['HTTP: interceptors, HttpClient'], 'snake', [
  'provideHttpClient(withInterceptors([...])) and HttpClient methods returning cold observables',
  'Functional interceptors: (req, next) => next(req.clone(...))',
  'Error handling with catchError, retries, HttpErrorResponse',
  'HttpParams, headers, typed responses, withFetch',
], [
  mc('1', 'When is the request sent for `this.http.get<User[]>("/api/users")`?', ['When something subscribes (it is a cold observable)', 'Immediately when get() is called', 'At app startup', 'Only with the async pipe'], 'No subscription, no request. Two subscriptions, two requests.'),
  mc('2', 'How do you add an auth header to every request?', ['A functional interceptor that clones the request with the header', 'Edit every service call', 'A route guard', 'A pipe'], 'export const authInterceptor: HttpInterceptorFn = (req, next) => next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));'),
  mc('3', 'Why `req.clone(...)` instead of changing req?', ['HttpRequest objects are immutable', 'For speed', 'clone sends the request', 'It is optional style'], 'Immutability makes requests safe to retry and inspect.'),
  mc('4', 'How are functional interceptors registered?', ['provideHttpClient(withInterceptors([authInterceptor]))', 'In each component\'s providers', 'With @Interceptor()', 'In angular.json'], 'Class interceptors use withInterceptorsFromDi() and the HTTP_INTERCEPTORS token.'),
  mc('5', 'A 404 from the server reaches your code as…', ['An error notification with an HttpErrorResponse', 'A normal value with status 404', 'A silent empty array', 'A browser alert'], 'Handle it with catchError in the stream (or the error callback of subscribe).'),
  mc('6', 'Order matters in `withInterceptors([a, b])`. For the request:', ['a runs first, then b, then the backend; responses flow back through b then a', 'b runs first', 'They run in parallel', 'Order is random'], 'Think of nested middleware.'),
  mc('7', 'How do you send `?page=2&q=lamp` cleanly?', ['http.get(url, { params: { page: 2, q: "lamp" } })', 'Concatenate strings by hand only', 'Use headers', 'Use a resolver'], 'params (or HttpParams) handles encoding.'),
  mc('8', 'A search box fires a request per keystroke. The usual fix:', ['debounceTime + distinctUntilChanged + switchMap on the input stream', 'Retry every request', 'Use a pure pipe', 'Cache in localStorage forever'], 'switchMap also cancels the previous in-flight request.'),
], S);

const cd = camp('ng-cd', 'The Zone-Bound', 'Change detection, NgZone, OnPush and zoneless', ['NgZone', 'Data checking', 'Performance'], 'imp', [
  'With zone.js (older apps, still common): change detection checks the tree after async events',
  'Zoneless: the default for new apps since Angular 21; signals, events and the async pipe tell Angular what changed',
  'OnPush: checks only on input reference change, events from the component, async pipe, or signals read in the template',
  'Signals as the reactive primitive driving fine-grained updates',
  'runOutsideAngular for noisy events; zoneless change detection',
  'markForCheck vs detectChanges',
], [
  mc('1', 'In an app that still uses zone.js, what does zone.js do?', ['Patches async APIs so Angular knows when to run change detection', 'Manages timezones', 'Renders on the server', 'Bundles the code'], 'After a click, timer or HTTP response finishes, the zone tells Angular to check.'),
  mc('2', 'An OnPush component re-renders when…', ['An input gets a new reference, it handles an event, the async pipe emits, or a signal it reads changes', 'Any timer anywhere fires', 'A mutated input array changes in place', 'Never'], 'Mutating an input object in place does not trigger an OnPush update.'),
  mc('3', 'Why run a `mousemove` handler with `ngZone.runOutsideAngular()`?', ['To avoid a change detection pass on every pixel of movement', 'To make it run on the server', 'To catch errors', 'To speed up HTTP'], 'Re-enter with ngZone.run() only when the UI really must update.'),
  mc('4', 'What does zoneless change detection rely on instead of zone.js?', ['Signals, the async pipe, event handlers and explicit markForCheck notifying Angular', 'Polling every 16 ms', 'Web Workers', 'Nothing; it never updates'], 'Older apps opt in with provideZonelessChangeDetection(); since Angular 21 new apps are zoneless by default.'),
  mc('5', 'markForCheck vs detectChanges:', ['markForCheck flags the component (and ancestors) for the next cycle; detectChanges checks now, synchronously', 'They are identical', 'detectChanges is async', 'markForCheck destroys the view'], 'Prefer signals; reach for these only in edge cases.'),
  mc('6', 'Why is calling a method in a template like `{{ total() }}` fine for a signal but suspicious for a plain method?', ['A signal read is cheap and memoised; a plain method re-runs its work on every check', 'Templates can\'t call methods', 'Signals are compiled away', 'Plain methods are cached automatically'], 'For derived values, use computed().'),
  mc('7', '"ExpressionChangedAfterItHasBeenChecked" means…', ['A value bound in the template changed during the same check cycle (dev-mode double check)', 'A network error', 'A route changed', 'The template has a typo'], 'Usually state is changed in ngAfterViewInit or by a child updating a parent synchronously.'),
  mc('8', 'Which reads a signal in a template?', ['{{ count() }}', '{{ count }}', '{{ count.value }}', '{{ count$ | async }}'], 'Signals are getter functions; the template subscribes to what it reads.'),
  mc('9', 'Since Angular 21, a new app created with `ng new`…', ['Is zoneless by default: no zone.js polyfill, provideZonelessChangeDetection() is no longer needed', 'Still requires zone.js', 'Cannot use OnPush', 'Uses the old View Engine'], 'Existing apps keep zone.js until they migrate; a schematic helps.'),
  mc('10', 'In a zoneless app, `setTimeout(() => this.name = "Bo")` changes a plain field. What happens?', ['The view may not update: nothing told Angular; use a signal (or markForCheck)', 'It updates instantly, like with zone.js', 'Angular throws', 'The page reloads'], 'With zone.js the timer would have triggered change detection; zoneless needs an explicit notification.'),
  mc('11', 'Moving an existing zone.js app to zoneless, a sensible order:', ['Make state signal/async-pipe/OnPush friendly, enable zoneless, remove zone.js from polyfills, run the tests', 'Delete zone.js first and see what breaks in production', 'Rewrite the app', 'Switch every component to Default change detection'], 'Apps that already use OnPush and signals usually need few changes.'),
  mc('12', 'What does `NgZone.onStable` or `runOutsideAngular` mean in a zoneless app?', ['Little: they only matter while zone.js is present', 'They are required', 'They make apps faster in zoneless mode', 'They enable SSR'], 'Code relying on zone hooks needs another trigger (afterNextRender, signals) after the migration.'),
], X);

const arch = camp('ng-arch', 'The Standalone Abbess', 'Standalone, NgModule, dynamic components, directive composition and SSR', ['Standalone components', 'NgModule', 'Dynamic loading components', 'Directive composition API', 'Angular Universal (SSR)'], 'golem', [
  'Standalone components (the default since v19): imports listed on the component',
  'NgModule: declarations, imports, exports, providers, and when you still meet them',
  'Dynamic components: ViewContainerRef.createComponent, NgComponentOutlet',
  'hostDirectives (directive composition API)',
  'SSR, hydration (incremental hydration), prerendering',
], [
  mc('1', 'In a standalone component, where do you list the directives and components it uses?', ['In the component\'s own imports array', 'In an NgModule declarations array', 'In main.ts only', 'Nowhere, Angular finds them'], 'Each standalone component declares its own template dependencies.'),
  mc('2', 'How do you create a component at runtime?', ['viewContainerRef.createComponent(MyComponent)', 'new MyComponent() and append it', 'document.createElement("my-component") only', 'With a pipe'], 'You can set inputs with componentRef.setInput(). NgComponentOutlet does it from a template.'),
  mc('3', 'What does `hostDirectives: [TooltipDirective]` on a component do?', ['Applies the directive to the component\'s host element automatically (directive composition)', 'Imports the directive for the template', 'Creates a child component', 'Lazy-loads the directive'], 'You can expose selected inputs and outputs of the host directive.'),
  mc('4', 'What is hydration?', ['The client reuses the server-rendered DOM and attaches behaviour instead of re-rendering it', 'Downloading CSS', 'Refilling forms', 'A memory leak'], 'It avoids flicker and wasted work. Incremental hydration defers parts with @defer triggers.'),
  mc('5', 'Main benefit of SSR or prerendering for a public site:', ['Faster first paint and better SEO, because HTML arrives ready', 'Smaller JavaScript always', 'No server needed', 'Offline support'], 'Prerendering (SSG) builds static HTML at build time for routes that don\'t change per request.'),
  mc('6', 'Where do NgModules still appear in modern code?', ['Older apps and some libraries; standalone code can import NgModules directly', 'They are required for routing', 'Every component needs one', 'Only in tests'], 'importProvidersFrom bridges module providers into standalone bootstrap.'),
  mc('7', 'In SSR code, why guard `window` and `localStorage` access?', ['They don\'t exist on the server; use isPlatformBrowser or afterNextRender', 'They are slow', 'They are deprecated', 'They break AOT'], 'afterNextRender runs only in the browser after rendering.'),
  mc('8', 'How do you bootstrap a standalone app?', ['bootstrapApplication(AppComponent, appConfig)', 'platformBrowserDynamic().bootstrapModule(AppModule) only', 'new AppComponent().start()', 'ng serve'], 'appConfig holds providers such as provideRouter and provideHttpClient.'),
], X);

const perf = camp('ng-perf', 'The Leaking Canon', 'Performance and memory leaks', ['Advanced performance techniques', 'Potential memory leaks', 'Lazy loading'], 'snake', [
  'track in @for, OnPush/signals, lazy routes, @defer, image optimisation (NgOptimizedImage)',
  'Bundle budgets and analysing bundles',
  'Memory leaks: subscriptions, listeners, timers, detached DOM, global stores holding big data',
  'takeUntilDestroyed, DestroyRef, async pipe',
  'Pure pipes and computed signals instead of template method calls',
], [
  mc('1', 'Which subscription leaks?', ['interval(1000).subscribe(...) in a component with no unsubscribe', 'this.http.get(url).subscribe(...) for one response', 'data$ | async in the template', 'interval(1000).pipe(takeUntilDestroyed()).subscribe(...)'], 'HTTP completes after one value. An interval never completes on its own.'),
  mc('2', 'What does `takeUntilDestroyed()` need when called outside a constructor or field initialiser?', ['A DestroyRef argument', 'Nothing ever', 'An NgModule', 'zone.js'], 'In an injection context it injects DestroyRef itself; elsewhere pass one in.'),
  mc('3', 'What does NgOptimizedImage (`ngSrc`) help with?', ['Lazy loading, priority hints for LCP images, responsive srcset and size warnings', 'Image editing', 'SVG animation', 'Uploading images'], 'Mark the hero image with priority to improve Largest Contentful Paint.'),
  mc('4', 'What are bundle budgets in angular.json?', ['Size limits that warn or fail the build when bundles grow too big', 'Server costs', 'Memory limits at runtime', 'Rate limits'], 'They catch accidental heavy imports early.'),
  mc('5', 'A huge list (10 000 rows) renders slowly. Best options:', ['Virtual scrolling (cdk-virtual-scroll) or pagination, plus track', 'Remove track', 'Use more pipes', 'Wrap it in more divs'], 'Only render what is visible.'),
  mc('6', 'Why can a component that was destroyed still use memory?', ['Something long-lived (a service, a global listener, a store) still references it', 'Angular never frees components', 'CSS keeps it alive', 'It is cached on purpose'], 'Use the browser\'s memory tools: heap snapshots show what holds detached nodes.'),
  mc('7', 'Lazy loading routes mainly improves…', ['Initial load time, by keeping rarely used features out of the main bundle', 'Runtime animations', 'Server memory', 'Type checking'], 'Pair with a preloading strategy for routes users will likely visit.'),
  mc('8', 'Derived value shown in a template: best approach?', ['A computed() signal (or a pure pipe)', 'A method doing the work in every check', 'A setTimeout', 'An effect writing to another signal'], 'computed memoises and only recalculates when its signals change.'),
], X);

export const angularRegion: Region = {
  id: 'ng-cathedral',
  name: 'The Choir Cathedral',
  subtitle: 'Angular Core',
  stat: 'Angular',
  theme: 15, style: 'castle', scene: 'choir',
  subject: 'Angular',
  tagline: 'High above the Ward the choir sings in components. Every hymn is checked for changes, verse by verse.',
  quests: [comp, flow, life, di, router, forms, http, cd, arch, perf],
  forges: [{
    id: 'ng-forge', name: 'The Choir Anvil', x: 0, y: 0,
    challenges: [
      { id: 'nf-signal', lang: 'js', title: 'A Signal of Your Own', prompt: 'Write a tiny signal: `signal(initial)` returns a function that reads the value, with `.set(v)` and `.update(fn)` methods, and `.subscribe(cb)` that calls cb(newValue) on every change and returns an unsubscribe function. Setting the same value (===) must not notify.',
        starter: 'function signal(initial) {\n  \n}\n',
        tests: 'const s = signal(1);\nassert(s() === 1, "read");\nconst seen = [];\nconst off = s.subscribe(v => seen.push(v));\ns.set(2); s.update(v => v * 10); s.set(20);\nassert(eq(seen, [2, 20]), "notifies on change only, got " + JSON.stringify(seen));\noff(); s.set(5);\nassert(eq(seen, [2, 20]) && s() === 5, "unsubscribe works");',
        hint: 'Keep value and a Set of listeners in a closure. read = () => value; read.set = v => { if (v === value) return; value = v; listeners.forEach(l => l(v)); }',
        solution: 'function signal(initial) {\n  let value = initial;\n  const listeners = new Set();\n  const read = () => value;\n  read.set = v => {\n    if (v === value) return;\n    value = v;\n    listeners.forEach(l => l(v));\n  };\n  read.update = fn => read.set(fn(value));\n  read.subscribe = cb => { listeners.add(cb); return () => listeners.delete(cb); };\n  return read;\n}\n' },
      { id: 'nf-injector', lang: 'js', title: 'The Little Injector', prompt: 'Write `createInjector(providers)` where providers is an array of `{ provide, useValue }` or `{ provide, useFactory, deps }`. It returns `{ get(token) }`. get returns the same instance every time (singletons), resolves factory deps first, and throws `Error("No provider for " + token)` for unknown tokens.',
        starter: 'function createInjector(providers) {\n  \n}\n',
        tests: 'let made = 0;\nconst inj = createInjector([\n  { provide: "url", useValue: "/api" },\n  { provide: "http", useFactory: url => ({ url, id: ++made }), deps: ["url"] },\n]);\nassert(inj.get("http").url === "/api", "deps resolved");\nassert(inj.get("http") === inj.get("http") && made === 1, "singleton");\nlet threw = "";\ntry { inj.get("nope"); } catch (e) { threw = e.message; }\nassert(threw === "No provider for nope", "unknown token message: " + threw);',
        hint: 'Map token → provider and a cache Map. get: if cached return it; else value = p.useValue ?? p.useFactory(...(p.deps ?? []).map(get)).',
        solution: 'function createInjector(providers) {\n  const byToken = new Map(providers.map(p => [p.provide, p]));\n  const cache = new Map();\n  function get(token) {\n    if (cache.has(token)) return cache.get(token);\n    const p = byToken.get(token);\n    if (!p) throw new Error("No provider for " + token);\n    const value = "useValue" in p ? p.useValue : p.useFactory(...(p.deps ?? []).map(get));\n    cache.set(token, value);\n    return value;\n  }\n  return { get };\n}\n' },
      { id: 'nf-route', lang: 'js', title: 'Matching the Halls', prompt: 'Write `matchRoute(pattern, url)` for router-style patterns. It returns an object of params when the url matches, or null.\n\nmatchRoute("/users/:id", "/users/42") → { id: "42" }\nmatchRoute("/users/:id/posts/:post", "/users/7/posts/9") → { id: "7", post: "9" }\nmatchRoute("/users/:id", "/users") → null',
        starter: 'function matchRoute(pattern, url) {\n  \n}\n',
        tests: 'assert(eq(matchRoute("/users/:id", "/users/42"), { id: "42" }), "one param");\nassert(eq(matchRoute("/users/:id/posts/:post", "/users/7/posts/9"), { id: "7", post: "9" }), "two params");\nassert(matchRoute("/users/:id", "/users") === null, "too short");\nassert(matchRoute("/users/:id", "/admins/1") === null, "static part must match");\nassert(eq(matchRoute("/about", "/about"), {}), "no params");',
        hint: 'Split both on "/", compare lengths, then walk the parts: ":name" captures, anything else must be equal.',
        solution: 'function matchRoute(pattern, url) {\n  const p = pattern.split("/"), u = url.split("/");\n  if (p.length !== u.length) return null;\n  const params = {};\n  for (let i = 0; i < p.length; i++) {\n    if (p[i].startsWith(":")) params[p[i].slice(1)] = u[i];\n    else if (p[i] !== u[i]) return null;\n  }\n  return params;\n}\n' },
    ],
  }],
  bosses: [boss('ng-boss', 'Saint Zoneward', 'the Detector of All Changes', 'ng-saint',
    'Beneath the cathedral\'s dome a pale saint watches every clock, click and promise in the city, and re-reads the whole choir each time one of them ticks.',
    ['ng-comp', 'ng-flow', 'ng-life', 'ng-di', 'ng-router', 'ng-forms', 'ng-http', 'ng-cd', 'ng-arch', 'ng-perf'], [
      hard('h1', 'An OnPush child receives `[items]="items"`. The parent does `this.items.push(newItem)`. What does the child show?', ['The old list: the array reference didn\'t change', 'The new list immediately', 'An error', 'An empty list'], 'OnPush compares input references. Use this.items = [...this.items, newItem] or a signal.', undefined, X),
      hard('h2', 'Two components inject `CartService` provided in root, and one also lists it in its own providers. How many instances exist?', ['Two: the root singleton and one for that component\'s subtree', 'One', 'Three', 'Zero until bootstrap'], 'A component-level provider shadows the root one for that subtree.', undefined, S),
      hard('h3', 'What does this guard do for a logged-out user?', ['Redirects to /login', 'Blocks with a blank page', 'Throws', 'Allows navigation'], 'Returning a UrlTree from a guard redirects.', 'export const authGuard: CanActivateFn = () =>\n  inject(Auth).isLoggedIn() ? true : inject(Router).createUrlTree(["/login"]);', S),
      hard('h4', 'Why might this effect cause an infinite loop?', ['It reads count and writes count, so every write re-triggers it', 'Effects can\'t read signals', 'set() is async', 'It never runs'], 'Derive values with computed() instead of effects that write to signals they read.', 'effect(() => {\n  this.count.set(this.count() + 1);\n});', X),
      hard('h5', 'With `switchMap`, a user types "a", then quickly "ab". What happens to the request for "a"?', ['It is cancelled (unsubscribed) when "ab" arrives', 'Both results are shown in order', 'The "ab" request waits for "a"', 'Nothing is sent'], 'switchMap keeps only the latest inner observable.', undefined, S),
      hard('h6', 'Order of these hooks on first render:', ['ngOnChanges → ngOnInit → ngAfterContentInit → ngAfterViewInit', 'ngOnInit → ngOnChanges → ngAfterViewInit → ngAfterContentInit', 'ngAfterViewInit → ngOnInit → ngOnChanges → ngAfterContentInit', 'ngOnInit → ngAfterViewInit → ngOnChanges → ngAfterContentInit'], 'Inputs first, then init, then projected content, then the component\'s own view.', undefined, S),
      hard('h7', 'A lazily loaded route provides `ReportsService` in its `providers`. Who gets that instance?', ['Components and services inside that route\'s subtree (a route environment injector)', 'The whole app', 'Only the first component', 'Nobody until reload'], 'Route-level providers create an environment injector for the lazy part of the app.', undefined, X),
      hard('h9', 'A component uses zone.js today. After switching the app to zoneless, which still updates the view without changes?', ['A click handler that sets a signal', 'A setInterval that mutates a plain field', 'A third-party callback that pushes into an array field', 'A Promise.then that assigns a plain field'], 'Events and signals notify Angular; plain-field mutations from timers or callbacks no longer do.'),
      order('h8', 'Order the lines: a functional interceptor that adds a token.', ['export const authInterceptor: HttpInterceptorFn = (req, next) => {', '  const token = inject(AuthStore).token();', '  if (!token) return next(req);', '  const authed = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });', '  return next(authed);', '};'], 'Read the token via inject(), pass through untouched requests, clone to add the header.', S),
    ], 250, 34)],
};
