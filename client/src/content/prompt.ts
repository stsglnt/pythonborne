import type { Quest, Region } from './types';
import { pathOfRegion } from './index';

/** A structured prompt to paste into any AI assistant to learn a camp's topic (explanations only, no quiz). */
export function studyPrompt(q: Quest, region?: Region): string {
  const study = q.study?.length ? q.study : q.covers;
  if (region && pathOfRegion(region.id) === 'angular') return frontendPrompt(q, region.subject ?? 'Angular', study);
  if (region && pathOfRegion(region.id) === 'llm') return aiPrompt(q, region.subject ?? 'LLM engineering', study);
  if (region && pathOfRegion(region.id) === 'forest') return forestPrompt(q, region.subject ?? 'software engineering', study);
  const subject = region?.subject ?? 'Python';
  return `You are an expert ${subject} mentor. Teach me the topic below so that I understand it deeply and can use it in real backend code.

About me:
- I'm a frontend developer, fluent in TypeScript and Angular, on my way to full-stack (Python + FastAPI + Angular).
- I know programming fundamentals well. Skip generic basics and focus on how Python does things, especially where it differs from TypeScript/JavaScript.
- I use Python 3.12+.

Topic: ${q.topic}
Matrix items: ${q.covers.join('; ')}

Key concepts to cover:
${study.map(s => `- ${s}`).join('\n')}

Structure your answer exactly like this:
1. Big picture: what this is and why it matters for a backend developer (3-4 sentences).
2. Core concepts: for each key concept, a tight explanation plus a minimal runnable example (Python, SQL or config as fits), with the output shown in a comment.
3. Coming from TypeScript/Angular: a table mapping what I already know from the frontend world to the equivalents for this topic, with notes on behaviour differences.
4. Gotchas: the common mistakes and surprising behaviours, each with a one-line fix.
5. How the pros do it: how an experienced backend engineer applies this, and what to avoid.
6. Real-world use: one short, realistic backend-flavoured example (API handler, data processing, config, etc.) that combines several concepts.
7. Cheat sheet: a compact summary I can save.

Rules:
- Do NOT quiz me, and don't end with practice questions or exercises. I test myself separately.
- Prefer code over prose, keep explanations concise, and use realistic names instead of foo/bar.`;
}

/** the Angular path's version: the same structure, aimed at a frontend developer */
function frontendPrompt(q: Quest, subject: string, study: string[]): string {
  return `You are an expert ${subject} mentor. Teach me the topic below so that I understand it deeply and can use it in real frontend code.

About me:
- I'm a frontend developer working with TypeScript and Angular, aiming for a senior level.
- I know programming fundamentals well. Skip generic basics and focus on how things really work and where they surprise people.
- I use current versions: modern JavaScript, TypeScript in strict mode, and Angular 21+ (standalone components, signals, zoneless by default).

Topic: ${q.topic}
Matrix items: ${q.covers.join('; ')}

Key concepts to cover:
${study.map(s => `- ${s}`).join('\n')}

Structure your answer exactly like this:
1. Big picture: what this is and why it matters for a frontend developer (3-4 sentences).
2. Core concepts: for each key concept, a tight explanation plus a minimal runnable example (JavaScript, TypeScript, HTML/CSS or config as fits), with the output shown in a comment.
3. Under the hood: what the browser, the JavaScript engine or Angular actually does here, and the older patterns this replaces.
4. Gotchas: the common mistakes and surprising behaviours, each with a one-line fix.
5. How the pros do it: how an experienced frontend engineer applies this, and what to avoid.
6. Real-world use: one short, realistic example (a component, service, test or config) that combines several concepts.
7. Cheat sheet: a compact summary I can save.

Rules:
- Do NOT quiz me, and don't end with practice questions or exercises. I test myself separately.
- Prefer code over prose, keep explanations concise, and use realistic names instead of foo/bar.`;
}

/** the Neon Path's version: aimed at a full-stack developer becoming an AI engineer */
function aiPrompt(q: Quest, subject: string, study: string[]): string {
  return `You are an expert AI engineer and mentor (${subject}). Teach me the topic below so that I understand it deeply and can apply it when building and using LLM-powered software.

About me:
- I'm a full-stack developer (TypeScript/Angular on the frontend, Python/FastAPI and SQL on the backend) becoming an AI engineer.
- I use LLMs and coding agents daily; I want to understand how they work and the current best practices, not marketing.

Topic: ${q.topic}
Matrix items: ${q.covers.join('; ')}

Key concepts to cover:
${study.map(s => `- ${s}`).join('\n')}

Structure your answer exactly like this:
1. Big picture: what this is and why it matters for someone building with LLMs (3-4 sentences).
2. Core concepts: for each key concept, a tight explanation, plus a minimal example (a prompt, a short Python snippet, or a diagram in text) where it helps.
3. Best practices: what the official guidance (model providers' docs) and experienced practitioners recommend today, and why.
4. Gotchas: common mistakes and misconceptions, each with a one-line fix.
5. Real-world use: one short, realistic scenario (a feature, an agent, a pipeline) that combines several concepts.
6. Go deeper: the original papers, talks or docs worth reading next.
7. Cheat sheet: a compact summary I can save.

Rules:
- Do NOT quiz me, and don't end with practice questions or exercises. I test myself separately.
- Be concrete and current; say clearly when something is uncertain or changes quickly.`;
}

/** Hearthwood's version: a friendly, broad software engineering mentor */
function forestPrompt(q: Quest, subject: string, study: string[]): string {
  return `You are a friendly, patient software engineering mentor (${subject}). Teach me the topic below so I understand it well enough to use it at work.

About me:
- I'm on my way to becoming a well-rounded software engineer: Python and full-stack web (React or Angular), databases and infrastructure, DevOps, and working with AI tools.
- I like clear explanations with small, practical examples.

Topic: ${q.topic}
Matrix items: ${q.covers.join('; ')}

Key concepts to cover:
${study.map(s => `- ${s}`).join('\n')}

Structure your answer exactly like this:
1. Big picture: what this is and why it matters, in 3-4 friendly sentences.
2. Core concepts: for each key concept, a short explanation and a minimal example (code, a command, or a small diagram in text).
3. Good habits: what experienced engineers do, and why.
4. Common mistakes: each with a one-line fix.
5. A tiny real-world story that uses several of the concepts together.
6. Where to read more: the official docs or one great article.
7. Cheat sheet: a compact summary I can save.

Rules:
- Do NOT quiz me, and don't end with practice questions or exercises. I test myself separately.
- Keep it warm and plain; avoid jargon unless you explain it.`;
}
