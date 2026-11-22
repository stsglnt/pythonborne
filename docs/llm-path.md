# The Neon Path: skills matrix and world design

The third path (`llm` in code). A rain-soaked, retro-future megacity where synthetic people walk
the streets and the hunter is a **Tracer**. The mood borrows from old neon-noir films (rain, neon
kanji-style signs, noodle stalls, flying cars, a corporate ziggurat above the smog), but every
name, character and line is original.

Same mechanics as the other paths: camps, forges (Python, run by Pyodide), bosses with brutal
sets, field bosses, one hidden grove, a hidden place per land, wanderers, shrines, chests and tips,
co-op (Beacon / Lens instead of Pyre / Mirror), its own gear, looks, ranks, finale and leaderboard.

## Sources the matrix follows

- Andrej Karpathy: *Intro to Large Language Models* (2023), *Let's build GPT* and *Let's build the
  GPT tokenizer* (nanoGPT, minbpe), *Deep Dive into LLMs like ChatGPT* and *How I use LLMs* (2025),
  *Software 3.0* talk (2025: LLMs as a new kind of computer, partial autonomy, the autonomy slider,
  keeping AI "on a leash", generation/verification loop), "vibe coding", "jagged intelligence",
  "context engineering", micrograd, llm.c, nanochat, and the **LLM Wiki** gist (2026: a persistent,
  LLM-maintained markdown wiki instead of re-deriving answers with RAG each time; raw sources /
  wiki / schema; ingest, query, lint; `index.md` and `log.md`).
- Anthropic: prompt engineering guide (be clear and direct, examples, XML tags, roles, let the
  model think, chain prompts, long-context tips), *Building effective agents* (workflows vs agents,
  the five patterns), *Effective context engineering for AI agents*, *Writing effective tools for
  agents*, *Contextual Retrieval*, Model Context Protocol, tool use, prompt caching, batch API,
  Claude Code best practices (CLAUDE.md, explore → plan → code → commit, verification, subagents,
  hooks, skills, headless mode, permissions).
- OpenAI Codex and the AGENTS.md convention, and general LLMOps practice (evals, tracing,
  guardrails, prompt injection and the "lethal trifecta").

## The matrix

Levels: **entry** (everyone using LLMs at work should know it), **specialist** (an engineer who
builds with LLMs), **expert** (the person the team asks).

| Area | Entry | Specialist | Expert |
|---|---|---|---|
| How LLMs work | next-token prediction, tokens, context window, knowledge cutoff, base vs assistant model | pretraining → SFT → RLHF pipeline, sampling (temperature, top-p), why outputs vary | transformer internals (attention, Q/K/V, causal mask, RoPE), scaling laws, KV cache |
| Limits | hallucination, letter counting, stale knowledge | jagged intelligence, sycophancy, lost-in-the-middle, reversal curse | reward hacking, eval contamination, why RL makes models confident |
| Prompting | be specific, give context and the goal, examples | XML structure, roles/system prompts, output formats, step-by-step thinking, prompt chaining | prompt as code: versioned, tested by evals, cached prefixes |
| Daily use | choosing a model, thinking models, search/tools, file upload, privacy | deep research, code interpreter, multimodal input, memory and projects | building your own personal knowledge base (LLM Wiki pattern) |
| AI-assisted coding | vibe coding vs engineering, review every diff, tests, git checkpoints | CLAUDE.md / AGENTS.md, plan first, small steps, give the agent a way to verify | subagents, parallel agents in worktrees, hooks, skills, headless runs in CI, the autonomy slider |
| API basics | messages and roles, stateless calls, tokens = cost | stop reasons, max tokens, streaming, rate limits, retries with backoff | prompt caching, batch API, structured outputs, model routing |
| Context engineering | the context window is finite and shared | context rot, compaction, notes/memory files, just-in-time retrieval | subagent isolation, context budgets for long-running agents |
| Retrieval | embeddings = meaning as vectors, cosine similarity | chunking, overlap, hybrid BM25 + vectors, reranking, citations | contextual retrieval, retrieval evals (recall@k), when a compiled wiki beats RAG |
| Tools and MCP | a model can call functions you describe | tool loop (tool_use → tool_result), JSON schema, tool descriptions, errors as feedback | designing tools for agents, MCP servers/clients, tool poisoning |
| Agents | workflow vs agent | prompt chaining, routing, parallelization, orchestrator-workers, evaluator-optimizer; start simple | stopping conditions, human checkpoints, cost and failure control |
| Evals | test outputs before shipping | code-graded checks, LLM-as-judge with rubrics, regression suites | eval-driven development, pass@k, judge bias, overfitting to the eval |
| Training and adaptation | pretraining vs fine-tuning | prompt vs RAG vs fine-tune, LoRA, distillation, open weights vs API | SFT data, DPO, RL with verifiable rewards, reasoning models |
| Inference and cost | bigger is slower and pricier | quantization, batching, latency (time to first token), caching | speculative decoding, throughput vs latency trade-offs |
| Security and safety | never paste secrets, verify outputs | prompt injection (direct and indirect), least privilege, sandboxing | the lethal trifecta, output validation, exfiltration paths, red-teaming |
| Production | log prompts and outputs | tracing, fallbacks, pinned model versions, cost dashboards | guardrails as layers, canaries for prompt changes, incident response for model regressions |

## The three realms

### 1. The Rainline (`ai-rain`): LLM Foundations and Daily Practice (entry → specialist)
Neon signs over flooded streets, noodle stalls, holographic billboards, synthetic hawkers.
Camps: tokens, how a model is made, sampling and limits of the window, hallucination and jagged
intelligence, prompting fundamentals, structured prompting, using LLMs day to day, AI-assisted
coding basics, the API. Forge: a BPE merge, softmax with temperature, trimming a chat to a budget.
- Field boss: **The Token Hawker**. Hidden grove: **The Jagged One** (gives the Glidecar).
- Great enemy: **Mirrorface, the Confident Liar**.
- Hidden place: *The Billboard Stairwell* → **The Ad That Answers** (judgment: when to trust a model).

### 2. The Memory Vaults (`ai-vaults`): Context, Retrieval, Tools and Agents (specialist)
An underground archive of implanted memories: CRT walls, cyan holograms, humming cold storage.
Camps: context engineering, embeddings, RAG, the LLM Wiki pattern, tool use, MCP, agent patterns,
evals. Forge: top-k retrieval by cosine similarity, chunking with overlap, an agent loop.
- Field boss: **The Drowned Middle**. Great enemy: **Mnemos, the Memory Forger**.
- Hidden place: *The Interview Room* → **The Lantern Examiner** (evals and product judgment).

### 3. The Maker's Ziggurat (`ai-spire`): Inside the Machine, Into Production (specialist → expert)
The golden pyramid of the company that grows synthetic minds, above the smog.
Camps: transformer internals, pretraining, post-training, inference, adapting models, security,
production, agentic engineering at scale. Forge: one attention head, retries with backoff, cost of
a call with cache reads.
- Field boss: **The Reward Hacker**. Great enemy: **Paragon, the Last Model**.
- Hidden place: *The Dreaming Floor* → **Elegy, the Synth Who Dreamed** (alignment,
  interpretability, responsible use).

## Naming notes

The Tracer, simulants ("sims"), the Glidecar, the Neon Courser, the Beacon of `<|bos|>` and the
Lens of the Shared Context are original. No names, places or lines are taken from any film.
