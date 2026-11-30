// Vitest: load every path's content before the tests run (the game loads them on demand; see content/index.ts).
import { loadAllPaths } from './content';

await loadAllPaths();
