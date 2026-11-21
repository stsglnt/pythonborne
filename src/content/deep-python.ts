import type { Region } from './types';
import { mc, hard, order, camp, boss } from './dsl';

const S = 'specialist' as const;

const deco = camp('dp-deco', 'Decorator Familiar', 'Decorators', ['Decorators'], 'imp', [
  'Decorator syntax: @deco above def is the same as f = deco(f)',
  'Writing wrappers with *args/**kwargs and functools.wraps',
  'Decorators with arguments (decorator factories, three levels of functions)',
  'Stacking order, class decorators (e.g. @dataclass) and when decorators run (definition time)',
  'Real uses: functools.lru_cache/cache, timing, retries, auth checks, FastAPI route decorators',
], [
  mc('d1', 'What is `@deco` above `def f(): ...` equivalent to?', ['f = deco(f)', 'f = f(deco)', 'deco = f(deco)', 'f.deco = True'], 'A decorator is just a callable that takes a function and returns a replacement.'),
  mc('d2', 'With `@a` above `@b` above `def f`, what runs?', ['f = a(b(f))', 'f = b(a(f))', 'f = a(f); f = b(f) in parallel', 'Only the top decorator'], 'Decorators apply bottom-up: the nearest one wraps first.'),
  mc('d3', 'Why use `functools.wraps(fn)` on the wrapper?', ['It copies __name__, __doc__ and sets __wrapped__ so the wrapper looks like fn', 'It makes the wrapper faster', 'It caches results', 'It is required for decorators to work'], 'Without it, tracebacks, docs and tools see "wrapper" instead of your function.'),
  mc('d4', 'What is printed?', ['HI BO w', 'hi bo greet', 'HI BO greet', 'TypeError'], 'The wrapper replaced greet, and without functools.wraps its name is the inner function\'s: w.',
    'def shout(fn):\n    def w(*a, **k):\n        return fn(*a, **k).upper()\n    return w\n\n@shout\ndef greet(n):\n    return f"hi {n}"\n\nprint(greet("bo"), greet.__name__)'),
  mc('d5', '`@retry(times=3)`: what must retry(times=3) return?', ['A decorator, i.e. a function that takes the function to wrap', 'The wrapped function result', 'None', 'An int'], 'Decorators with arguments are factories: retry(3) builds the real decorator, which then wraps the function.'),
  mc('d6', 'When does decorator code (outside the wrapper) run?', ['Once, when the decorated function is defined (usually at import time)', 'Every time the function is called', 'Only when the program exits', 'Never'], 'That\'s why FastAPI\'s @app.get registers routes as soon as the module is imported.'),
  mc('d7', 'What does `@functools.lru_cache` do?', ['Memoizes results keyed by the (hashable) arguments', 'Logs every call', 'Runs the function in a thread', 'Retries on error'], 'Calls with the same arguments return the cached result. Unhashable arguments like lists raise TypeError.'),
  mc('d8', 'What does a class decorator like `@dataclass` receive?', ['The class object, and returns a (possibly modified) class', 'An instance', 'The module', 'Each method separately'], '@dataclass reads the annotations and adds __init__, __repr__ and __eq__ to the class.'),
], S);

const gen = camp('dp-gen', 'Generator Wisp', 'Generators and iterators', ['Generators, Iterators'], 'slime', [
  'The iterator protocol: __iter__, __next__, StopIteration; iterables vs iterators',
  'Generator functions (yield): lazy evaluation and pausing/resuming state',
  'yield from, generator return values, send()',
  'itertools: islice, chain, count, groupby, and building pipelines',
  'Memory benefits for large files and streams',
], [
  mc('g1', 'Which methods make an object an iterator?', ['__iter__ returning self and __next__ raising StopIteration at the end', '__len__ and __getitem__ only', '__call__', '__aiter__ only'], 'An iterable gives you an iterator via __iter__. An iterator also knows how to produce the next item.'),
  mc('g2', 'What is printed?', ['1 2', '1 1', '[1, 2]', 'StopIteration'], 'Each next() resumes the generator until the next yield.', 'def g():\n    yield 1\n    yield 2\n\nx = g()\nprint(next(x), next(x))'),
  mc('g3', 'What happens when you call a generator function?', ['It returns a generator object; the body doesn\'t run until next()', 'It runs the whole body immediately', 'It returns a list', 'It raises StopIteration'], 'Generators are lazy. Nothing runs before you start iterating.'),
  mc('g4', 'What is printed?', ['[1, 2, 3]', 'An infinite loop', '[0, 1, 2]', 'TypeError'], 'islice takes the first three items from an infinite generator lazily.', 'from itertools import islice\n\ndef count():\n    n = 0\n    while True:\n        n += 1\n        yield n\n\nprint(list(islice(count(), 3)))'),
  mc('g5', 'What does `yield from other()` do?', ['Delegates to another iterable or generator, yielding all its values', 'Returns other() once', 'Imports a generator', 'Stops the generator'], 'It also passes send() and throw() through, and evaluates to the subgenerator\'s return value.'),
  mc('g6', 'Is a list an iterator?', ['No, it\'s an iterable; iter(lst) returns a fresh iterator', 'Yes', 'Only when sorted', 'Only in Python 2'], 'You can loop over a list many times because each loop gets a new iterator.'),
  mc('g7', 'Why read a 20 GB log file with `for line in f` or a generator?', ['Constant memory: one line at a time instead of loading everything', 'It is faster to write', 'Generators compress data', 'It is the only way to read files'], 'Lazy pipelines (generators feeding generators) process huge inputs in tiny memory.'),
  mc('g8', 'What does `gen.send(10)` do?', ['Resumes the generator, and 10 becomes the value of the paused yield expression', 'Appends 10 to the output', 'Restarts the generator', 'Raises TypeError always'], 'You must prime a generator with next() (or send(None)) before sending a value.'),
], S);

const ctx = camp('dp-ctx', 'Context Warden', 'Custom context managers and functional programming', ['Custom context manager', 'Functional programming: Lambda, Map, Reduce, Filter'], 'golem', [
  'Writing context managers as classes (__enter__/__exit__) and with contextlib.contextmanager',
  '__exit__ arguments and suppressing exceptions; contextlib.suppress, ExitStack',
  'lambda (single expression), map, filter, functools.reduce, functools.partial',
  'When comprehensions are more Pythonic than map/filter',
], [
  mc('c1', 'With `@contextmanager`, where does the setup code go?', ['Before the yield (cleanup after it, ideally in finally)', 'After the yield', 'In a separate __enter__ function', 'In __init__'], 'The value you yield is what `as` binds to.'),
  mc('c2', 'What does `__exit__` receive?', ['exc_type, exc_value, traceback (all None if no exception)', 'Only the return value', 'Nothing', 'The object being managed'], 'Returning True from __exit__ suppresses the exception.'),
  mc('c3', 'Ignore a missing file when deleting it, the tidy way:', ['with contextlib.suppress(FileNotFoundError): os.remove(p)', 'try: os.remove(p) except: pass', 'os.remove(p, ignore=True)', 'if os.remove(p): pass'], 'suppress swallows only the exceptions you list.'),
  mc('c4', 'What is printed?', ['24', '10', '[1, 2, 6, 24]', 'TypeError'], 'reduce folds the list: ((1*2)*3)*4.', 'from functools import reduce\nprint(reduce(lambda a, b: a * b, [1, 2, 3, 4]))'),
  mc('c5', 'What is printed?', ['[2, 6]', '[0, 2, 4, 6, 8]', '[1, 3]', '[2, 4]'], 'filter keeps odd numbers (1, 3), then map doubles them.', 'print(list(map(lambda x: x * 2, filter(lambda x: x % 2, range(5)))))'),
  mc('c6', 'What can a lambda NOT contain?', ['Statements like assignments, return or loops: only one expression', 'Arguments', 'Default values', 'Conditional expressions'], 'If it needs a statement, write a def.'),
  mc('c7', 'What is `functools.partial(int, base=2)("101")`?', ['5', '101', '"101"', 'TypeError'], 'partial pre-fills arguments: int("101", base=2).'),
  mc('c8', 'You need to open a variable number of files safely. Use:', ['contextlib.ExitStack', 'Nested with statements written by hand', 'A global list and atexit', 'threading.Lock'], 'ExitStack.enter_context() registers each manager, and all are closed in reverse order.'),
], S);

const obj = camp('dp-obj', 'Introspection Specter', 'The object model: introspection, attribute access and MRO', ['Object introspection, how to check object type on a fly', 'Attribute access, MRO', 'How to overwrite attribute access'], 'imp', [
  'type() vs isinstance(), dir(), vars(), getattr/setattr/hasattr',
  '__getattr__ vs __getattribute__ vs __setattr__',
  'Descriptors (__get__/__set__) and how property works',
  'Method resolution order (C3 linearization), __mro__, cooperative super()',
], [
  mc('o1', 'Why prefer `isinstance(x, Base)` over `type(x) == Base`?', ['isinstance respects inheritance (subclasses count)', 'type() is deprecated', 'isinstance is the only one that works on ints', 'They are identical'], 'type(x) == Base is False for subclasses, which breaks polymorphism.'),
  mc('o2', 'Read an attribute by name with a fallback:', ['getattr(obj, "name", None)', 'obj["name"]', 'obj.get("name")', 'vars(obj).name'], 'getattr/setattr/hasattr work with attribute names as strings.'),
  mc('o3', 'When is `__getattr__` called?', ['Only when normal attribute lookup fails', 'On every attribute access', 'Only for methods', 'Only in subclasses'], '__getattribute__ runs on every access, so overriding it is easy to get wrong.'),
  mc('o4', 'What is printed?', ["['D', 'B', 'C', 'A', 'object']", "['D', 'B', 'A', 'C', 'object']", "['D', 'C', 'B', 'A', 'object']", 'TypeError'], 'C3 linearization: D first, then its bases in order, with A (shared) only after both.', 'class A: pass\nclass B(A): pass\nclass C(A): pass\nclass D(B, C): pass\n\nprint([c.__name__ for c in D.__mro__])'),
  mc('o5', 'What is a descriptor?', ['An object with __get__ (and maybe __set__) stored on a class, controlling attribute access', 'A docstring', 'A type hint', 'A file handle'], 'property, classmethod, staticmethod and functions (bound methods) are all descriptors.'),
  mc('o6', 'What is printed?', ["{} True", "{'x': 1} True", '{} False', 'AttributeError'], 'x lives on the class, not in the instance __dict__, but dir() lists class attributes too.', 'class A:\n    x = 1\n\na = A()\nprint(a.__dict__, "x" in dir(a))'),
  mc('o7', 'What does overriding `__setattr__` let you do?', ['Intercept every attribute assignment (validation, freezing, logging)', 'Speed up attribute reads', 'Add methods at runtime only', 'Rename the class'], 'Inside it, call super().__setattr__(name, value) to actually store the value.'),
  mc('o8', 'What does `super()` follow in multiple inheritance?', ['The MRO of the instance\'s class, not just the direct parent', 'Always the first base class', 'The last base class', 'object only'], 'That\'s what makes cooperative multiple inheritance (mixins) work.'),
], S);

const imp = camp('dp-imp', 'Import Lich', 'The import system and packages', ['The import system: importlib, packages, searching, loading'], 'golem', [
  'How import works: finders, loaders, sys.path, sys.modules cache',
  'Packages: __init__.py, namespace packages, relative vs absolute imports',
  'importlib.import_module and reload; running modules with python -m',
  'Circular imports and module shadowing',
], [
  mc('i1', 'Why does importing a module twice not run it twice?', ['It\'s cached in sys.modules after the first import', 'Python compiles it into the binary', 'The second import is ignored by the OS', 'It does run twice'], 'importlib.reload(module) forces re-execution.'),
  mc('i2', 'Import a module whose name is in a string:', ['importlib.import_module("json")', 'import "json"', 'eval("import json")', '__import__ is removed in Python 3'], 'This is how plugin systems load modules dynamically.'),
  mc('i3', 'What does `__init__.py` do in a folder?', ['Marks it as a regular package and runs when the package is imported', 'Nothing, it\'s ignored', 'Makes the folder private', 'Compiles the folder'], 'Since PEP 420, folders without it can be namespace packages.'),
  mc('i4', '`from . import utils` fails with "attempted relative import with no known parent package". Why?', ['The file was run as a script; run it as a module with python -m pkg.main', 'utils.py is empty', 'Relative imports were removed', 'You need a global statement'], 'Relative imports need the module to know its package. Scripts run as __main__ have none.'),
  mc('i5', 'ImportError: "partially initialized module". What\'s the usual cause?', ['A circular import between two modules', 'A missing pip install', 'A syntax error', 'Wrong file encoding'], 'Fix it by moving shared code into a third module, or importing inside a function.'),
  mc('i6', 'You named your file `random.py`, and `import random` now behaves oddly. Why?', ['Your script\'s folder comes first on sys.path, so your file shadows the stdlib module', 'random was removed', 'Python caches by file size', 'Imports are case-insensitive'], 'Never name your modules after stdlib or popular packages.'),
  mc('i7', 'What is `__name__` inside an imported module `app.models`?', ['"app.models"', '"__main__"', '"models.py"', 'None'], 'It\'s only "__main__" for the module being run directly.'),
  mc('i8', 'Where are installed third-party packages usually found?', ['site-packages (inside the active virtualenv)', 'The current working directory', '/usr/bin', 'The Python executable itself'], 'python -m site shows the paths. Each venv has its own site-packages.'),
], S);

const mem = camp('dp-mem', 'Refcount Revenant', 'Memory management and garbage collection', ['Memory management: GC'], 'slime', [
  'Reference counting in CPython and when objects are freed',
  'The cyclic garbage collector (gc module) and generations',
  'weakref for caches and back-references',
  'Why __del__ is unreliable; object identity, interning and small-int caching',
], [
  mc('m1', 'What is CPython\'s main way of freeing memory?', ['Reference counting: an object is freed when its count drops to zero', 'A mark-and-sweep collector only', 'Manual free() calls', 'It never frees memory'], 'The cyclic GC is an extra safety net for reference cycles.'),
  mc('m2', 'What is the `gc` module\'s collector for?', ['Finding and freeing reference cycles that refcounting can\'t', 'Compressing memory', 'Freeing all objects at exit', 'Garbage-collecting files'], 'Two objects that point to each other keep each other\'s count above zero.'),
  mc('m3', 'What does `del x` do?', ['Removes the name x and decrements the object\'s refcount', 'Immediately frees the object', 'Sets x to None', 'Deletes all copies of the object'], 'The object lives on if other references exist.'),
  mc('m4', 'When would you use `weakref`?', ['A cache or back-reference that shouldn\'t keep objects alive', 'To make objects immutable', 'To speed up attribute access', 'To copy objects'], 'WeakValueDictionary drops entries once nothing else uses them.'),
  mc('m5', 'How many GC generations does CPython traditionally use?', ['3 (young objects are checked most often)', '1', '10', 'It doesn\'t use generations'], 'Most objects die young, so checking young ones often is cheap and effective.'),
  mc('m6', 'Why avoid relying on `__del__` for closing resources?', ['Its timing isn\'t guaranteed (cycles, interpreter exit); use context managers', 'It is never called', 'It runs twice', 'It\'s a syntax error'], 'with and try/finally give deterministic cleanup.'),
  mc('m7', 'What does `sys.getrefcount(obj)` report?', ['One more than you might expect, because the call itself holds a temporary reference', 'The memory size in bytes', 'The number of attributes', 'Always 1'], 'Use it for curiosity, not logic.'),
  mc('m8', '`a = 256; b = 256; a is b` is True, but that\'s:', ['A CPython implementation detail (small-int caching); never rely on is for values', 'Guaranteed by the language', 'True for every int', 'A bug'], 'Use == for values. Reserve is for None and other singletons.'),
], S);

const asy = camp('dp-async', 'Event Loop Siren', 'Async: asyncio, coroutines and the event loop', ['Async', 'Coroutines'], 'imp', [
  'async def / await and what a coroutine object is',
  'The event loop: asyncio.run, tasks (create_task), gather, timeouts',
  'I/O-bound vs CPU-bound: why blocking calls freeze the loop (to_thread, run_in_executor)',
  'async with / async for, and how this maps to FastAPI\'s async endpoints',
], [
  mc('a1', 'What does calling an `async def` function return?', ['A coroutine object; it must be awaited (or scheduled) to run', 'The result directly', 'A thread', 'A Future that already finished'], 'Forgetting await gives you "coroutine was never awaited" warnings.'),
  mc('a2', 'Run a coroutine from normal synchronous code:', ['asyncio.run(main())', 'await main()', 'main().start()', 'threading.run(main)'], 'asyncio.run creates the event loop, runs main until it completes, then closes the loop.'),
  mc('a3', 'What is printed?', ['[2, 4]', '[4, 2]', '<coroutine>', 'TypeError'], 'gather runs both concurrently and returns the results in argument order.', 'import asyncio\n\nasync def f(x):\n    await asyncio.sleep(0.1)\n    return x * 2\n\nasync def main():\n    print(await asyncio.gather(f(1), f(2)))\n\nasyncio.run(main())'),
  mc('a4', 'You call `time.sleep(2)` inside an async endpoint. What happens?', ['The whole event loop blocks for 2 s; every other request waits', 'Only that request waits', 'Python converts it to asyncio.sleep', 'It raises an error'], 'Use await asyncio.sleep, an async library, or offload with asyncio.to_thread.'),
  mc('a5', 'asyncio shines for:', ['Many concurrent I/O-bound tasks (HTTP calls, DB queries, sockets)', 'Heavy CPU number crunching', 'Making single functions faster', 'Replacing multiprocessing for image processing'], 'Coroutines wait concurrently. They don\'t compute in parallel.'),
  mc('a6', 'What does `asyncio.create_task(coro())` do?', ['Schedules the coroutine to run concurrently and returns a Task', 'Runs it synchronously', 'Creates a thread', 'Cancels it'], 'Keep a reference to the task, or it might be garbage-collected.'),
  mc('a7', 'Where can you use `await`?', ['Inside async def functions (and async REPLs)', 'Anywhere', 'Only in classes', 'Only at module level'], 'In a normal def, await is a SyntaxError.'),
  mc('a8', 'Apply a 5-second timeout to an awaitable:', ['async with asyncio.timeout(5): ... (or asyncio.wait_for)', 'time.timeout(5)', 'await sleep(5) first', 'asyncio.limit(5)'], 'asyncio.timeout is the modern (3.11+) way.'),
], S);

const conc = camp('dp-conc', 'GIL Wraith', 'Concurrency and parallelism: threads, processes, the GIL', ['Concurrency and Parallelism: Threading, Multi-processing, Coroutines'], 'golem', [
  'The GIL: what it locks and why threads don\'t speed up CPU-bound Python',
  'threading for I/O-bound work, multiprocessing for CPU-bound work',
  'concurrent.futures (ThreadPoolExecutor, ProcessPoolExecutor)',
  'Race conditions and locks; sharing data between processes; free-threaded Python (3.13+)',
], [
  mc('t1', 'What does the GIL do in standard CPython?', ['Lets only one thread execute Python bytecode at a time', 'Prevents all threads from running', 'Locks the file system', 'Makes code thread-safe automatically'], 'Threads still help when they spend time waiting on I/O. Python 3.13+ has an optional free-threaded build.'),
  mc('t2', 'Resize 10,000 images (CPU-heavy) in parallel. Best choice?', ['multiprocessing / ProcessPoolExecutor', 'threading', 'asyncio', 'A bigger for loop'], 'Each process has its own interpreter and GIL, so they really run in parallel.'),
  mc('t3', 'Download 500 URLs concurrently with a simple API. Good choice?', ['ThreadPoolExecutor (or asyncio with an async HTTP client)', 'ProcessPoolExecutor with 500 processes', 'A single loop', 'multiprocessing.Lock'], 'I/O-bound work releases the GIL while waiting.'),
  mc('t4', 'Several threads run `counter += 1`. What\'s the risk?', ['A race condition: updates can be lost; protect it with threading.Lock', 'None, the GIL makes it atomic', 'A deadlock always', 'SyntaxError'], '+= is a read, then an add, then a write, and a thread switch can happen in between.'),
  mc('t5', 'Why does multiprocessing code need `if __name__ == "__main__":`?', ['With the spawn start method, children re-import the main module, which would start processes recursively', 'It makes code faster', 'It is required for threads', 'It disables the GIL'], 'Spawn is the default on Windows and macOS.'),
  mc('t6', 'How do processes exchange data?', ['Queues, pipes, shared memory or a manager: they don\'t share normal objects', 'Global variables', 'They share all memory', 'Through the GIL'], 'Arguments and results are pickled between processes.'),
  mc('t7', 'Threads vs coroutines:', ['Threads are switched preemptively by the OS; coroutines yield control cooperatively at await', 'They are the same thing', 'Coroutines run in parallel on many cores', 'Threads can\'t do I/O'], 'Cooperative switching means fewer race windows, but one blocking call stalls everyone.'),
  mc('t8', 'What is a daemon thread?', ['A background thread that doesn\'t keep the program alive; it\'s killed at exit', 'A thread with higher priority', 'A thread without the GIL', 'A thread that restarts itself'], 'Daemon threads are fine for heartbeat-style helpers, but not for work that must finish.'),
], 'expert');

const tools = camp('dp-tools', 'Debugger\'s Shade', 'Command-line tools, debugging, persistence and profiling', ['ArgParse', 'Debugging and Profiling: pdb, timeit, cProfile', 'Data Persistence'], 'slime', [
  'argparse: positional and optional arguments, flags, types, help',
  'Debugging with breakpoint() and pdb commands',
  'Persistence: pickle (and its security risk), json, shelve, sqlite3',
  'Measuring: timeit for snippets, cProfile/pstats for whole programs',
], [
  mc('x1', 'Add a boolean `--verbose` flag with argparse:', ['parser.add_argument("--verbose", action="store_true")', 'parser.add_flag("verbose")', 'parser.add_argument("verbose", type=bool)', 'sys.argv.append("--verbose")'], 'store_true sets args.verbose to True when the flag is present.'),
  mc('x2', 'In argparse, what makes `filename` positional and `--limit` optional?', ['Names without leading dashes are positional; dashed names are options', 'The order you add them', 'The type argument', 'Both are always required'], 'type=int converts values; default= sets fallbacks.'),
  mc('x3', 'Drop into the debugger at a line (3.7+):', ['breakpoint()', 'debug()', 'pdb.stop()', 'import debugger'], 'It calls pdb.set_trace() by default. PYTHONBREAKPOINT=0 disables it.'),
  mc('x4', 'In pdb, which command steps INTO a function call?', ['s (step)', 'n (next)', 'c (continue)', 'q (quit)'], 'n runs the next line without entering calls, p expr prints, l lists source, w shows the stack.'),
  mc('x5', 'Why never `pickle.load` data from an untrusted source?', ['Unpickling can execute arbitrary code', 'It\'s slow', 'It only works for ints', 'It corrupts files'], 'For data exchange use JSON. Pickle is only for data you produced yourself.'),
  mc('x6', 'Which is a persistent dict-like store in the stdlib?', ['shelve', 'collections.ChainMap', 'functools.cache', 'array'], 'shelve stores pickled values by key. sqlite3 gives you a full SQL database with no server.'),
  mc('x7', 'Quickly compare the speed of two one-liners:', ['python -m timeit "sum(range(1000))"', 'time.sleep()', 'cProfile.run on each file', 'print(time.time()) twice'], 'timeit runs the snippet many times and reports the best timing.'),
  mc('x8', 'Find which functions eat the time in a slow script:', ['python -m cProfile -s cumtime app.py', 'python -m timeit app.py', 'python -O app.py', 'pip profile app.py'], 'cProfile reports calls and timings per function. snakeviz can visualize the output.'),
], S);

export const deepPython: Region = {
  id: 'deep-python',
  name: 'The Starlit Athenaeum',
  subtitle: 'Deep Python',
  stat: 'Arcana',
  theme: 4, style: 'castle', scene: 'athenaeum',
  subject: 'Python (specialist level)',
  tagline: 'Star-glass towers over a moonlit lake. Here Python stops being syntax and becomes sorcery.',
  quests: [deco, gen, ctx, obj, imp, mem, asy, conc, tools],
  forges: [{
    id: 'dp-forge', name: 'Starglass Anvil', x: 0, y: 0,
    challenges: [
      { id: 'df-memo', title: 'Memo of the Moon', prompt: 'Write a decorator `memoize` that caches results by positional arguments and keeps the original function name.\n\n@memoize\ndef slow(x): ...\nslow(2); slow(2)  → the function body runs only once.',
        starter: 'import functools\n\ndef memoize(fn):\n    pass\n',
        tests: 'calls = []\n@memoize\ndef sq(x):\n    calls.append(x)\n    return x * x\nassert sq(3) == 9 and sq(3) == 9, "returns the result"\nassert calls == [3], "second call must come from the cache"\nassert sq(4) == 16 and calls == [3, 4], "different args are computed"\nassert sq.__name__ == "sq", "use functools.wraps"',
        hint: 'Keep a dict in the closure: cache = {}. In the wrapper, if args not in cache: cache[args] = fn(*args).',
        solution: 'import functools\n\ndef memoize(fn):\n    cache = {}\n    @functools.wraps(fn)\n    def wrapper(*args):\n        if args not in cache:\n            cache[args] = fn(*args)\n        return cache[args]\n    return wrapper\n' },
      { id: 'df-chunks', title: 'Chunked Starlight', prompt: 'Write a generator `chunks(iterable, n)` that yields lists of up to n items.\n\nlist(chunks(range(5), 2)) → [[0, 1], [2, 3], [4]]\nIt must work on infinite iterators too (be lazy).',
        starter: 'def chunks(iterable, n):\n    pass\n',
        tests: 'assert list(chunks(range(5), 2)) == [[0, 1], [2, 3], [4]], "basic"\nassert list(chunks([], 3)) == [], "empty"\nimport itertools\nit = chunks(itertools.count(), 3)\nassert next(it) == [0, 1, 2] and next(it) == [3, 4, 5], "must be lazy"',
        hint: 'Build a list; when len(batch) == n: yield batch, start a new one. After the loop, yield the leftover if not empty.',
        solution: 'def chunks(iterable, n):\n    batch = []\n    for item in iterable:\n        batch.append(item)\n        if len(batch) == n:\n            yield batch\n            batch = []\n    if batch:\n        yield batch\n' },
      { id: 'df-catch', title: 'Ward of Errors', prompt: 'Write a context manager class `Catch(*exc_types)` that suppresses the given exception types and stores the caught exception in `.error` (None if nothing was raised). Other exceptions must propagate.\n\nwith Catch(ValueError) as c:\n    int("x")\nc.error → ValueError(...)',
        starter: 'class Catch:\n    def __init__(self, *exc_types):\n        self.exc_types = exc_types\n        self.error = None\n',
        tests: 'with Catch(ValueError) as c:\n    int("x")\nassert isinstance(c.error, ValueError), "stores the exception"\nwith Catch(KeyError) as c2:\n    pass\nassert c2.error is None, "no error"\ntry:\n    with Catch(KeyError):\n        1 / 0\n    raise AssertionError("ZeroDivisionError should propagate")\nexcept ZeroDivisionError:\n    pass',
        hint: '__enter__ returns self. __exit__(self, et, e, tb): if et and issubclass(et, self.exc_types): store e and return True.',
        solution: 'class Catch:\n    def __init__(self, *exc_types):\n        self.exc_types = exc_types\n        self.error = None\n\n    def __enter__(self):\n        return self\n\n    def __exit__(self, et, e, tb):\n        if et is not None and issubclass(et, self.exc_types):\n            self.error = e\n            return True\n        return False\n' },
    ],
  }],
  bosses: [boss('dp-boss', 'Metamora', 'Weaver of Classes, Archmage of the Object Model', 'mage',
    'She sits upon a throne of star-glass, turning functions into spells and classes into constellations.',
    ['dp-deco', 'dp-gen', 'dp-ctx', 'dp-obj', 'dp-imp', 'dp-mem', 'dp-async', 'dp-conc', 'dp-tools'], [
      hard('dh1', 'Predict the output.', ["['hi', 'hi', 'hi']", "'hihihi'", "['hi']", 'TypeError'], 'repeat(3) builds the decorator, which wraps hi in a loop.', 'def repeat(n):\n    def deco(fn):\n        def w():\n            return [fn() for _ in range(n)]\n        return w\n    return deco\n\n@repeat(3)\ndef hi():\n    return "hi"\n\nprint(hi())', 'specialist'),
      hard('dh2', 'Predict the output.', ['[1]', '[1, 5]', '[5]', 'StopIteration'], 'A generator\'s return value goes into StopIteration.value. list() ignores it.', 'def g():\n    yield 1\n    return 5\n\nprint(list(g()))', 'specialist'),
      hard('dh3', 'Predict the output.', ['D B C A', 'D B A', 'D B A C A', 'D C B A'], 'super() follows the MRO D, B, C, A, so each class is called once.', 'class A:\n    def hi(self): print("A", end=" ")\nclass B(A):\n    def hi(self): print("B", end=" "); super().hi()\nclass C(A):\n    def hi(self): print("C", end=" "); super().hi()\nclass D(B, C):\n    def hi(self): print("D", end=" "); super().hi()\n\nD().hi()', 'specialist'),
      hard('dh4', 'Predict the output.', ['1 Y', 'X Y', '1 None', 'AttributeError'], 'x exists, so __getattr__ isn\'t called. y is missing, so __getattr__ answers.', 'class Lazy:\n    def __getattr__(self, name):\n        return name.upper()\n\nl = Lazy()\nl.x = 1\nprint(l.x, l.y)', 'specialist'),
      hard('dh5', 'Predict the output.', ['b a', 'a b', 'a', 'b'], 'Both start together, and b sleeps less, so it prints first.', 'import asyncio\n\nasync def w(n, d):\n    await asyncio.sleep(d)\n    print(n, end=" ")\n\nasync def main():\n    await asyncio.gather(w("a", 0.2), w("b", 0.1))\n\nasyncio.run(main())', 'specialist'),
      hard('dh6', 'Predict the output.', ['2', '0', '1', 'AttributeError'], 'Functions are objects: the counter lives on the wrapper function itself.', 'def counted(fn):\n    def w(*a):\n        w.calls += 1\n        return fn(*a)\n    w.calls = 0\n    return w\n\n@counted\ndef add(a, b):\n    return a + b\n\nadd(1, 2); add(3, 4)\nprint(add.calls)', 'specialist'),
      hard('dh7', 'What happens with `@functools.lru_cache` on `def f(items)` when you call `f([1, 2])`?', ['TypeError: unhashable type: list', 'It caches by list content', 'It returns None', 'It caches by id()'], 'Cache keys must be hashable: pass a tuple instead.', undefined, 'specialist'),
      order('dh8', 'Order the lines: a context manager that times a block.', ['import time', 'from contextlib import contextmanager', '@contextmanager', 'def timer():', '    start = time.perf_counter()', '    try:', '        yield', '    finally:', '        print(time.perf_counter() - start)'], 'Imports first, then the decorator and generator. try/finally guarantees the print even on errors.', 'specialist'),
    ])],
};
