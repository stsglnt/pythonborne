// The Neon Path's content, loaded as its own file (see loadPath() in content/index.ts).
import type { PathBundle } from '../bundle';
import { LLM_REGIONS } from '../llm';
import { LLM_BRUTAL } from '../llm/brutal';
import { LLM_SECRETS } from '../llm/secrets';

export const bundle: PathBundle = { regions: LLM_REGIONS, brutal: LLM_BRUTAL, secrets: LLM_SECRETS, writes: {}, extra: [] };
