import type { Region } from './types';
import { mc, hard, camp, boss } from './dsl';

const S = 'specialist' as const;

const basics = camp('ns-basics', 'CAP Wraith', 'NoSQL fundamentals: types, CAP, ACID vs BASE, NoSQL vs RDBMS', ['Transaction definition', 'ACID, CAP Theorem, BASE', 'NoSQL vs RDBMS pros and cons', 'NoSQL database types: key-value, document, column-based, graph'], 'imp', [
  'The four NoSQL families and an example of each',
  'The CAP theorem in practice (behaviour during a network partition)',
  'ACID vs BASE and eventual consistency',
  'Choosing NoSQL vs a relational database; schema-on-read and embedding vs referencing',
], [
  mc('1', 'Which are the four main NoSQL families?', ['Key-value, document, wide-column, graph', 'SQL, NoSQL, NewSQL, OldSQL', 'JSON, XML, CSV, YAML', 'Tables, views, indexes, triggers'], 'Redis is key-value, MongoDB document, Cassandra wide-column, Neo4j graph.'),
  mc('2', 'The CAP theorem says that during a network partition a distributed system must choose between:', ['Consistency and Availability', 'Speed and cost', 'SQL and NoSQL', 'Indexes and joins'], 'P (partition tolerance) isn\'t optional for distributed systems, so the real choice is C or A.'),
  mc('3', 'BASE stands for:', ['Basically Available, Soft state, Eventually consistent', 'Binary Atomic Storage Engine', 'Backup And Sync Everything', 'Balanced ACID Storage'], 'BASE is the trade-off many distributed NoSQL stores make instead of strict ACID.'),
  mc('4', 'Eventual consistency means:', ['Replicas may briefly disagree but converge if no new writes arrive', 'Data is never consistent', 'Writes are rejected', 'Every read is from the primary'], 'Read-your-own-writes and similar guarantees can be layered on top.'),
  mc('5', 'A good fit for a document database:', ['Product catalogs with varied attributes read as whole documents', 'Complex financial ledgers with many joins and strict transactions', 'Strictly relational reporting', 'Bit-level storage'], 'Use relational databases for strong consistency and complex relationships.'),
  mc('6', '"Schemaless" really means:', ['The database doesn\'t enforce a schema; your application still has one (schema-on-read)', 'There is no data structure', 'You can\'t query fields', 'Data is binary only'], 'MongoDB supports optional JSON Schema validation.'),
  mc('7', 'In NoSQL modeling, embedding related data means:', ['Storing it inside the parent document (e.g. order lines in the order) for reads in one go', 'Using foreign keys', 'Normalizing to 3NF', 'Encrypting it'], 'Reference instead when the data is large, shared, or grows without bound.'),
  mc('8', 'Which statement is fair?', ['NoSQL trades some query flexibility and consistency for scale and flexible schemas', 'NoSQL is always faster', 'NoSQL replaced SQL completely', 'NoSQL can\'t store JSON'], 'Many systems use both (polyglot persistence).'),
]);

const mongo = camp('ns-mongo', 'Document Golem', 'MongoDB basics: databases, collections, documents, _id and CRUD', ['Mongo DB: definition of database, collection, document', '_id field', 'CRUD', 'Insert document: atomicity and transactions', 'Update, Replace document', 'Delete document'], 'golem', [
  'Databases, collections and BSON documents; the _id field and ObjectId',
  'insertOne/insertMany, find, updateOne/updateMany with operators ($set, $inc, $push), replaceOne, deleteOne/deleteMany',
  'Upserts; single-document atomicity; multi-document transactions on replica sets',
], [
  mc('1', 'MongoDB\'s data hierarchy:', ['Database → collections → documents', 'Schema → tables → rows', 'Bucket → keys → values', 'Graph → nodes → edges'], 'Documents are BSON (binary JSON) objects.'),
  mc('2', 'You insert a document without `_id`. What happens?', ['MongoDB generates an ObjectId _id, unique within the collection', 'The insert fails', '_id stays empty', '_id becomes 0'], 'An ObjectId embeds a creation timestamp.'),
  mc('3', 'Increment a counter field atomically:', ['db.pages.updateOne({_id: id}, {$inc: {views: 1}})', 'Read, add 1 in the app, then save', 'db.pages.increment(id)', 'replaceOne with views+1'], 'Update operators run atomically on the server.'),
  mc('4', '`updateOne(filter, {name: "Bo"})` without an operator in modern drivers:', ['Is rejected: updates need operators like $set; use replaceOne to replace the whole document', 'Sets only name', 'Deletes the document', 'Creates a collection'], 'replaceOne swaps the entire document except _id.'),
  mc('5', 'Insert if no match, otherwise update:', ['updateOne(filter, update, {upsert: true})', 'insertOrUpdate()', 'findAndCreate()', 'merge()'], 'A common pattern for idempotent writes.'),
  mc('6', 'Which operation is atomic by default?', ['A write to a single document (including its embedded subdocuments)', 'Any number of writes', 'A whole collection update', 'Nothing'], 'Embedding related data lets you lean on that guarantee.'),
  mc('7', 'Need to update two documents in different collections together?', ['Use a multi-document transaction (replica set / sharded cluster, MongoDB 4.0+)', 'Impossible in MongoDB', 'Use $set twice and hope', 'Use a trigger'], 'Transactions exist, but well-modeled documents rarely need them.'),
  mc('8', 'Delete all inactive users:', ['db.users.deleteMany({active: false})', 'db.users.drop({active: false})', 'db.users.remove()', 'DELETE FROM users'], 'drop() removes the whole collection.'),
]);

const query = camp('ns-query', 'Query Shade', 'MongoDB queries: operators, nested fields, null/exists, projection, aggregation, indexes, search', ['Query document: equality, comparison, and/or', 'Query on nested document', 'Query for null and for exists', 'Return specific fields: projection document', 'Aggregation', 'Indexing', 'Search'], 'slime', [
  'Comparison operators ($eq, $ne, $gt, $gte, $lt, $lte, $in, $nin) and logical ($and, $or)',
  'Dot notation for nested fields and arrays; null vs $exists',
  'Projection documents',
  'The aggregation pipeline ($match, $group, $sort, $project, $lookup); indexes and text search',
], [
  mc('1', 'Users older than 18:', ['db.users.find({age: {$gt: 18}})', 'db.users.find({age > 18})', 'db.users.find("age > 18")', 'db.users.where(age > 18)'], '$gt is "greater than"; $gte, $lt and $lte cover >=, < and <=.'),
  mc('2', 'Status is "new" OR priority is "high":', ['find({$or: [{status: "new"}, {priority: "high"}]})', 'find({status: "new", priority: "high"})', 'find({status: "new" || "high"})', 'find({$any: [...]})'], 'Listing several fields in one object means AND.'),
  mc('3', 'Users living in Warsaw (address.city is nested):', ['find({"address.city": "Warsaw"})', 'find({address: {city: "Warsaw"}}) always', 'find({city: "Warsaw"})', 'find({"address/city": "Warsaw"})'], 'Matching a whole subdocument requires an exact match, including field order.'),
  mc('4', '`find({phone: null})` matches:', ['Documents where phone is null OR missing', 'Only explicit nulls', 'Only missing fields', 'Nothing'], 'Use {phone: {$exists: false}} for missing only.'),
  mc('5', 'Return only name and email, without _id:', ['find({}, {name: 1, email: 1, _id: 0})', 'find({}, ["name", "email"])', 'find().select(name, email)', 'project(name, email)'], '_id is included unless you exclude it.'),
  mc('6', 'Total revenue per customer:', ['aggregate([{$group: {_id: "$customerId", total: {$sum: "$amount"}}}])', 'find().sum("amount")', 'mapReduce only', 'count({amount})'], 'Pipeline stages run in order: $match early to reduce work.'),
  mc('7', 'Make email unique and fast to look up:', ['createIndex({email: 1}, {unique: true})', 'db.users.unique("email")', 'An index is created automatically', 'Store emails in a separate DB'], 'Compound and multikey (array) indexes exist too.'),
  mc('8', 'Join-like lookup from orders to customers in aggregation:', ['$lookup', '$join', '$merge only', '$populate'], 'Use it sparingly; frequent lookups suggest embedding instead.'),
], S);

const kv = camp('ns-kv', 'Key Keeper', 'Key-value and wide-column stores: design, limits, Memcached and Cassandra', ['Key-Value stores: basics, essential features, limitations', 'Key design', 'Values: aggregation boundaries', 'CRUD in key-value stores, conflict resolution, siblings', 'Memcached', 'Cassandra: CQL, DDL, DML'], 'golem', [
  'Key-value basics: get/put/delete by key; simplicity, speed, horizontal scale; limits (no ad-hoc queries)',
  'Key design (namespacing, e.g. user:42:profile) and value aggregation boundaries',
  'Conflict resolution and siblings (Riak-style), vector clocks, last-write-wins',
  'Memcached as a pure cache; Cassandra\'s partition keys, CQL, query-first table design',
], [
  mc('1', 'The core operations of a key-value store:', ['get, put (set), delete by key', 'JOIN and GROUP BY', 'Full SQL', 'Graph traversals'], 'That simplicity is why they\'re fast and easy to scale.'),
  mc('2', 'A main limitation of key-value stores:', ['You can\'t efficiently query by value or attributes without extra structures', 'They can\'t store strings', 'They need a schema', 'They are slow'], 'Design your keys around your access patterns.'),
  mc('3', 'A sensible key naming scheme:', ['"user:42:profile" (namespaced, predictable)', 'Random UUIDs for everything you need to look up', '"profile" for every user', 'Keys with spaces and emojis'], 'Predictable keys let you build keys from what you know.'),
  mc('4', 'In Riak-style stores, "siblings" are:', ['Conflicting versions created by concurrent writes, kept for the app to resolve', 'Replicas on the same node', 'Child keys', 'Duplicate buckets'], 'Last-write-wins is simpler but can lose data.'),
  mc('5', 'Memcached is best described as:', ['An in-memory cache: no persistence, LRU eviction, simple values', 'A durable document database', 'A SQL engine', 'A message broker'], 'If the cache disappears, the app should still work (just slower).'),
  mc('6', 'In Cassandra, what decides which node stores a row?', ['The partition key (hashed)', 'The insertion time', 'The primary node only', 'Random choice'], 'Clustering columns sort rows within a partition.'),
  mc('7', 'Cassandra data modeling rule of thumb:', ['Design one table per query pattern (query-first), denormalizing as needed', 'Normalize to 3NF and JOIN', 'One table for everything', 'Avoid primary keys'], 'CQL has no JOINs, and queries should filter by partition key.'),
  mc('8', '"Aggregation boundary" for a value means:', ['Group into one value the data you read and write together', 'The maximum key length', 'A Redis command', 'The end of a transaction'], 'It\'s the same idea as embedding in document databases.'),
]);

const redis = camp('ns-redis', 'Redis Revenant', 'Redis: data types, keys, expiry, pub/sub, transactions and scripting', ['Redis: commands, keys, strings, hashes, lists, sets, sorted sets, HyperLogLog, publish subscribe, transactions, scripting, connections, server'], 'snake', [
  'Data types: strings, hashes, lists, sets, sorted sets, HyperLogLog, streams',
  'Keys and expiry (EX/TTL), atomic INCR',
  'Pub/Sub semantics; MULTI/EXEC transactions; Lua scripting (EVAL)',
  'Typical uses: caching, rate limiting, queues, leaderboards, sessions',
], [
  mc('1', 'Cache a value for 60 seconds:', ['SET key value EX 60', 'SET key value TIMEOUT', 'CACHE key 60', 'EXPIRE value'], 'TTL key shows the seconds remaining.'),
  mc('2', 'A rate limiter counting requests per user safely:', ['INCR user:42:hits (atomic) plus EXPIRE', 'GET then SET from the app', 'LPUSH every request', 'PUBLISH counts'], 'Single commands in Redis are atomic.'),
  mc('3', 'A leaderboard sorted by score:', ['Sorted set: ZADD board 150 "bo"; ZRANGE board 0 9 REV', 'A list', 'A string', 'HyperLogLog'], 'O(log n) inserts, fast range queries.'),
  mc('4', 'A simple work queue:', ['A list: LPUSH jobs ...; BRPOP jobs (blocking pop)', 'A sorted set only', 'Pub/Sub only', 'A hash'], 'Streams add consumer groups and acknowledgements.'),
  mc('5', 'Store a user object with fields you update individually:', ['A hash: HSET user:42 name Bo email b@x.io', 'One string per character', 'A sorted set', 'HyperLogLog'], 'HGET or HINCRBY touch single fields.'),
  mc('6', 'Approximate count of unique visitors with tiny memory:', ['HyperLogLog (PFADD / PFCOUNT)', 'A set with millions of members', 'A list', 'A string counter'], 'About 0.81% standard error, using a fixed ~12 KB.'),
  mc('7', 'Redis Pub/Sub delivery is:', ['Fire-and-forget: offline subscribers miss messages', 'Persistent and replayable', 'Exactly-once with acks', 'Stored in sorted sets'], 'Use Streams when you need durability.'),
  mc('8', 'MULTI/EXEC in Redis:', ['Queues commands and runs them atomically in sequence, with no rollback on errors', 'Starts a SQL transaction with rollback', 'Runs commands in parallel', 'Locks the server forever'], 'WATCH gives optimistic locking. Lua scripts (EVAL) also run atomically.'),
], S);

const scale = camp('ns-scale', 'Shard Sentinel', 'Scaling NoSQL: replication, sharding, MapReduce, graph DBs, Elasticsearch, transactions', ['Transactions in NoSQL', 'Replication', 'Sharding', 'Sharding strategies', 'Map reduce basic concept', 'Graph databases basics', 'Elasticsearch: usage as a DB, use cases, pros and cons'], 'imp', [
  'Replication (primary/secondary, replica lag) vs sharding (partitioning data)',
  'Sharding strategies: range, hash, directory/geo; choosing a shard key and avoiding hot spots',
  'MapReduce in one paragraph; graph databases and traversals',
  'Elasticsearch: inverted index, full-text search, why it\'s rarely the system of record',
], [
  mc('1', 'Replication is mainly for:', ['Availability and read scaling via copies of the same data', 'Splitting data across nodes', 'Compressing data', 'Schema migrations'], 'A secondary can take over if the primary fails.'),
  mc('2', 'Sharding is:', ['Splitting data across nodes by a shard key so each holds a subset', 'Copying all data to every node', 'Encrypting data', 'Deleting old data'], 'It scales writes and storage horizontally.'),
  mc('3', 'Range sharding vs hash sharding:', ['Range keeps nearby keys together (good for range scans, risk of hot spots); hash spreads keys evenly', 'Identical', 'Hash keeps order', 'Range is random'], 'Pick the shard key based on your query patterns.'),
  mc('4', 'A shard key of `created_at` (always increasing) tends to:', ['Send all new writes to one shard (a hot spot)', 'Spread writes perfectly', 'Disable indexes', 'Prevent replication'], 'Hashed or compound shard keys spread the load.'),
  mc('5', 'MapReduce works by:', ['map: emit key/value pairs from each record; reduce: aggregate the values per key', 'Mapping URLs to servers', 'Reducing image sizes', 'Joining tables'], 'It inspired Hadoop. Modern MongoDB prefers the aggregation pipeline.'),
  mc('6', 'A graph database fits best for:', ['Highly connected data: social networks, recommendations, fraud rings', 'Simple key lookups', 'Large binary files', 'Append-only logs'], 'Neo4j uses Cypher: MATCH (a)-[:FOLLOWS]->(b).'),
  mc('7', 'Elasticsearch is great for:', ['Full-text search and log analytics via an inverted index', 'Being your only source of truth for payments', 'Strict ACID transactions', 'Storing passwords'], 'Usually you sync data into it from a primary database.'),
  mc('8', 'You read right after writing and get stale data. Likely cause?', ['Reading from a lagging replica (eventual consistency)', 'A broken index', 'A missing shard key', 'Too much RAM'], 'Read from the primary, or use read-your-writes guarantees.'),
], 'expert');

export const nosql: Region = {
  id: 'nosql',
  name: 'Frostpeaks of the Shards',
  subtitle: 'NoSQL Databases',
  stat: 'Shard',
  theme: 8, style: 'wild', scene: 'frost',
  subject: 'NoSQL databases (MongoDB, Redis, Cassandra)',
  tagline: 'Snow falls on peaks split into a thousand shards. Each holds a piece of the truth, eventually.',
  quests: [basics, mongo, query, kv, redis, scale],
  forges: [],
  bosses: [boss('ns-boss', 'Shardalis', 'the Partitioned Wyrm', 'wyrm-frost',
    'Its body is split across the mountains, each piece consistent… eventually.',
    ['ns-basics', 'ns-mongo', 'ns-query', 'ns-kv', 'ns-redis', 'ns-scale'], [
      hard('1', 'Session storage for 10M users: fast reads, auto-expiry, losing a few sessions is acceptable. Best fit?', ['Redis with key expiry', 'Postgres with joins', 'Neo4j', 'Elasticsearch'], 'A classic Redis use case.'),
      hard('2', 'Which query matches documents where tags (an array) contains "python"?', ['find({tags: "python"})', 'find({tags: ["python"]}) only', 'find({"tags[]": "python"})', 'find({tags: {$contains: "python"}})'], 'Equality on an array field matches any element.'),
      hard('3', 'A network partition splits your cluster. A CP system will:', ['Reject some requests to stay consistent', 'Accept everything and reconcile later', 'Delete data', 'Stop replication forever'], 'An AP system stays available and reconciles later.'),
      hard('4', 'A blog post with up to 20 comments, always shown together. MongoDB model?', ['Embed the comments in the post document', 'A separate comments collection with $lookup on every read', 'One collection per comment', 'Store comments in Redis only'], 'Embed bounded, read-together data.'),
      hard('5', 'Count unique daily visitors for 500 pages cheaply:', ['One HyperLogLog per page per day (PFADD/PFCOUNT)', 'A list of all IPs per page', 'A SQL table with one row per visit, counted on every page load', 'Memcached strings'], 'HyperLogLog trades a tiny error for tiny memory.'),
      hard('6', 'In Cassandra you need to query orders by customer AND by product. Approach?', ['Two tables, each partitioned for its query (denormalized)', 'One table and JOIN', 'A secondary index on everything', 'It\'s impossible'], 'Query-first modeling.'),
      hard('7', 'Why does `updateOne({_id: 1}, {$set: {stock: stock - 1}})` from app code risk overselling under concurrency?', ['A read-modify-write race: use {$inc: {stock: -1}} with a {stock: {$gt: 0}} filter', 'Mongo can\'t update numbers', '$set is slow', 'It\'s safe'], 'Make the condition and the change one atomic operation.'),
      hard('8', 'Elasticsearch as the ONLY store for orders. Main risk?', ['Not a system of record: weaker durability/transaction guarantees and painful reindexing', 'It can\'t search', 'It doesn\'t support JSON', 'It\'s too small'], 'Keep the source of truth elsewhere and index into ES.'),
    ])],
};
