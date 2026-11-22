// The Old Ward, deep below the Lamplit Ward: an AngularJS quarter that burned and was never rebuilt.
// Its wardens and its beast ask about AngularJS and migrating it to modern Angular.
import type { Question } from '../types';
import { mc, hard } from '../dsl';

const P = (id: string) => `ow.${id}`;
export const OW_QS: Question[] = [
  mc(P('q1'), 'AngularJS (1.x) and Angular (2+) are…', ['Different frameworks: Angular was a full rewrite in TypeScript', 'The same framework with a new version number', 'Angular is a plugin for AngularJS', 'AngularJS is the newer one'], 'Same team, new architecture: components, DI, TypeScript, no $scope.'),
  mc(P('q2'), 'When did AngularJS reach end of long-term support?', ['December 31, 2021', 'January 1, 2016', 'June 2019', 'It is still supported'], 'Google ended LTS on 31 December 2021; Angular 2 had shipped in 2016.'),
  mc(P('q3'), 'What was `$scope` in AngularJS?', ['An object that glued a controller to its view; templates read and wrote its properties', 'A CSS scope', 'A module loader', 'A router'], 'Modern Angular uses component class fields (and signals) instead.'),
  mc(P('q4'), 'What was the "digest cycle"?', ['AngularJS re-checked every watcher until no value changed', 'A build step', 'A garbage collector', 'An HTTP retry loop'], 'Thousands of watchers made big pages slow; Angular replaced it with change detection, now with signals.'),
  mc(P('q5'), 'Which AngularJS feature caused the most performance trouble?', ['Two-way binding everywhere with many watchers', 'Filters', 'Modules', 'Services'], 'Modern Angular prefers one-way data flow; [(ngModel)] and model() are explicit.'),
  mc(P('q6'), '`ng-repeat` became what in Angular?', ['*ngFor, and now the @for block', '*ngIf', 'ngSwitch', 'ngClass'], '@for requires a track expression, which also fixes many rendering-performance bugs.'),
  mc(P('q7'), '`ng-if` became what?', ['*ngIf, and now the @if block', '@for', '[hidden]', 'ngShow'], '@if, @else if, @else are built into the template syntax.'),
  mc(P('q8'), 'AngularJS filters (like `| currency`) became…', ['Pipes', 'Directives', 'Services', 'Guards'], 'Pure pipes only re-run when their input reference changes.'),
  mc(P('q9'), 'What did `$http` become?', ['HttpClient, returning Observables', 'fetch only', 'XMLHttpRequest wrappers per component', 'Nothing'], 'Interceptors replaced $httpProvider interceptors.'),
  mc(P('q10'), 'What did `$q` (AngularJS promises) give way to?', ['Native Promises and Observables', 'Callbacks', 'Generators', 'Web Workers'], 'Angular runs on standard JavaScript async primitives.'),
  mc(P('q11'), 'What official tool let AngularJS and Angular run side by side during a migration?', ['ngUpgrade (UpgradeModule / downgradeComponent)', 'ng update', 'Angular Elements only', 'Webpack'], 'It allowed migrating component by component in one running app.'),
  mc(P('q12'), 'In a hybrid app, `downgradeComponent` does what?', ['Lets an Angular component be used inside AngularJS templates', 'Removes a component', 'Converts TypeScript to JavaScript', 'Lowers bundle size'], 'upgradeComponent does the reverse direction.'),
  mc(P('q13'), 'AngularJS controllers + templates map most closely to…', ['Angular components', 'Angular services', 'Angular modules', 'Angular pipes'], 'A component is a class with a template and a selector.'),
  mc(P('q14'), 'AngularJS `.component()` (added in 1.5) helped migrations because…', ['It already looked like Angular components: inputs, outputs, lifecycle hooks', 'It was faster', 'It removed $scope from the whole app', 'It compiled to TypeScript'], 'Teams moved to .component() first, then upgraded.'),
  mc(P('q15'), 'What is a common modern alternative to migrating a huge AngularJS app all at once?', ['Strangler pattern: new routes in Angular, old ones retired gradually', 'Rewrite over one weekend', 'Keep AngularJS forever', 'Wrap the whole app in an iframe permanently'], 'Ship value continuously while the old part shrinks.'),
  mc(P('q16'), 'AngularJS dependency injection relied on parameter names, which broke when…', ['Code was minified (names got shortened), unless you used the array annotation', 'You used ES5', 'You used more than 3 services', 'You used directives'], 'Angular\'s DI uses types and tokens, so minification is safe.'),
  mc(P('q17'), '`ng-model` two-way binding is written how in Angular templates?', ['[(ngModel)]="value" (banana-in-a-box)', 'ng-model="value"', '{{value}}=', '(ngModel)'], 'It is shorthand for [ngModel] plus (ngModelChange).'),
  mc(P('q18'), 'Why is staying on AngularJS today a security concern?', ['It no longer gets official security fixes', 'It can\'t use HTTPS', 'Browsers block it', 'It leaks cookies by design'], 'Unsupported frameworks accumulate unpatched vulnerabilities.'),
];

export const OW_HARD: Question[] = [
  hard(P('h1'), 'Why did deeply nested AngularJS scopes cause "dot rule" bugs?', ['Child scopes inherited prototypically, so writing a primitive created a new property on the child', 'Scopes were frozen', 'Dots were invalid in templates', 'It was a browser bug'], 'Binding to obj.prop (with a dot) wrote through to the parent object.'),
  hard(P('h2'), 'What did `$scope.$apply()` do?', ['Ran a function, then started a digest so AngularJS noticed outside changes', 'Applied CSS', 'Submitted a form', 'Destroyed the scope'], 'Needed after setTimeout or third-party callbacks. Angular\'s zone.js (and now signals) automated this.'),
  hard(P('h3'), 'In a hybrid ngUpgrade app, which side runs change detection after an AngularJS event?', ['Both: UpgradeModule triggers Angular change detection after each digest, and the reverse', 'Only AngularJS', 'Only Angular', 'Neither'], 'This double work is one reason hybrids are slower and temporary.'),
  hard(P('h4'), 'What was "one-time binding" (`{{::value}}`) for?', ['Removing the watcher after the first stable value to cut digest cost', 'Two-way binding', 'Escaping HTML', 'Lazy loading'], 'A workaround for watcher counts; Angular\'s OnPush and signals make it unnecessary.'),
  hard(P('h5'), 'Which AngularJS feature made XSS easy when misused?', ['ng-bind-html with $sce.trustAsHtml on untrusted data', 'ng-repeat', 'ng-show', 'Filters'], 'Angular sanitises bindings by default; bypassSecurityTrust* is the danger zone.'),
  hard(P('h6'), 'A migration plan in the right order:', ['Move to .component() and TypeScript, add a build, bootstrap a hybrid, then upgrade route by route', 'Delete AngularJS, then write Angular', 'Upgrade the CSS first', 'Rename every file first'], 'Make the old code look like the new before switching frameworks.'),
  hard(P('h7'), 'What replaced AngularJS\'s `$rootScope.$broadcast` for app-wide events?', ['A shared service exposing an Observable or signal', 'window.postMessage', 'Global variables', 'localStorage events'], 'Explicit dependencies instead of event soup.'),
  hard(P('h8'), 'What does `$watch` correspond to in modern Angular with signals?', ['effect() for side effects, computed() for derived values', 'ngOnInit', 'A pipe', 'A guard'], 'Most watches were really derived state, which computed() handles without side effects.'),
];

export const OW_WARDENS = [
  { id: 'warden-digest', name: 'Warden of the Endless Digest', sheet: 'SkullBlue', intro: 'A skull in a cage of watchers. Every time you speak it re-checks everything it has ever seen, twice.' },
  { id: 'warden-bind', name: 'Warden of the Two-Way Bind', sheet: 'Flam2', intro: 'A flame tied to its own reflection. Whatever you change, it changes back.' },
];

export const OW_BOSS = {
  id: 'ow-boss', name: 'The Ashen Hound of $rootScope', title: 'Last Beast of the Old Ward',
  intro: 'In the square where the old framework burned, a starved hound of cinders still guards the ruins. Every scope that ever leaked feeds its fire.',
  hp: 240, hit: 32,
};
