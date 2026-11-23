// Rootcellar Deeps: the third realm of Hearthwood. Warm tunnels under the roots, glowing mushrooms,
// pantries and ledgers. Data and infrastructure: SQL, Postgres and MySQL, Redis and NoSQL,
// RabbitMQ and Kafka, and how the pieces fit together (system design).
import type { Region, Boss } from '../types';
import { mc, hard, order, camp, boss } from '../dsl';
import { critter } from './hollow';

const S = 'specialist' as const;

const sql = critter('Panda', camp('rc-sql', 'Burrowby, the Bookkeeping Mole', 'SQL basics', ['SELECT and WHERE', 'JOIN', 'GROUP BY and aggregates', 'Primary and foreign keys', 'NULL'], 'golem', [
  'SELECT columns FROM table WHERE condition ORDER BY column LIMIT n',
  'A primary key identifies each row; a foreign key points at a row in another table',
  'INNER JOIN keeps matching rows; LEFT JOIN keeps every row from the left table',
  'GROUP BY with COUNT, SUM, AVG summarises rows; HAVING filters the groups',
  'NULL means "unknown": test it with IS NULL, never = NULL',
], [
  mc('1', 'Which query lists the names of burrows with more than 3 rooms?', ['SELECT name FROM burrows WHERE rooms > 3;', 'SELECT name WHERE rooms > 3 FROM burrows;', 'GET name FROM burrows IF rooms > 3;', 'SELECT * FROM burrows HAVING name > 3;'], 'SELECT … FROM … WHERE … is the basic shape.'),
  mc('2', 'What does a foreign key do?', ['Links a row to a row in another table and keeps that link valid', 'Encrypts the table', 'Makes queries faster by itself', 'Names the database'], 'orders.customer_id → customers.id, for example.'),
  mc('3', 'LEFT JOIN customers to orders returns…', ['Every customer, with order columns NULL where they have no orders', 'Only customers who have orders', 'Only orders with no customer', 'Every possible pair'], 'INNER JOIN would drop customers without orders.'),
  mc('4', 'How do you find rows where email is missing?', ['WHERE email IS NULL', 'WHERE email = NULL', 'WHERE email == ""', 'WHERE NULL(email)'], 'Anything = NULL is unknown, so it never matches.'),
  mc('5', 'Which query counts orders per customer?', ['SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id;', 'SELECT COUNT(customer_id) FROM orders;', 'SELECT customer_id FROM orders ORDER BY COUNT;', 'SELECT * FROM orders GROUP BY *;'], 'GROUP BY makes one row per customer.'),
  mc('6', 'What is the difference between WHERE and HAVING?', ['WHERE filters rows before grouping; HAVING filters groups after', 'They are identical', 'HAVING is for joins only', 'WHERE works only on numbers'], 'HAVING COUNT(*) > 5 keeps only big groups.', undefined, S),
  mc('7', 'A primary key must be…', ['Unique and not NULL for every row', 'A number that starts at 1', 'The first column', 'Hidden from queries'], 'It identifies the row.'),
  mc('8', 'Which keeps a query safe from SQL injection?', ['Parameterised queries (placeholders), never string concatenation', 'Using capital letters', 'Adding a LIMIT', 'Running it at night'], 'cursor.execute("… WHERE id = %s", (user_id,)).'),
]));

const pg = critter('BlueBat', camp('rc-pg', 'Echo, the Bat Who Counts in the Dark', 'Postgres and MySQL in practice', ['Indexes', 'Transactions and ACID', 'EXPLAIN', 'The N+1 problem', 'Migrations', 'Postgres vs MySQL'], 'wizard', [
  'An index (usually a B-tree) finds rows fast without reading the whole table; it costs space and slower writes',
  'A transaction groups statements: all of them happen or none do (ACID)',
  'EXPLAIN (ANALYZE) shows how the database runs a query: index scan or sequential scan',
  'N+1: one query for a list, then one more per item; fix with a JOIN or a batched query',
  'Schema changes go through versioned migrations (Alembic, Flyway, Prisma…)',
  'Postgres and MySQL (InnoDB) are both solid relational databases; Postgres is known for rich types like JSONB',
], [
  mc('1', 'A query on users by email is slow on a big table. The first thing to try?', ['Add an index on users(email) and check EXPLAIN', 'Buy a bigger server', 'Rewrite the app in another language', 'Delete old users'], 'Measure, then index the column you filter by.'),
  mc('2', 'What is the cost of adding many indexes?', ['More disk space and slower inserts and updates', 'Slower reads', 'Data loss', 'Nothing at all'], 'Every write must update every index.'),
  mc('3', 'Moving money: subtract from one account, add to another. Why wrap it in a transaction?', ['So both changes happen or neither does', 'To make it faster', 'To hide it from logs', 'Transactions are only for reports'], 'Atomicity, the A in ACID.'),
  mc('4', 'Your page runs 1 query for 50 posts, then 50 queries for their authors. This is…', ['The N+1 query problem', 'A deadlock', 'Sharding', 'Normalisation'], 'Join the authors or load them in one batch.'),
  mc('5', 'What does EXPLAIN ANALYZE tell you?', ['The plan the database used and how long each step took', 'The table\'s backup size', 'Who wrote the query', 'The SQL standard version'], 'Look for sequential scans on big tables.', undefined, S),
  mc('6', 'Why use migrations instead of editing the production schema by hand?', ['Changes are versioned, reviewed and repeatable on every environment', 'They run faster', 'Databases forbid manual changes', 'They delete old data automatically'], 'The same steps run locally, in tests and in production.'),
  mc('7', 'Which Postgres type stores JSON in a binary form you can index?', ['JSONB', 'TEXT', 'BLOB', 'VARCHAR(JSON)'], 'GIN indexes make JSONB queries fast.', undefined, S),
  mc('8', 'Why do web apps use a connection pool?', ['Opening a database connection is slow, so connections are reused', 'To store passwords', 'To cache HTML', 'Databases only allow one connection'], 'Pools also cap how many connections hit the database.', undefined, S),
], S));

const cache = critter('Axolot', camp('rc-cache', 'Puddle, the Axolotl Who Forgets on Purpose', 'Redis, caches and NoSQL', ['Key-value stores', 'TTL and expiry', 'Cache-aside', 'Cache invalidation', 'Document databases', 'When to choose NoSQL'], 'slime', [
  'Redis keeps data in memory as keys and values (strings, hashes, lists, sets, sorted sets)',
  'A TTL makes a key expire on its own after some seconds',
  'Cache-aside: read from the cache; on a miss, read the database and store the result in the cache',
  'The hard part is invalidation: when data changes, update or delete the cached copy',
  'Document databases (like MongoDB) store flexible JSON-like documents; relational databases shine at joins and constraints',
], [
  mc('1', 'Why is Redis so fast?', ['It keeps data in memory', 'It never writes anything', 'It uses SQL', 'It runs inside the browser'], 'Memory reads take far less time than disk reads.'),
  mc('2', 'What does a TTL on a cache key do?', ['Deletes the key automatically after the time runs out', 'Makes the key permanent', 'Encrypts it', 'Copies it to the database'], 'SET weather "sunny" EX 600 lives for ten minutes.'),
  mc('3', 'In the cache-aside pattern, what happens on a cache miss?', ['Read from the database, then store the result in the cache', 'Return an error', 'Ask the user to retry', 'Clear the whole cache'], 'The next read is a hit.'),
  mc('4', 'A product price changes in the database, but users still see the old price. Why?', ['The cached copy was not invalidated or updated', 'The database is broken', 'Browsers cannot show numbers', 'Redis converts numbers to text'], 'Delete or refresh the cache key when you write.'),
  mc('5', 'Which Redis structure suits a leaderboard?', ['A sorted set', 'A plain string', 'A list only', 'A Bloom filter'], 'ZADD and ZRANGE keep members ordered by score.', undefined, S),
  mc('6', 'When does a document database like MongoDB fit well?', ['Data that is naturally a self-contained document with a flexible shape', 'Data with many joins and strict constraints', 'Bank ledgers that need multi-row transactions everywhere', 'Never'], 'Choose by how you read and write the data.'),
  mc('7', 'Many requests miss the same expired key at once and all hit the database. This is…', ['A cache stampede', 'A memory leak', 'A deadlock', 'Sharding'], 'Fix with locking, early refresh or a little random jitter on TTLs.', undefined, S),
  mc('8', 'Besides caching, Redis is often used for…', ['Rate limiting, sessions and simple queues', 'Rendering HTML', 'Compiling code', 'Storing video files'], 'Its INCR and EXPIRE make counters easy.'),
]));

const queues = critter('AxolotBlue', camp('rc-queues', 'The Ferry Newts', 'RabbitMQ and Kafka', ['Why message queues', 'RabbitMQ queues and acks', 'Kafka topics, partitions, offsets', 'Consumer groups', 'At-least-once and idempotency', 'Dead-letter queues'], 'imp', [
  'A queue lets one service hand work to another without waiting: slow work runs in the background',
  'RabbitMQ: producers publish to exchanges, messages land in queues, a consumer acks a message when done',
  'Kafka: an append-only log split into partitions; consumers track their position (offset) and can replay',
  'Order is kept only within a single Kafka partition; the message key picks the partition',
  'Most systems deliver at least once, so consumers must be idempotent (safe to process twice)',
], [
  mc('1', 'Why put a queue between "upload photo" and "make thumbnails"?', ['The upload returns quickly while thumbnails are made in the background', 'Queues make images smaller', 'To store the photos forever', 'Because HTTP cannot carry images'], 'Decoupling: each side works at its own pace.'),
  mc('2', 'In RabbitMQ, what does it mean when a consumer acks a message?', ['It finished the work, so the broker can drop the message', 'It received the message but will ignore it', 'It wants the message again', 'It created a new queue'], 'Unacked messages are redelivered if the consumer dies.'),
  mc('3', 'What is a Kafka topic made of?', ['Partitions: ordered, append-only logs', 'One big SQL table', 'Files in a Git repository', 'Redis keys'], 'Partitions let a topic scale across brokers.'),
  mc('4', 'How does Kafka keep events for the same order id in sequence?', ['Use the order id as the message key, so they all go to one partition', 'It sorts every message globally', 'It cannot', 'By sending them slowly'], 'Ordering is guaranteed within a partition.', undefined, S),
  mc('5', 'Why must consumers often be idempotent?', ['Messages can be delivered more than once, so doing the work twice must be harmless', 'Brokers forbid writes', 'To make them faster', 'So they can skip messages'], 'Record processed ids or use upserts.'),
  mc('6', 'A message fails again and again. Where should it go?', ['A dead-letter queue, to be inspected later', 'Back to the front of the queue forever', 'Straight to /dev/null without logging', 'Into the main database'], 'Do not let one bad message block everything behind it.'),
  mc('7', 'A key difference between Kafka and a classic RabbitMQ queue:', ['Kafka keeps messages after they are read, so consumers can replay them', 'Kafka cannot store messages', 'RabbitMQ only works with Python', 'They are the same product'], 'A log is history; a queue is a to-do list.', undefined, S),
  mc('8', 'In Kafka, two consumers in the same consumer group…', ['Share the partitions of a topic, each partition read by one of them', 'Each read every message', 'Cannot run at the same time', 'Must use different topics'], 'Add consumers (up to the number of partitions) to scale.', undefined, S),
]));

const design = critter('Spirit', camp('rc-design', 'Wisp, the Lantern of the Long Tunnels', 'Designing systems', ['HTTP and REST', 'Status codes', 'Monolith vs microservices', 'Scaling and load balancers', 'Separation of concerns', 'Rate limiting'], 'wizard', [
  'REST: resources at URLs, HTTP verbs (GET, POST, PUT/PATCH, DELETE) to act on them',
  'Status codes: 2xx success, 4xx the client\'s mistake, 5xx the server\'s problem',
  'Start with a well-structured monolith; split into services when a real need appears',
  'Scale horizontally: more copies of a stateless service behind a load balancer',
  'Keep layers apart (routes, business logic, data access) so each can change on its own',
], [
  mc('1', 'Which HTTP method should fetch a list of burrows without changing anything?', ['GET', 'POST', 'DELETE', 'PATCH'], 'GET is safe: it should never change data.'),
  mc('2', 'A request has a missing required field. The best status code?', ['400 Bad Request (or 422)', '200 OK', '500 Internal Server Error', '301 Moved Permanently'], 'It is the client\'s mistake, so a 4xx.'),
  mc('3', 'The server crashed while handling a valid request. Which status family?', ['5xx', '2xx', '3xx', '4xx'], '500 means the problem is on the server.'),
  mc('4', 'Why is a stateless service easy to scale?', ['Any copy can handle any request, so you just add copies behind a load balancer', 'It uses less code', 'It never needs a database', 'It runs only one request at a time'], 'Keep sessions in a shared store, not in memory.'),
  mc('5', 'A small team starting a new product should usually begin with…', ['A well-organised monolith, splitting services out only when needed', 'Twenty microservices from day one', 'No tests', 'A separate database per function'], 'Microservices add network, deployment and debugging costs.'),
  mc('6', 'What does a rate limiter protect?', ['A service from too many requests by one client', 'Passwords from theft', 'The CSS from changes', 'The database schema'], 'Return 429 Too Many Requests when the limit is hit.'),
  mc('7', 'Keeping SQL out of route handlers and in a separate data layer helps because…', ['You can change storage or test logic without touching every route', 'SQL runs faster that way', 'Route handlers cannot run SQL', 'It hides bugs'], 'Separation of concerns.'),
  mc('8', 'Which request is idempotent (repeating it has the same effect as doing it once)?', ['PUT /burrows/7 with the full new burrow', 'POST /orders creating a new order', 'POST /payments charging a card', 'POST /messages sending a message'], 'PUT replaces; repeating it leaves the same result.', undefined, S),
]));

export const roots: Region = {
  id: 'hw-roots',
  name: 'Rootcellar Deeps',
  subtitle: 'Databases, Queues and Systems',
  stat: 'Burrow',
  theme: 25, style: 'cavern', scene: 'rootcellar',
  subject: 'Databases and infrastructure (SQL, PostgreSQL, MySQL, Redis, MongoDB, RabbitMQ, Kafka) and system design',
  tagline: 'Below the oak the roots open into warm tunnels: pantries, ledgers and little ferries of newts carrying notes from one burrow to the next.',
  quests: [sql, pg, cache, queues, design],
  forges: [{
    id: 'rc-forge', name: 'The Root Pantry', x: 0, y: 0,
    challenges: [
      { id: 'rcf-lru', title: 'The Little Pantry Shelf', prompt: 'The pantry shelf holds only `capacity` jars. Write a class `Shelf(capacity)` with:\n\n- `get(key)`: the value, or None if missing. Reading a jar makes it the most recently used.\n- `put(key, value)`: store it as most recently used. If the shelf is over capacity, remove the least recently used jar.\n\nThis is an LRU cache, like the ones Redis can be told to behave as.',
        starter: 'class Shelf:\n    def __init__(self, capacity):\n        pass\n\n    def get(self, key):\n        pass\n\n    def put(self, key, value):\n        pass\n',
        tests: 's = Shelf(2)\ns.put("jam", 1)\ns.put("honey", 2)\nassert s.get("jam") == 1\ns.put("nuts", 3)\nassert s.get("honey") is None, "honey was least recently used"\nassert s.get("jam") == 1 and s.get("nuts") == 3\ns.put("jam", 9)\nassert s.get("jam") == 9\nassert s.get("missing") is None',
        hint: 'A dict keeps insertion order. On get or put, pop the key and insert it again to move it to the end. Remove next(iter(self.d)) when too big.',
        solution: 'class Shelf:\n    def __init__(self, capacity):\n        self.capacity = capacity\n        self.d = {}\n\n    def get(self, key):\n        if key not in self.d:\n            return None\n        value = self.d.pop(key)\n        self.d[key] = value\n        return value\n\n    def put(self, key, value):\n        self.d.pop(key, None)\n        self.d[key] = value\n        if len(self.d) > self.capacity:\n            del self.d[next(iter(self.d))]\n' },
      { id: 'rcf-ferry', title: 'Notes on the Ferry', prompt: 'The newt ferry delivers notes at least once, so some arrive twice. Each note is a dict like {"id": "n1", "acorns": 3}.\n\nWrite `deliver(notes)` returning the total acorns, counting each note id only once (an idempotent consumer).\n\ndeliver([{"id": "a", "acorns": 2}, {"id": "a", "acorns": 2}, {"id": "b", "acorns": 1}]) → 3',
        starter: 'def deliver(notes):\n    pass\n',
        tests: 'assert deliver([]) == 0\nassert deliver([{"id": "a", "acorns": 2}, {"id": "a", "acorns": 2}, {"id": "b", "acorns": 1}]) == 3\nassert deliver([{"id": "x", "acorns": 5}] * 4) == 5',
        hint: 'Keep a set of seen ids. Skip a note whose id is already in it.',
        solution: 'def deliver(notes):\n    seen = set()\n    total = 0\n    for note in notes:\n        if note["id"] in seen:\n            continue\n        seen.add(note["id"])\n        total += note["acorns"]\n    return total\n' },
    ],
  }],
  bosses: [
    { ...boss('rc-croak', 'Old Croak', 'the Toad Who Holds Every Message', 'fw-toad',
      'In the middle of an underground pond sits a toad with a mailbag on each knee. Messages go in. Some come out twice. One has been going round and round since last spring.',
      ['rc-queues', 'rc-cache'], [
        hard('h1', 'Your consumer charges a card, then crashes before acking. The message is redelivered. How do you avoid a double charge?', ['Store a payment id and skip work already done (idempotency)', 'Never ack anything', 'Turn off redelivery', 'Charge twice and refund later'], 'At-least-once delivery needs idempotent work.'),
        hard('h2', 'You need events about one account processed strictly in order in Kafka. You…', ['Key messages by account id so they share a partition', 'Use as many partitions as possible with random keys', 'Use a cache', 'Send them by email'], 'Same key, same partition, same order.'),
        hard('h3', 'Users see stale profile pictures for an hour after changing them. The cache TTL is one hour. The best fix?', ['Delete or update the cache key when the picture changes', 'Set the TTL to one year', 'Remove the cache entirely', 'Ask users to wait'], 'Invalidate on write; keep the TTL as a safety net.'),
        order('h4', 'Order the cache-aside read path.', ['Look up the key in the cache', 'On a hit, return the cached value', 'On a miss, read from the database', 'Store the result in the cache with a TTL', 'Return the value'], 'Cache first, database on a miss, then fill the cache.'),
      ], 140, 18), field: true, x: 30, y: 33 } as Boss,
    boss('rc-boss', 'Grandmother Morel', 'the Mushroom Who Remembers Everything', 'fw-morel',
      'At the heart of the Deeps grows a mushroom taller than the badger\'s house, glowing softly, with a pair of reading glasses on her cap. She has kept the ledger of every burrow since the oak was an acorn, and she does not allow sloppy records.',
      ['rc-sql', 'rc-pg', 'rc-cache', 'rc-queues', 'rc-design'], [
        hard('h1', 'Which query returns customers with no orders at all?', ['SELECT c.* FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL;', 'SELECT c.* FROM customers c JOIN orders o ON o.customer_id = c.id;', 'SELECT * FROM orders WHERE customer_id = NULL;', 'SELECT c.* FROM customers c WHERE c.orders = 0;'], 'LEFT JOIN, then keep the rows that found no match.', undefined, S),
        hard('h2', 'A transfer runs UPDATE a … then UPDATE b …, and the server dies between them without a transaction. Result?', ['Money left account a but never reached b', 'Both updates are undone automatically', 'Both are applied anyway', 'The database refuses the first update'], 'Wrap both in BEGIN … COMMIT.'),
        hard('h3', 'An index on (last_name, first_name) helps which filter most?', ['WHERE last_name = \'Badger\'', 'WHERE first_name = \'Bramwell\' only', 'WHERE age > 30', 'ORDER BY RANDOM()'], 'A composite index is used from its leftmost column.', undefined, S),
        hard('h4', 'A sudden spike sends 10× traffic to a stateless API. The quickest safe response?', ['Add more instances behind the load balancer, and rate limit abusive clients', 'Restart the database', 'Turn off logging', 'Rewrite the API'], 'Stateless services scale out.'),
        hard('h5', 'When would you pick Kafka over a simple RabbitMQ queue?', ['When many consumers need to read, and replay, the same stream of events', 'For one background job with one worker', 'To store user passwords', 'To render web pages'], 'Logs are for history and fan-out.', undefined, S),
        hard('h6', 'Which response fits a client that sent too many requests?', ['429 Too Many Requests, maybe with a Retry-After header', '200 OK', '404 Not Found', '500 Internal Server Error'], 'Tell the client to slow down, and when to try again.'),
      ], 200, 22),
  ],
};
