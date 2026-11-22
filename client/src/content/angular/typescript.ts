// The Cathedral of Strict Types: TypeScript, from everyday types to conditional and mapped types.
import type { Region } from '../types';
import { mc, hard, order, camp, boss } from '../dsl';

const S = 'specialist' as const, X = 'expert' as const;

const basics = camp('ts-basics', 'Acolyte of Annotations', 'Everyday types, interfaces and unions', ['What is TypeScript, benefits', 'Basic types', 'Interfaces, classes, custom types, unions and intersections'], 'slime', [
  'TypeScript is erased at compile time: types never exist at runtime',
  'Primitive types, arrays, tuples, literal types, any vs unknown',
  'interface vs type alias; optional (?) and readonly properties',
  'Union (A | B) vs intersection (A & B)',
  'Type inference: let annotations be inferred where obvious',
], [
  mc('1', 'What happens to TypeScript types when the code runs in the browser?', ['They are erased; the browser runs plain JavaScript', 'They are checked at runtime', 'They become JSDoc comments that the engine reads', 'They slow the code down'], 'Types only exist for the compiler and your editor. Runtime validation needs real code (or a library like zod).'),
  mc('2', '`any` vs `unknown`:', ['unknown must be narrowed before use; any switches checking off', 'They are identical', 'any is safer', 'unknown can only hold null'], 'Prefer unknown for values you don\'t know yet (JSON, catch variables) and narrow them with checks.'),
  mc('3', 'What is `type Dir = "up" | "down"`?', ['A union of string literal types: only those two strings are allowed', 'An enum at runtime', 'A string with a default value', 'A tuple'], 'Literal unions are the idiomatic, zero-runtime alternative to many enums.'),
  mc('4', 'What does `A & B` describe for two object types?', ['A value that has the properties of both A and B', 'A value that is either A or B', 'Only the shared properties', 'A type error'], 'Intersection combines; union (A | B) means one or the other.'),
  mc('5', 'Which can be re-opened to add members (declaration merging)?', ['interface', 'type alias', 'Both equally', 'Neither'], 'Two interface declarations with the same name merge. A type alias is fixed once declared.'),
  mc('6', 'What does `[string, number]` mean?', ['A tuple: exactly a string then a number', 'An array of strings or numbers', 'An object with two keys', 'A function signature'], 'Tuples fix length and position types, e.g. the return of useState-like helpers.'),
  mc('7', '`interface User { readonly id: number; nick?: string }`: which is allowed?', ['Creating { id: 1 } without nick', 'Changing user.id after creation', 'Leaving out id', 'Setting nick to 5'], 'nick is optional; id is required and readonly.'),
  mc('8', 'Which is a compile error with `strict: true`?', ['let name: string = null', 'let n = 5', 'let xs: number[] = []', 'let ok: boolean = !!0'], 'strictNullChecks makes null and undefined separate types: you must write string | null.'),
]);

const funcs = camp('ts-funcs', 'The Overloaded', 'Functions, overloads, this and classes', ['Functions: declaration, return type, arrow functions, optional/default parameters', 'Overloaded functions, this in function context', 'Classes'], 'imp', [
  'Parameter and return annotations, optional and default parameters',
  'Function types: (a: number) => string; void vs never returns',
  'Overload signatures followed by one implementation',
  'Typing this with a fake first parameter',
  'Classes: public/private/protected, parameter properties, abstract, implements',
], [
  mc('1', 'What return type fits a function that always throws?', ['never', 'void', 'undefined', 'null'], 'never means "this never produces a value": it throws or loops forever.'),
  mc('2', 'How do overloads work in TypeScript?', ['Several signatures, then one implementation compatible with all of them', 'Several bodies chosen at runtime', 'Only in classes', 'With the overload keyword'], 'Callers only see the overload signatures; the implementation signature is hidden.'),
  mc('3', 'What does `constructor(private readonly api: Api) {}` do?', ['Declares and assigns a private readonly field from the parameter', 'Only types the parameter', 'Makes the class abstract', 'Creates a static field'], 'Parameter properties save boilerplate, and Angular code used them for DI for years.'),
  mc('4', '`function f(this: HTMLElement) {}`: what is that first parameter?', ['A type for this, erased from the emitted JavaScript', 'A real first argument', 'A syntax error', 'A decorator'], 'It lets the compiler check how this is used inside the function.'),
  mc('5', 'Which call is an error for `function greet(name: string, greeting = "Hi")`?', ['greet()', 'greet("Bo")', 'greet("Bo", "Yo")', 'greet("Bo", undefined)'], 'name is required. Parameters with defaults are optional and get the default for undefined.'),
  mc('6', '`private` vs `#private` in a TS class:', ['private is compile-time only; #private is enforced at runtime by JavaScript', 'They are the same', '#private is compile-time only', 'private works only on methods'], 'TS private disappears in the output. #fields are real JS private fields.'),
  mc('7', 'An `abstract class` can…', ['Declare abstract methods subclasses must implement, and cannot be instantiated', 'Be instantiated with new', 'Only contain abstract members', 'Not have a constructor'], 'Use it for shared base behaviour; use an interface for a pure contract.'),
  mc('8', 'What is the type of `(x: number) => x > 0`?', ['(x: number) => boolean', '(x: number) => number', 'Function', 'boolean'], 'Return types are inferred from the body.'),
]);

const generics = camp('ts-generics', 'The Many-Shaped', 'Generics and constraints', ['Generics, extend generics', 'Mixins', 'Decorators', 'Namespaces'], 'golem', [
  'Generic functions and types: function first<T>(xs: T[]): T | undefined',
  'Constraints with extends: <T extends { id: number }>',
  'Default type parameters and inference from arguments',
  'keyof constraints: <T, K extends keyof T>(o: T, k: K) => T[K]',
  'Decorators (TS 5 standard decorators) and namespaces (legacy)',
], [
  mc('1', 'What does `function first<T>(xs: T[]): T | undefined` give for `first(["a", "b"])`?', ['string | undefined', 'any', 'unknown', 'string[]'], 'T is inferred from the argument as string.'),
  mc('2', 'Why constrain with `<T extends { id: number }>`?', ['So the function can safely read .id on any T it receives', 'To make T optional', 'To force T to be exactly { id: number }', 'For runtime checks'], 'T can still be a bigger type (a User); the constraint only guarantees id exists.'),
  mc('3', 'What is the return type of `get(user, "name")` with `function get<T, K extends keyof T>(o: T, k: K): T[K]` and `user: { name: string; age: number }`?', ['string', 'string | number', 'keyof T', 'any'], 'K is inferred as the literal "name", so T[K] is string.'),
  mc('4', 'What does a default type parameter do: `interface Box<T = string> { value: T }`?', ['Box alone means Box<string>', 'T must be string', 'value defaults to ""', 'It is a runtime default'], 'Defaults apply when the type argument is left out.'),
  mc('5', 'Generics vs `any`:', ['Generics keep the link between input and output types; any loses it', 'They are equivalent', 'any is checked more strictly', 'Generics are slower at runtime'], 'identity<T>(x: T): T returns the same type you passed in. identity(x: any): any returns any.'),
  mc('6', 'In modern TypeScript (5+), decorators without `experimentalDecorators` are…', ['The standard TC39 decorators', 'Not supported', 'Angular-only', 'Removed'], 'TS 5 implements the standard proposal. Angular still uses the older experimental flavour in its compiler setup.'),
  mc('7', 'Namespaces in new code:', ['Mostly replaced by ES modules', 'The recommended way to split files', 'Required for declaration files', 'Faster than modules'], 'Namespaces still appear in old code and global .d.ts files.'),
  mc('8', 'A generic `class Stack<T> { push(x: T) {} pop(): T | undefined {} }` used as `new Stack<number>()`:', ['push("a") is a compile error', 'Any value can be pushed', 'pop() returns any', 'T is decided at runtime'], 'The type argument is fixed for that instance.'),
], S);

const utility = camp('ts-utility', 'The Mapmaker of Types', 'keyof, indexed access, mapped and utility types', ['Built-in mapped types: Record, Partial, Required, Readonly, Pick', 'keyof, indexed access, mapped types', 'User-defined type guards'], 'snake', [
  'keyof T gives a union of T\'s keys; T["key"] reads a property type',
  'Partial, Required, Readonly, Pick, Omit, Record, ReturnType, Parameters, Awaited, NonNullable',
  'Mapped types: { [K in keyof T]: ... } with modifiers (-?, readonly)',
  'typeof on values to get their types; as const for literal types',
], [
  mc('1', 'What is `keyof { a: number; b: string }`?', ['"a" | "b"', 'number | string', '["a", "b"]', 'string'], 'keyof produces a union of the property names.'),
  mc('2', 'What does `Partial<User>` do?', ['Makes every property optional', 'Removes all properties', 'Makes every property readonly', 'Picks the first property'], 'Handy for update/patch payloads.'),
  mc('3', 'Which builds `{ id: number; name: string }` from a bigger User?', ['Pick<User, "id" | "name">', 'Omit<User, "id" | "name">', 'Partial<User>', 'Record<"id" | "name", User>'], 'Pick keeps the listed keys; Omit removes them.'),
  mc('4', 'What is `Record<"en" | "pl", string>`?', ['{ en: string; pl: string }', 'A Map', 'string[]', '{ [key: string]: "en" | "pl" }'], 'Record<K, V> maps each key in K to V.'),
  mc('5', 'Type of `ApiResponse["user"]["friends"]`?', ['The type of the friends property inside user', 'An error, indexing needs a value', 'string', 'keyof ApiResponse'], 'Indexed access types drill into nested types.'),
  mc('6', 'Read this mapped type:', ['It makes every property of T optional and readonly', 'It copies T unchanged', 'It removes all properties', 'It makes every property required'], 'Mapped types loop over keys; ? and readonly modifiers apply to each one.', 'type Frozen<T> = { readonly [K in keyof T]?: T[K] };'),
  mc('7', 'What does `ReturnType<typeof load>` give for `async function load(): Promise<User[]>`?', ['Promise<User[]>', 'User[]', 'User', 'void'], 'Wrap it in Awaited<...> to get User[].'),
  mc('8', 'What is a user-defined type guard?', ['A function returning `x is T` that narrows its argument when true', 'A decorator', 'A runtime type system', 'An assertion that throws'], 'function isUser(x: unknown): x is User { ... } lets if (isUser(v)) narrow v to User.'),
], S);

const cond = camp('ts-cond', 'The Conditional Seer', 'Conditional types, infer and template literal types', ['Conditional types', 'Built-in conditional types: Exclude, Extract, NonNullable, ReturnType, InstanceType'], 'imp', [
  'T extends U ? X : Y and distribution over unions',
  'infer to capture parts of a type (ReturnType, element types)',
  'Exclude, Extract, NonNullable, InstanceType',
  'Template literal types: `on${Capitalize<E>}`',
], [
  mc('1', 'What is `Exclude<"a" | "b" | "c", "a">`?', ['"b" | "c"', '"a"', 'never', '"a" | "b" | "c"'], 'Exclude removes members assignable to the second type.'),
  mc('2', 'What does this type compute for `Elem<string[]>`?', ['string', 'string[]', 'never', 'unknown'], 'infer U captures the element type when T matches U[].', 'type Elem<T> = T extends (infer U)[] ? U : never;'),
  mc('3', 'Conditional types on a naked type parameter distribute over unions. So `IsStr<string | number>` with `type IsStr<T> = T extends string ? "y" : "n"` is…', ['"y" | "n"', '"n"', '"y"', 'boolean'], 'It is evaluated per member: string → "y", number → "n". Wrap in [T] to stop distribution.'),
  mc('4', 'What is `NonNullable<string | null | undefined>`?', ['string', 'never', 'string | null', 'unknown'], 'It removes null and undefined.'),
  mc('5', '`type EventName<E extends string> = `on${Capitalize<E>}``: what is `EventName<"click">`?', ['"onClick"', '"onclick"', 'string', '"click"'], 'Template literal types build string types; Capitalize is one of the intrinsic string helpers.'),
  mc('6', 'What does `InstanceType<typeof UserService>` give?', ['The type of an instance created with new UserService()', 'The constructor type', 'never', 'A string'], 'Useful when you only have the class value.'),
  mc('7', 'What is `Extract<"a" | 1 | "b", string>`?', ['"a" | "b"', '1', 'string', 'never'], 'Extract keeps members assignable to the second type.'),
  mc('8', 'When is a conditional type the right tool?', ['When the output type depends on the input type (e.g. unwrap a Promise)', 'For runtime branching', 'To replace every interface', 'For CSS class names only'], 'Awaited<T> is a recursive conditional type that unwraps promises.'),
], X);

const narrow = camp('ts-narrow', 'The Narrowing Choir', 'Narrowing, discriminated unions, satisfies and structural typing', ['Type narrowing, type widening', 'Structural vs nominal typing', 'Covariance vs contravariance', 'satisfies, as const', 'Excess property checking'], 'golem', [
  'Narrowing with typeof, instanceof, in, equality and truthiness checks',
  'Discriminated unions with a literal kind field and exhaustive switches (never)',
  'Structural typing: shape matters, not the name; branded types to simulate nominal typing',
  'satisfies vs : annotation vs as; as const for readonly literals',
  'Excess property checks on fresh object literals; variance of function parameters',
], [
  mc('1', 'Inside `if (typeof x === "string")` with `x: string | number`, x is…', ['string', 'string | number', 'unknown', 'never'], 'typeof checks are understood by the compiler and narrow the union.'),
  mc('2', 'What makes this union "discriminated"?', ['The shared literal field kind that tells the members apart', 'The interfaces having different names', 'The radius property', 'Nothing; it is a normal union'], 'switch (s.kind) narrows to the matching member in each case.', 'type Shape = { kind: "circle"; r: number } | { kind: "square"; side: number };'),
  mc('3', 'Why write `const _exhaustive: never = s` in a switch\'s default?', ['If a new union member is added and not handled, this line stops compiling', 'It speeds up the switch', 'It is required syntax', 'It logs unknown kinds'], 'Only never is assignable to never, so unhandled cases become compile errors.'),
  mc('4', 'Two interfaces with different names but identical shapes:', ['Are interchangeable (structural typing)', 'Are never compatible', 'Need a cast', 'Compatible only if one extends the other'], 'TypeScript compares shapes. Brands (string & { __brand: "UserId" }) simulate nominal types.'),
  mc('5', '`const cfg = { mode: "dark" } satisfies Config` vs `const cfg: Config = {...}`:', ['satisfies checks the value against Config but keeps the narrower inferred type', 'They are identical', 'satisfies skips type checking', 'satisfies casts to Config'], 'cfg.mode stays the literal "dark" with satisfies; with the annotation it widens to Config["mode"].'),
  mc('6', 'What does `as const` do to `["a", "b"]`?', ['Makes it readonly ["a", "b"] with literal types', 'Freezes it at runtime', 'Makes it string[]', 'Nothing'], 'It prevents widening: the literals and the length are kept.'),
  mc('7', 'Why is this an error but passing the same object through a variable is not?', ['Excess property checks only apply to fresh object literals', 'Variables are never checked', 'It is a bug in TypeScript', 'x is required'], 'A literal with unknown keys is probably a typo, so TS flags it. A wider existing value is fine structurally.', 'interface P { x: number }\nconst p: P = { x: 1, y: 2 };'),
  mc('8', 'Narrowing with `"swim" in animal` works because…', ['The in operator narrows unions to members that declare that property', 'in is a type-only operator', 'It checks the class name', 'It always narrows to never'], 'in, instanceof, typeof, equality and truthiness are the built-in narrowing tools.'),
], X);

const config = camp('ts-config', 'Keeper of the Compiler', 'tsconfig, declaration files, migration and TypeScript 5', ['tsconfig.json: include, lib, module, outDir, strict, target', 'Declarations, declare, declaration merging, ambient types', 'Third-party JavaScript, DefinitelyTyped', 'Migrating JS to TS', 'Artifacts: JS, source maps, .d.ts', 'TypeScript 5 features', 'Publishing to npm'], 'snake', [
  'tsconfig: strict family, target vs lib, module/moduleResolution, paths, outDir',
  '.d.ts files, declare const/module, @types packages',
  'Gradual migration with allowJs and checkJs',
  'Output artifacts: .js, .js.map, .d.ts, .d.ts.map; project references for speed',
  'TS 5: verbatimModuleSyntax, const type parameters, export type *, standard decorators',
], [
  mc('1', 'What does `"strict": true` turn on?', ['A family of checks: strictNullChecks, noImplicitAny, strictFunctionTypes and more', 'Only noImplicitAny', 'Runtime type checks', 'ESLint rules'], 'Start new projects strict; turning it on later is much harder.'),
  mc('2', '`target` vs `lib`:', ['target = which JS version is emitted; lib = which built-in APIs the type checker knows about', 'They are the same', 'lib picks the module system', 'target picks the npm packages'], 'You can target ES2017 and still include DOM and ES2022 type libraries.'),
  mc('3', 'Where do types for a plain-JS npm package usually come from?', ['@types/<package> from DefinitelyTyped, or types shipped in the package', 'They are generated at runtime', 'TypeScript guesses them perfectly', 'They cannot be typed'], 'With neither, write a small declare module "pkg"; shim.'),
  mc('4', 'What does `declare const VERSION: string` do?', ['Tells the compiler a global exists without emitting any code', 'Creates a constant', 'Imports VERSION', 'Throws if VERSION is missing'], 'Ambient declarations describe things defined elsewhere (a script tag, a bundler define).'),
  mc('5', 'Migrating a big JS codebase gradually: first step?', ['Add tsconfig with allowJs (and maybe checkJs), then convert files one by one', 'Rename every file to .ts at once with strict on', 'Rewrite everything', 'Add // @ts-nocheck everywhere forever'], 'Keep the build green; tighten strictness as coverage grows.'),
  mc('6', 'What is a `.d.ts.map` file for?', ['Lets "go to definition" jump from a declaration to the original .ts source', 'Minifying declarations', 'Runtime source maps', 'Mapping CSS classes'], 'Declaration maps help in monorepos and libraries.'),
  mc('7', 'What does `verbatimModuleSyntax` enforce?', ['Imports used only as types must be written `import type`, so emit is predictable', 'All imports must be default imports', 'CommonJS only', 'No imports at all'], 'Files are transpiled as written: type-only imports are dropped, value imports kept.'),
  mc('8', 'Project references (`references` + `composite`) help with…', ['Faster incremental builds by splitting a big codebase into projects', 'Runtime lazy loading', 'Publishing to npm', 'Linting'], 'tsc --build rebuilds only the projects that changed.'),
], S);

export const typescriptRegion: Region = {
  id: 'ts-cathedral',
  name: 'The Cathedral of Strict Types',
  subtitle: 'TypeScript',
  stat: 'Types',
  theme: 13, style: 'castle', scene: 'cathedral',
  subject: 'TypeScript',
  tagline: 'Candles burn in perfect rows. Nothing enters the nave unless its shape is declared at the door.',
  quests: [basics, funcs, generics, utility, cond, narrow, config],
  forges: [{
    id: 'ts-forge', name: 'The Reliquary Anvil', x: 0, y: 0,
    challenges: [
      { id: 'tf-guard', lang: 'js', title: 'Guard of the Nave', prompt: 'Types vanish at runtime, so incoming JSON must be checked by hand. Write `isUser(x)` that returns true only for objects with a numeric `id` and a string `name` (extra keys are fine).\n\nIn TypeScript its signature would be `function isUser(x: unknown): x is User`.',
        starter: 'function isUser(x) {\n  \n}\n',
        tests: 'assert(isUser({ id: 1, name: "Bo" }) === true, "valid user");\nassert(isUser({ id: 1, name: "Bo", extra: true }) === true, "extra keys allowed");\nassert(isUser({ id: "1", name: "Bo" }) === false, "id must be a number");\nassert(isUser(null) === false, "null");\nassert(isUser("Bo") === false, "string");\nassert(isUser({ name: "Bo" }) === false, "missing id");',
        hint: 'typeof x === "object" && x !== null, then check typeof x.id and typeof x.name.',
        solution: 'function isUser(x) {\n  return typeof x === "object" && x !== null && typeof x.id === "number" && typeof x.name === "string";\n}\n' },
      { id: 'tf-pick', lang: 'js', title: 'Pick, the Runtime Twin', prompt: 'TypeScript has `Pick<T, K>` for types. Write its runtime twin `pick(obj, keys)` returning a new object with only those keys (skip keys the object doesn\'t have).\n\npick({ a: 1, b: 2, c: 3 }, ["a", "c"]) → { a: 1, c: 3 }',
        starter: 'function pick(obj, keys) {\n  \n}\n',
        tests: 'assert(eq(pick({ a: 1, b: 2, c: 3 }, ["a", "c"]), { a: 1, c: 3 }), "picks a and c");\nassert(eq(pick({ a: 1 }, ["a", "zzz"]), { a: 1 }), "skips missing keys");\nconst src = { a: 1 };\nassert(pick(src, ["a"]) !== src, "returns a new object");',
        hint: 'Object.fromEntries(keys.filter(k => k in obj).map(k => [k, obj[k]]))',
        solution: 'function pick(obj, keys) {\n  return Object.fromEntries(keys.filter(k => k in obj).map(k => [k, obj[k]]));\n}\n' },
      { id: 'tf-never', lang: 'js', title: 'The Exhaustive Rite', prompt: 'A discriminated union `{ kind: "circle", r } | { kind: "square", side } | { kind: "rect", w, h }`. Write `area(shape)` handling every kind, and throw an Error for an unknown kind (the runtime version of an exhaustive `never` check).',
        starter: 'function area(shape) {\n  switch (shape.kind) {\n    \n  }\n}\n',
        tests: 'assert(Math.abs(area({ kind: "circle", r: 1 }) - Math.PI) < 1e-9, "circle");\nassert(area({ kind: "square", side: 3 }) === 9, "square");\nassert(area({ kind: "rect", w: 2, h: 5 }) === 10, "rect");\nlet threw = false;\ntry { area({ kind: "hexagon" }); } catch (e) { threw = true; }\nassert(threw, "unknown kinds must throw");',
        hint: 'One case per kind, and a default that throws new Error(`Unknown shape: ${shape.kind}`).',
        solution: 'function area(shape) {\n  switch (shape.kind) {\n    case "circle": return Math.PI * shape.r ** 2;\n    case "square": return shape.side ** 2;\n    case "rect": return shape.w * shape.h;\n    default: throw new Error(`Unknown shape: ${shape.kind}`);\n  }\n}\n' },
    ],
  }],
  bosses: [boss('ts-boss', 'Bishop Narrowmere', 'Keeper of the Strict Flag', 'covenant',
    'At the altar stands a bishop in white whose robe is stitched with every type ever declared. He lets nothing pass that he cannot prove.',
    ['ts-basics', 'ts-funcs', 'ts-generics', 'ts-utility', 'ts-cond', 'ts-narrow', 'ts-config'], [
      hard('h1', 'What is the type of `x` after this code?', ['"a" | "b"', 'string', 'string[]', 'readonly string[]'], 'as const keeps literal types; [number] indexes into the tuple and gives the union of its elements.', 'const xs = ["a", "b"] as const;\ntype X = typeof xs[number];\ndeclare const x: X;', S),
      hard('h2', 'Does this compile with strictFunctionTypes on?', ['No: a handler that needs a MouseEvent can\'t accept every Event (parameters are contravariant)', 'Yes, always', 'Only with any', 'Only for methods'], 'Function parameters are checked contravariantly: it is safe to pass a handler that accepts more, not less.', 'let onEvent: (e: Event) => void;\nconst onClick = (e: MouseEvent) => console.log(e.clientX);\nonEvent = onClick;', X),
      hard('h3', 'What is `T`?', ['string | undefined', 'string', 'undefined', 'never'], 'Indexing an optional property includes undefined.', 'interface U { nick?: string }\ntype T = U["nick"];', S),
      hard('h4', 'What does this type produce for `{ a: string; b?: number }`?', ['{ a: string; b: number }', '{ a?: string; b?: number }', '{ a: string; b?: number }', 'never'], '-? removes the optional modifier: this is how Required<T> works.', 'type R<T> = { [K in keyof T]-?: T[K] };', X),
      hard('h5', 'Which line is an error?', ['const b: Box<number> = { value: "x" }', 'const a: Box = { value: "x" }', 'const c: Box<boolean> = { value: true }', 'None'], 'Box defaults T to string; Box<number> needs a number.', 'interface Box<T = string> { value: T }', S),
      hard('h6', 'What is `Awaited<Promise<Promise<number>>>`?', ['number', 'Promise<number>', 'Promise<Promise<number>>', 'unknown'], 'Awaited unwraps recursively, like await does.', undefined, S),
      hard('h7', 'Why does `JSON.parse(text) as User` not protect you?', ['as only tells the compiler to trust you; nothing is checked at runtime', 'as validates the JSON', 'JSON.parse already returns User', 'It throws on bad JSON shape'], 'Validate with a type guard or a schema library before trusting external data.', undefined, S),
      order('h8', 'Order the lines: an exhaustive switch over a discriminated union.', ['function area(s: Shape): number {', '  switch (s.kind) {', '    case "circle": return Math.PI * s.r ** 2;', '    case "square": return s.side ** 2;', '    default: {', '      const never_: never = s;', '      throw new Error(`Unhandled: ${never_}`);', '    }', '  }', '}'], 'Every member handled, and the default only compiles when s has been narrowed to never.', X),
    ], 230, 32)],
};
