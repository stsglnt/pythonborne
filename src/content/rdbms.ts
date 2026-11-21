import type { Region } from './types';
import { mc, hard, camp, boss } from './dsl';

const S = 'specialist' as const;

const model = camp('db-model', 'Schema Wight', 'The relational model, keys, relationships and data types', ['Relational model: table, column, row, primary key, foreign key', 'Relationships: one-to-one, one-to-many, many-to-many', 'Data types'], 'golem', [
  'Tables (relations), rows (tuples), columns (attributes); primary and foreign keys',
  'One-to-one, one-to-many, many-to-many (junction tables)',
  'Data types: CHAR vs VARCHAR, INTEGER/BIGINT, NUMERIC/DECIMAL vs FLOAT, BOOLEAN, DATE/TIME/TIMESTAMP',
  'Referential integrity and Codd\'s ideas in plain words',
], [
  mc('1', 'What is a primary key?', ['A column (or columns) uniquely identifying each row; never NULL', 'The first column of every table', 'An index on a text column', 'A password for the table'], 'Composite primary keys combine several columns.'),
  mc('2', 'What does a foreign key enforce?', ['Referential integrity: values must exist in the referenced key (or be NULL)', 'Uniqueness of every column', 'Encryption', 'Automatic indexing everywhere'], 'orders.user_id → users.id stops orphaned orders.'),
  mc('3', 'Students and courses (many-to-many). How do you model it?', ['A junction table enrollments(student_id, course_id) with two foreign keys', 'A comma-separated list of course ids in students', 'Two columns course1, course2 ...', 'One big table with everything'], 'The junction table can carry extra data, like an enrollment date.'),
  mc('4', 'How is one-to-one usually modeled?', ['A foreign key with a UNIQUE constraint (or a shared primary key)', 'A many-to-many table', 'An array column', 'It can\'t be modeled'], 'Example: users and user_profiles.'),
  mc('5', 'Best type for money amounts:', ['NUMERIC/DECIMAL(precision, scale)', 'FLOAT', 'VARCHAR', 'BOOLEAN'], 'Floats introduce rounding errors (0.1 + 0.2).'),
  mc('6', 'CHAR(10) vs VARCHAR(10):', ['CHAR pads to a fixed length; VARCHAR stores variable length up to 10', 'They are identical', 'VARCHAR is fixed length', 'CHAR stores numbers'], 'In Postgres, TEXT and VARCHAR perform the same.'),
  mc('7', 'Store "when the order was created", including time and zone, in Postgres:', ['TIMESTAMPTZ (timestamp with time zone)', 'DATE', 'VARCHAR', 'INTEGER'], 'Store UTC and convert at the edges.'),
  mc('8', 'In relational theory, a "tuple" is:', ['A row', 'A column', 'A table', 'An index'], 'A relation is a table, an attribute is a column.'),
]);

const sel = camp('db-select', 'Seeker of Rows', 'Retrieving data: SELECT, WHERE, DISTINCT, ORDER BY, three-valued logic, operators and functions', ['Retrieving data: select, from, where, distinct, order by', 'Where clause conditions: and, or, not, like, between, in, is null', 'Ternary logic', 'Operators and Functions: arithmetic, ||, upper, lower, trim'], 'slime', [
  'SELECT ... FROM ... WHERE ... ORDER BY; DISTINCT',
  'AND/OR/NOT, LIKE patterns, BETWEEN (inclusive), IN, IS NULL',
  'Three-valued logic: TRUE/FALSE/UNKNOWN and NULL comparisons; NOT IN with NULLs',
  'String functions (||, UPPER, LOWER, TRIM) and arithmetic; logical order of query processing',
], [
  mc('1', 'What does `NULL = NULL` evaluate to in SQL?', ['UNKNOWN (so the row is not returned)', 'TRUE', 'FALSE', 'An error'], 'Use IS NULL / IS NOT NULL to test for missing values.'),
  mc('2', '`WHERE id NOT IN (1, 2, NULL)` returns:', ['No rows: comparing with NULL makes every NOT IN UNKNOWN', 'All rows except 1 and 2', 'Only NULL rows', 'An error'], 'A classic bug. Use NOT EXISTS, or filter the NULLs out of the subquery.'),
  mc('3', '`name LIKE \'A_n%\'` matches:', ['Values starting with "A", then any one character, then "n" (e.g. "Ann", "Anna", "Arnold")', 'Only the literal text "A_n"', 'Names ending with n', 'Everything'], '% matches any sequence of characters, _ matches exactly one.'),
  mc('4', 'Is `BETWEEN 10 AND 20` inclusive?', ['Yes, both ends are included', 'No, both are excluded', 'Only 10 is included', 'It depends on the index'], 'Careful with timestamps: < next_day is often safer than BETWEEN.'),
  mc('5', 'Remove duplicate rows from a result:', ['SELECT DISTINCT city FROM users', 'SELECT UNIQUE ROWS', 'SELECT city FROM users NODUP', 'GROUP UNIQUE'], 'DISTINCT applies to the whole selected row.'),
  mc('6', 'Concatenate first and last name (standard SQL / Postgres):', ["first_name || ' ' || last_name", "first_name + ' ' + last_name everywhere", 'CONCATENATE(first_name)', 'JOIN(first_name, last_name)'], '+ works in SQL Server. CONCAT() exists in most databases.'),
  mc('7', 'Logical processing order of a SELECT:', ['FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY', 'SELECT → FROM → WHERE → ORDER BY', 'WHERE → FROM → SELECT', 'ORDER BY first'], 'That\'s why you can\'t use a SELECT alias in WHERE.'),
  mc('8', 'Case-insensitive search for emails ending in @acme.com:', ["WHERE LOWER(email) LIKE '%@acme.com'", "WHERE email = '*@acme.com'", 'WHERE email CONTAINS acme', 'WHERE UPPER LIKE'], 'Postgres also has ILIKE.'),
]);

const join = camp('db-join', 'Join Hydra', 'Joins, self joins and set operations', ['Joins: cross, inner, full outer, left outer, right outer', 'Operation UNION, EXCEPT, INTERSECT', 'Self join'], 'snake', [
  'INNER, LEFT/RIGHT OUTER, FULL OUTER and CROSS joins',
  'ON vs WHERE conditions with outer joins',
  'Self joins (employees and managers)',
  'UNION vs UNION ALL, INTERSECT, EXCEPT',
], [
  mc('1', 'INNER JOIN returns:', ['Only rows with a match in both tables', 'All rows from both tables', 'All rows from the left table', 'The Cartesian product'], 'It\'s the default JOIN.'),
  mc('2', 'Users with no orders: which join?', ['users LEFT JOIN orders ... WHERE orders.id IS NULL', 'INNER JOIN orders', 'CROSS JOIN orders', 'RIGHT JOIN users'], 'LEFT JOIN keeps every user; the unmatched ones have NULLs on the orders side.'),
  mc('3', 'FULL OUTER JOIN returns:', ['All rows from both sides, with NULLs where there\'s no match', 'Only matches', 'Only unmatched rows', 'Duplicates removed'], 'Useful for reconciling two data sources.'),
  mc('4', 'A CROSS JOIN between 3 rows and 4 rows produces:', ['12 rows', '7 rows', '4 rows', '3 rows'], 'Every combination (the Cartesian product).'),
  mc('5', 'UNION vs UNION ALL:', ['UNION removes duplicates; UNION ALL keeps them (and is faster)', 'UNION ALL removes duplicates', 'They are identical', 'UNION joins columns side by side'], 'The column count and types must match.'),
  mc('6', 'Rows in query A but not in query B:', ['A EXCEPT B (MINUS in Oracle)', 'A INTERSECT B', 'A UNION B', 'A JOIN B'], 'INTERSECT gives rows present in both.'),
  mc('7', 'Each employee with their manager\'s name (manager_id → employees.id):', ['A self join: employees e JOIN employees m ON e.manager_id = m.id', 'A CROSS JOIN with managers', 'Two separate databases', 'UNION'], 'Aliases make self joins readable.'),
  mc('8', 'In a LEFT JOIN, moving `orders.status = \'paid\'` from ON to WHERE:', ['Turns it into an inner join in effect (users without paid orders disappear)', 'Changes nothing', 'Makes it faster only', 'Causes an error'], 'Filter the right table in ON to keep all left rows.'),
]);

const dml = camp('db-dml', 'Mutator Knight', 'Manipulating data and DDL: INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, constraints', ['Manipulating data: update, delete', 'Creating, deleting and altering tables: create, delete, alter, primary key, foreign key, unique constraint'], 'golem', [
  'INSERT, UPDATE ... WHERE, DELETE ... WHERE; RETURNING',
  'CREATE TABLE with PRIMARY KEY, FOREIGN KEY, UNIQUE, NOT NULL, CHECK, DEFAULT',
  'ALTER TABLE (add/drop columns, constraints); DROP vs TRUNCATE vs DELETE',
  'ON DELETE CASCADE / SET NULL / RESTRICT',
], [
  mc('1', '`UPDATE users SET active = false;` without WHERE:', ['Updates every row in the table', 'Updates nothing', 'Is a syntax error', 'Updates the first row'], 'Run it inside a transaction first, or check the WHERE with a SELECT.'),
  mc('2', 'DELETE vs TRUNCATE vs DROP:', ['DELETE removes rows (filterable, logged); TRUNCATE empties the table fast; DROP removes the table itself', 'They are identical', 'DROP removes rows only', 'TRUNCATE deletes the database'], 'TRUNCATE usually can\'t take a WHERE clause.'),
  mc('3', 'Add a column:', ['ALTER TABLE users ADD COLUMN phone varchar(20);', 'UPDATE TABLE users ADD phone', 'INSERT COLUMN phone INTO users', 'CREATE COLUMN users.phone'], 'Adding a NOT NULL column to existing rows needs a DEFAULT.'),
  mc('4', 'Can a UNIQUE column contain several NULLs (Postgres)?', ['Yes, NULLs aren\'t considered equal (unless NULLS NOT DISTINCT is set)', 'No, never', 'Only one NULL', 'Only in temp tables'], 'Behaviour differs between databases (SQL Server allows one NULL).'),
  mc('5', 'Deleting a user should delete their orders automatically:', ['FOREIGN KEY ... REFERENCES users(id) ON DELETE CASCADE', 'A Python loop only', 'UNIQUE constraint', 'CHECK constraint'], 'SET NULL and RESTRICT are the other options.'),
  mc('6', 'Ensure price is never negative at the DB level:', ['CHECK (price >= 0)', 'NOT NULL', 'DEFAULT 0', 'UNIQUE'], 'Constraints protect data even from buggy apps.'),
  mc('7', 'Get the generated id right after inserting (Postgres):', ["INSERT INTO users (email) VALUES ('a@b.c') RETURNING id;", 'SELECT MAX(id) afterwards', 'COUNT(*)', 'LAST_ID()'], 'MAX(id) is unsafe under concurrency.'),
  mc('8', 'Give created_at the current time when it isn\'t provided:', ['created_at timestamptz NOT NULL DEFAULT now()', 'created_at = NOW in every INSERT only', 'CHECK (created_at = now())', 'UNIQUE (created_at)'], 'Defaults apply when the column is omitted.'),
]);

const tx = camp('db-tx', 'Isolation Warden', 'Transactions, ACID and isolation levels', ['Transaction definition', 'Transaction concept: ACID', 'Transaction Isolation levels'], 'imp', [
  'BEGIN / COMMIT / ROLLBACK and SAVEPOINT',
  'ACID: atomicity, consistency, isolation, durability',
  'Read phenomena: dirty reads, non-repeatable reads, phantoms, lost updates',
  'Isolation levels (READ UNCOMMITTED → SERIALIZABLE), MVCC, retrying serialization failures',
], [
  mc('1', 'What is a transaction?', ['A group of operations that succeed or fail as one unit', 'A single SELECT', 'A backup', 'A table lock forever'], 'Transferring money: debit and credit must both happen, or neither.'),
  mc('2', 'The "A" in ACID:', ['Atomicity: all or nothing', 'Availability', 'Accuracy', 'Asynchrony'], 'C is consistency (constraints hold), I is isolation, D is durability (committed data survives crashes).'),
  mc('3', 'A dirty read is:', ['Reading another transaction\'s uncommitted changes', 'Reading a row twice', 'Reading from a backup', 'Reading NULLs'], 'Only READ UNCOMMITTED allows it (Postgres treats it as READ COMMITTED).'),
  mc('4', 'Non-repeatable read vs phantom read:', ['Non-repeatable: the same row changes between reads; phantom: new rows appear in the same range query', 'They are the same', 'Phantoms are deleted tables', 'Non-repeatable means a SELECT error'], 'REPEATABLE READ prevents the first. SERIALIZABLE prevents both.'),
  mc('5', 'Postgres\' default isolation level:', ['READ COMMITTED', 'SERIALIZABLE', 'READ UNCOMMITTED', 'None'], 'MySQL InnoDB defaults to REPEATABLE READ.'),
  mc('6', 'Under SERIALIZABLE, a transaction fails with a serialization error. What should the app do?', ['Retry the transaction', 'Ignore it', 'Switch to no transactions', 'Restart the database'], 'Strong isolation trades throughput for correctness; retries are expected.'),
  mc('7', 'Undo part of a transaction without aborting all of it:', ['SAVEPOINT sp; ... ROLLBACK TO SAVEPOINT sp;', 'COMMIT PARTIAL', 'DELETE TRANSACTION', 'Not possible'], 'ORMs use savepoints for nested transactions.'),
  mc('8', 'MVCC (as in Postgres) means:', ['Readers see a snapshot, so they don\'t block writers and writers don\'t block readers', 'Multiple databases per server', 'Every query locks the table', 'Model-View-Controller-Cache'], 'Old row versions are cleaned up by VACUUM.'),
], S);

const agg = camp('db-agg', 'Aggregate Abomination', 'Grouping, aggregates, subqueries and date/time functions', ['Grouping data: group by, having, aggregation functions', 'Subquery', 'Operators and Functions: working with datetime'], 'slime', [
  'COUNT/SUM/AVG/MIN/MAX and how they treat NULL',
  'GROUP BY and HAVING; the "column must appear in GROUP BY" rule',
  'Subqueries: scalar, IN/EXISTS, correlated',
  'Date/time: CURRENT_DATE, now(), EXTRACT, date_trunc, intervals',
], [
  mc('1', 'COUNT(*) vs COUNT(email):', ['COUNT(*) counts rows; COUNT(email) skips NULL emails', 'They are identical', 'COUNT(email) counts distinct values', 'COUNT(*) skips NULLs'], 'Use COUNT(DISTINCT col) for unique values.'),
  mc('2', 'Filter groups (e.g. customers with more than 5 orders):', ['HAVING COUNT(*) > 5', 'WHERE COUNT(*) > 5', 'GROUP BY > 5', 'ORDER BY COUNT > 5'], 'WHERE filters rows before grouping. HAVING filters groups after it.'),
  mc('3', '`SELECT city, name, COUNT(*) FROM users GROUP BY city` fails in Postgres. Why?', ['name isn\'t aggregated and isn\'t in GROUP BY', 'COUNT needs a column', 'city must be unique', 'GROUP BY must come first'], 'Every selected column must be grouped or aggregated.'),
  mc('4', 'AVG(score) over the values 10, 20, NULL:', ['15 (NULL is ignored)', '10', '30', 'NULL'], 'Use COALESCE(score, 0) if missing values should count as 0.'),
  mc('5', 'A correlated subquery:', ['References the outer query and is (logically) evaluated per outer row', 'Runs once only', 'Can\'t use WHERE', 'Is the same as a JOIN always'], 'Example: products priced above their category\'s average.'),
  mc('6', 'Customers who have at least one order, efficiently:', ['WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)', 'WHERE COUNT(orders) > 0', 'JOIN with DISTINCT always', 'WHERE id = orders'], 'EXISTS stops at the first match.'),
  mc('7', 'Orders from the last 7 days (Postgres):', ["WHERE created_at >= now() - interval '7 days'", "WHERE created_at = 'last week'", 'WHERE DAYS(created_at) < 7', 'WHERE created_at LIKE 7'], 'Interval arithmetic is built in.'),
  mc('8', 'Monthly revenue buckets (Postgres):', ["GROUP BY date_trunc('month', created_at)", 'GROUP BY created_at', "GROUP BY 'month'", 'ORDER BY month only'], 'EXTRACT(YEAR FROM ...) pulls out a single part of a date.'),
], S);

const idx = camp('db-index', 'Index Basilisk', 'Indexes, views, normalization and denormalization', ['Creating indexes', 'Working with views', 'Normalization, Denormalization concept'], 'snake', [
  'B-tree indexes: what they speed up and what they cost; composite index order',
  'When indexes aren\'t used (functions on columns, low selectivity); expression indexes',
  'Views vs materialized views',
  'Normal forms (1NF, 2NF, 3NF) and when to denormalize',
], [
  mc('1', 'The trade-off of adding an index:', ['Faster reads/lookups, but slower writes and more storage', 'Faster everything, for free', 'Slower reads', 'It deletes duplicates'], 'Index columns used in WHERE, JOIN and ORDER BY.'),
  mc('2', 'The default index type in most RDBMS:', ['B-tree (good for equality and ranges)', 'Hash only', 'Bitmap only', 'GIN'], 'Postgres also has GIN (arrays, JSON, full text), GiST and BRIN.'),
  mc('3', 'Index on (last_name, first_name). Which query can use it best?', ["WHERE last_name = 'Nowak'", "WHERE first_name = 'Jan' only", "WHERE middle_name = 'X'", 'None of them'], 'Composite indexes follow the leftmost-prefix rule.'),
  mc('4', 'WHERE LOWER(email) = \'a@b.c\' ignores the index on email. Fix?', ['Create an expression index on LOWER(email)', 'Add more RAM', 'Use LIKE', 'Drop the index'], 'Functions applied to the column hide it from a plain index.'),
  mc('5', 'View vs materialized view:', ['A view is a saved query run on each use; a materialized view stores its results and must be refreshed', 'Identical', 'A materialized view is always up to date', 'A view stores data'], 'Materialized views are for expensive reports.'),
  mc('6', '1NF requires:', ['Atomic column values (no lists or repeating groups in a cell)', 'No foreign keys', 'Every table has 1 row', 'Only one index'], '2NF: no partial dependency on a composite key. 3NF: no transitive dependencies.'),
  mc('7', 'Why denormalize sometimes?', ['To speed up read-heavy queries by storing redundant data (accepting update complexity)', 'To save storage', 'To enforce integrity', 'Because normalization is wrong'], 'Typical in reporting tables and caches.'),
  mc('8', 'An index on a boolean column with 50/50 true/false:', ['Rarely helps: low selectivity, so a scan is often cheaper', 'Always makes queries instant', 'Is required', 'Prevents NULLs'], 'Partial indexes (WHERE is_active) can help skewed data.'),
], S);

const perf = camp('db-perf', 'Deadlock Specter', 'Performance tuning, deadlocks and advanced SQL objects', ['Using EXPLAIN word', 'Query optimization: nested loop join and hash join', 'Deadlocks in database', 'Joins, Subqueries (performance)', 'Stored Procedures, Functions', 'Triggers', 'Creating temporary table, creating table from existing', 'Backup and recover strategies', 'Migration from SQL to NoSQL DBMS'], 'imp', [
  'EXPLAIN / EXPLAIN ANALYZE: seq scan vs index scan, estimated vs actual rows',
  'Join algorithms: nested loop, hash join, merge join',
  'Deadlocks: how they happen, how databases resolve them, consistent lock ordering',
  'Stored procedures/functions, triggers, temp tables, CREATE TABLE AS; backups and PITR',
], [
  mc('1', 'EXPLAIN vs EXPLAIN ANALYZE:', ['EXPLAIN shows the planned execution; ANALYZE actually runs it and shows real timings and row counts', 'They are identical', 'ANALYZE rebuilds indexes', 'EXPLAIN runs the query twice'], 'Careful: EXPLAIN ANALYZE on an UPDATE really updates.'),
  mc('2', 'The plan shows "Seq Scan" on a 10M-row table for WHERE email = ?. Likely fix?', ['Add an index on email', 'Add more columns', 'Use SELECT *', 'Increase the timeout'], 'Then check that the plan switches to an Index Scan.'),
  mc('3', 'Hash join is typically chosen for:', ['Large equi-joins without useful indexes', 'Tiny tables with an indexed inner side', 'Inequality joins only', 'Single-row lookups'], 'Nested loop shines when the outer side is small and the inner side is indexed.'),
  mc('4', 'What is a deadlock?', ['Two transactions each waiting for a lock the other holds', 'A slow query', 'A full disk', 'A dropped table'], 'The database detects it and aborts one transaction.'),
  mc('5', 'A practical way to prevent deadlocks:', ['Acquire locks/update rows in a consistent order and keep transactions short', 'Never use transactions', 'Use more threads', 'Disable foreign keys'], 'Retry transactions that were aborted.'),
  mc('6', 'What is a trigger?', ['Code the database runs automatically on INSERT/UPDATE/DELETE', 'A scheduled cron job', 'An index type', 'A backup tool'], 'Used for audit logs and derived columns; overuse hides logic.'),
  mc('7', 'Create a table from a query result:', ['CREATE TABLE top_users AS SELECT ...', 'SELECT INTO NEW', 'COPY QUERY', 'INSERT TABLE'], 'CREATE TEMP TABLE makes one that disappears at the end of the session.'),
  mc('8', 'Restore the database to 14:32 yesterday (Postgres):', ['Point-in-time recovery from a base backup plus WAL archives', 'pg_dump from today', 'Undo in the ORM', 'Not possible'], 'pg_dump makes logical backups; physical backups plus WAL allow PITR.'),
], 'expert');

export const rdbms: Region = {
  id: 'rdbms',
  name: 'The Relational Depths',
  subtitle: 'SQL & Relational Databases',
  stat: 'Query',
  theme: 7, style: 'cavern', scene: 'depths',
  subject: 'SQL and relational databases (PostgreSQL)',
  tagline: 'Beneath the earth, a false night sky glitters over ruined tables. Every row has its key.',
  quests: [model, sel, join, dml, tx, agg, idx, perf],
  forges: [],
  bosses: [boss('db-boss', 'The Deadlock Twins', 'Bound in Eternal Wait', 'twins',
    'Two knights, each holding the lock the other needs. They have waited a thousand years. They will not wait for you.',
    ['db-model', 'db-select', 'db-join', 'db-dml', 'db-tx', 'db-agg', 'db-index', 'db-perf'], [
      hard('1', 'Table t has x values 1, 2, NULL. Result?', ['3 2 1.5', '3 3 1.0', '2 2 1.5', '3 2 1'], 'COUNT(*) counts rows, COUNT(x) skips NULL, AVG ignores NULL: (1+2)/2.', 'SELECT COUNT(*), COUNT(x), AVG(x) FROM t;'),
      hard('2', 'users: 3 rows. orders: user 1 has 2 orders, user 2 has none, user 3 has 1. How many rows?', ['4', '3', '6', '2'], 'User 1 appears twice, users 2 and 3 once each (user 2 with NULLs).', 'SELECT * FROM users u LEFT JOIN orders o ON o.user_id = u.id;'),
      hard('3', 'How many rows?', ['0', '1', 'NULL', 'An error'], 'NULL = NULL is UNKNOWN, so WHERE filters the row out.', 'SELECT 1 WHERE NULL = NULL;'),
      hard('4', 'Rows returned by each?', ['3 and 4', '4 and 4', '3 and 3', '2 and 4'], 'UNION removes the duplicate 2. UNION ALL keeps all four.', 'SELECT 1 UNION SELECT 2 UNION SELECT 2 UNION SELECT 3;\nSELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 2 UNION ALL SELECT 3;'),
      hard('5', 'Two transactions: T1 updates row A then B; T2 updates B then A, at the same time. What happens and what\'s the fix?', ['Deadlock; the DB aborts one. Fix: update rows in a consistent order', 'Both succeed instantly', 'Data corruption', 'The table is dropped'], 'Lock ordering is the classic deadlock prevention.'),
      hard('6', 'Best single index for `WHERE tenant_id = ? AND created_at > ? ORDER BY created_at`:', ['(tenant_id, created_at)', '(created_at, tenant_id)', '(created_at)', 'Two separate single-column indexes always'], 'Equality columns first, then the range or sort column.'),
      hard('7', 'Which query finds employees earning more than their department\'s average?', ['A correlated subquery: WHERE salary > (SELECT AVG(salary) FROM emp e2 WHERE e2.dept = e.dept)', 'WHERE salary > AVG(salary)', 'GROUP BY salary HAVING salary > AVG', 'SELECT MAX(salary)'], 'Aggregates can\'t appear directly in WHERE.'),
      hard('8', 'Customers whose id is NOT IN (SELECT customer_id FROM orders), where some orders.customer_id are NULL. Result?', ['No rows at all: NULL in the subquery poisons NOT IN', 'Customers without orders', 'All customers', 'An error'], 'Use NOT EXISTS instead.'),
    ])],
};
