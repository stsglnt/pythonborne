// Key items: owned once, never worn, never lost. The two co-op items come from Iterath,
// the wizard at the Cradle's first camp. Co-op itself needs the server (see docs/coop-spec.md).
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
export const keyItemById = (id: string) => KEY_ITEMS.find(k => k.id === id);
