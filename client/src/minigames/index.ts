import type { MiniGame } from './core';
import { GAMES_A } from './games-a';
import { GAMES_B } from './games-b';
import { GAMES_C } from './games-c';
import { GAMES_NG } from './games-ng';
import { GAMES_AI } from './games-ai';
import { GAMES_FOREST } from './games-forest';

/** every mini-game, two per land: 18 on the Python path, 16 on the Angular path, 6 on the Neon Path, 8 in Hearthwood */
export const MINIGAMES: MiniGame[] = [...GAMES_A, ...GAMES_B, ...GAMES_C, ...GAMES_NG, ...GAMES_AI, ...GAMES_FOREST];
import { regions } from '../content';
/** the mini-games of the path being played */
export const pathGames = () => MINIGAMES.filter(g => regions.some(r => r.id === g.region));
export const miniById = (id: string) => MINIGAMES.find(g => g.id === id);
export { playMini, medalFor, MEDALS, MEDAL_COLORS } from './core';
export type { MiniGame } from './core';
