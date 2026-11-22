// The Lamplit Ward: JavaScript, from bindings and coercion to the event loop, prototypes and proxies.
// Convention (dsl.ts): the FIRST option is the right one; options are shuffled at runtime.
import type { Region, Boss, Question } from '../types';
import { mc, hard, order, camp, boss } from '../dsl';

const S = 'specialist' as const, X = 'expert' as const;

const vars = camp('js-vars', 'Vesper, the Lamplit Interpreter', 'Variables, scope blocks and the temporal dead zone', ['Variables: let, const, var', 'Block scoping, Temporal Dead Zone'], 'wizard', [
  'var (function-scoped, hoisted as undefined) vs let/const (block-scoped, in the TDZ until declared)',
  'const means the binding cannot be reassigned; the object it points to can still change',
  'Hoisting of function declarations vs function expressions',
  'Template literals and tagged templates',
], [
  mc('1', 'What is logged?', ['undefined', 'ReferenceError', '1', 'null'], 'var declarations are hoisted and initialised to undefined; the assignment happens later.', 'console.log(a);\nvar a = 1;'),
  mc('2', 'What happens?', ['ReferenceError: Cannot access \'b\' before initialization', 'undefined is logged', '1 is logged', 'TypeError'], 'let and const are hoisted too, but stay in the temporal dead zone until their declaration runs.', 'console.log(b);\nlet b = 1;'),
  mc('3', 'Which line throws?', ['user = {}', 'user.name = "Ann"', 'user.age = 3', 'None of them'], 'const forbids reassigning the binding; mutating the object it holds is allowed.', 'const user = { name: "Bo" };\nuser.name = "Ann";\nuser.age = 3;\nuser = {};'),
  mc('4', 'What is logged?', ['3 3 3', '0 1 2', '2 2 2', 'undefined ×3'], 'One shared var i: by the time the callbacks run, the loop has finished and i is 3.', 'for (var i = 0; i < 3; i++) setTimeout(() => console.log(i));'),
  mc('5', 'What is logged?', ['0 1 2', '3 3 3', '0 0 0', 'ReferenceError'], 'let creates a fresh binding for each iteration, so each callback closes over its own i.', 'for (let i = 0; i < 3; i++) setTimeout(() => console.log(i));'),
  mc('6', 'What is logged?', ['"function"', '"undefined"', 'ReferenceError', 'TypeError'], 'Function declarations are hoisted with their body, so they can be called before the line they appear on.', 'console.log(typeof greet);\nfunction greet() {}'),
  mc('7', 'What is logged?', ['TypeError: greet is not a function', '"hi"', 'ReferenceError', 'undefined'], 'Only the var is hoisted (as undefined); the function expression is assigned later.', 'greet();\nvar greet = function () { console.log("hi"); };'),
  mc('8', 'What kind of string is this?', ['Template literal: ${} embeds any expression', 'Tagged template', 'String concatenation operator', 'JSON string'], 'Backtick strings interpolate expressions and can span several lines. A tag function in front (tag`...`) makes it a tagged template.', 'const label = `Total: ${price * qty}€`;'),
]);

const types = camp('js-types', 'The Coerced', 'Types, coercion and operators', ['Data types: primitive vs complex', 'Type conversions', 'Operators, coercion', 'logical vs bitwise'], 'slime', [
  'The 7 primitives (string, number, bigint, boolean, undefined, symbol, null) and objects',
  'typeof quirks: typeof null, typeof function, Array.isArray',
  '== vs ===, truthy/falsy values, NaN',
  'Explicit conversion: Number(), String(), parseInt with a radix; implicit coercion with + and -',
  '&& / || / ?? return operands, not booleans; & and | are bitwise',
], [
  mc('1', 'What is `typeof null`?', ['"object"', '"null"', '"undefined"', '"primitive"'], 'A historic bug kept for compatibility. Check for null with === null.'),
  mc('2', 'What is logged?', ['"12" 1', '3 1', '"12" "11"', '3 "11"'], '+ with a string concatenates; - always converts to numbers.', 'console.log("1" + 2, "2" - 1);'),
  mc('3', 'Which value is truthy?', ['"0"', '0', '""', 'NaN'], 'Only false, 0, -0, 0n, "", null, undefined and NaN are falsy. Any non-empty string, even "0", is truthy.'),
  mc('4', 'What is `NaN === NaN`?', ['false', 'true', 'TypeError', 'undefined'], 'NaN is the only value not equal to itself. Use Number.isNaN(x) or Object.is(x, NaN).'),
  mc('5', 'What is logged?', ['0 5', '5 5', '0 0', 'null 5'], '?? only falls back for null/undefined; || falls back for any falsy value, including 0.', 'const n = 0;\nconsole.log(n ?? 5, n || 5);'),
  mc('6', 'What is `null == undefined` and `null === undefined`?', ['true and false', 'false and false', 'true and true', 'false and true'], 'Loose equality treats null and undefined as equal to each other (and to nothing else).'),
  mc('7', 'What does `parseInt("08px", 10)` return?', ['8', 'NaN', '0', '"08"'], 'parseInt reads digits until the first invalid character. Always pass the radix.'),
  mc('8', 'What is `5 & 3` vs `5 && 3`?', ['1 and 3', '3 and 1', 'true and true', '8 and 3'], '& is bitwise AND (101 & 011 = 001). && returns the second operand when the first is truthy.'),
]);

const arrays = camp('js-arrays', 'Hoarder of Elements', 'Arrays, objects and their methods', ['Collections: arrays, array methods', 'Objects'], 'golem', [
  'map / filter / reduce / find / some / every / flat / flatMap',
  'Mutating (push, splice, sort, reverse) vs non-mutating (slice, toSorted, toReversed, with)',
  'Object.keys/values/entries, Object.fromEntries, property shorthand, computed keys',
  'Copying: spread is shallow; structuredClone for deep copies',
  'sort() without a comparator compares strings',
], [
  mc('1', 'What is logged?', ['[1, 10, 2]', '[1, 2, 10]', '[10, 2, 1]', 'TypeError'], 'Without a comparator, sort converts items to strings: "10" < "2". Use (a, b) => a - b for numbers.', 'console.log([10, 1, 2].sort());'),
  mc('2', 'What is logged?', ['6', '[1, 2, 3]', '"123"', '0'], 'reduce folds the array into one value, starting from the initial value 0.', 'console.log([1, 2, 3].reduce((sum, x) => sum + x, 0));'),
  mc('3', 'Which method does NOT change the original array?', ['slice', 'splice', 'sort', 'reverse'], 'slice returns a copy of a section. ES2023 added non-mutating toSorted, toReversed, toSpliced and with.'),
  mc('4', 'What is logged?', ['2', '{ id: 2 }', 'true', '1'], 'find returns the first matching element; findIndex returns its index.', 'const xs = [{ id: 1 }, { id: 2 }];\nconsole.log(xs.find(x => x.id === 2).id);'),
  mc('5', 'What is logged?', ['"changed"', '"orig"', 'undefined', 'TypeError'], 'Spread makes a shallow copy: the nested object is shared between both.', 'const a = { inner: { v: "orig" } };\nconst b = { ...a };\nb.inner.v = "changed";\nconsole.log(a.inner.v);'),
  mc('6', 'How do you deep-copy plain data (objects, arrays, Dates, Maps)?', ['structuredClone(value)', '{ ...value }', 'Object.assign({}, value)', 'value.slice()'], 'structuredClone copies nested structures (not functions or class prototypes). JSON round-trips lose Dates, Maps and undefined.'),
  mc('7', 'What is logged?', ['[["a", 1], ["b", 2]]', '["a", "b"]', '[1, 2]', '{ a: 1, b: 2 }'], 'Object.entries gives [key, value] pairs; Object.fromEntries turns them back into an object.', 'console.log(Object.entries({ a: 1, b: 2 }));'),
  mc('8', 'What is logged?', ['[1, 2, 2, 4]', '[[1, 2], [2, 4]]', '[1, 2, 4]', '[2, 4]'], 'flatMap maps each item to an array and flattens one level.', 'console.log([1, 2].flatMap(x => [x, x * 2]));'),
]);

const funcs = camp('js-funcs', 'The Unbound', 'Functions, this, arrows, parameters and destructuring', ['Functions: defining, calling, scope, this', 'Arrow function', 'Default/rest/spread', 'Destructuring', 'Optional chaining'], 'imp', [
  'How `this` is decided: method call, plain call (undefined in strict mode), new, call/apply/bind',
  'Arrow functions have no own this, arguments or prototype; they capture this from where they are written',
  'Default parameters, rest parameters, spread in calls',
  'Object and array destructuring with defaults and renaming',
  'Optional chaining ?. and nullish coalescing ??',
], [
  mc('1', 'What is logged?', ['"Bo" undefined', '"Bo" "Bo"', 'undefined undefined', 'TypeError twice'], 'A method called through the object gets this = obj. The detached call has this = undefined (modules and classes are strict), so this?.name is undefined.', '"use strict";\nconst obj = { name: "Bo", hi() { return this?.name; } };\nconst f = obj.hi;\nconsole.log(obj.hi(), f());'),
  mc('2', 'Why does an arrow function inside a class method see the instance as `this`?', ['Arrows have no own this; they use the this of the enclosing method', 'Arrows always bind to window', 'Arrows copy this when called', 'Classes rebind every function'], 'That is why arrows are handy for callbacks inside methods (setTimeout, event listeners).'),
  mc('3', 'What does `fn.bind(obj)` return?', ['A new function whose this is permanently obj', 'The result of calling fn with this = obj', 'obj with fn attached', 'undefined'], 'call/apply invoke immediately; bind returns a bound function for later.'),
  mc('4', 'What is logged?', ['6', '[1, 2, 3]', 'NaN', '3'], 'Rest collects the arguments into a real array.', 'const sum = (...nums) => nums.reduce((a, b) => a + b, 0);\nconsole.log(sum(1, 2, 3));'),
  mc('5', 'What is logged?', ['"anon" 3', 'undefined 3', '"anon" undefined', 'TypeError'], 'Destructuring defaults apply when the value is undefined; renaming uses `key: newName`.', 'const { name = "anon", size: s } = { size: 3 };\nconsole.log(name, s);'),
  mc('6', 'What is logged?', ['undefined', 'TypeError', 'null', '""'], 'Optional chaining stops at null/undefined and returns undefined instead of throwing.', 'const cfg = {};\nconsole.log(cfg.theme?.colors?.primary);'),
  mc('7', 'What can an arrow function NOT be used as?', ['A constructor with new', 'A callback', 'An object property value', 'An immediately invoked function'], 'Arrows have no [[Construct]] and no prototype: new on an arrow throws TypeError.'),
  mc('8', 'What is logged?', ['10 20', '20 10', '[10, 20]', 'undefined undefined'], 'Array destructuring can swap variables without a temporary.', 'let a = 20, b = 10;\n[a, b] = [b, a];\nconsole.log(a, b);'),
], S);

const scope = camp('js-scope', 'The Closure Keeper', 'Scope, closures and strict mode', ['Scope chain', 'Nested functions and closures', 'Scope vs context', 'Strict mode'], 'snake', [
  'Lexical scope: functions see variables from where they are defined, not where they are called',
  'Closures keep variables alive after the outer function returns (private state, factories)',
  'Scope (which variables are visible) vs context (what this is)',
  'Strict mode: no silent globals, this undefined in plain calls, read-only assignments throw',
  'IIFE and module scope',
], [
  mc('1', 'What is logged?', ['1 2 3', '1 1 1', '0 1 2', 'undefined ×3'], 'Each call of next() increments the n captured in the closure.', 'function counter() {\n  let n = 0;\n  return () => ++n;\n}\nconst next = counter();\nconsole.log(next(), next(), next());'),
  mc('2', 'What is logged?', ['"outer"', '"inner"', 'undefined', 'ReferenceError'], 'Lexical scope: show() looks up x where it was defined (outer), not where it is called.', 'const x = "outer";\nfunction show() { console.log(x); }\nfunction run() { const x = "inner"; show(); }\nrun();'),
  mc('3', 'What does a closure capture?', ['The variable itself (a live binding), not a snapshot of its value', 'A copy of the value at creation time', 'Only constants', 'Only parameters'], 'If the variable changes later, the closure sees the new value.'),
  mc('4', 'In strict mode, what does `undeclared = 5` do?', ['Throws ReferenceError', 'Creates a global variable', 'Does nothing', 'Creates a block variable'], 'Sloppy mode silently creates a global; strict mode (and ES modules, classes) throws.'),
  mc('5', 'Do the counters a and b share n?', ['No, each call to counter() creates its own n', 'Yes, all closures share one n', 'Only if declared with var', 'Only in strict mode'], 'Every invocation creates a new scope, so each returned function has its own private state.', 'function counter() {\n  let n = 0;\n  return () => ++n;\n}\nconst a = counter();\nconst b = counter();'),
  mc('6', 'Scope vs context:', ['Scope = which variables are visible; context = the value of this', 'They are the same thing', 'Scope is runtime, context is compile time', 'Context only exists in classes'], 'Scope is lexical (decided by where code is written); this is decided by how a function is called.'),
  mc('7', 'Common memory leak with closures in the browser:', ['A long-lived listener closing over a large object or a removed DOM node', 'Using const', 'Returning a function', 'Arrow functions'], 'Anything a reachable closure references stays alive. Remove listeners and clear timers.'),
  mc('8', 'What is logged?', ['"global" "block"', '"block" "block"', '"global" "global"', 'ReferenceError'], 'let inside a block shadows the outer variable only inside that block.', 'let v = "global";\n{\n  let v = "block";\n}\nconsole.log(v, (() => { let v = "block"; return v; })());'),
], S);

const proto = camp('js-proto', 'Prototype Revenant', 'Prototypes, classes and inheritance', ['OOP: prototypes, inheritance, class vs prototype based'], 'golem', [
  'Every object has a [[Prototype]]; property lookup walks the chain',
  'class syntax is sugar over constructor functions and prototypes',
  'extends/super, static members, private #fields, getters/setters',
  'Object.create, Object.getPrototypeOf, instanceof',
  'Own properties vs inherited: Object.hasOwn, for...in vs Object.keys',
], [
  mc('1', 'What is logged?', ['"woof"', 'undefined', 'TypeError', '"animal"'], 'speak is not on dog itself, so lookup continues to its prototype.', 'const animal = { speak() { return this.sound; } };\nconst dog = Object.create(animal);\ndog.sound = "woof";\nconsole.log(dog.speak());'),
  mc('2', 'Where do methods defined in a class body live?', ['On ClassName.prototype, shared by all instances', 'Copied onto every instance', 'On the constructor only', 'In a hidden global table'], 'Fields (x = 1) are per instance; methods are shared through the prototype.'),
  mc('3', 'What happens if a subclass constructor uses `this` before calling `super()`?', ['ReferenceError: this is not initialized yet', 'this is undefined', 'It works', 'super is called automatically first'], 'In a derived class, the parent constructor creates the object, so super() must run first.'),
  mc('4', 'What is logged?', ['true false', 'false true', 'true true', 'false false'], 'hasOwn checks the object itself; inherited properties are not "own".', 'const base = { a: 1 };\nconst o = Object.create(base);\no.b = 2;\nconsole.log(Object.hasOwn(o, "b"), Object.hasOwn(o, "a"));'),
  mc('5', 'What does `#secret` in a class mean?', ['A truly private field, inaccessible outside the class body', 'A convention: please don\'t touch', 'A static field', 'A symbol-keyed property'], 'Unlike _secret, #secret is enforced by the language; reading it from outside is a SyntaxError.'),
  mc('6', '`static create()` on a class is called as…', ['ClassName.create()', 'instance.create()', 'ClassName.prototype.create()', 'new create()'], 'Static members belong to the constructor, not to instances.'),
  mc('7', 'How does `x instanceof Foo` decide?', ['It checks whether Foo.prototype is anywhere in x\'s prototype chain', 'It compares x.constructor.name to "Foo"', 'It checks x for every Foo method', 'It checks typeof x'], 'That is why instanceof can fail across iframes (different Foo.prototype objects).'),
  mc('8', 'What is logged?', ['"Rex says woof"', '"undefined says woof"', 'TypeError', '"Rex says undefined"'], 'super.describe() calls the parent method with the same this.', 'class Animal { constructor(n) { this.n = n; } describe() { return this.n; } }\nclass Dog extends Animal { describe() { return `${super.describe()} says woof`; } }\nconsole.log(new Dog("Rex").describe());'),
], S);

const async_ = camp('js-async', 'The Bell-Ringer of the Loop', 'The event loop, promises and async/await', ['Concurrency model and Event Loop', 'Callback hell, Promises, async/await'], 'imp', [
  'Call stack, task (macrotask) queue, microtask queue; microtasks run before the next task',
  'Promise states, then/catch/finally chaining, returning values vs throwing',
  'Promise.all / allSettled / race / any and when each rejects',
  'async functions always return a promise; await pauses only that function',
  'Error handling with try/catch around await; unhandled rejections',
], [
  mc('1', 'What is logged?', ['A D C B', 'A B C D', 'A D B C', 'A C D B'], 'Sync code first (A, D), then microtasks (the promise: C), then tasks (setTimeout: B).', 'console.log("A");\nsetTimeout(() => console.log("B"), 0);\nPromise.resolve().then(() => console.log("C"));\nconsole.log("D");'),
  mc('2', 'What does an `async` function return?', ['Always a Promise', 'Its return value directly', 'undefined until awaited', 'A generator'], 'return x resolves the promise with x; throw rejects it.'),
  mc('3', '`Promise.all([a, b, c])` when b rejects:', ['Rejects immediately with b\'s reason', 'Waits for all and returns the two that succeeded', 'Resolves with undefined for b', 'Retries b'], 'Use Promise.allSettled when you want every outcome, success or failure.'),
  mc('4', 'What is logged?', ['1 2', '2 1', '1 undefined', 'Nothing'], 'A value returned from then becomes the input of the next then.', 'Promise.resolve(1)\n  .then(x => { console.log(x); return x + 1; })\n  .then(x => console.log(x));'),
  mc('5', 'Two independent requests inside an async function. The faster way:', ['const [a, b] = await Promise.all([getA(), getB()])', 'const a = await getA(); const b = await getB();', 'await getA(); await getB() inside a for loop', 'getA().then(getB)'], 'Awaiting one after the other runs them sequentially; starting both first runs them in parallel.'),
  mc('6', 'Which of these resolves with the first promise to FULFIL (ignoring rejections until all fail)?', ['Promise.any', 'Promise.race', 'Promise.all', 'Promise.allSettled'], 'race settles with the first to settle, success or failure; any waits for the first success.'),
  mc('7', 'What is logged?', ['"caught boom"', 'Uncaught Error', '"boom"', 'Nothing'], 'await turns a rejection into a thrown error that try/catch can handle.', 'async function main() {\n  try {\n    await Promise.reject(new Error("boom"));\n  } catch (e) {\n    console.log("caught " + e.message);\n  }\n}\nmain();'),
  mc('8', 'Does `await` block the whole page?', ['No, only that async function pauses; the event loop keeps running', 'Yes, until the promise settles', 'Only in Chrome', 'Only inside loops'], 'The rest of the function is scheduled as a continuation; other events keep being handled.'),
], S);

const modules = camp('js-modules', 'The Exporter of Names', 'Modules, errors, Map/Set, Symbol and BigInt', ['ES Modules', 'Control flow and error handling', 'Keyed collections', 'Primitives in depth: Symbol, BigInt'], 'snake', [
  'import/export (named, default), live bindings, static vs dynamic import()',
  'try/catch/finally, throwing Error subclasses, error.cause',
  'Map vs object (any key type, size, order), Set for uniqueness',
  'Symbol for unique keys and well-known symbols (Symbol.iterator)',
  'BigInt for integers beyond 2^53 - 1',
], [
  mc('1', 'What does `import()` (the function form) do?', ['Loads a module on demand and returns a promise of its namespace', 'Imports synchronously', 'Only works in Node', 'Imports CSS'], 'Dynamic import powers code splitting and lazy loading (Angular\'s loadComponent uses it).'),
  mc('2', 'An ES module\'s top-level `this` is…', ['undefined', 'window', 'the module object', 'globalThis'], 'Modules are always strict, and their top level has no this.'),
  mc('3', 'Why use a Map instead of a plain object as a dictionary?', ['Keys can be any type, it has size, and it keeps insertion order without prototype keys', 'Maps are serialised by JSON.stringify', 'Objects can\'t have string keys', 'Maps are always faster to create'], 'Objects only take string/symbol keys and inherit prototype properties. JSON.stringify(new Map()) gives "{}".'),
  mc('4', 'What is logged?', ['3', '5', '[1, 2, 3]', '{1, 2, 3}'], 'A Set keeps one copy of each value.', 'console.log(new Set([1, 2, 2, 3, 3]).size);'),
  mc('5', 'What is logged?', ['"finally" then "B"', '"B" only', '"finally" only', '"A"'], 'finally runs before the function actually returns; it doesn\'t change the return value unless it returns itself.', 'function f() {\n  try { return "B"; }\n  finally { console.log("finally"); }\n}\nconsole.log(f());'),
  mc('6', 'What is `Symbol("id") === Symbol("id")`?', ['false', 'true', 'TypeError', 'undefined'], 'Every Symbol() is unique. Symbol.for("id") uses a global registry and does return the same symbol.'),
  mc('7', 'Why does `9007199254740993` print as `9007199254740992`?', ['Numbers are 64-bit floats; above 2^53 not every integer can be represented. Use BigInt (…n)', 'It is a display bug', 'The number overflows to 0', 'JS rounds to even on purpose'], 'Number.MAX_SAFE_INTEGER is 2^53 - 1. 9007199254740993n keeps exact integers.'),
  mc('8', 'How do you attach the original error when rethrowing?', ['throw new Error("Saving failed", { cause: err })', 'throw err + "Saving failed"', 'throw { err }', 'console.error(err) then return'], 'error.cause (ES2022) keeps the chain for logs and debuggers.'),
], S);

const deep = camp('js-deep', 'The Reflected', 'Iterators, generators, Proxy, weak references, regex and workers', ['Iterators and generators', 'Proxies, Reflect', 'WeakMap + WeakSet', 'Regular expressions', 'Typed arrays', 'Memory management', 'Web APIs: Workers'], 'imp', [
  'The iteration protocol: [Symbol.iterator]() returning { next() }',
  'Generators: function*, yield, lazy sequences',
  'Proxy traps (get, set, has) and Reflect as the default behaviour',
  'WeakMap/WeakSet/WeakRef: keys held weakly, garbage collection',
  'Regex flags (g, i, m, s, u, y), groups, lookahead; typed arrays for binary data',
  'Web Workers: separate thread, postMessage, no DOM',
], [
  mc('1', 'What makes an object usable in `for...of`?', ['A [Symbol.iterator]() method returning an iterator with next()', 'A length property', 'Being an Array', 'A forEach method'], 'Strings, Maps, Sets, arrays and generators all implement the protocol.'),
  mc('2', 'What is logged?', ['[1, 2, 3]', '[1, 2, 3, 4]', 'An infinite loop', '[]'], 'The generator is lazy; take() stops pulling after three values.', 'function* nat() { let n = 1; while (true) yield n++; }\nfunction take(it, k) { const out = []; for (const v of it) { if (out.length === k) break; out.push(v); } return out; }\nconsole.log(take(nat(), 3));'),
  mc('3', 'What does a Proxy\'s `get` trap let you do?', ['Intercept every property read on the proxied object', 'Speed up property access', 'Freeze the object', 'Make properties private'], 'Vue 3 reactivity, validation layers and logging wrappers are built on Proxy traps.'),
  mc('4', 'Why is `Reflect.get(target, key, receiver)` used inside a trap?', ['It performs the default operation correctly (including getters and receiver)', 'It is required by the spec', 'It bypasses the proxy for speed', 'It logs the access'], 'Reflect mirrors every trap with the original behaviour, so traps can add logic and then forward.'),
  mc('5', 'Why cache data about DOM nodes in a WeakMap?', ['When a node is removed and unreferenced elsewhere, its entry can be garbage-collected', 'WeakMaps are faster', 'WeakMaps can be iterated', 'They accept string keys'], 'WeakMap keys are held weakly and must be objects. You cannot iterate a WeakMap or read its size.'),
  mc('6', 'What does the `g` flag change for `"a1b2".match(/\\d/g)`?', ['It returns all matches: ["1", "2"]', 'It makes the match case-insensitive', 'It returns only the first match with groups', 'It anchors to the start'], 'Without g, match returns the first match plus groups. matchAll gives every match with groups.'),
  mc('7', 'What can a Web Worker NOT do?', ['Touch the DOM directly', 'Run CPU-heavy code', 'Use fetch', 'Talk to the page via postMessage'], 'Workers run on another thread with their own global scope; results come back through messages.'),
  mc('8', 'When do you reach for a typed array like `Uint8Array`?', ['Binary data: files, images, WebSockets, WebGL, crypto', 'Storing mixed objects', 'Sorting strings', 'Replacing every normal array'], 'Typed arrays are fixed-type views over an ArrayBuffer: compact and fast for raw bytes and numbers.'),
], X);

export const jsCore: Region = {
  id: 'js-core',
  name: 'The Lamplit Ward',
  subtitle: 'JavaScript Core',
  stat: 'Script',
  theme: 12, style: 'castle', scene: 'lamplit',
  subject: 'JavaScript (ECMAScript)',
  tagline: 'Gaslamps over wet cobbles. Behind every shutter, a function mutters about who its this is tonight.',
  quests: [vars, types, arrays, funcs, scope, proto, async_, modules, deep],
  forges: [{
    id: 'js-forge', name: 'The Gaslight Anvil', x: 0, y: 0,
    challenges: [
      { id: 'jf-once', lang: 'js', title: 'Once, by Lamplight', prompt: 'Write `once(fn)`: it returns a function that calls `fn` the first time and returns its result; every later call returns that same first result without calling `fn` again.\n\nconst init = once(() => Math.random());\ninit() === init() → true',
        starter: 'function once(fn) {\n  \n}\n',
        tests: 'let calls = 0;\nconst f = once((a, b) => { calls++; return a + b; });\nassert(f(1, 2) === 3, "returns the first result");\nassert(f(5, 5) === 3, "later calls return the first result");\nassert(calls === 1, "fn must run only once");',
        hint: 'Keep two variables in the closure: `done` and `result`. On the first call set both.',
        solution: 'function once(fn) {\n  let done = false, result;\n  return (...args) => {\n    if (!done) { done = true; result = fn(...args); }\n    return result;\n  };\n}\n' },
      { id: 'jf-group', lang: 'js', title: 'Sorting the Dead', prompt: 'Write `groupBy(items, keyFn)` returning a plain object whose keys are `keyFn(item)` and whose values are arrays of the matching items, in their original order.\n\ngroupBy([1, 2, 3, 4], n => n % 2 ? "odd" : "even")\n→ { odd: [1, 3], even: [2, 4] }',
        starter: 'function groupBy(items, keyFn) {\n  \n}\n',
        tests: 'assert(eq(groupBy([1, 2, 3, 4], n => (n % 2 ? "odd" : "even")), { odd: [1, 3], even: [2, 4] }), "odd/even");\nassert(eq(groupBy([], x => x), {}), "empty input");\nassert(eq(groupBy(["ant", "bee", "ape"], w => w[0]), { a: ["ant", "ape"], b: ["bee"] }), "by first letter");',
        hint: 'reduce into {}: (acc[key] ??= []).push(item). (Modern JS also has Object.groupBy, but write it yourself.)',
        solution: 'function groupBy(items, keyFn) {\n  return items.reduce((acc, item) => {\n    (acc[keyFn(item)] ??= []).push(item);\n    return acc;\n  }, {});\n}\n' },
      { id: 'jf-debounce', lang: 'js', title: 'The Patient Bell', prompt: 'Write `debounce(fn, ms)`: the returned function delays calling `fn` until `ms` milliseconds have passed without another call. Only the last call\'s arguments are used.\n\nThe tests are async: they wait for real timers.',
        starter: 'function debounce(fn, ms) {\n  \n}\n',
        tests: 'const seen = [];\nconst d = debounce(x => seen.push(x), 30);\nd(1); d(2); d(3);\nawait new Promise(r => setTimeout(r, 80));\nassert(eq(seen, [3]), "only the last call fires, got " + JSON.stringify(seen));\nd(4);\nawait new Promise(r => setTimeout(r, 80));\nassert(eq(seen, [3, 4]), "fires again after a pause");',
        hint: 'Keep a timer id in the closure. On every call: clearTimeout(timer); timer = setTimeout(() => fn(...args), ms).',
        solution: 'function debounce(fn, ms) {\n  let timer;\n  return (...args) => {\n    clearTimeout(timer);\n    timer = setTimeout(() => fn(...args), ms);\n  };\n}\n' },
    ],
  }],
  bosses: [
    { ...boss('js-coercer', 'The Coercer', 'Who Makes Truthy Things Lie', 'ng-coercer',
      'Two faces on one body, forever arguing whether [] == ![]. It hunts the careless near the old fountain.',
      ['js-types', 'js-arrays', 'js-funcs'], [
        hard('h1', 'Predict the output.', ['true', 'false', 'TypeError', 'undefined'], '![] is false; [] == false converts both to numbers: "" → 0 and false → 0.', 'console.log([] == ![]);'),
        hard('h2', 'Predict the output.', ['"[object Object]"', '"{}"', '"undefined"', '0'], 'Adding an object to a string calls its toString().', 'console.log("" + {});'),
        hard('h3', 'Predict the output.', ['[1, NaN, NaN]', '[1, 2, 3]', '[1, NaN, 3]', '["1", "2", "3"]'], 'map passes (value, index) and parseInt takes the index as the radix: parseInt("2", 1) has an invalid radix, and "3" is not a digit in base 2.', 'console.log(["1", "2", "3"].map(parseInt));'),
        hard('h4', 'Predict the output.', ['0.30000000000000004 false', '0.3 true', '0.3 false', 'NaN false'], 'Binary floating point can\'t represent 0.1 exactly. Compare with a tolerance (Number.EPSILON) or use integers (cents).', 'console.log(0.1 + 0.2, 0.1 + 0.2 === 0.3);'),
      ], 160, 26), field: true, x: 30, y: 33 } as Boss,
    {
      ...boss('js-boss', 'Vicar Hoistwell', 'the Lamp That Moves Before It Is Lit', 'ng-vicar',
        'In the bell tower above the Ward stands a vicar who declares everything before it exists. His lamp is already burning when you arrive; it was burning before you were born.',
        ['js-vars', 'js-types', 'js-arrays', 'js-funcs', 'js-scope', 'js-proto', 'js-async', 'js-modules', 'js-deep'], [
          hard('h1', 'Predict the output.', ['1 4 3 2', '1 2 3 4', '1 3 4 2', '1 4 2 3'], 'Sync: 1 and 4. Microtask: 3. Task: 2. An awaited value continues in a microtask too.', 'console.log(1);\nsetTimeout(() => console.log(2));\n(async () => { await null; console.log(3); })();\nconsole.log(4);', S),
          hard('h2', 'Predict the output.', ['undefined', '"Ward"', 'ReferenceError', 'TypeError'], 'The inner var name is hoisted to the top of the function and shadows the outer one, still undefined when logged.', 'var name = "Ward";\nfunction f() {\n  console.log(name);\n  var name = "Tower";\n}\nf();', S),
          hard('h3', 'Predict the output.', ['2', '1', 'undefined', 'NaN'], 'Both closures share the same count variable from one call of make().', 'function make() {\n  let count = 0;\n  return { inc: () => ++count, get: () => count };\n}\nconst c = make();\nc.inc(); c.inc();\nconsole.log(c.get());', S),
          hard('h4', 'Predict the output.', ['"Bo"', 'undefined', 'TypeError', '""'], 'The arrow inside the method captures this from greet(), which was called on the object.', 'const o = {\n  name: "Bo",\n  greet() { return (() => this.name)(); },\n};\nconsole.log(o.greet());', S),
          hard('h5', 'Predict the output.', ['["a", "b"] ["a", "b", "c"]', '["a", "b"] ["a", "b"]', '["a", "b", "c"] ["a", "b", "c"]', 'TypeError'], 'Object.keys lists only own keys (a, b); for...in also walks inherited enumerable keys, so it adds c from the prototype.', 'const proto = { c: 3 };\nconst o = Object.create(proto);\no.a = 1; o.b = 2;\nconst forIn = [];\nfor (const k in o) forIn.push(k);\nconsole.log(Object.keys(o), forIn);', S),
          hard('h6', 'Predict the output.', ['"A" then "done"', '"done" then "A"', '"A" only', 'Unhandled rejection'], 'catch handles the rejection and returns normally, so the chain continues to then.', 'Promise.reject("A")\n  .catch(e => console.log(e))\n  .then(() => console.log("done"));', S),
          hard('h7', 'Predict the output.', ['true false', 'false false', 'true true', 'false true'], 'Two separate objects are never equal, even with the same content; a and c point to the same object.', 'const a = { x: 1 };\nconst b = { x: 1 };\nconst c = a;\nconsole.log(a === c, a === b);', S),
          order('h8', 'Order the lines: fetch JSON with a timeout using AbortController.', ['const ctrl = new AbortController();', 'const timer = setTimeout(() => ctrl.abort(), 5000);', 'try {', '  const res = await fetch(url, { signal: ctrl.signal });', '  return await res.json();', '} finally {', '  clearTimeout(timer);', '}'], 'Create the controller, arm the timer, pass the signal, and always clear the timer.', S),
        ], 240, 34),
    },
    {
      id: 'js-leech', name: 'The Main-Thread Leech', title: 'Who Feeds on Long Tasks', x: 0, y: 0, hp: 300, hit: 34,
      pools: ['js-async', 'js-deep', 'js-funcs', 'js-arrays'], sprite: 'ng-leech', field: true, hidden: true,
      intro: 'Coiled around the city\'s main gas pipe in a grove no map shows, a bloated thing drinks every millisecond the page has. Something pale is chained beneath it.',
      hard: ([

      hard('q1', 'A click handler takes 400 ms of JavaScript. Users feel it as…', ['A frozen UI: no paint until the handler finishes (bad INP)', 'Nothing, JS runs in parallel', 'A slow network', 'A layout shift'], 'The main thread does JS, layout and paint; long tasks block all of it.'),
      hard('q2', 'Sorting 200 000 rows in the browser freezes the page. Best fix?', ['Move the work to a Web Worker (or do it on the server)', 'Use a faster for loop', 'Add a spinner GIF', 'Use setTimeout(0) once'], 'A spinner can\'t animate while the main thread is blocked.'),
      hard('q3', 'You must process a big array on the main thread. How do you keep the UI responsive?', ['Process it in chunks and yield between them (scheduler.yield, setTimeout, requestIdleCallback)', 'Process it in one go, faster', 'Use more closures', 'Disable rendering'], 'Yielding lets input and paint happen between chunks.'),
      hard('q4', 'Scroll handler doing expensive work on every event. Fix?', ['Throttle it, or use IntersectionObserver for visibility, and mark it passive', 'Add more listeners', 'Use synchronous XHR', 'Bind it with capture'], 'Most scroll logic is really "is this visible yet?".'),
      hard('q5', 'An infinite list keeps growing memory. First suspect?', ['DOM nodes and data never removed as the user scrolls (use virtualisation)', 'CSS variables', 'The favicon', 'Too few closures'], 'Render only what is near the viewport.'),
      hard('q6', 'requestAnimationFrame is the right tool for…', ['Visual updates synced to the next repaint', 'Network requests', 'Saving to localStorage', 'Debouncing input'], 'It also pauses in background tabs.'),
      hard('q7', 'You see "Forced reflow" warnings in the Performance panel. Cause?', ['Reading layout (offsetWidth, getBoundingClientRect) right after writing styles', 'Too many images', 'HTTP/2', 'Using const'], 'Batch reads before writes.'),
      hard('q8', 'Third-party scripts (analytics, chat widgets) hurt performance because…', ['They compete for the main thread and network, often early in the load', 'They are always malicious', 'They disable caching', 'They block CSS'], 'Load them deferred, lazily or through a worker-based tool.'),
      hard('q9', 'Fastest code in the browser is often…', ['The code you don\'t ship or don\'t run (lazy load, defer, remove)', 'Code written in one big file', 'Code with fewer variables', 'Minified code only'], 'Bytes and main-thread time are the budget.'),
      hard('q10', 'A memory leak test you can do by hand:', ['Repeat an action many times, force GC, and compare heap snapshots', 'Reload the page', 'Count lines of code', 'Check the Network panel'], 'Growth that survives GC is a leak.'),

      hard('h1', 'Which keeps a CPU-heavy filter off the main thread and still easy to call from Angular?', ['A Web Worker wrapped in a service that returns an Observable or Promise', 'An effect()', 'A pure pipe', 'zone.js'], 'The Angular CLI can generate a worker: ng generate web-worker.'),
      hard('h2', 'An image carousel causes CLS. Best fix?', ['Reserve its space (width/height or aspect-ratio) before images load', 'Lazy-load it later', 'Use JPEG instead of PNG', 'Add a spinner'], 'Layout shift happens when space appears after the fact.'),
      hard('h3', 'Why can `JSON.parse` of a 50 MB response still freeze the page inside a worker-free app?', ['Parsing is synchronous on the main thread; stream or parse in a worker', 'JSON is encrypted', 'fetch blocks parsing', 'It can\'t'], 'Big payloads deserve pagination anyway.'),
      hard('h4', 'Which metric best reflects "the page reacts quickly when I click"?', ['INP', 'LCP', 'CLS', 'FCP'], 'INP replaced FID as the responsiveness Core Web Vital.'),
      hard('h5', 'A timer started in a component keeps firing after navigation. Root cause?', ['It is never cleared on destroy; the closure keeps the component alive too', 'Angular restarts timers', 'Browsers ignore clearInterval', 'Timers are global by design and can\'t be stopped'], 'Clear it in ngOnDestroy or use DestroyRef.'),
      hard('h6', 'Best first step when a page "feels slow" but nobody knows why?', ['Measure: record a Performance trace and check Web Vitals before changing code', 'Rewrite it in another framework', 'Add caching everywhere', 'Upgrade every dependency'], 'Optimise what the profile shows, not what you guess.'),
      ] as Question[]).map(q => ({ ...q, id: `js-leech.${q.id}`, level: 'expert' as const })),
    },
  ],
};
