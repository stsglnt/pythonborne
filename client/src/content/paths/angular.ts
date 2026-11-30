// The Angular path's content, loaded as its own file (see loadPath() in content/index.ts).
import type { PathBundle } from '../bundle';
import { ANGULAR_REGIONS } from '../angular';
import { ANGULAR_BRUTAL } from '../angular/brutal';
import { ANGULAR_SECRETS } from '../angular/secrets';
import { OW_QS, OW_HARD } from '../angular/oldward';

export const bundle: PathBundle = {
  regions: ANGULAR_REGIONS,
  brutal: ANGULAR_BRUTAL,
  secrets: ANGULAR_SECRETS,
  writes: {},
  // the Old Ward below the Lamplit Ward
  extra: [{ region: 'js-core', qs: [...OW_QS, ...OW_HARD] }],
};
