import type { Quest, Region } from './types';

/** A structured prompt to paste into Claude to learn a camp's topic (explanations only, no quiz). */
export function studyPrompt(q: Quest, region?: Region): string {
  const subject = region?.subject ?? 'Python';
  const study = q.study?.length ? q.study : q.covers;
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
