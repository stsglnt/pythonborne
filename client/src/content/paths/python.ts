// The Python path's content, loaded as its own file (see loadPath() in content/index.ts).
import type { PathBundle } from '../bundle';
import { pythonCore } from '../python-core';
import { deepPython } from '../deep-python';
import { webServices } from '../web-services';
import { fastapiRegion } from '../fastapi';
import { rdbms } from '../rdbms';
import { nosql } from '../nosql';
import { workshop } from '../workshop';
import { design } from '../design';
import { sky } from '../sky';
import { WRITES } from '../writes';
import { LEGACY_QS, LEGACY_HARD, LEGACY_WRITES } from '../legacy';
import { PY_BRUTAL } from '../brutal';
import { PY_SECRETS } from '../secrets';

export const bundle: PathBundle = {
  regions: [pythonCore, deepPython, webServices, fastapiRegion, rdbms, nosql, workshop, design, sky],
  brutal: PY_BRUTAL,
  secrets: PY_SECRETS,
  writes: WRITES,
  // the Eternal City below the Cradle
  extra: [{ region: 'python-core', qs: [...LEGACY_QS, ...LEGACY_HARD, ...LEGACY_WRITES] }],
};
