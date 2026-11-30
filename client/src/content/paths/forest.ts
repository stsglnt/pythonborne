// Hearthwood's content, loaded as its own file (see loadPath() in content/index.ts).
import type { PathBundle } from '../bundle';
import { FOREST_REGIONS } from '../forest';
import { FOREST_SECRETS } from '../forest/secrets';

export const bundle: PathBundle = { regions: FOREST_REGIONS, brutal: {}, secrets: FOREST_SECRETS, writes: {}, extra: [] };
