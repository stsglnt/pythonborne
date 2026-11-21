// Compact helpers for writing content. Convention: the FIRST option is the correct one
// (options are shuffled at runtime).
import type { McqQuestion, OrderQuestion, Quest, Boss, Question, Level } from './types';

export const mc = (id: string, q: string, options: string[], explain: string, code?: string, level?: Level): McqQuestion =>
  ({ id, type: 'mcq', q, options, answer: 0, explain, ...(code ? { code } : {}), ...(level ? { level } : {}) });

export const hard = (id: string, q: string, options: string[], explain: string, code?: string, level?: Level): McqQuestion =>
  ({ ...mc(id, q, options, explain, code, level), tier: 'hard' });

export const order = (id: string, q: string, lines: string[], explain: string, level?: Level): OrderQuestion =>
  ({ id, type: 'order', q, lines, explain, tier: 'hard', ...(level ? { level } : {}) });

/** A camp. x/y are 0: the map generator places camps automatically. */
export const camp = (id: string, enemy: string, topic: string, covers: string[], sprite: Quest['sprite'], study: string[], questions: Question[], level?: Level): Quest =>
  ({ id, enemy, topic, covers, sprite, study, x: 0, y: 0, questions: questions.map(q => ({ ...q, id: `${id}.${q.id}`, level: q.level ?? level })) });

export const boss = (id: string, name: string, title: string, sprite: Boss['sprite'], intro: string, pools: string[], hardQs: Question[], hp = 220, hit = 32): Boss =>
  ({ id, name, title, sprite, intro, pools, hard: hardQs.map(q => ({ ...q, id: `${id}.${q.id}` })), hp, hit, x: 32, y: 5 });
