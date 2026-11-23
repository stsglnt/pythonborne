// Hearthwood's skills matrix: what a well-rounded software engineer is expected to handle, by area,
// with the share of the game it takes and the camps that teach it. Built from what 2026 interview
// guides ask most (see docs/hearthwood-matrix.md). Shown in game as the Skills Map (campfire menu).
// Levels: "entry" = expected of a junior, "specialist" = expected of a solid mid-level engineer.

export interface MatrixItem { skill: string; level: 'entry' | 'specialist' }
export interface MatrixArea {
  id: string;
  name: string;
  /** target share of all questions in Hearthwood */
  weight: string;
  /** camps (and bosses) that teach and test this area */
  camps: string[];
  items: MatrixItem[];
}

const e = (skill: string): MatrixItem => ({ skill, level: 'entry' });
const s = (skill: string): MatrixItem => ({ skill, level: 'specialist' });

export const FOREST_MATRIX: MatrixArea[] = [
  { id: 'python', name: 'Python', weight: '≈17%', camps: ['hh-basics', 'hh-funcs', 'hh-idioms'], items: [
    e('Types, strings, f-strings, lists, dicts, truthiness, None'), e('Functions, default arguments, the mutable default trap'),
    e('Comprehensions, enumerate, zip'), e('Exceptions: try / except / finally, raising your own'),
    s('Decorators and generators (yield, lazy iteration)'), s('Context managers (with)'),
    e('Virtual environments, pip, requirements / pyproject'), s('Type hints and what they do (and do not) check'),
    s('async / await, when it helps; threads and the GIL'), e('pytest basics'),
  ] },
  { id: 'langs', name: 'Go and Rust, next to Python', weight: '≈5%', camps: ['hh-langs'], items: [
    e('Compiled vs interpreted, static vs dynamic typing'), e('Go: goroutines, channels, errors as values'),
    s('Go: select, goroutine leaks, cancellation'), s('Rust: ownership, borrowing, the borrow checker'),
    e('Rust: Result and Option'), s('Rust: sharing state across threads (Arc<Mutex<T>>)'), e('Choosing a language for the job'),
  ] },
  { id: 'react', name: 'React', weight: '≈10%', camps: ['lm-react', 'lm-hooks'], items: [
    e('Components, JSX, props, state (useState)'), e('Lists and keys, events, conditional rendering'), e('Rules of Hooks'),
    e('useEffect, dependencies and cleanup'), e('Lifting state up, context, controlled inputs'),
    s('useMemo / useCallback: when they help and when they do not'), s('Batched updates and updater functions'),
    s('React 19: use(), Server Components vs SSR, transitions'), s('Server data with TanStack Query or framework loaders'),
  ] },
  { id: 'angular', name: 'Angular', weight: '≈10%', camps: ['lm-angular', 'lm-signals'], items: [
    e('Components, templates, interpolation'), e('Control flow: @if, @for with track, @switch'),
    e('Inputs and outputs (input(), output())'), e('Services and dependency injection (inject())'), e('Standalone components'),
    s('Signals: signal, computed, effect'), s('RxJS: Observables, switchMap, the async pipe, toSignal'),
    s('OnPush and zoneless change detection'), s('When a state library (NgRx) is worth it'),
  ] },
  { id: 'testing', name: 'Testing and Playwright', weight: '≈3% Playwright, plus testing basics', camps: ['lm-tests'], items: [
    e('The testing pyramid: unit, integration, end-to-end'), e('Mocks and fakes'),
    e('Playwright locators by role, label and text'), e('Auto-waiting and web-first assertions'),
    s('Fixtures and storageState (log in once)'), s('Trace viewer'), e('Flaky tests: causes, and why retries can hide them'),
  ] },
  { id: 'data', name: 'Databases and infrastructure', weight: '≈20%', camps: ['rc-sql', 'rc-pg', 'rc-cache', 'rc-queues'], items: [
    e('SQL: SELECT, WHERE, JOIN, GROUP BY / HAVING, NULL'), e('Keys, normalisation, parameterised queries'),
    e('Indexes and their costs; EXPLAIN ANALYZE'), e('Transactions and ACID'),
    s('Postgres: isolation levels, MVCC, VACUUM'), s('N+1 queries, connection pools, migrations'),
    e('Redis: key-value, TTL, cache-aside, invalidation'), s('Cache stampedes, sorted sets, NoSQL vs relational'),
    e('Why queues; RabbitMQ acks, dead-letter queues'), s('Kafka: partitions, ordering by key, consumer groups, replication, KRaft'),
    e('At-least-once delivery and idempotent consumers'),
  ] },
  { id: 'design', name: 'Software engineering and design', weight: '≈10%', camps: ['hh-git', 'rc-design'], items: [
    e('Git: branches, pull requests, merge vs rebase, conflicts'), e('Kind, specific code review'),
    e('Reading an unfamiliar codebase'), e('HTTP methods, status codes, REST'), e('Idempotency'),
    e('Monolith first; when to split services'), e('Stateless services, load balancers, CDNs, rate limiting'),
    s('System design interviews: clarify, choose, trade off'),
  ] },
  { id: 'devops', name: 'DevOps and Kubernetes', weight: '≈15%', camps: ['wh-docker', 'wh-k8s', 'wh-ops'], items: [
    e('Images vs containers, Dockerfile, layer caching'), s('Multi-stage builds, build secrets, docker history'),
    e('docker compose; CI and CD pipelines'), e('Pods, Deployments, Services, kubectl'),
    e('ConfigMaps and Secrets'), s('Readiness and liveness probes, rolling updates'),
    s('StatefulSets, RBAC, autoscaling'), e('Logs, metrics, traces; good alerts; p95 latency'),
    e('Infrastructure as code, managed services, rollbacks'),
  ] },
  { id: 'llm', name: 'How LLMs work', weight: '≈5%', camps: ['wh-llm'], items: [
    e('Tokens and next-token prediction'), e('Context window, temperature'), e('Hallucinations and how to reduce them'),
    s('Embeddings and retrieval-augmented generation (RAG)'),
  ] },
  { id: 'ai', name: 'AI coding tools', weight: '≈5%', camps: ['wh-ai'], items: [
    e('Coding agents: Claude Code, Codex'), e('Project instruction files: CLAUDE.md, AGENTS.md'),
    e('Plan first, small steps, run the tests'), e('Review every AI diff; you own what you merge'),
    s('Safety: approve risky commands, keep secrets out, check suggested packages exist'),
    s('AI-assisted interviews: decompose, verify, fix'),
  ] },
  { id: 'craft', name: 'Life and craft (hidden glades)', weight: 'bonus', camps: [], items: [
    e('Rest, breaks and a sustainable pace'), e('Blameless postmortems and psychological safety'),
    e('Learning well: spaced repetition, retrieval practice'), e('Security habits: password managers, 2FA, least privilege, backups'),
  ] },
];
