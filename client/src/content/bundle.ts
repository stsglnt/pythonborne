// What one path brings when it is loaded (see loadPath() in content/index.ts).
import type { Region, Question, WriteQuestion } from './types';
import type { SecretPlace } from './secrets';

export interface PathBundle {
  regions: Region[];
  /** brutal sets by boss id (see game/difficulty.ts) */
  brutal: Record<string, Question[]>;
  /** the hidden places of this path's lands */
  secrets: SecretPlace[];
  /** write-it-yourself questions by camp id, added to that camp's `write` list */
  writes: Record<string, WriteQuestion[]>;
  /** questions that live outside the lands (the hidden city's wardens), and the land that owns them */
  extra: { region: string; qs: Question[] }[];
}
