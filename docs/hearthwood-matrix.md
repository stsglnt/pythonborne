# Hearthwood skills matrix

What a well-rounded software engineer is expected to handle, used to write and check Hearthwood's
questions. The same matrix is in code (`client/src/content/forest/matrix.ts`) and shown in game as the
**Skills Map** (menu), with progress per area.

Levels: **junior** = the floor every engineer should have; **mid-level** = where Hearthwood takes you.
Built in November 2026 from what current interview guides ask most often (sources at the end). They are
prep guides, not official company material, so the matrix sticks to topics that most of them agree on.

## Python (≈17%) · camps `hh-basics`, `hh-funcs`, `hh-idioms`
- junior: types, strings, f-strings, lists, dicts, truthiness, None
- junior: functions, default arguments, the mutable default trap
- junior: comprehensions, enumerate, zip; exceptions (try / except / finally, raise)
- mid-level: decorators and generators; context managers (`with`)
- junior: virtual environments, pip, requirements / pyproject; pytest basics
- mid-level: type hints (what they do and do not check); async / await, threads and the GIL

## Go, and ideas every language shares (≈5%) · camp `hh-langs`
- junior: compiled vs interpreted, static vs dynamic typing; Go goroutines, channels, errors as values; stacks, queues and hash maps
- mid-level: Go `select`, goroutine leaks, cancellation; Big O and binary search; race conditions and locks; profile before optimising
- Languages in Hearthwood: Python and JavaScript/TypeScript, some Go. No other languages; everything else is general computer science that applies to any language.

## React (≈10%) · camps `lm-react`, `lm-hooks`
- junior: components, JSX, props, state; lists and keys; events; Rules of Hooks; useEffect deps and cleanup; lifting state, context, controlled inputs
- mid-level: useMemo / useCallback (when they help, when not); batched updates; React 19 `use()`, Server Components vs SSR, transitions; server data with TanStack Query or framework loaders

## Angular (≈10%) · camps `lm-angular`, `lm-signals`
- junior: components, templates, `@if` / `@for` with track; `input()` / `output()`; services and `inject()`; standalone components
- mid-level: signals (signal, computed, effect); RxJS (switchMap, async pipe, toSignal); OnPush and zoneless change detection; when NgRx is worth it

## Testing and Playwright (≈3% Playwright) · camp `lm-tests`
- junior: testing pyramid, mocks and fakes; locators by role, label, text; auto-waiting and web-first assertions; flaky tests and why retries hide them
- mid-level: fixtures and storageState; trace viewer

## Databases and infrastructure (≈20%) · camps `rc-sql`, `rc-pg`, `rc-cache`, `rc-queues`
- junior: SELECT, WHERE, JOIN, GROUP BY / HAVING, NULL; keys, normalisation, parameterised queries; indexes, EXPLAIN ANALYZE; transactions and ACID
- mid-level: Postgres isolation levels, MVCC, VACUUM; N+1, connection pools, migrations
- junior: Redis key-value, TTL, cache-aside, invalidation
- mid-level: cache stampedes, sorted sets, NoSQL vs relational
- junior: why queues; RabbitMQ acks, dead-letter queues; at-least-once and idempotent consumers
- mid-level: Kafka partitions, ordering by key, consumer groups, replication and in-sync replicas, KRaft; RabbitMQ prefetch

## Software engineering and design (≈10%) · camps `hh-git`, `rc-design`
- junior: git branches, pull requests, merge vs rebase, conflicts; kind code review; reading an unfamiliar codebase
- junior: HTTP methods, status codes, REST, idempotency; monolith first; stateless services, load balancers, CDNs, rate limiting
- mid-level: system design interviews (clarify, choose, trade off)

## DevOps and Kubernetes (≈15%) · camps `wh-docker`, `wh-k8s`, `wh-ops`
- junior: images vs containers, Dockerfile, layer caching; compose; CI and CD
- mid-level: multi-stage builds, build secrets, `docker history`
- junior: Pods, Deployments, Services, kubectl; ConfigMaps and Secrets
- mid-level: readiness and liveness probes, rolling updates; StatefulSets, RBAC, autoscaling
- junior: logs, metrics, traces; good alerts; p95 latency; infrastructure as code, managed services, rollbacks

## How LLMs work (≈5%) · camp `wh-llm`
- junior: tokens and next-token prediction; context window, temperature; hallucinations
- mid-level: embeddings and RAG

## AI coding tools (≈5%) · camp `wh-ai`
- junior: coding agents (Claude Code, Codex); CLAUDE.md and AGENTS.md; plan first, small steps, run the tests; review every AI diff
- mid-level: safety (approve risky commands, keep secrets out, check suggested packages exist); AI-assisted interviews (decompose, verify, fix)

## Life and craft (bonus) · the four hidden glades, Hearth Wisdom tips
- rest, breaks, a sustainable pace; blameless postmortems and psychological safety; learning well (spaced repetition, retrieval practice); security habits (password manager, 2FA, least privilege, backups)

## Sources (November 2026 research)
- Python: [Jobrise mid-level 2026](https://jobrise.io/en/blog/python-interview-questions-mid-level-2026/), [DataCamp](https://datacamp.com/blog/top-python-interview-questions-and-answers), [Toptal](https://www.toptal.com/developers/python/interview-questions)
- React: [GreatFrontEnd 2026](https://www.greatfrontend.com/zh-CN/blog/100-react-interview-questions-straight-from-ex-interviewers), [DEV: 40 questions 2026](https://dev.to/aissenceai/40-react-interview-questions-top-tech-companies-are-asking-in-2026-2d06), [roadmap.sh](https://roadmap.sh/questions/react)
- Angular: [Arc.dev 2026](https://arc.dev/employer-blog/angular-interview-questions-from-fundamentals-to-senior-level-scenarios/), [GreatFrontEnd senior Angular](https://www.greatfrontend.com/blog/senior-angular-developer-interview-questions-advanced-topics-and-answers), [DEV: senior Angular 2026](https://dev.to/cristiansifuentes/senior-angular-interview-questions-2026-architecture-signals-rxjs-and-the-real-senior-bar-4bej)
- Kubernetes: [DataCamp](https://www.datacamp.com/blog/kubernetes-interview-questions), [roadmap.sh](https://roadmap.sh/questions/kubernetes), [Jobrise CKA 2026](https://jobrise.io/en/blog/kubernetes-interview-questions-cka-2026/)
- Docker and CI: [KodeKloud](https://kodekloud.com/blog/docker-interview-questions/), [Dataquest 2026](https://www.dataquest.io/blog/docker-interview-questions-and-answers), [DEV: questions I got asked in 2026](https://dev.to/opscanopy/14-docker-interview-questions-i-actually-got-asked-in-2026-and-how-id-answer-them-239a)
- PostgreSQL: [PracHub](https://prachub.com/resources/postgresql-interview-questions-mvcc-indexes-query-plans-and-transactions), [GoLinuxCloud](https://www.golinuxcloud.com/postgresql-interview-questions/)
- Kafka and RabbitMQ: [GoLinuxCloud Kafka](https://www.golinuxcloud.com/kafka-interview-questions/), [DataCamp Kafka](https://www.datacamp.com/blog/kafka-interview-questions), [Kafka or RabbitMQ in 9 system design interviews](https://levelup.gitconnected.com/i-was-asked-kafka-or-rabbitmq-in-9-system-design-interviews-07980ee1115c)
- Playwright: [TestDino 2026](https://testdino.com/blog/playwright-interview-questions-answers-2026), [InterviewBit](https://www.interviewbit.com/playwright-interview-questions-answers/)
- Go: [interviewing.io Go](https://interviewing.io/go-interview-questions)
- AI tools in interviews: [IEEE Spectrum](https://spectrum.ieee.org/ai-tools-interviews), [Northeastern: Google's AI-assisted interview](https://careers.northeastern.edu/blog/2026/05/13/googles-ai-assisted-coding-interview-2026-guide/), [Second Talent: AI-native engineer](https://www.secondtalent.com/interview-guide/ai-native-engineer/)
