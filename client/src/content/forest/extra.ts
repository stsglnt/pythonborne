// Extra camp questions for Hearthwood, added after checking what 2026 interview guides ask most
// (see docs/hearthwood-matrix.md). Merged into each camp by forest/index.ts; ids become
// `<camp>.<id>`. Option 0 is right, as everywhere.
import type { Question } from '../types';
import { mc } from '../dsl';

const S = 'specialist' as const;

export const FOREST_EXTRA: Record<string, Question[]> = {
  'hh-funcs': [
    mc('x1', 'What does a decorator do in Python?', ['Wraps a function to add behaviour (like logging or caching) without changing its code', 'Deletes a function', 'Makes a function private', 'Turns a function into a class'], '@functools.lru_cache is a decorator you can use today.'),
    mc('x2', 'What does this generator print?', ['0 1 2', '[0, 1, 2]', '3', 'Nothing'], 'yield hands out one value at a time; the loop pulls them as needed.', 'def count(n):\n    for i in range(n):\n        yield i\nprint(*count(3))'),
    mc('x3', 'Why use a generator to read a huge log file line by line?', ['It produces one line at a time, so memory stays small', 'It reads the file faster than the disk allows', 'It sorts the lines', 'Generators cannot read files'], 'Lazy evaluation: nothing is computed until asked for.', undefined, S),
  ],
  'hh-idioms': [
    mc('x1', 'In CPython, what does the GIL (global interpreter lock) mean for threads?', ['Only one thread runs Python bytecode at a time, so threads help with waiting (I/O) more than with heavy CPU work', 'Threads are forbidden', 'Every thread gets its own CPU core for Python code', 'It locks files on disk'], 'For CPU-heavy work, use multiprocessing (or native extensions). Newer Python versions also offer an optional free-threaded build.', undefined, S),
    mc('x2', 'Which tool tests Python code with plain assert statements and fixtures?', ['pytest', 'pip', 'venv', 'black'], 'pytest finds test_*.py files and shows clear failure diffs.'),
    mc('x3', 'Your FastAPI endpoint calls a slow external API. Making the handler async def and awaiting an async HTTP client lets…', ['The server handle other requests while it waits', 'The external API answer faster', 'You skip error handling', 'The request bypass the network'], 'Waiting is not working: async frees the worker while it waits.', undefined, S),
  ],
  'hh-langs': [
    mc('x1', 'A goroutine waits forever on a channel nobody will ever send to. This is…', ['A goroutine leak: it stays in memory and never ends', 'Normal and free', 'A compile error', 'A deadlock that Go fixes automatically'], 'Use context cancellation or close the channel so goroutines can exit.', undefined, S),
    mc('x2', 'What does Go\'s select statement do?', ['Waits on several channel operations and runs whichever is ready first', 'Picks a random variable', 'Queries a database', 'Sorts a slice'], 'Often combined with a timeout or ctx.Done().', undefined, S),
    mc('x3', 'Two threads both run counter += 1 on the same variable, with no lock. What can happen?', ['Some increments get lost: a race condition', 'The counter is always right', 'Every language refuses to compile it', 'The counter doubles each time'], 'Read, add, write is three steps, not one. Guard shared state with a lock, or do not share it.', undefined, S),
  ],
  'hh-git': [
    mc('x1', 'An interviewer asks you to explain how you would get to know an unfamiliar codebase. A good answer starts with…', ['Run it, read the README and tests, follow one request through the code', 'Rewrite it in your favourite framework', 'Read every file alphabetically', 'Ask an AI to summarise it and stop there'], 'Code comprehension rounds are becoming common.'),
    mc('x2', 'What does git stash do?', ['Puts your uncommitted changes aside so you can come back to them later', 'Deletes your changes forever', 'Pushes to the remote', 'Creates a tag'], 'git stash pop brings them back.'),
  ],
  'lm-react': [
    mc('x1', 'Why must hooks only be called at the top level of a component (not inside if or loops)?', ['React relies on hooks being called in the same order on every render', 'It is just a style preference', 'Hooks are slower inside if', 'Browsers forbid it'], 'These are the Rules of Hooks; the linter enforces them.'),
    mc('x2', 'What is the difference between React Server Components and classic server-side rendering (SSR)?', ['Server Components run only on the server and send no JavaScript for themselves; SSR renders HTML on the server that is then hydrated with client code', 'They are the same thing', 'Server Components run in the browser', 'SSR sends no HTML'], 'Server Components can fetch data directly but cannot use state or effects.', undefined, S),
  ],
  'lm-hooks': [
    mc('x1', 'For server data (loading, caching, refetching), many React teams today prefer…', ['A data library like TanStack Query, or the framework\'s data loaders, over hand-written fetch effects', 'Fetching inside render', 'Storing everything in localStorage', 'A setInterval that polls every second'], 'They handle caching, retries and race conditions for you.', undefined, S),
    mc('x2', 'What does React 19\'s use() hook let you do?', ['Read the value of a promise or a context during render, suspending until it resolves', 'Replace every other hook', 'Run code after unmount', 'Define CSS'], 'Unlike other hooks, it can be called inside conditions.', undefined, S),
    mc('x3', 'useTransition helps by…', ['Marking an update as non-urgent so typing stays responsive while a heavy re-render happens', 'Animating CSS', 'Fetching data', 'Making state global'], 'Urgent updates (typing) win over transitions (filtering a big list).', undefined, S),
  ],
  'lm-angular': [
    mc('x1', 'In recent Angular, what does input() create?', ['A signal input: the child reads it like a signal, e.g. name()', 'An HTML input element', 'An Observable', 'A form control'], 'output() is its counterpart for events.'),
    mc('x2', 'Why did standalone components replace NgModules as the default?', ['Each component declares its own imports, so code is simpler and easier to lazy-load', 'NgModules were removed from TypeScript', 'Standalone components cannot use services', 'It is required by browsers'], 'Less boilerplate, clearer dependencies.'),
  ],
  'lm-signals': [
    mc('x1', 'What is "zoneless" Angular?', ['Change detection driven by signals and events instead of Zone.js patching every async API', 'Angular without components', 'Angular that runs only on the server', 'Angular without TypeScript'], 'Smaller bundles and more predictable updates.', undefined, S),
    mc('x2', 'In a zoneless app, a component pushes into a plain array field (not a signal) after a timer. What happens?', ['The view may not update, because nothing tells Angular the data changed', 'It always updates', 'Angular throws an error at compile time', 'The array becomes a signal automatically'], 'Keep view state in signals (and update them immutably).', undefined, S),
    mc('x3', 'When is a state library like NgRx worth its cost?', ['When many features share complex state and you need strict, traceable updates', 'In every small app from day one', 'Never', 'Only for CSS'], 'Signals and services cover a lot; reach for NgRx when the complexity is real.', undefined, S),
  ],
  'lm-tests': [
    mc('x1', 'What are Playwright fixtures?', ['Reusable setup (like page, or a logged-in user) injected into each test', 'Broken tests', 'CSS files', 'Browser extensions'], 'Custom fixtures keep tests short and isolated.', undefined, S),
    mc('x2', 'Many tests need a signed-in user. A fast, clean Playwright approach is…', ['Log in once in a setup step, save storageState, and reuse it in the tests', 'Type the password in every test through the UI', 'Share one browser tab across all tests', 'Skip auth checks in production'], 'Each test still gets its own fresh context.', undefined, S),
    mc('x3', 'Why can turning on test retries be risky?', ['Retries can hide flaky tests instead of fixing the cause', 'They make tests fail more', 'Playwright forbids them', 'They delete traces'], 'Use retries as a signal, and fix what they reveal.'),
  ],
  'rc-sql': [
    mc('x1', 'What is the difference between DELETE and TRUNCATE?', ['DELETE removes chosen rows (with WHERE); TRUNCATE empties the whole table quickly', 'They are identical', 'TRUNCATE deletes the database', 'DELETE cannot use WHERE'], 'Both are serious: be sure of what you remove.'),
    mc('x2', 'What does normalisation aim to do?', ['Store each fact once to avoid duplicated, inconsistent data', 'Make every table one column', 'Encrypt the database', 'Remove all indexes'], 'Denormalise later, on purpose, for read speed.'),
  ],
  'rc-pg': [
    mc('x1', 'What is PostgreSQL\'s default transaction isolation level?', ['READ COMMITTED', 'SERIALIZABLE', 'READ UNCOMMITTED', 'REPEATABLE READ'], 'SERIALIZABLE is the strongest; apps must retry on serialization failures.', undefined, S),
    mc('x2', 'Postgres uses MVCC. What does that mean when you update a row?', ['A new row version is written, and readers keep seeing the old version until they should see the new one', 'The table is locked for everyone', 'The old row is overwritten in place immediately', 'Updates are queued until night'], 'Readers do not block writers, and writers do not block readers.', undefined, S),
    mc('x3', 'Why does Postgres need VACUUM (usually autovacuum)?', ['To clean up dead row versions left by updates and deletes, preventing bloat', 'To back up the database', 'To create indexes', 'To compress network traffic'], 'Very long transactions can stop it from cleaning up.', undefined, S),
  ],
  'rc-queues': [
    mc('x1', 'Newer Kafka clusters manage their metadata with…', ['KRaft, Kafka\'s built-in consensus, instead of ZooKeeper', 'Redis', 'PostgreSQL', 'A cron job'], 'ZooKeeper mode has been phased out.', undefined, S),
    mc('x2', 'A Kafka topic has replication factor 3. What does that give you?', ['Each partition is copied to 3 brokers, so it survives a broker failure', 'Messages are delivered three times', 'Three topics are created', 'Consumers read three times faster'], 'In-sync replicas (ISR) are the copies that are up to date.', undefined, S),
    mc('x3', 'In RabbitMQ, a consumer\'s prefetch setting controls…', ['How many unacknowledged messages it may hold at once', 'How long messages live', 'Which exchange is used', 'The message size limit'], 'A small prefetch spreads work fairly between workers.', undefined, S),
  ],
  'rc-design': [
    mc('x1', 'In an interview, a "design a URL shortener" question mostly tests…', ['How you clarify requirements, choose storage and keys, and reason about scale and trade-offs', 'Whether you remember one perfect answer', 'Your typing speed', 'Your favourite framework'], 'Talk through choices out loud.'),
    mc('x2', 'Why put a CDN in front of a website\'s images?', ['Files are served from servers close to the user, faster and with less load on yours', 'It encrypts the database', 'It replaces the backend', 'It makes images larger'], 'Caching at the edge.'),
  ],
  'wh-docker': [
    mc('x1', 'What does a multi-stage Docker build achieve?', ['Build in a heavy stage, then copy only the result into a small runtime image', 'Runs several apps in one container', 'Builds images on several computers', 'Makes images mutable'], 'Compilers and test tools never reach production.', undefined, S),
    mc('x2', 'An image is unexpectedly huge. A good first command to see which layer is to blame?', ['docker history <image>', 'docker rm <image>', 'docker login', 'docker ps -a'], 'Then fix the step that adds the weight.', undefined, S),
    mc('x3', 'How do you use a secret (like a private package token) during a build without leaving it in the image?', ['A BuildKit secret mount (RUN --mount=type=secret …)', 'ENV TOKEN=… in the Dockerfile', 'COPY the token file and delete it in a later step', 'Put it in the image label'], 'A later delete still leaves it in an earlier layer.', undefined, S),
  ],
  'wh-k8s': [
    mc('x1', 'A Deployment rolls out a new version with the default strategy. What happens?', ['Pods are replaced gradually (a rolling update), so the app keeps serving', 'All Pods stop, then start again', 'Nothing until you delete the old Pods', 'The cluster restarts'], 'kubectl rollout undo goes back if it goes wrong.'),
    mc('x2', 'Why run PostgreSQL in a StatefulSet rather than a plain Deployment?', ['Each Pod keeps a stable name and its own persistent volume', 'StatefulSets are faster', 'Deployments cannot run databases at all', 'It avoids needing storage'], 'Stateful apps need stable identity and storage.', undefined, S),
    mc('x3', 'What does Kubernetes RBAC control?', ['Who (users, service accounts) may do what to which resources', 'How much CPU a Pod uses', 'Which image registry is used', 'The order Pods start'], 'Give each workload the least access it needs.', undefined, S),
  ],
  'wh-ai': [
    mc('x1', 'Some companies now allow AI assistants in coding interviews. What are they mostly looking at?', ['How you break down the problem, check the AI\'s output and fix what it gets wrong', 'How fast you can paste code', 'Whether you never type yourself', 'Which AI brand you prefer'], 'Judgment and verification are the skill.'),
    mc('x2', 'An agent wrote 400 lines you do not fully understand, and the tests pass. Before merging you should…', ['Read it until you can explain it, and simplify what you cannot', 'Merge: tests pass', 'Ask it to add more lines', 'Delete the tests'], 'If you cannot explain it, you cannot maintain it.'),
  ],
};
