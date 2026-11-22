// Ridiculously hard questions for a great enemy faced unprepared: no levels gained and (almost)
// nothing in the land cleared. They are correct, just obscure: the point is that you will most
// likely fall, and come back after doing the work. See bossPlan() in game/difficulty.ts.
// Every Python snippet is run by `npm run check` and must print exactly the first option.
import type { Question } from './types';
import { hard } from './dsl';
import { ANGULAR_BRUTAL } from './angular/brutal';
import { LLM_BRUTAL } from './llm/brutal';

const B = (boss: string) => (n: number) => `brutal.${boss}.${n}`;

const pc = B('pc-ouroboros');
const dp = B('dp-boss');
const ws = B('ws-boss');
const fa = B('fa-boss');
const db = B('db-boss');
const ns = B('ns-boss');
const tl = B('tl-boss');
const ds = B('ds-boss');
const sk = B('sk-boss');

export const BRUTAL: Record<string, Question[]> = {
  'pc-ouroboros': [
    hard(pc(1), 'What is printed?', ['([1],)', '([],)', '([], [1])', 'Nothing: TypeError stops the program'], 'list += mutates the list in place first, then the tuple item assignment fails. The TypeError is caught, but the list already changed.', 't = ([],)\ntry:\n    t[0] += [1]\nexcept TypeError:\n    pass\nprint(t)', 'expert'),
    hard(pc(2), 'What is printed?', ['[[1], [1], [1]]', '[[1], [], []]', '[[1]]', 'TypeError'], '[[]] * 3 repeats the SAME inner list three times; += mutates it in place, so every slot shows the change.', 'a = [[]] * 3\na[0] += [1]\nprint(a)', 'expert'),
    hard(pc(3), 'What is printed?', ['2 -2 -3', '-1 -2 -3', '2 -3 -3', '-1 -2 -2'], '% takes the sign of the divisor, int() truncates toward zero, // floors toward negative infinity.', 'print(-7 % 3, int(-7 / 3), -7 // 3)', 'expert'),
    hard(pc(4), 'What is printed (CPython)?', ['True', 'False', 'TypeError', 'None'], 'In CPython hash(-1) is -2, because -1 is reserved as an error code in the C API.', 'print(hash(-1) == hash(-2))', 'expert'),
    hard(pc(5), 'What is printed?', ['[2, 2, 2]', '[0, 1, 2]', '[0, 0, 0]', 'NameError'], 'The lambdas close over the variable i, not its value; after the comprehension i is 2 for all of them.', 'funcs = [lambda: i for i in range(3)]\nprint([f() for f in funcs])', 'expert'),
    hard(pc(6), 'What is printed?', ['0.12 0.38', '0.13 0.38', '0.12 0.37', '0.13 0.37'], '0.125 and 0.375 are exact in binary, so round-half-to-even applies: to 0.12 and 0.38.', 'print(round(0.125, 2), round(0.375, 2))', 'expert'),
    hard(pc(7), 'What happens?', ['UnboundLocalError', 'It prints 1', 'It prints 2', 'NameError'], 'The assignment makes a local for the whole function body, so reading it before the assignment fails.', 'a = 1\ndef f():\n    print(a)\n    a = 2\nf()', 'expert'),
    hard(pc(8), 'What is printed?', ['[0, 1, 2]', '[0]', '[2]', '[0, 0, 0]'], 'The default list is created once and shared by every call.', 'def f(x=[]):\n    x.append(len(x))\n    return x\nf(); f()\nprint(f())', 'expert'),
  ],
  'dp-boss': [
    hard(dp(1), 'What is printed?', ['done', '0', '2', 'SyntaxError'], '`continue` inside finally swallows the pending return, so the loop runs to the end. (Newer Pythons warn about it, but it still runs.)', 'def f():\n    for i in range(3):\n        try:\n            return i\n        finally:\n            continue\n    return "done"\nprint(f())', 'expert'),
    hard(dp(2), 'What is printed?', ['1 10', '1 None', '5 10', 'TypeError'], 'send(5) resumes the generator: the paused yield evaluates to 5, so x is 5 and the next yield gives 10.', 'def gen():\n    x = yield 1\n    yield x * 2\ng = gen()\nprint(next(g), g.send(5))', 'expert'),
    hard(dp(3), 'What is printed?', ['42', '<__main__.C object>', 'None', 'TypeError'], 'Calling a class calls type(cls).__call__; the metaclass overrides it and never builds an instance.', 'class Meta(type):\n    def __call__(cls, *a):\n        return 42\nclass C(metaclass=Meta):\n    pass\nprint(C())', 'expert'),
    hard(dp(4), 'What is printed?', ['inst', 'desc', 'AttributeError', 'None'], 'A descriptor with only __get__ is a non-data descriptor: the instance __dict__ wins over it.', 'class D:\n    def __get__(self, obj, typ):\n        return "desc"\nclass C:\n    x = D()\nc = C()\nc.__dict__["x"] = "inst"\nprint(c.x)', 'expert'),
    hard(dp(5), 'What happens on the last line?', ['TypeError: unhashable type', 'A set with one element is created', 'A set with no elements is created', 'RecursionError'], 'Defining __eq__ without __hash__ sets __hash__ to None, so instances become unhashable.', 'class A:\n    def __eq__(self, o):\n        return True\ns = {A()}', 'expert'),
    hard(dp(6), 'What is printed?', ['1 bye', 'bye 1', '1', 'bye'], 'Deleting the last reference closes the paused generator: GeneratorExit runs its finally block.', 'def g():\n    try:\n        yield 1\n    finally:\n        print("bye")\nit = g()\nprint(next(it))\ndel it', 'expert'),
    hard(dp(7), 'What is printed?', ['coroutine', 'int', 'function', 'Future'], 'Calling an async function only creates a coroutine object; nothing runs until it is awaited.', 'async def f():\n    return 1\nprint(type(f()).__name__)', 'expert'),
    hard(dp(8), 'What is printed?', ['B A', 'A B', 'B', 'A'], 'super() follows the MRO of the instance (C, B, A, object), so B.hi runs, then A.hi through super().', 'class A:\n    def hi(self): return "A"\nclass B(A):\n    def hi(self): return "B " + super().hi()\nclass C(B): pass\nprint(C().hi())', 'expert'),
  ],
  'ws-boss': [
    hard(ws(1), 'A PUT arrives with `If-Match: "abc"`, but the resource\'s current ETag is "xyz". The correct response?', ['412 Precondition Failed', '409 Conflict', '428 Precondition Required', '304 Not Modified'], 'A failed If-Match precondition is 412. 428 is for when the server demands a precondition the client did not send.', undefined, 'expert'),
    hard(ws(2), 'Which methods are idempotent but NOT safe (RFC 9110)?', ['PUT and DELETE', 'POST and PATCH', 'GET and HEAD', 'PATCH and DELETE'], 'Safe means read-only (GET, HEAD, OPTIONS, TRACE). PUT and DELETE change state but repeating them has the same effect.', undefined, 'expert'),
    hard(ws(3), 'In HTTP/2, a header block too large for one HEADERS frame continues in which frame type?', ['CONTINUATION', 'DATA', 'PUSH_PROMISE', 'SETTINGS'], 'CONTINUATION frames carry the rest of a header block, and nothing else may be interleaved on that connection until it ends.', undefined, 'expert'),
    hard(ws(4), 'Which response header lets the browser cache a CORS preflight result?', ['Access-Control-Max-Age', 'Cache-Control', 'Access-Control-Allow-Origin', 'Vary'], 'Access-Control-Max-Age says how long the preflight answer may be reused.', undefined, 'expert'),
    hard(ws(5), 'In OAuth 2.0 with PKCE, what does the client send with the TOKEN request?', ['code_verifier', 'code_challenge', 'client_secret', 'state'], 'The challenge goes with the authorization request; the original verifier proves possession at the token request.', undefined, 'expert'),
    hard(ws(6), 'What does HTTP 425 mean?', ['Too Early: the server won\'t risk processing a request that might be replayed (TLS 1.3 early data)', 'Upgrade Required', 'Locked', 'Unordered Collection'], 'RFC 8470: 425 Too Early protects against replay of 0-RTT early data.', undefined, 'expert'),
    hard(ws(7), 'A cookie is set with `SameSite=Lax`. When is it sent on a cross-site request?', ['Only on top-level navigations with a safe method, like following a link (GET)', 'Never', 'Always', 'Only on cross-site POST form submissions'], 'Lax blocks cross-site subresource requests and unsafe methods, but allows top-level GET navigations.', undefined, 'expert'),
  ],
  'fa-boss': [
    hard(fa(1), '`/users/{user_id}` (user_id: int) is declared BEFORE `/users/me`. What does GET /users/me return?', ['422: "me" fails int validation on the first matching route', 'The /users/me handler', '404', '405'], 'Routes match in declaration order. The path matches /users/{user_id} first and validation fails. Declare fixed paths first.', undefined, 'expert'),
    hard(fa(2), 'One dependency is used by the endpoint AND by another dependency of it. How many times does it run per request by default?', ['Once: the result is cached for the request', 'Twice', 'Once per worker process', 'Never: it must be called manually'], 'Depends(use_cache=True) is the default; pass use_cache=False to call it every time.', undefined, 'expert'),
    hard(fa(3), 'Where does a plain `def` (not async) path operation run?', ['In a thread pool, so it doesn\'t block the event loop', 'On the event loop thread, blocking it', 'In a separate process', 'In a background task after the response'], 'FastAPI (Starlette/AnyIO) runs sync endpoints in a worker thread pool.', undefined, 'expert'),
    hard(fa(4), '`response_model_exclude_unset=True` drops which fields from the response?', ['Fields that were never explicitly set, even if they have default values', 'Fields whose value is None', 'Fields not in the response model', 'Private fields starting with _'], 'Defaults that weren\'t set explicitly are left out. Use exclude_none for None values.', undefined, 'expert'),
    hard(fa(5), 'A query parameter is declared `q: list[str] = Query(default=[])`. How does a client send two values?', ['?q=a&q=b', '?q=a,b', '?q=[a,b]', '?q[]=a&q[]=b'], 'Repeat the parameter. A comma-separated string would arrive as one item.', undefined, 'expert'),
    hard(fa(6), 'With Pydantic v2 `model_config = ConfigDict(extra="forbid")`, the client sends an unknown field. Result?', ['422 validation error naming the extra field', 'The field is silently dropped', 'The field is kept on the model', '500 Internal Server Error'], 'extra="forbid" makes unknown fields a validation error; the default ("ignore") drops them.', undefined, 'expert'),
    hard(fa(7), 'When does a task added with `BackgroundTasks.add_task` run?', ['After the response has been sent, in the same process', 'Before the response is sent', 'In a Celery worker', 'Only when the server shuts down'], 'Background tasks run after the response, in-process; heavy or must-not-lose work needs a real queue.', undefined, 'expert'),
  ],
  'db-boss': [
    hard(db(1), '`SELECT * FROM a WHERE x NOT IN (SELECT y FROM b)` and b.y contains one NULL. How many rows come back?', ['None at all', 'All rows of a', 'All rows of a whose x is not in b', 'An error'], 'x NOT IN (..., NULL) is never TRUE (it is FALSE or UNKNOWN). Use NOT EXISTS.', undefined, 'expert'),
    hard(db(2), 'What do `NULL = NULL` and `NULL IS NULL` evaluate to?', ['NULL (unknown) and TRUE', 'TRUE and TRUE', 'FALSE and TRUE', 'NULL and NULL'], 'Comparisons with NULL are unknown; IS NULL is the only test that answers TRUE.', undefined, 'expert'),
    hard(db(3), 'Which anomaly does REPEATABLE READ still allow in the SQL standard?', ['Phantom reads', 'Dirty reads', 'Non-repeatable reads', 'Lost updates of the same row read twice'], 'The standard only rules phantoms out at SERIALIZABLE (some engines, like PostgreSQL, prevent them anyway).', undefined, 'expert'),
    hard(db(4), 'A composite index exists on (a, b). Which filter can NOT seek on it?', ['WHERE b = 1', 'WHERE a = 1', 'WHERE a = 1 AND b = 2', 'WHERE a = 1 AND b > 2'], 'An index is ordered by its leftmost column first; filtering only on b can\'t use that order (without a skip scan).', undefined, 'expert'),
    hard(db(5), 'Scores 10, 10, 9 ordered descending. What does RANK() give?', ['1, 1, 3', '1, 2, 3', '1, 1, 2', '1, 2, 2'], 'RANK leaves gaps after ties; DENSE_RANK gives 1, 1, 2; ROW_NUMBER gives 1, 2, 3.', undefined, 'expert'),
    hard(db(6), 'In PostgreSQL, what does `SELECT 5 / 2, 5 / 2.0` return?', ['2 and 2.5', '2.5 and 2.5', '2 and 2', '3 and 2.5'], 'Integer division truncates; one numeric operand makes the result numeric.', undefined, 'expert'),
    hard(db(7), 'In PostgreSQL, what is `\'a\' || NULL`?', ['NULL', '\'a\'', '\'aNULL\'', 'An error'], 'Most operators return NULL when an operand is NULL. concat() and concat_ws() skip NULLs instead.', undefined, 'expert'),
  ],
  'ns-boss': [
    hard(ns(1), 'Redis: `SET k v NX` when k already exists returns?', ['A nil reply: nothing is set', 'OK, and the value is replaced', 'An error', '0'], 'NX only sets when the key does not exist; otherwise it returns nil.', undefined, 'expert'),
    hard(ns(2), 'MongoDB: does `{ a: { $ne: 5 } }` match documents that have no field a at all?', ['Yes', 'No', 'Only if a is null', 'Only with sparse indexes'], '$ne (and $nin) also match documents where the field is missing.', undefined, 'expert'),
    hard(ns(3), 'Replicas N = 3, write quorum W = 2, read quorum R = 2. What does R + W > N guarantee?', ['Every read set overlaps the latest successful write set', 'No node can ever be down', 'Writes never conflict', 'Reads are faster than writes'], 'Overlapping quorums mean at least one replica in any read saw the latest acknowledged write.', undefined, 'expert'),
    hard(ns(4), 'Redis: a key with a TTL is renamed with RENAME. What happens to its TTL?', ['The new key keeps the TTL', 'The TTL is removed', 'The TTL resets to the default', 'RENAME fails on keys with a TTL'], 'RENAME carries the remaining time to live over to the new name.', undefined, 'expert'),
    hard(ns(5), 'Why is `KEYS *` dangerous on a busy Redis server?', ['It is O(n) over every key and blocks the single command thread until done', 'It deletes keys', 'It flushes the cache', 'It is not a real command'], 'Use SCAN, which iterates incrementally with a cursor.', undefined, 'expert'),
    hard(ns(6), 'MongoDB 5.0+: what is the default write concern for most replica sets?', ['w: "majority"', 'w: 1', 'w: 0', 'w: "all"'], 'Since 5.0 the implicit default is majority, unless arbiters make a majority impossible.', undefined, 'expert'),
    hard(ns(7), 'During a network partition, a CP system must…', ['refuse or delay some requests to stay consistent', 'accept all writes on both sides', 'drop all data on the minority side', 'switch to eventual consistency automatically'], 'CAP: under partition you choose consistency (and lose availability) or the reverse.', undefined, 'expert'),
  ],
  'tl-boss': [
    hard(tl(1), 'module_b does `from module_a import func`. A test patches `module_a.func`. What does code in module_b call?', ['The real func: patch where it is looked up (module_b.func)', 'The mock', 'It raises AttributeError', 'Both, alternately'], 'from-import copies the reference into module_b; patching module_a doesn\'t change that name.', undefined, 'expert'),
    hard(tl(2), 'What is printed?', ['0', 'TypeError', '1', 'None'], 'MagicMock configures magic methods with defaults: __len__ returns 0.', 'from unittest.mock import MagicMock\nprint(len(MagicMock()))', 'expert'),
    hard(tl(3), 'What is printed?', ['Mock', 'NoneType', 'AttributeError', 'str'], 'Attribute access and calls on a Mock create and return new Mocks automatically.', 'from unittest.mock import Mock\nprint(type(Mock().foo.bar()).__name__)', 'expert'),
    hard(tl(4), 'A session-scoped pytest fixture requests a function-scoped fixture. What happens?', ['pytest raises a ScopeMismatch error', 'It works; the session fixture re-runs per test', 'The function fixture is silently promoted to session scope', 'Only the first test gets it'], 'A broader-scoped fixture can\'t depend on a narrower one.', undefined, 'expert'),
    hard(tl(5), 'Which versions does `pkg~=1.4.2` allow?', ['>= 1.4.2 and < 1.5', '>= 1.4.2 and < 2.0', 'exactly 1.4.2', '>= 1.4 and < 1.5'], 'The compatible-release operator fixes all but the last given component: ~=1.4.2 means >=1.4.2, ==1.4.*.', undefined, 'expert'),
    hard(tl(6), 'A fixture that is not autouse and no test requests it contains `assert False`. What happens?', ['Nothing: fixtures only run when requested', 'Every test fails', 'Collection fails', 'pytest warns and skips all tests'], 'Fixtures are lazy unless autouse=True.', undefined, 'expert'),
    hard(tl(7), 'What happens on the last line?', ['AssertionError: the call was made with 1, not 2', 'Nothing: it was called once, so it passes', 'TypeError', 'It returns False'], 'assert_called_once_with checks the count AND the arguments.', 'from unittest.mock import Mock\nm = Mock()\nm(1)\nm.assert_called_once_with(2)', 'expert'),
  ],
  'ds-boss': [
    hard(ds(1), 'What does building a heap from n items with heapify cost?', ['O(n)', 'O(n log n)', 'O(log n)', 'O(n²)'], 'Bottom-up heapify does most of its work on small subtrees; the sum is linear.', undefined, 'expert'),
    hard(ds(2), 'Quicksort always takes the FIRST element as pivot. Input is already sorted. Running time?', ['O(n²)', 'O(n log n)', 'O(n)', 'O(log n)'], 'Every partition is maximally unbalanced: one side empty, the other n-1.', undefined, 'expert'),
    hard(ds(3), 'Dijkstra\'s algorithm can give wrong answers when the graph has…', ['negative edge weights', 'cycles', 'more than one shortest path', 'undirected edges'], 'It finalizes a node once popped; a later negative edge could have made it cheaper. Use Bellman-Ford.', undefined, 'expert'),
    hard(ds(4), 'Why does Square inheriting from Rectangle (with set_width and set_height) violate Liskov substitution?', ['Code that sets width and height independently on a Rectangle breaks when given a Square', 'Squares have fewer fields', 'Python forbids overriding setters', 'Area is computed differently'], 'A subtype must honor the base type\'s expectations; Square changes the meaning of set_width.', undefined, 'expert'),
    hard(ds(5), 'What does a Saga replace in a microservice system?', ['A distributed ACID transaction (like two-phase commit), using local steps plus compensating actions', 'The API gateway', 'Message queues', 'Database indexes'], 'Each step commits locally; on failure, compensations undo the earlier steps.', undefined, 'expert'),
    hard(ds(6), 'What is printed?', ['[1, 2, 3, 5]', '[5, 3, 2, 1]', '[1, 3, 5, 2]', '[3, 1, 5, 2]'], 'heapify turns the list into a min-heap in place; popping n times yields sorted order.', 'import heapq\nh = [3, 1, 5, 2]\nheapq.heapify(h)\nprint([heapq.heappop(h) for _ in range(4)])', 'expert'),
    hard(ds(7), 'Average cost of `list.append` in Python, and why?', ['O(1) amortized: the array over-allocates and only occasionally resizes', 'O(n): it copies the list', 'O(log n): it is a balanced tree', 'O(1) worst case: lists are linked lists'], 'Growth is geometric, so the occasional copy is spread across many appends.', undefined, 'expert'),
  ],
  'sk-boss': [
    hard(sk(1), 'How many usable host addresses does a /30 IPv4 network have?', ['2', '4', '1', '6'], '4 addresses minus network and broadcast. (A /31 is the special point-to-point case with 2 and no broadcast.)', undefined, 'expert'),
    hard(sk(2), 'In TCP, which side ends up in TIME_WAIT?', ['The side that closed the connection first', 'The side that closed last', 'Both sides always', 'Only the server'], 'The active closer waits 2×MSL so stray segments can\'t corrupt a new connection on the same ports.', undefined, 'expert'),
    hard(sk(3), 'Image: `ENTRYPOINT ["python"]` and `CMD ["app.py"]`. What runs with `docker run img other.py`?', ['python other.py', 'python app.py', 'other.py (without python)', 'python app.py other.py'], 'Arguments to docker run replace CMD, and CMD supplies the arguments to ENTRYPOINT.', undefined, 'expert'),
    hard(sk(4), 'SSRF in the cloud most often aims at which address?', ['169.254.169.254, the instance metadata service', '127.0.0.1:22', '10.0.0.1, the VPC router', '8.8.8.8'], 'The metadata endpoint can hand out credentials; IMDSv2 requires a session token to blunt this.', undefined, 'expert'),
    hard(sk(5), 'What consistency does Amazon S3 give for a GET right after a successful PUT of a new object today?', ['Strong read-after-write consistency', 'Eventual consistency only', 'Read-after-write only for overwrites', 'None until the next minute'], 'Since December 2020 S3 is strongly consistent for PUTs and DELETEs.', undefined, 'expert'),
    hard(sk(6), 'In a Dockerfile, you edit a file copied in step 3 of 10. What does the build cache do?', ['Rebuilds step 3 and every step after it', 'Rebuilds only step 3', 'Rebuilds everything', 'Rebuilds nothing until you pass --no-cache'], 'A changed layer invalidates all layers built on top of it: copy rarely-changing files first.', undefined, 'expert'),
    hard(sk(7), 'What is 127.255.255.254?', ['A loopback address: all of 127.0.0.0/8 is loopback', 'A broadcast address', 'A public address', 'An invalid address'], 'The whole 127/8 block refers to the local host, not just 127.0.0.1.', undefined, 'expert'),
  ],
};

/** Snippets that don't simply print their first option are checked with these instead. */
export const BRUTAL_VERIFY: Record<string, { code: string; out: string }> = {
  [pc(7)]: { code: 'a = 1\ndef f():\n    print(a)\n    a = 2\ntry:\n    f()\nexcept UnboundLocalError:\n    print("ok")', out: 'ok' },
  [dp(1)]: { code: 'import warnings\nwarnings.simplefilter("ignore")\ndef f():\n    for i in range(3):\n        try:\n            return i\n        finally:\n            continue\n    return "done"\nprint(f())', out: 'done' },
  [dp(5)]: { code: 'class A:\n    def __eq__(self, o):\n        return True\ntry:\n    s = {A()}\nexcept TypeError as e:\n    print("unhashable" in str(e))', out: 'True' },
  [dp(7)]: { code: 'import warnings\nwarnings.simplefilter("ignore")\nasync def f():\n    return 1\nprint(type(f()).__name__)', out: 'coroutine' },
  [tl(7)]: { code: 'from unittest.mock import Mock\nm = Mock()\nm(1)\ntry:\n    m.assert_called_once_with(2)\nexcept AssertionError:\n    print("ok")', out: 'ok' },
};

Object.assign(BRUTAL, ANGULAR_BRUTAL, LLM_BRUTAL);
