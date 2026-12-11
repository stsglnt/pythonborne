// The Cellar: the first land of the Blueprint Path (system design and infrastructure, docs/implementation-specs/006).
// Where the data lives and how it is read fast: SQL, indexes, transactions, replicas, sharding, key-value,
// document and wide-column stores, search engines and caches. Three small bosses are decision duels, the big boss
// (the Link Reaper) is fought on the design board.
import type { Region, Boss, FailureMode, DuelSpec, DesignSpec, Question } from '../types';
import { mc, order, multi, spot, camp, boss } from '../dsl';

// ---------- creatures (camps) ----------

const sql = camp('sd-sql', 'The Ledger Golem', 'Relational databases (SQL)', ['Tables, rows and schemas', 'Keys and constraints', 'Joins', 'Normalization', 'Vertical scaling', 'When SQL is the wrong first choice'], 'golem', [
  'A relational database stores rows in tables with a fixed schema; tables link by keys and are joined in queries',
  'Constraints (primary key, foreign key, unique, not null) and ACID transactions keep the data correct',
  'Use it by default for business data with relations: users, orders, payments',
  'Weak spots: write volume beyond one machine, very loose unstructured data, fuzzy full-text search, big files',
  'It scales up (a bigger machine) and out for reads (replicas); writes on one primary are the usual limit',
], [
  { ...mc('1', 'What does a relational database give you that most key-value stores do not?', ['Joins across tables, constraints and multi-row ACID transactions', 'Unlimited horizontal write scaling out of the box', 'Schema-free records of any shape', 'Built-in relevance ranking for text'], 'Relations, constraints and transactions are the point of SQL; scaling writes out is where it struggles.'), why: ['Relational databases spread writes over many machines automatically, which key-value stores cannot do.', 'Relational tables accept rows of any shape, so no schema has to be planned up front.'] },
  multi('2', 'Which of these fit a relational database well? Pick all that apply.', [
    ['Orders, payments and invoices for a shop', true, 'Related records that must stay consistent: the classic SQL case.'],
    ['User accounts that need unique emails', true, 'A unique constraint enforces it for you.'],
    ['A raw stream of 50 TB of click events a day', false, 'An append-only firehose at that size belongs in a stream and a store built for volume.'],
    ['Product search by relevance, forgiving typos', false, 'Ranked, fuzzy text search is a search engine\'s job.'],
  ], 'Default to SQL for business data with relations; reach for other stores for firehoses and fuzzy search.'),
  { ...mc('3', 'A foreign key from orders.user_id to users.id guarantees…', ['An order can never point to a user that does not exist', 'Queries on user_id are always fast', 'Each user has exactly one order', 'Orders are kept in memory'], 'It is a rule about correctness. In Postgres it does not even create an index by itself.'), why: ['A foreign key always builds an index, so lookups by user_id are guaranteed to be fast.', 'A foreign key limits every user to a single related order.'] },
  { ...mc('4', 'Your single Postgres server sits at 90% CPU, almost all from reads. The first, cheapest thing to look at is…', ['The slowest queries and the indexes they are missing', 'Sharding the database across ten machines', 'Moving everything to a document database', 'Buying a server with twice the RAM right away'], 'Most "the database is slow" problems are one query or one index. Measure before you re-architect.'), why: ['Sharding is the standard first step, because one machine is always the limit for reads.', 'Document databases are faster at reads by design, so moving the data solves it.'] },
  { ...mc('5', 'Normalization (splitting data into related tables) mainly protects you from…', ['The same fact stored in many places and drifting apart', 'Slow network connections', 'Running out of disk space', 'SQL injection'], 'One fact in one place: update anomalies disappear. Joins are the price.'), why: ['Splitting tables makes the database smaller, so the disk never fills.', 'Smaller tables mean simpler queries, which stops SQL injection.'] },
  { ...mc('6', 'When is a relational database the WRONG place for the data?', ['Large binary files such as videos stored inside table rows', 'A shop\'s orders and stock levels', 'A booking system that must never double-book', 'A balance per customer account'], 'Put big files in object storage and keep only the key and the metadata in the database.'), why: ['Booking systems need loose, eventual consistency, which SQL cannot give.', 'Balances change too often for a relational table to keep up with.'] },
  { ...order('7', 'Order what happens when the app runs one UPDATE inside a transaction.', ['The app sends BEGIN', 'The database locks the row it changes', 'The change is recorded in the write-ahead log', 'The app sends COMMIT', 'The log is flushed to disk, then COMMIT returns', 'Other transactions now see the new value'], 'Durability comes from flushing the log at commit; the table files can be written later.'), why: ['The table files are rewritten first, and the log is only written after COMMIT returns.', 'Other transactions see the new value as soon as the UPDATE runs, before COMMIT.'] },
  { ...mc('8', 'Scaling a database vertically means…', ['Moving it to a bigger machine (more CPU, RAM, faster disks)', 'Splitting the rows over many machines', 'Adding read-only copies', 'Caching query results'], 'Simple and effective up to a point, then the price climbs steeply and it is still one machine.'), why: ['Vertical scaling means splitting the rows across machines by a key.', 'Vertical scaling means adding read-only copies of the database.'] },
]);

const index = camp('sd-index', 'The Catalogue Wraith', 'Indexes', ['B-tree indexes', 'The write cost of an index', 'Composite indexes and the leftmost prefix', 'Selectivity', 'EXPLAIN and sequential scans', 'Covering indexes'], 'wizard', [
  'An index is a sorted structure (usually a B-tree) that finds rows without reading the whole table',
  'It speeds up WHERE, JOIN and ORDER BY on the indexed columns',
  'Every index slows inserts and updates (it must be kept up to date) and takes disk',
  'A composite index on (a, b) helps queries on a, or on a and b, but not on b alone (the leftmost prefix)',
  'Check with EXPLAIN: a sequential scan over a big table in a hot query is the classic smell',
], [
  { ...mc('1', 'What does a B-tree index on users.email buy you?', ['Finding a user by email in a few page reads instead of scanning every row', 'Emails are stored encrypted', 'Duplicate emails become impossible', 'The table takes less disk'], 'The cost of a lookup grows with log(n), not n. Forbidding duplicates needs a UNIQUE index.'), why: ['Any index on a column also forbids duplicate values in it.', 'An index compresses the table, so it takes less space.'] },
  { ...mc('2', 'The price of every extra index is…', ['Slower inserts and updates, and more disk', 'Slower SELECTs on the other columns', 'Losing transactions', 'A limit of 1,000 rows per table'], 'Each write must update every index on the table.'), why: ['Each index slows down reads on all the columns it does not cover.', 'Tables with many indexes can no longer use transactions.'] },
  { ...mc('3', 'There is an index on (country, city). Which query can NOT use it well?', ["WHERE city = 'Lyon'", "WHERE country = 'FR'", "WHERE country = 'FR' AND city = 'Lyon'", "WHERE country = 'FR' ORDER BY city"], 'The index is sorted by country first, so one city is scattered all over it (some databases can skip-scan, but it stays the weak case).'), why: ['Column order inside an index does not matter, so a city filter uses it as well as a country filter.', 'The planner can only use the index when the query sorts by both columns.'] },
  { ...spot('4', 'A product page takes 3.8 s. Timings: load balancer 2 ms, app code 15 ms, the lookup of a product by sku 3.7 s (EXPLAIN: sequential scan over 2 million rows). Tap the broken part.', ['Browser', 'Load balancer', 'App server', 'products table'], 'products table', 'A sequential scan for a hot lookup means a missing index on sku.'), why: ['The app server is the problem: 15 ms of code becomes 3.8 s under load.', 'The load balancer adds the delay while it waits for a free server.'] },
  multi('5', 'Which columns are good candidates for an index? Pick all that apply.', [
    ['orders.user_id, filtered on every "my orders" page view', true, 'Filtered constantly and selective: the textbook index.'],
    ['users.email, looked up at every login', true, 'A unique lookup on every login; make it a UNIQUE index.'],
    ['logs.message, long free text you never filter on', false, 'An index nobody uses only costs writes and disk.'],
    ['users.is_active, true for 99% of rows', false, 'Too few distinct values: a scan is about as fast. A partial index can help the rare case.'],
  ], 'Index what you filter, join and sort on often, when the values are selective.'),
  { ...mc('6', 'EXPLAIN shows an index scan, but the query is still slow: it returns 400,000 rows. The real fix is most likely…', ['Return fewer rows: paginate, or aggregate in the database', 'Add a second, identical index', 'Drop the index', 'Restart the database'], 'An index finds rows fast; it cannot make shipping 400,000 rows cheap.'), why: ['A second identical index splits the work in half.', 'Dropping the index forces a faster sequential scan for large results.'] },
  { ...mc('7', 'Why not simply index every column?', ['Every write must update every index, and unused indexes give nothing back', 'Databases allow only one index per table', 'Indexes are lost on restart', 'Indexes make every read slower'], 'Index for the queries you really run, then check which indexes are never used.'), why: ['Databases allow only one index per table, so you must choose carefully.', 'Indexes slow down every read, so fewer is always faster.'] },
  { ...mc('8', 'A covering index (it holds every column a query needs) lets the database…', ['Answer the query from the index alone, without visiting the table', 'Skip transactions', 'Keep the table in memory forever', 'Avoid locks completely'], 'Postgres calls it an index-only scan; INCLUDE columns help build one.'), why: ['A covering index lets the query skip the transaction log entirely.', 'A covering index pins the whole table in memory.'] },
]);

const tx = camp('sd-tx', 'The Half-Written Scribe', 'Transactions and isolation', ['Atomicity', 'ACID', 'Isolation levels', 'Lost updates and races', 'Locks and deadlocks', 'Short transactions'], 'imp', [
  'A transaction groups statements: all of them happen or none do (atomicity)',
  'ACID: atomic, consistent, isolated, durable',
  'Isolation levels trade safety for speed: read committed (Postgres\'s default), repeatable read, serializable',
  'Classic bugs: the lost update and the double sale. Fixes: an atomic UPDATE, SELECT … FOR UPDATE, a version column',
  'Keep transactions short: long ones hold locks and block everyone else',
], [
  { ...mc('1', 'A transfer of 100 from A to B runs two UPDATEs. Why wrap them in one transaction?', ['If the second fails, the first is rolled back, so money is never lost or created', 'Both UPDATEs run twice as fast', 'The amounts get encrypted', 'Other users can watch the half-done transfer'], 'All or nothing.'), why: ['Grouping statements lets the database run them in parallel, twice as fast.', 'A transaction encrypts the values it changes until commit.'] },
  { ...mc('2', 'Two requests both read stock = 1, both write 0, and both sell the last item. This is…', ['A lost update (a race condition)', 'A deadlock', 'A foreign key violation', 'Replication lag'], 'Read, decide, write, with someone else doing the same in between.'), why: ['It is a deadlock: each request waits for the other and both give up.', 'It is replication lag: one request read from a stale replica.'] },
  multi('3', 'Which of these prevent that double sale? Pick all that apply.', [
    ['UPDATE stock SET n = n - 1 WHERE id = 7 AND n > 0, then check the rows affected', true, 'One atomic statement: the database checks and writes together.'],
    ['SELECT … FOR UPDATE before changing the row', true, 'It locks the row, so the second request waits for the first.'],
    ['A version column checked on update (optimistic locking)', true, 'The second writer sees the version changed and retries.'],
    ['Reading the stock twice in the app before writing', false, 'Reading more often does not stop two writers interleaving.'],
  ], 'Make check-and-write atomic, lock the row, or detect the conflict.'),
  { ...mc('4', 'Postgres\'s default isolation level is…', ['Read committed', 'Serializable', 'Read uncommitted', 'None'], 'Each statement sees what was committed before it began. Serializable is the safest and the slowest.'), why: ['Postgres defaults to serializable, the strictest level, for safety.', 'Postgres defaults to read uncommitted for speed.'] },
  { ...mc('5', 'A transaction stays open while the user decides whether to click "confirm" for two minutes. Why is that bad?', ['It holds its locks the whole time and blocks other requests', 'Transactions expire after one second', 'It loses durability', 'It restarts the database'], 'Collect the input first, then run a short transaction.'), why: ['Databases end any transaction after one second, so the confirm is lost.', 'Long transactions skip the log, so they are not durable.'] },
  { ...mc('6', 'Under serializable isolation a transaction fails with a serialization error. Your code should…', ['Retry the whole transaction', 'Ignore the error', 'Switch to read uncommitted', 'Drop the table'], 'Serializable buys safety with occasional aborts; retries are part of the deal.'), why: ['The error is a warning only; the data was saved anyway.', 'The fix is a weaker level, read uncommitted, which never fails.'] },
  { ...mc('7', 'Durability, the D in ACID, means…', ['Once COMMIT returns, the change survives a crash', 'Data is kept forever, even after DELETE', 'Queries never time out', 'Two copies always exist on two servers'], 'It comes from the write-ahead log flushed to disk. Copies on other servers are replication, a different thing.'), why: ['Durable data can never be deleted, even by DELETE.', 'Durability means the database always keeps a copy on a second server.'] },
  { ...mc('8', 'Transaction 1 locks row A and wants B; transaction 2 locks B and wants A. The database will…', ['Detect the deadlock and abort one of them, which should retry', 'Wait forever', 'Merge the two transactions', 'Commit both with random values'], 'Locking rows in a consistent order avoids most deadlocks.'), why: ['Both wait forever until an operator kills them by hand.', 'The database merges the two into one transaction and commits it.'] },
]);

const replica = camp('sd-replica', 'The Mirror Warden', 'Replication and read replicas', ['Leader and followers', 'Read replicas', 'Replication lag', 'Read your own writes', 'Synchronous vs asynchronous', 'Failover and split brain'], 'golem', [
  'Replication keeps copies of the database on other machines',
  'The primary (leader) takes the writes; replicas (followers) copy them and serve reads',
  'Asynchronous replication is fast, but replicas lag: a read right after a write may be stale',
  'Read your own writes: send a user\'s reads to the primary just after they change something',
  'Failover promotes a replica when the primary dies; with async replication the last writes can be lost. Replication is not a backup',
], [
  { ...mc('1', 'Read replicas help most when…', ['The load is mostly reads', 'The load is mostly writes', 'The data no longer fits on one disk', 'You need full-text search'], 'Every replica still applies every write; replicas spread reads, not writes.'), why: ['Replicas share the writes between them, so write-heavy loads gain the most.', 'Each replica holds part of the data, so they fix a full disk.'] },
  { ...mc('2', 'A user changes their name, reloads, and sees the old name. Most likely…', ['The reload read from a replica that had not caught up yet (replication lag)', 'The UPDATE was rolled back', 'The browser cache is broken', 'A deadlock'], 'With async replicas a fresh write can take a moment to arrive.'), why: ['The UPDATE was rolled back because a replica rejected it.', 'A deadlock between the reload and the update returned the old row.'] },
  multi('3', 'Fixes for "I saved, but I still see the old value". Pick all that apply.', [
    ['Read from the primary for a few seconds after a user writes', true, 'Read-your-own-writes: the user sees their own change.'],
    ['Send a user\'s reads of their own profile to the primary', true, 'Cheap and targeted: only the data they edit.'],
    ['Add three more asynchronous replicas', false, 'More replicas do not make any one of them catch up faster.'],
    ['Show the value the server just returned from the save', true, 'The client already knows what it saved.'],
  ], 'Replication lag is normal with async replicas; design the reads around it.'),
  { ...mc('4', 'With asynchronous replication, the primary crashes and a replica is promoted. The risk?', ['The last writes that had not reached the replica are lost', 'Every row is lost', 'Nothing can go wrong', 'The new primary refuses writes forever'], 'Synchronous replication avoids it, at the price of slower writes.'), why: ['Promotion wipes the replica, so every row is lost.', 'Async replicas are always fully in sync, so nothing is lost.'] },
  { ...mc('5', 'Synchronous replication: the primary waits for a replica to confirm each commit. The price?', ['Slower writes, and writes stall if that replica is down', 'Stale reads on the primary', 'Backups become impossible', 'More disk on the client'], 'Many setups use one synchronous replica and the rest asynchronous.'), why: ['The primary itself starts returning stale reads.', 'Backups cannot run while synchronous replication is on.'] },
  { ...mc('6', 'Why is replication not a backup?', ['A bad DELETE or a corrupting bug is copied to every replica within seconds', 'Replicas are always a day behind', 'Replicas cannot be read', 'Replication only copies the schema'], 'Backups and point-in-time recovery let you go back to before the mistake.'), why: ['Replicas are always a full day behind, too old to restore from.', 'Replication copies only the table definitions, not the rows.'] },
  { ...spot('7', 'Writes are fine, but the analytics dashboard, which reads from a copy of the database, shows numbers from 20 minutes ago. Tap the broken part.', ['App', 'Primary DB', 'Replica', 'Dashboard'], 'Replica', 'The replica is lagging (often a long query or a weak machine holds it back). Monitor replication lag.'), why: ['The primary is broken: it stopped saving writes 20 minutes ago.', 'The dashboard is broken: it caches its numbers for 20 minutes.'] },
  { ...mc('8', 'Split brain during failover means…', ['Two servers both believe they are the primary and accept writes', 'The database splits tables in half', 'A replica reads too fast', 'Indexes are split across disks'], 'Fencing off the old primary and one source of truth for leadership prevent it.'), why: ['Split brain is when a table is split in two halves on two disks.', 'Split brain is a replica reading faster than the primary writes.'] },
]);

const shard = camp('sd-shard', 'The Splitkey Crab', 'Sharding and partitioning', ['Shard keys', 'Hot partitions', 'Scatter-gather queries', 'Resharding and consistent hashing', 'When to shard'], 'slime', [
  'Sharding splits rows across machines by a shard key; each shard holds part of the data and takes part of the writes',
  'It is how writes and storage grow past one machine. Reach for it late: it is expensive to build and to undo',
  'A good key spreads load evenly and keeps one request on one shard (for example user_id for a user\'s data)',
  'Hot partitions: one key gets most of the traffic (a celebrity), or a time key piles today\'s writes on one shard',
  'Joins and transactions across shards are hard; adding shards moves data (consistent hashing moves less)',
], [
  { ...mc('1', 'Sharding helps with something read replicas cannot. What?', ['Spreading writes and storage across machines', 'Speeding up reads only', 'Removing the need for indexes', 'Making joins easier'], 'Each shard owns part of the data, so each takes part of the writes.'), why: ['Sharding only speeds up reads, exactly like replicas.', 'Sharding makes joins easier because tables get smaller.'] },
  { ...mc('2', 'A chat app stores messages, almost always read per conversation. The best shard key?', ['conversation_id', 'created_at, the time of the message', 'The first letter of the sender\'s name', 'The length of the message'], 'A whole conversation sits on one shard and conversations spread evenly.'), why: ['created_at spreads messages evenly because time never stops.', 'The first letter of a name spreads users perfectly evenly.'] },
  { ...mc('3', 'Orders are sharded by the month they were created. What happens?', ['Every new write hits the newest shard (a hot partition)', 'Load stays perfectly even forever', 'Orders are lost at the end of each month', 'Joins across shards get faster'], 'Time-based keys concentrate current traffic. Combine with another key or hash it.'), why: ['Months have similar traffic, so the shards share the load evenly.', 'Old shards get the most writes because orders are updated later.'] },
  multi('4', 'Which problems come with sharding? Pick all that apply.', [
    ['Joins and transactions across shards become hard', true, 'Data you used to join now lives on different machines.'],
    ['Adding shards later means moving data (resharding)', true, 'Consistent hashing reduces how much has to move.'],
    ['A celebrity key can overload one shard', true, 'Hot keys need their own handling: splitting or caching.'],
    ['Reads can no longer be cached', false, 'Caching works the same in front of shards.'],
  ], 'Sharding buys write scale and pays in complexity; try indexes, caching and replicas first.'),
  { ...mc('5', 'With shard = hash(key) mod N, going from 4 shards to 5…', ['Moves most of the keys to a different shard', 'Moves no keys at all', 'Moves exactly one key', 'Deletes a fifth of the data'], 'Consistent hashing moves only about 1/N of the keys when a node is added.'), why: ['mod N keeps every key on its shard; only new keys go to shard 5.', 'Exactly one key moves, the one that hashes to the new shard.'] },
  { ...mc('6', 'A startup has 50 GB of data and 200 writes a second. When should it shard its Postgres?', ['Not yet: one well-indexed server handles that easily', 'Right away, before launch', 'When the table passes 1,000 rows', 'Whenever a query is slow'], 'Shard when one machine truly cannot keep up.'), why: ['Sharding is cheapest before launch, so it should be done right away.', 'A slow query is the signal to shard, since indexes stop helping.'] },
  { ...mc('7', 'A query must find every order over €1,000 across 16 shards. It has to…', ['Ask every shard and merge the results (scatter-gather)', 'Ask only the first shard', 'Give up: it is impossible', 'Read the replica of shard 1'], 'A query without the shard key fans out to every shard and slows down as shards are added.'), why: ['The first shard keeps an index of all shards, so one query is enough.', 'Queries across shards are impossible in any sharded database.'] },
  { ...order('8', 'Order how a request finds its row in a database sharded by user_id.', ['Read the user_id from the request', 'Hash the user_id', 'Map the hash to a shard', 'Send the query to that shard\'s primary', 'Return the row to the app'], 'The key decides the shard before any database is touched.'), why: ['Send the query to every shard first, then hash the user_id to pick the answer.', 'Map the request to a shard at random, then hash the user_id inside it.'] },
]);

const kv = camp('sd-kv', 'The Keykeeper Imp', 'Key-value stores', ['Get and put by key', 'Access patterns and key design', 'TTL and expiry', 'In-memory stores', 'Atomic counters', 'When not to use one'], 'imp', [
  'A key-value store gets and puts a value by its key, very fast: in memory (Redis) or spread over many nodes (DynamoDB)',
  'Great for sessions, carts, feature flags, rate-limit counters, caches and lookups by id',
  'Usually no joins and no queries by value: you design the keys around your access patterns',
  'Values can expire on their own (a TTL)',
  'Redis keeps data in RAM: fast, but limited by memory, and persistence is a setting you must choose',
], [
  multi('1', 'Good uses for a key-value store? Pick all that apply.', [
    ['User sessions by session id', true, 'Lookup by one key, often with an expiry: a perfect fit.'],
    ['Rate-limit counters per API key', true, 'Fast atomic increments with a TTL.'],
    ['A sales report per region per month, filtered any way', false, 'Ad-hoc queries over values need SQL or an analytics store.'],
    ['Shopping carts by user id', true, 'One key, one value, read and written often.'],
  ], 'Key-value stores win when you always know the key.'),
  { ...mc('2', 'What does a plain key-value store NOT do well?', ['Find every user whose city is "Oslo" without a key built for it', 'Fetch a value by its key quickly', 'Expire a key after a TTL', 'Store a small JSON value'], 'Queries by value need an index or a different store.'), why: ['Key-value stores are slow at fetching by key; they are built for value queries.', 'Expiring keys is something only relational databases do.'] },
  { ...mc('3', 'In a DynamoDB-style store you design the keys around…', ['The exact queries the app will run (its access patterns)', 'The order the columns were added', 'Making every key the same', 'Alphabetical table names'], 'Single-key lookups are cheap; anything else needs an index or a key design decided up front.'), why: ['Keys follow the column order, so new columns change the keys.', 'Using one shared key for everything keeps the data together and fast.'] },
  { ...mc('4', 'Why are Redis reads so fast?', ['The data is held in memory and the operations are simple', 'It compresses every value to one byte', 'It needs no network', 'It has no keys'], 'The trade-off: RAM is expensive and limited.'), why: ['Redis compresses each value to one byte, so it reads almost nothing.', 'Redis runs inside your app process, so there is no network trip.'] },
  { ...mc('5', 'A key set with a TTL of 3600…', ['Is removed automatically about an hour after it was set', 'Can be read only 3,600 times', 'Is copied to 3,600 nodes', 'Is locked for an hour'], 'Perfect for sessions, codes and caches.'), why: ['The TTL is a read limit: after 3,600 reads the key is gone.', 'The TTL is how many nodes hold a copy of the key.'] },
  { ...mc('6', 'The team wants invoices with line items, totals and an audit trail stored only in Redis. The concern?', ['They need relations, constraints and durable transactions: a relational database fits better', 'Redis cannot store numbers', 'Invoices are too small for Redis', 'None: Redis is the best choice'], 'Fast is not the same as fit for money.'), why: ['Redis can only store text, so the totals cannot be saved.', 'Invoices are smaller than the minimum value size Redis accepts.'] },
  { ...mc('7', 'Why is INCR on a Redis key good for counters?', ['It is atomic: two clients incrementing at once never lose a count', 'It is slower than reading and writing', 'It encrypts the counter', 'It works only once per key'], 'Read-then-write from the app would race; INCR does both in one step.'), why: ['INCR is slower but safer because it rereads the key twice.', 'INCR encrypts the value so other clients cannot change it.'] },
  { ...spot('8', 'After the session server restarts, every user is logged out. Sessions lived in Redis with persistence switched off. Tap the broken part.', ['Browser', 'App server', 'Session store', 'Users DB'], 'Session store', 'A memory-only store loses everything on restart. Turn on persistence or replication, or accept re-login on purpose.'), why: ['The users database is broken: it forgot the passwords on restart.', 'The app server is broken: it should keep sessions in its own memory.'] },
]);

const doc = camp('sd-doc', 'The Bound Tome', 'Document and wide-column stores', ['Document stores', 'Embedding vs referencing', 'Schema-less really means', 'Wide-column stores', 'One table per query', 'Hot partitions'], 'wizard', [
  'Document stores (MongoDB) keep JSON-like documents: one document holds an object with its nested parts',
  'Good when data is read as a whole (a product with its variants) and its shape varies',
  'Joins are weak: embed what you read together, reference what changes on its own',
  'Wide-column stores (Cassandra, Bigtable) take huge write volumes spread over many nodes: events, feeds, time series',
  'In a wide-column store you model one table per query; the partition key decides where the data lives',
], [
  { ...mc('1', 'A catalogue where each category has different attributes (shoes have sizes, TVs have resolutions). A natural fit?', ['A document store', 'A key-value store with one key per attribute', 'A search engine as the only store', 'A spreadsheet'], 'Each product is one document with its own fields. Postgres JSONB is a fine alternative.'), why: ['A key-value store per attribute keeps every attribute queryable together.', 'A search engine is the safest primary store for products.'] },
  { ...mc('2', 'Embedding comments inside the post document works well when…', ['Comments are few and always read together with the post', 'There are millions of comments per post', 'Many users edit the comments all day', 'You query comments across all posts by date'], 'Embed what is small and read together; reference what grows without bound.'), why: ['Embedding is best for millions of comments, since one read gets them all.', 'Embedding is best when you search comments across every post.'] },
  { ...mc('3', 'Wide-column stores such as Cassandra shine at…', ['Very high write volumes spread across many nodes, like sensor readings', 'Complex joins across many tables', 'Small apps on one server', 'ACID transactions across the whole database'], 'Built to spread writes; queries must follow the partition key.'), why: ['Wide-column stores are built for complex joins across tables.', 'They are tuned for small apps on a single server.'] },
  { ...mc('4', 'In Cassandra, why do you often store the same data in two tables?', ['Each table is shaped for one query, so you write the data once per query you need', 'To save disk space', 'Because joins are fast', 'Because Cassandra has no keys'], 'Denormalize by query: writes are cheap, and every read must hit one partition.'), why: ['Two copies use less disk because each is compressed separately.', 'Joins are fast in Cassandra, so two tables join quickly.'] },
  multi('5', 'Signs a document store is a poor fit. Pick all that apply.', [
    ['Most screens join data from many collections', true, 'Joins done in the app get slow and messy; that is SQL\'s strength.'],
    ['You need transactions across many documents all the time', true, 'Possible in MongoDB today, but it is the expensive path.'],
    ['Each item is read and written as a whole', false, 'That is exactly where documents shine.'],
    ['Items in one collection have different fields', false, 'A flexible shape is a reason to choose documents.'],
  ], 'Documents fit self-contained items; relations everywhere point back to SQL.'),
  { ...mc('6', 'An activity feed: billions of events, always read as "the latest 50 for this user". A strong choice?', ['A wide-column store partitioned by user id and sorted by time', 'One SQL table with no index', 'A search engine only', 'One spreadsheet per user'], 'The query decides the table: partition by user, cluster by time.'), why: ['One SQL table with no index scans billions of rows fastest.', 'A search engine alone is the best primary store for billions of events.'] },
  { ...mc('7', '"Schema-less" in a document store really means…', ['The database does not enforce the shape, so your code (or validation rules) must', 'No schema exists anywhere', 'Data can never be validated', 'Fields cannot be nested'], 'The schema moves into the application.'), why: ['Schema-less means the data has no structure at all.', 'Schema-less stores cannot validate data in any way.'] },
  { ...mc('8', 'One partition in a wide-column store holds every event of a celebrity with 200 million followers. The problem?', ['One huge, hot partition sits on a few nodes', 'The data gets deleted', 'Joins break', 'Indexes disappear'], 'Split the partition key, for example user_id plus month.'), why: ['Big partitions are deleted automatically when they pass a size limit.', 'Big partitions break joins, which Cassandra relies on.'] },
]);

const search = camp('sd-search', 'The Seeker Wisp', 'Search engines', ['Inverted index', 'Relevance, typos and facets', 'A secondary copy kept in sync', 'Near real-time', 'When not to use one'], 'wizard', [
  'A search engine (Elasticsearch, OpenSearch) builds an inverted index: each word points to the documents that contain it',
  'It ranks by relevance and handles typos, word forms, synonyms and facets',
  'It is usually a secondary copy of the main database, kept in sync by a queue or change data capture',
  'Near real-time: a new document shows up after a short refresh (about a second)',
  'Not a primary store for money or anything that needs transactions',
], [
  { ...mc('1', 'An inverted index maps…', ['Each word to the list of documents that contain it', 'Each document to its size', 'Each user to their password', 'Each table to its primary key'], 'Like the index at the back of a book.'), why: ['It maps each document to its size so big ones rank first.', 'It maps each table to its primary key for fast joins.'] },
  { ...mc('2', 'Users type "headphnes" and expect the best matches first. Use…', ['A search engine with fuzzy matching and relevance ranking', "SQL LIKE '%headphnes%'", 'A key-value store', 'A message queue'], 'LIKE finds exact substrings only and cannot rank.'), why: ['LIKE with wildcards forgives typos and ranks by relevance.', 'A key-value store matches similar keys automatically.'] },
  { ...mc('3', 'Why is a search engine usually not the main database?', ['It lacks transactions and strong guarantees; it is a copy built for searching', 'It cannot store text', 'It is too slow at searching', 'It has no API'], 'Keep the truth in the primary database and search a copy.'), why: ['Search engines cannot store text, only numbers.', 'Search engines are too slow at searching to be primary.'] },
  { ...order('4', 'Order how a new product becomes searchable.', ['The app commits the product to the main database', 'A change event is published (a queue or change data capture)', 'A worker turns the row into a search document', 'The worker sends it to the search engine', 'After the next refresh, the product shows up in results'], 'Two copies, one source of truth, a pipeline in between.'), why: ['The search engine gets the product first, and the database copies it from there.', 'The product shows up in results first, then the worker indexes it.'] },
  { ...mc('5', 'A product shows up in search about a second after it was saved. This is…', ['Normal: search engines are near real-time and refresh the index periodically', 'A bug in the database', 'Data loss', 'A deadlock'], 'The refresh interval is a setting; refreshing more often costs indexing speed.'), why: ['It is data loss: the product was saved twice and one copy vanished.', 'It is a deadlock between the database and the search engine.'] },
  multi('6', 'Good fits for a search engine. Pick all that apply.', [
    ['Product search with filters (brand, price) and counts per facet', true, 'Facets and relevance are what it is built for.'],
    ['Searching application logs by words and time', true, 'Log search stacks are built on this.'],
    ['The bank balance of each customer', false, 'Money needs transactions in the primary database.'],
    ['Looking up a session by its id', false, 'A key-value store does this faster and simpler.'],
  ], 'Search engines are for finding; primary stores are for keeping.'),
  { ...mc('7', 'Search still shows a product that was deleted an hour ago. Most likely…', ['The sync from the database to the search index missed or delayed the delete', 'The database restored it', 'The browser invented it', 'The CDN created it'], 'Two copies drift. Monitor the sync and re-index now and then.'), why: ['The database restores deleted rows after an hour by default.', 'The browser keeps a copy of every product and shows it in search.'] },
  { ...mc('8', 'Postgres full-text search or a dedicated search engine? A fair rule:', ['Start with Postgres full-text for simple needs; move to a search engine for heavy relevance tuning, typos and scale', 'Never use Postgres for text', 'Always run both from day one', 'Search engines are only for images'], 'Every new system you run is a cost.'), why: ['Postgres cannot search text at all, so a search engine is always needed.', 'Running both from day one is the only safe way to start.'] },
]);

const cache = camp('sd-cache', 'The Hoarding Wisp', 'Caching', ['Cache-aside', 'TTL and invalidation', 'Cache stampede', 'Eviction (LRU)', 'Hit rate', 'What to cache and what not'], 'slime', [
  'A cache keeps copies of hot data in fast memory (Redis, Memcached) to skip slow work',
  'Cache-aside: read the cache; on a miss, read the database and fill the cache with a TTL',
  'The hard parts: stale data and invalidation, the cache stampede, memory limits and eviction (LRU)',
  'Cache what is read often and changes rarely; watch the hit rate',
  'There are layers: browser, CDN, app cache, the database\'s own buffer',
], [
  { ...order('1', 'Order a cache-aside read.', ['The app asks the cache for the key', 'Cache miss: nothing is there', 'The app reads the database', 'The app stores the result in the cache with a TTL', 'The app returns it; the next read hits the cache'], 'The app owns the logic; the cache is just fast memory.'), why: ['The app reads the database first, then asks the cache whether it agrees.', 'The cache fetches from the database by itself, before the app asks.'] },
  { ...mc('2', 'A cache stampede (thundering herd) is…', ['A hot key expires and thousands of requests hit the database at once to rebuild it', 'The cache filling up with old keys', 'Two caches holding different values', 'A user clicking too fast'], 'One expiry, a thousand identical misses.'), why: ['A stampede is the cache running out of memory with old keys.', 'A stampede is two cache nodes disagreeing about a value.'] },
  multi('3', 'Ways to soften a cache stampede. Pick all that apply.', [
    ['Let one request rebuild the key while the others wait or get the old value (coalescing, a lock)', true, 'Only one trip to the database per key.'],
    ['Add random jitter to TTLs', true, 'Keys stop expiring in the same second.'],
    ['Refresh hot keys shortly before they expire', true, 'The key is never missing at peak.'],
    ['Lower every TTL to one second', false, 'More expiries mean more stampedes, not fewer.'],
  ], 'Spread the expiries, and never let a thousand requests rebuild the same key.'),
  { ...mc('4', 'What is the hardest part of caching in practice?', ['Keeping the cached copy fresh enough (invalidation)', 'Installing Redis', 'Choosing a key name', 'Reading from memory'], 'Short TTLs, delete-on-write, or a staleness you accept on purpose.'), why: ['Installing and configuring Redis is the hard part; the rest is automatic.', 'Choosing key names is the hardest part, since keys cannot be renamed.'] },
  { ...mc('5', 'The cache is full. With an LRU eviction policy it removes…', ['The keys used least recently', 'The newest keys', 'Random keys only', 'Nothing: it crashes'], 'Least Recently Used: what nobody asked for lately goes first.'), why: ['LRU removes the newest keys to keep the old ones stable.', 'A full cache always crashes, whatever the policy.'] },
  { ...mc('6', 'Caching a bank balance for 10 minutes is a bad idea because…', ['Users could act on a stale balance; data that must be exact should not be cached loosely', 'Numbers cannot be cached', 'Caches are slower than databases', 'Balances are too small to cache'], 'Cache what can be a little old.'), why: ['Caches can only hold text, so numbers like balances break.', 'Caches are slower than databases for small values like balances.'] },
  multi('7', 'Which are good things to cache? Pick all that apply.', [
    ['The home page product list, the same for every visitor', true, 'Read constantly, changes rarely: a big win.'],
    ['A user\'s profile, read on every page', true, 'Hot per user; invalidate it when they edit.'],
    ['The result of a payment, read once right after it happens', false, 'Read once and must be exact: caching gains nothing and risks staleness.'],
    ['Exchange rates updated every minute, shown everywhere', true, 'A TTL under a minute keeps it fresh enough.'],
  ], 'High reads, low change, some staleness allowed.'),
  { ...mc('8', 'The cache hit rate is 15%. That means…', ['Most requests miss and still go to the database: the cache is not earning its keep', 'The cache is 15% full', '15% of the data is stale', 'The cache is 15% faster'], 'Check what you cache, the TTLs and the key design.'), why: ['Hit rate is how full the cache is, so 15% means plenty of room.', 'Hit rate is the share of stale keys, so 15% is fine.'] },
]);

// ---------- small bosses: decision duels ----------

const fm = (id: string, name: string, text: string, fixes: [string, string][]): FailureMode => ({ id, name, text, fixes: fixes.map(([t, why]) => ({ text: t, why })) });

const crush: DuelSpec = {
  pet: 'pet-memo',
  rounds: [
    { id: 'r1', scenario: 'Every morning at 9:00, 5,000 visitors a minute open the same home page list of 200 products. The page takes 4 seconds. The product data changes twice a day.',
      lesson: 'Repeated identical reads: cache them. Every cache needs a plan for the moment it expires.',
      cards: [
        { text: 'Cache the product list in Redis with a TTL of a few minutes', fit: 'best', why: 'The same read, thousands of times, rarely changing: exactly what a cache absorbs.',
          strike: fm('stampede', 'Cache stampede', 'At 9:00:00 the cached list expires. Two thousand requests miss at once and storm the database.', [
            ['Let one request rebuild the key while the others wait or get the old value', 'Coalescing: one trip to the database, not two thousand.'],
            ['Lower the TTL to one second', 'More expiries mean more storms.'],
            ['Add more app servers', 'More servers send even more simultaneous misses to the database.']]) },
        { text: 'Add a read replica and send the list query there', fit: 'fine', why: 'It spreads the load, but every visit still runs the same query.',
          strike: fm('lag', 'Replication lag', 'A price changed at 8:59. Customers see the old price from the replica for 30 seconds.', [
            ['Read prices for checkout from the primary; let the list lag a little', 'Exact where it matters, cheap everywhere else.'],
            ['Add two more replicas', 'More replicas do not catch up any faster.'],
            ['Switch replication off', 'Then the replica is useless.']]) },
        { text: 'Add an index on the columns the list query filters on', fit: 'fine', why: 'Worth checking first, it may turn seconds into milliseconds, but the query still runs 5,000 times a minute.',
          strike: fm('writecost', 'The write cost', 'The nightly import of 50,000 price updates now takes twice as long: every index is updated on every write.', [
            ['Keep only indexes that real queries use, and batch the import', 'Each index costs writes; pay only where it earns.'],
            ['Add more indexes to speed the writes up', 'Indexes slow writes; they never speed them up.'],
            ['Turn off transactions for the import', 'Unsafe, and not the cause.']]) },
        { text: 'Move the database to a machine four times bigger', fit: 'poor', why: 'Pays a lot to repeat the same work 5,000 times a minute.',
          strike: fm('bill', 'The bill', 'The bigger machine costs four times as much, and next month traffic doubles again.', [
            ['Stop repeating identical work: cache the list', 'Remove the repeated work instead of buying room for it.'],
            ['Buy an even bigger machine', 'Vertical scaling has a ceiling and a steep price curve.'],
            ['Ask users to visit later', 'Not a fix.']]) },
      ] },
    { id: 'r2', scenario: 'The cache works. Then marketing changes a price, and for 10 minutes the home page shows the old one.',
      lesson: 'Invalidate on write, and keep a TTL as the safety net.',
      cards: [
        { text: 'Delete the cached list whenever a product changes', fit: 'best', why: 'Writes clear the stale copy; the next read rebuilds it.',
          strike: fm('race', 'The invalidation race', 'A slow reader fetched the old list just before the edit, then writes it into the cache just after the delete. The stale list is back.', [
            ['Keep a short TTL as a safety net, and version the key (products:v42)', 'A stale copy that slips in expires soon, or is never read again.'],
            ['Drop TTLs entirely once you invalidate', 'Without a TTL a stale copy can live forever.'],
            ['Delete the key twice in a row, immediately', 'Both deletes land before the slow write.']]) },
        { text: 'Lower the TTL to 30 seconds', fit: 'fine', why: 'Simple, and staleness is capped at 30 s, but the database is hit far more often.',
          strike: fm('misses', 'More misses', 'With a 30 s TTL the hit rate drops, and the morning peak reaches the database again.', [
            ['Invalidate on write and keep a longer TTL', 'Fresh after edits, and few misses.'],
            ['Lower the TTL to one second', 'An even worse hit rate.'],
            ['Remove the cache', 'Back to 4-second pages.']]) },
        { text: 'Turn the cache off for the home page', fit: 'poor', why: 'Fixes staleness by bringing back the 4-second page.',
          strike: fm('slow', 'The old slowness', 'The morning crowd is back on the database. Pages take 4 seconds again.', [
            ['Bring the cache back, with invalidation on write', 'Fast and fresh.'],
            ['Restart the database every morning', 'Not a fix.'],
            ['Add a loading spinner', 'It hides the problem; it does not fix it.']]) },
        { text: 'Cache in each app server\'s own memory instead of Redis', fit: 'poor', why: 'Every server holds its own copy, so an edit must reach every server; staleness gets worse.',
          strike: fm('drift', 'Copies disagree', 'Server A shows the new price, server B the old one. Users refresh and watch the price flip.', [
            ['Use one shared cache, or broadcast invalidations to every server', 'One copy to clear, or a message to every copy.'],
            ['Pin each user to one server', 'They still see a stale price, just consistently.'],
            ['Restart the servers after every edit', 'Clumsy, and it causes downtime.']]) },
      ] },
    { id: 'r3', scenario: 'Black Friday. The cache holds, but one console at half price gets 40,000 views a minute. The single Redis node holding that key sits at 100% CPU.',
      lesson: 'A hot key needs copies: a local cache, a CDN or replicas. Sharding never splits one key.',
      cards: [
        { text: 'Also cache that item in each app server\'s memory for a few seconds', fit: 'best', why: 'A tiny local layer in front of Redis absorbs the hot key; a few seconds of staleness is fine here.',
          strike: fm('instock', 'Stale for a moment', 'The console sells out, but some servers still show "in stock" for 5 more seconds.', [
            ['Check stock for real at checkout, against the database', 'The display may lag; the purchase must not.'],
            ['Raise the local TTL to an hour', 'Far worse staleness.'],
            ['Remove every cache, checkout included', 'An overreaction that brings the outage back.']]) },
        { text: 'Serve the product page through a CDN for a few seconds', fit: 'best', why: 'Edge caches near users take the hit before it reaches you.',
          strike: fm('edge', 'Stale at the edge', 'The sale ends, but the CDN keeps showing the half price until its TTL runs out.', [
            ['Short TTLs on the page, and a purge when the price changes', 'Fresh enough, with an emergency brake.'],
            ['Turn the CDN off', 'Back to the overload.'],
            ['Raise the CDN TTL to a day', 'Even staler.']]) },
        { text: 'Add more Redis nodes (shard the cache)', fit: 'poor', why: 'One key lives on one node. More nodes never split a single hot key.',
          strike: fm('hotkey', 'The hot key stays hot', 'Nine new nodes sit idle while the one holding the console key melts.', [
            ['Copy the hot key: Redis read replicas or local copies', 'Spread the reads of that one key over several copies.'],
            ['Add ten more nodes', 'Still one node per key.'],
            ['Rename the key', 'Still one key on one node.']]) },
        { text: 'Make the database bigger', fit: 'poor', why: 'The database is not where it hurts: Redis is.',
          strike: fm('layer', 'The wrong layer', 'The database idles at 20%. Redis still melts.', [
            ['Fix the hot key where it hurts: local copies or replicas of the cache', 'Treat the layer that is actually overloaded.'],
            ['An even bigger database', 'Still the wrong layer.'],
            ['Add an index', 'Still the wrong layer.']]) },
      ] },
  ],
};

const archivist: DuelSpec = {
  pet: 'pet-quill',
  rounds: [
    { id: 'r1', scenario: 'Orders: a shop stores orders with line items, payments and refunds. Totals must always add up, and finance runs reports joining orders, customers and products.',
      lesson: 'Money and relations: a relational database.',
      cards: [
        { text: 'A relational database (Postgres)', fit: 'best', why: 'Relations, constraints and transactions: the textbook case.',
          strike: fm('ceiling', 'The write ceiling', 'Two years later, 3,000 orders a second saturate the single primary.', [
            ['First indexes, batching and a replica for reports; shard by customer only if it is still needed', 'Use up the cheap options before the expensive one.'],
            ['Move orders to a key-value store', 'Loses the joins and transactions finance needs.'],
            ['Delete old orders', 'Finance and the law need them.']]) },
        { text: 'A document store (one document per order)', fit: 'fine', why: 'An order with its items fits a document, but finance\'s joins across customers and products get painful.',
          strike: fm('appjoins', 'Joins in the app', 'The monthly report loads millions of documents into the app to join them, and takes three hours.', [
            ['Feed a reporting database (or a SQL copy) built for joins', 'Reports want a store made for them.'],
            ['Embed the full customer inside every order', 'Duplicates data that changes on its own.'],
            ['Run the report less often', 'It hides the problem.']]) },
        { text: 'A key-value store (order id → order)', fit: 'poor', why: 'Fast by key, but no joins and no constraints: totals can drift.',
          strike: fm('drift', 'Totals drift', 'A refund updates the payment but not the order total. Nothing stops it.', [
            ['Keep money in a store with transactions and constraints', 'The database should refuse inconsistent money.'],
            ['Recalculate totals every night', 'Wrong for up to a day.'],
            ['Add a comment in the code', 'Comments do not enforce anything.']]) },
        { text: 'A wide-column store (Cassandra)', fit: 'poor', why: 'Built for huge write volumes, not for transactions and ad-hoc joins.',
          strike: fm('notx', 'No transactions', 'An order is saved but its payment row fails; the two tables disagree.', [
            ['Use a database with multi-row transactions for orders', 'All or nothing, guaranteed.'],
            ['Retry until it works', 'Retries can write twice.'],
            ['Write both rows twice', 'Duplicates, not consistency.']]) },
      ] },
    { id: 'r2', scenario: 'Activity feed: 2 billion events a day (likes, follows, posts). Each user reads "the latest 50 for me". Losing a like now and then is acceptable.',
      lesson: 'Huge append-only volume, read by one key in time order: a wide-column store.',
      cards: [
        { text: 'A wide-column store, partitioned by user and sorted by time', fit: 'best', why: 'Massive writes spread across nodes; each read hits one partition.',
          strike: fm('hot', 'The hot partition', 'A celebrity with 80 million followers: their partition takes a flood of writes on a few nodes.', [
            ['Split the partition key: user id plus a time bucket', 'One huge partition becomes many.'],
            ['Add a secondary index on user id', 'The same hot partition, plus index work.'],
            ['Move the celebrity to a SQL table', 'Not a fix.']]) },
        { text: 'A relational database with the events table partitioned by day', fit: 'fine', why: 'Works at first, but about 23,000 writes a second on one primary is near its limit.',
          strike: fm('ceiling', 'The write ceiling', 'At peak the primary\'s disk and log cannot keep up; inserts queue for seconds.', [
            ['Move the feed to a store built to spread writes; keep SQL for the core data', 'The right store for each kind of data.'],
            ['Add read replicas', 'Replicas add no write capacity.'],
            ['Add more indexes', 'They make writes slower.']]) },
        { text: 'A document per user holding an array of their events', fit: 'fine', why: 'Easy to read, but one record that grows forever is a trap.',
          strike: fm('unbounded', 'The endless document', 'An active user\'s document grows past the 16 MB document limit and writes start failing.', [
            ['One record per event, partitioned by user', 'Never let a single record grow without bound.'],
            ['Compress the array', 'It still grows forever.'],
            ['Delete old events every day', 'The feed loses its history.']]) },
        { text: 'A search engine as the only store', fit: 'poor', why: 'A search engine is a secondary copy, not a high-volume primary store.',
          strike: fm('lagloss', 'Index lag', 'Under heavy indexing, refreshes slow down and events appear minutes late; a node loss drops some for good.', [
            ['Write events to a primary store built for volume; index only what needs searching', 'Keep and find are two jobs.'],
            ['Refresh every millisecond', 'Indexing gets even slower.'],
            ['Add more fields to each event', 'More work per event.']]) },
      ] },
    { id: 'r3', scenario: 'Sessions: 300,000 signed-in users. Every request reads the session by its id. A session expires after 30 idle minutes.',
      lesson: 'A lookup by key with an expiry: a key-value store. Keep app servers stateless.',
      cards: [
        { text: 'A key-value store (Redis) with a TTL', fit: 'best', why: 'Lookup by one key, with expiry built in.',
          strike: fm('restart', 'The restart', 'Redis restarts. With persistence off, every user is signed out.', [
            ['Turn on persistence or replication, or accept re-login as a known cost', 'Decide on purpose what a restart costs.'],
            ['Keep sessions in a file on one app server', 'Breaks as soon as there are two servers.'],
            ['Never restart Redis', 'Hope is not a plan.']]) },
        { text: 'A sessions table in the relational database', fit: 'fine', why: 'Works, but every request reads and writes it, and expiry needs a cleanup job.',
          strike: fm('churn', 'Write churn', 'Updating last_seen on every request floods the database with writes and bloats the table.', [
            ['Move sessions to a key-value store with a TTL, or use signed tokens', 'The right tool for short-lived lookups.'],
            ['Add an index on last_seen', 'More write work.'],
            ['Never expire sessions', 'A security problem.']]) },
        { text: 'Keep sessions in each app server\'s memory', fit: 'poor', why: 'Fastest, until there is a second server or a deploy.',
          strike: fm('lost', 'Lost sessions', 'The load balancer sends the next request to server B. The user is signed out.', [
            ['A shared session store, or stateless signed tokens', 'Stateless servers can be added and removed freely.'],
            ['Sticky sessions forever', 'Breaks on every deploy and server failure.'],
            ['Run only one app server', 'No scaling and a single point of failure.']]) },
        { text: 'A wide-column cluster', fit: 'poor', why: 'Heavy machinery for 300,000 small records.',
          strike: fm('overkill', 'Over-engineering', 'Six nodes to run, upgrade and watch, for data that fits in 1 GB of memory.', [
            ['Pick the simplest store that fits: a managed key-value store', 'Running a system is a real cost.'],
            ['Add more nodes', 'Even more to run.'],
            ['Use it for everything else too', 'Doubling down on the mistake.']]) },
      ] },
  ],
};

const flood: DuelSpec = {
  pet: 'pet-brick',
  rounds: [
    { id: 'r1', scenario: 'A fitness app: 1 million phones send step counts every 10 seconds, about 100,000 writes a second. The Postgres primary is at 100% and requests time out.',
      lesson: 'Too many writes: write less, batch through a queue, and shard last.',
      cards: [
        { text: 'Put the writes on a queue; workers insert them in batches', fit: 'best', why: 'It absorbs bursts and turns 100,000 tiny inserts into far fewer big ones.',
          strike: fm('dupes', 'Duplicates', 'A worker crashes after inserting a batch but before acknowledging it. The batch is delivered again: steps are counted twice.', [
            ['Make inserts idempotent: a unique event id and insert-or-ignore', 'At-least-once delivery means duplicates will happen; make them harmless.'],
            ['Turn retries off', 'Then crashed batches are simply lost.'],
            ['Process each batch twice to be sure', 'That doubles the duplicates.']]) },
        { text: 'Add up the steps on the phone and send one total a minute', fit: 'best', why: 'The cheapest write is the one you never make: six times fewer writes.',
          strike: fm('lostsend', 'Lost totals', 'A phone dies before it sends its minute total; those steps are gone.', [
            ['Keep the total on the phone until the server acknowledges it', 'Retry until acknowledged, with an idempotent write.'],
            ['Send every second instead', 'Back to the flood.'],
            ['Ignore it', 'Users notice missing steps.']]) },
        { text: 'Shard Postgres across 8 machines', fit: 'fine', why: 'It spreads the writes, but it is the costliest option, and many tiny inserts stay wasteful.',
          strike: fm('scatter', 'Cross-shard queries', 'The weekly leaderboard needs every user: it now queries 8 shards and merges the results.', [
            ['Precompute the leaderboard into its own table or cache', 'Answer global questions from a summary, not by scanning shards.'],
            ['Go to 64 shards to make it faster', 'More shards, more fan-out.'],
            ['Remove the leaderboard', 'Users love it.']]) },
        { text: 'Buy the biggest database server on the market', fit: 'poor', why: 'Buys time, not a solution.',
          strike: fm('ceiling', 'The ceiling', 'Six months later traffic doubles. There is no bigger machine.', [
            ['Reduce and batch the writes (aggregate, queue)', 'Change the shape of the load.'],
            ['Buy a second one', 'Without sharding, a second server adds nothing for writes.'],
            ['Raise the request timeout', 'Hides failures, fixes nothing.']]) },
      ] },
    { id: 'r2', scenario: 'The queue works. One night the database goes down for 20 minutes of maintenance, and events pile up in the queue.',
      lesson: 'Queues ride out outages; drain them with backoff. Dead letters are for poison messages, not outages.',
      cards: [
        { text: 'Let the queue hold them; workers resume and drain the backlog at a limited pace', fit: 'best', why: 'Buffering through an outage is exactly what a queue is for.',
          strike: fm('drain', 'The backlog storm', 'When the database returns, every worker slams it at full speed and it falls over again.', [
            ['Limit worker concurrency and back off when the database slows', 'Drain at a pace the database can take.'],
            ['Start twice as many workers', 'Twice the storm.'],
            ['Purge the queue', 'Twenty minutes of data, gone.']]) },
        { text: 'Send failed events to a dead-letter queue', fit: 'fine', why: 'Right tool, wrong job: every message fails only because the database is down.',
          strike: fm('dlqmisuse', 'Misused dead letters', 'The dead-letter queue now holds a million healthy events nobody reprocesses.', [
            ['Pause the consumers during an outage; use dead letters only for messages that fail on their own', 'Outage and poison need different handling.'],
            ['Delete the dead-letter queue', 'The events are lost.'],
            ['Make the dead-letter queue bigger', 'Same problem, more of it.']]) },
        { text: 'Workers retry every failed insert immediately, forever', fit: 'poor', why: 'Hammering a database that is down helps nobody.',
          strike: fm('retrystorm', 'The retry storm', 'Thousands of workers retry in a tight loop; the database cannot even finish starting up.', [
            ['Exponential backoff with jitter, and a cap on attempts', 'Space the retries out and spread them.'],
            ['Retry even faster', 'Worse.'],
            ['Retry from the phones as well', 'Even worse.']]) },
        { text: 'Drop the events while the database is down', fit: 'poor', why: 'Throws away users\' data on purpose.',
          strike: fm('loss', 'Lost data', 'Twenty minutes of everyone\'s steps are gone. Support tickets flood in.', [
            ['Keep events in a durable queue until they are written and acknowledged', 'Nothing leaves the queue unwritten.'],
            ['Apologise on social media', 'Not a fix.'],
            ['Estimate the missing steps', 'Invented data.']]) },
      ] },
    { id: 'r3', scenario: 'One message is malformed: a step count of "NaN". The worker crashes on it, the message goes back to the queue, and the worker crashes again. Nothing else gets processed.',
      lesson: 'Poison messages: limit the attempts, dead-letter them, alert. Validate at the door.',
      cards: [
        { text: 'After a few failed attempts, move the message to a dead-letter queue and alert', fit: 'best', why: 'Poison messages are exactly what dead-letter queues are for.',
          strike: fm('forgotten', 'Forgotten dead letters', 'The dead-letter queue grows quietly for months. Nobody looks at it.', [
            ['Alert on its size, and have a way to inspect and replay messages', 'A dead-letter queue is a to-do list, not a bin.'],
            ['Empty it automatically every day', 'Silent data loss.'],
            ['Switch dead letters off', 'Back to the poison loop.']]) },
        { text: 'Validate messages at the API before they enter the queue', fit: 'best', why: 'Bad data turned away at the door never poisons the pipeline.',
          strike: fm('oldclients', 'Old app versions', 'An old app version sends a field the validator now rejects; those users stop syncing.', [
            ['Version the API and accept the old format for a deprecation period', 'Change the contract gently.'],
            ['Block old versions instantly', 'Breaks real users.'],
            ['Turn validation off', 'The poison comes back.']]) },
        { text: 'Catch every exception in the worker and carry on', fit: 'poor', why: 'Hides real bugs and silently drops data.',
          strike: fm('silent', 'Silent loss', 'A bug in a new release makes every message fail. The worker shrugs them all off; a day of data vanishes.', [
            ['Fail loudly: count errors, alert, dead-letter what fails', 'Errors must be seen.'],
            ['Log nothing to save disk', 'Even more silent.'],
            ['Catch even more exceptions', 'Even more loss.']]) },
        { text: 'Restart the worker automatically whenever it crashes', fit: 'poor', why: 'It crashes again on the same message, forever.',
          strike: fm('crashloop', 'The crash loop', 'The worker restarts 3,000 times an hour on the same message.', [
            ['Limit attempts per message, then dead-letter it', 'Break the loop at the message.'],
            ['Restart it faster', 'The same loop, faster.'],
            ['Give the worker a bigger machine', 'The same loop, on a bigger machine.']]) },
      ] },
  ],
};

// ---------- the big boss: the Link Reaper, on the design board ----------

const reaper: DesignSpec = {
  brief: 'Design a URL shortener. Paste a long URL, get a 7-character code; anyone who opens the code is redirected. Count the clicks on every link.',
  facts: ['100 million new links a month', 'Redirects outnumber new links 100 to 1', 'Each link record is about 500 bytes', 'Links are kept for 5 years', 'A redirect should take under 50 ms'],
  requirements: multi('sd-boss.req', 'Before you design, which questions really change the design? Pick all that apply.', [
    ['How many links are created, and how many redirects?', true, 'Traffic and the read:write ratio decide caching and storage.'],
    ['Can a link be edited or deleted after it is created?', true, 'Mutability decides how hard caching and invalidation get.'],
    ['Do we need click analytics, and how fresh must they be?', true, 'Analytics adds a write to every redirect: a queue and a separate store, or not.'],
    ['Which colour should the "Shorten" button be?', false, 'A product detail, not a design driver.'],
    ['Which programming language will the team use?', false, 'It barely changes the architecture at this level.'],
    ['Must users be able to pick their own codes (vanity links)?', true, 'Vanity codes need uniqueness checks and change how codes are generated.'],
  ], 'Scope first: traffic, mutability, analytics and the rules for codes drive the design.'),
  estimates: [
    { id: 'w', q: '100 million new links a month (a month is about 2.6 million seconds). About how many new links a second?', exp: 1, unit: 'writes a second', explain: '100,000,000 ÷ 2,600,000 ≈ 40 a second: tens.' },
    { id: 'r', q: 'Redirects are 100 times the new links. About how many redirects a second, on average?', exp: 3, unit: 'redirects a second', explain: '40 × 100 ≈ 4,000 a second on average; peaks are several times higher.' },
    { id: 's', q: 'How much storage for 5 years of links at 500 bytes each?', exp: 12, unit: 'bytes', explain: '100 million × 60 months = 6 billion links × 500 B ≈ 3 TB (3 × 10¹²): a few machines, not one small disk.' },
  ],
  budget: 12,
  palette: [
    { id: 'cdn', name: 'CDN (edge cache)', cost: 2, layer: 'edge', what: 'Caches redirects close to users.' },
    { id: 'lb', name: 'Load balancer + 3 app servers', cost: 2, layer: 'app', what: 'Spreads traffic; one server can die.' },
    { id: 'app', name: 'One app server', cost: 1, layer: 'app', what: 'Cheap and simple; a single point of failure.' },
    { id: 'idgen', name: 'ID range allocator', cost: 1, layer: 'app', what: 'Hands each server its own block of ids for codes.' },
    { id: 'sql', name: 'Relational database (Postgres)', cost: 2, layer: 'data', what: 'Links in a table, a unique index on the code, ad-hoc queries.' },
    { id: 'kv', name: 'Managed key-value store', cost: 2, layer: 'data', what: 'Code → URL at any scale, replicated across zones by the provider.' },
    { id: 'cache', name: 'Cache (Redis)', cost: 2, layer: 'data', what: 'Hot codes in memory.' },
    { id: 'replica', name: 'Replica / standby of the store', cost: 2, layer: 'data', what: 'A copy that can take over, and serve reads.' },
    { id: 'search', name: 'Search engine', cost: 3, layer: 'data', what: 'Full-text search over link titles.' },
    { id: 'wide', name: 'Wide-column analytics store', cost: 3, layer: 'data', what: 'Billions of click rows.' },
    { id: 'queue', name: 'Queue + analytics worker', cost: 2, layer: 'async', what: 'Clicks go to a queue; a worker writes them in batches.' },
    { id: 'stream', name: 'Event stream (Kafka cluster)', cost: 4, layer: 'async', what: 'A durable, replayable event log for many consumers.' },
  ],
  needs: [{ ids: ['lb', 'app'], label: 'an app tier' }, { ids: ['sql', 'kv'], label: 'a primary store for the links' }],
  chaos: [
    { id: 'c1', name: 'A server dies', text: 'At noon, an app server\'s disk fails.', survive: [['lb']],
      held: 'The load balancer stops sending traffic to the dead server; the others carry on.', patch: 'lb', fixes: [
        { text: 'Put a load balancer in front of several app servers', why: 'No single server can take the service down.' },
        { text: 'Restart the server faster', why: 'It is still down while it restarts.' },
        { text: 'Buy a bigger app server', why: 'Still one machine.' }] },
    { id: 'c2', name: 'The viral link', text: 'A celebrity posts a link. One code gets 50,000 redirects a second.', survive: [['cache'], ['cdn']],
      held: 'The hot code is served from memory or from the edge and never reaches the store.', patch: 'cache', fixes: [
        { text: 'Cache hot codes in front of the store', why: 'Identical reads are served from memory.' },
        { text: 'Add an index on the code column', why: 'It already has one; the problem is the sheer number of identical reads.' },
        { text: 'Shard the store', why: 'One key still lives on one shard.' }] },
    { id: 'c3', name: 'Twin codes', text: 'Two app servers generate the same short code in the same millisecond. One link overwrites the other.', survive: [['idgen']],
      held: 'Each server takes codes from its own pre-allocated range: no two can ever collide.', patch: 'idgen', fixes: [
        { text: 'Give each server its own block of ids (or a unique constraint and retry on conflict)', why: 'Uniqueness by design, or caught by the database.' },
        { text: 'Use the current timestamp as the code', why: 'Two servers, the same millisecond: the same code.' },
        { text: 'Use a random 3-character code', why: 'Only 238,328 possibilities: collisions are certain.' }] },
    { id: 'c4', name: 'The store dies', text: 'At 3 a.m. the machine holding the links fails.', survive: [['replica'], ['kv']],
      held: 'A copy takes over: the standby is promoted (a managed key-value store already keeps copies in other zones).', patch: 'replica', fixes: [
        { text: 'Keep a replica or standby that can be promoted', why: 'Failover in seconds instead of a restore in hours.' },
        { text: 'Restore from last night\'s backup', why: 'Hours of downtime and a day of lost links.' },
        { text: 'Cache everything forever', why: 'New links and cache misses still fail.' }] },
    { id: 'c5', name: 'Every click writes a row', text: 'Analytics writes one row per redirect: 4,000 extra writes a second. Redirects slow down.', survive: [['queue'], ['stream']],
      held: 'Clicks go to a queue; workers write them in batches, away from the redirect.', patch: 'queue', fixes: [
        { text: 'Send clicks to a queue and batch-write them asynchronously', why: 'Redirects stay fast; analytics can be seconds behind.' },
        { text: 'Write each click before redirecting, but faster', why: 'That is the problem, not the fix.' },
        { text: 'Drop analytics', why: 'The requirements said we need it.' }] },
    { id: 'c6', name: 'The ad-hoc question', text: 'Support asks: "show every link this user created last week".', survive: [['sql'], ['search']],
      held: 'A query on indexed columns answers it on the spot.', fixes: [
        { text: 'Add a secondary index for that access pattern (or copy links into a queryable store)', why: 'Key-value stores answer only the questions their keys were designed for.' },
        { text: 'Scan the whole store every time', why: 'Billions of records for one support ticket.' },
        { text: 'Tell support it is impossible', why: 'It is a normal request; plan for it.' }] },
    { id: 'c7', name: 'The stampede', text: 'Your cache restarts at peak. Every request misses at once and floods the store.', survive: [], requires: ['cache', 'cdn'], held: '', fixes: [
      { text: 'Coalesce misses: one request per key rebuilds it, the others wait or get the old value', why: 'One trip to the store per key, not thousands.' },
      { text: 'Restart the cache again', why: 'The same storm, twice.' },
      { text: 'Lower every TTL', why: 'More misses, more storms.' }] },
    { id: 'c8', name: 'The fresh link 404s', text: 'A user shortens a link and opens it at once. The read goes to the replica, which has not caught up: "not found".', survive: [], requires: ['replica'], held: '', fixes: [
      { text: 'On a miss, retry on the primary (or read new links from the primary for a few seconds)', why: 'Read your own writes.' },
      { text: 'Add another replica', why: 'More replicas do not catch up faster.' },
      { text: 'Tell users to wait a minute', why: 'Not a design.' }] },
  ],
  tradeoffs: multi('sd-boss.trade', 'Your design is standing. Which trade-offs did it accept? Pick all that apply.', [
    ['Click counts may lag a few seconds behind the real clicks', true, 'Async analytics trades freshness for fast redirects.'],
    ['A deleted link may keep redirecting until its cached copy expires', true, 'Caching trades freshness for speed; a purge on delete narrows the window.'],
    ['Every redirect waits for its analytics write to finish', false, 'The opposite: analytics was moved off the redirect path.'],
    ['Codes from an id counter are predictable unless they are shuffled', true, 'Sequential ids are guessable; encode or shuffle them if that matters.'],
    ['Strong consistency on every redirect, whatever the latency', false, 'Redirects favour speed; a few seconds of staleness is fine.'],
    ['The system has no single point of failure left anywhere', false, 'There is always one somewhere (DNS, a region, the config); you reduced them, not removed them.'],
  ], 'Naming what you gave up is the last step of every design interview.'),
  reward: 'The Rattletrap',
};

// ---------- the land ----------

const pools = ['sd-sql', 'sd-index', 'sd-tx', 'sd-replica', 'sd-shard', 'sd-kv', 'sd-doc', 'sd-search', 'sd-cache'];
const noHard: Question[] = [];

export const cellar: Region = {
  id: 'sd-cellar',
  name: 'The Cellar',
  subtitle: 'Data Stores',
  stat: 'Storage',
  theme: 27, style: 'cavern', scene: 'depths',
  subject: 'data stores: SQL, indexes, transactions, replicas, sharding, key-value, document and wide-column stores, search and caching',
  tagline: 'Under Ironvale the ledgers never stop. Brass pipes hiss, and every vault is guarded by something that remembers.',
  quests: [sql, index, tx, replica, shard, kv, doc, search, cache],
  forges: [],
  bosses: [
    { ...boss('sd-crush', 'The Morning Crush', 'Who Arrives at Nine', 'sd-crush',
      'Every morning at nine a crowd of a thousand grey clerks pours down the stairs, all asking for the same ledger page at once. They have melted the vault keeper twice.',
      ['sd-cache', 'sd-index', 'sd-replica'], noHard, 100, 24), field: true, x: 14, y: 30, duel: crush } as Boss,
    { ...boss('sd-archivist', 'The Hundred-Mawed Archivist', 'Who Files Everything in One Drawer', 'sd-archivist',
      'A towering cabinet of drawers, each one a mouth. It swallows every record into the same drawer and cannot understand why nothing can be found.',
      ['sd-sql', 'sd-kv', 'sd-doc'], noHard, 100, 24), field: true, x: 50, y: 26, duel: archivist } as Boss,
    { ...boss('sd-flood', 'The Write Flood', 'Who Pours Faster Than Ink Dries', 'sd-flood',
      'A living wave of wet ink rolls through the lower vaults. It writes and writes and writes, and the ledgers drown under it.',
      ['sd-tx', 'sd-shard', 'sd-sql'], noHard, 100, 24), field: true, x: 30, y: 20, duel: flood } as Boss,
    { ...boss('sd-boss', 'The Link Reaper', 'Who Shortens Every Road', 'sd-reaper',
      'At the bottom of the Cellar, a tall figure in a brass-buttoned coat folds long roads into tiny tokens and sells them to travellers. It tears down anything you build that cannot hold.',
      pools, noHard, 100, 30), design: reaper },
  ],
};

export const SD_REGIONS: Region[] = [cellar];
// re-exported for the content checks
export const SD_DUELS: Record<string, DuelSpec> = { 'sd-crush': crush, 'sd-archivist': archivist, 'sd-flood': flood };
