import { activePath } from './index';
// Key items: owned once, never worn, never lost. The two co-op items come from Iterath,
// the wizard at the Cradle's first camp. Co-op itself needs the server (see docs/implementation-specs/001-coop-phantom-summoning.md).
export interface KeyItem { id: string; name: string; lore: string; use: string }

export const KEY_ITEMS: KeyItem[] = [
  {
    id: 'pyre',
    name: 'Pyre of __init__',
    lore: 'A small flame in blue and gold that never quite goes out. Every new thing begins with it.',
    use: 'Plant it at the entrance of a land you have reached. While it burns and you are idle, other wanderers can summon you into their world as a phantom.',
  },
  {
    id: 'mirror',
    name: 'Mirror of the REPL',
    lore: 'A hand mirror that answers whatever you show it, one line at a time.',
    use: 'Raise it at a land\'s entrance: the flames other wanderers planted there appear, and you can summon one of them into your world.',
  },
];
/** the same two items on the Angular path, as a Lamplit Ward hunter would carry them */
export const KEY_ITEMS_ANGULAR: KeyItem[] = [
  {
    id: 'pyre',
    name: 'Lantern of constructor()',
    lore: 'A small lantern of blue glass. Everything in the Ward is new until it has been lit once.',
    use: 'Light it in a land you have reached. While it burns and you are idle, other hunters can call you into their world as a phantom.',
  },
  {
    id: 'mirror',
    name: 'Glass of the Console',
    lore: 'A cracked hand glass that logs whatever you hold up to it.',
    use: 'Raise it in a land: the lanterns other hunters lit there appear, and you can call one of them into your world.',
  },
];
/** the same two items on the Neon Path, as a Tracer would carry them */
export const KEY_ITEMS_LLM: KeyItem[] = [
  {
    id: 'pyre',
    name: 'Beacon of <|bos|>',
    lore: 'A small cyan beacon shaped like the token that begins every sequence. Nothing is said until it is lit.',
    use: 'Switch it on in a district you have reached. While it glows and you are idle, other Tracers can call you into their city as a phantom.',
  },
  {
    id: 'mirror',
    name: 'Lens of the Shared Context',
    lore: 'A cracked visor lens. Through it, other people\'s beacons show up in the rain.',
    use: 'Raise it in a district: the beacons other Tracers lit there appear, and you can call one of them into your city.',
  },
];
/** Hearthwood's versions: a candle in the window, and a dewdrop to look through */
export const KEY_ITEMS_FOREST: KeyItem[] = [
  {
    id: 'pyre',
    name: 'Window Candle',
    lore: 'A stubby beeswax candle in a tin holder. In Hearthwood, a candle in the window means "come in, the kettle is on".',
    use: 'Light it in a realm you have reached. While it burns and you are idle, other travellers can invite you into their forest to help.',
  },
  {
    id: 'mirror',
    name: 'Dewdrop Lens',
    lore: 'A perfect morning dewdrop that never dries. Look through it and the whole wood shows where friends are waiting.',
    use: 'Hold it up in a realm: the candles other travellers lit there appear, and you can invite one of them to walk with you.',
  },
];
export const keyItemsFor = (path: string | undefined) => (path === 'angular' ? KEY_ITEMS_ANGULAR : path === 'llm' ? KEY_ITEMS_LLM : path === 'forest' ? KEY_ITEMS_FOREST : KEY_ITEMS);
export const keyItemById = (id: string, path?: string) => keyItemsFor(path).find(k => k.id === id);
/** the name of a key item on the path being played */
export const itemName = (id: 'pyre' | 'mirror') => keyItemById(id, activePath())?.name ?? id;
