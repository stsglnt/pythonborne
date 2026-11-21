import type { MiniGame } from './core';
import { GAMES_A } from './games-a';
import { GAMES_B } from './games-b';
import { GAMES_C } from './games-c';

/** all 18 mini-games, two per region */
export const MINIGAMES: MiniGame[] = [...GAMES_A, ...GAMES_B, ...GAMES_C];
export const miniById = (id: string) => MINIGAMES.find(g => g.id === id);
export { playMini, medalFor, MEDALS, MEDAL_COLORS } from './core';
export type { MiniGame } from './core';
