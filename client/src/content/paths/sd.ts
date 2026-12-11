// The Blueprint Path's content, loaded as its own file (see loadPath() in content/index.ts).
import type { PathBundle } from '../bundle';
import { SD_REGIONS } from '../sd';

export const bundle: PathBundle = { regions: SD_REGIONS, brutal: {}, secrets: [], writes: {}, extra: [] };
