import { canvas, drawRows, rng, shade, strip, type Palette } from './pixel';
import { drawBespoke, registerBespoke } from './bosses';
import { BESPOKE_NG } from './bosses-ng';
import { BESPOKE_AI } from './bosses-ai';
import { BESPOKE_FOREST } from './bosses-forest';
import { BESPOKE_SD } from './bosses-sd';
registerBespoke(BESPOKE_NG);
registerBespoke(BESPOKE_AI);
registerBespoke(BESPOKE_FOREST);
registerBespoke(BESPOKE_SD);

// ---------- Tiles ----------
export const T = {
  GRASS: 0, GRASS2: 1, FLOWERS: 2, DIRT: 3, DIRT2: 4, TREE: 5, TREE2: 6,
  WATER: 7, ROCK: 8, STONE: 9, STONE2: 10, WALL: 11, BUSH: 12, WATER2: 13,
  TREE_DEAD: 14, ROCK_CRACKED: 15, STUMP: 16, RUBBLE: 17, POISON: 18,
} as const;
export const BLOCKED = [T.TREE, T.TREE2, T.WATER, T.WATER2, T.ROCK, T.WALL, T.BUSH, T.TREE_DEAD, T.ROCK_CRACKED];
export const TILE_COUNT = 19;

const C = {
  grass: '#4a7a3a', grassD: '#3b6530', grassL: '#5f9246',
  dirt: '#9a7a52', dirtD: '#7f6342', dirtL: '#b2926a',
  leaf: '#2f5a2c', leafD: '#1f3f20', leafL: '#4c8040',
  water: '#2f5f8f', waterL: '#5b8fc0', waterD: '#244a72',
  rock: '#7d7f86', rockD: '#55575e', rockL: '#a3a6ad',
  stone: '#5c5866', stoneD: '#46434f', stoneL: '#726e7d',
  outline: '#151018',
};

function noise(ctx: CanvasRenderingContext2D, ox: number, base: string, dots: [string, number][], seed: number) {
  ctx.fillStyle = base; ctx.fillRect(ox, 0, 16, 16);
  const r = rng(seed);
  for (const [col, n] of dots) {
    ctx.fillStyle = col;
    for (let i = 0; i < n; i++) ctx.fillRect(ox + Math.floor(r() * 16), Math.floor(r() * 16), 1, 1);
  }
}

function blob(ctx: CanvasRenderingContext2D, ox: number, cx: number, cy: number, rad: number, base: string, dark: string, light: string, seed: number) {
  const r = rng(seed);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const dx = x - cx + 0.5, dy = y - cy + 0.5;
    const d = Math.sqrt(dx * dx + dy * dy) + (r() - 0.5) * 0.9;
    if (d > rad) continue;
    let col = base;
    if (d > rad - 1.1) col = C.outline;
    else if (dx + dy > rad * 0.55) col = dark;
    else if (dx + dy < -rad * 0.6 && r() > 0.3) col = light;
    else if (r() > 0.85) col = dark;
    ctx.fillStyle = col; ctx.fillRect(ox + x, y, 1, 1);
  }
}

function drawTileset(ctx: CanvasRenderingContext2D, P: typeof C, ox0: number, flowers: string[], cosy = false) {
  ctx.save();
  ctx.translate(ox0, 0);
  const base = ctx;
  void base;
  const grass = (i: number, seed: number) => noise(ctx, i * 16, P.grass, [[P.grassD, 18], [P.grassL, 10]], seed);
  grass(T.GRASS, 1);
  grass(T.GRASS2, 2);
  // tufts
  ctx.fillStyle = P.grassL;
  [[3, 4], [4, 3], [5, 4], [10, 11], [11, 10], [12, 11]].forEach(([x, y]) => ctx.fillRect(16 * T.GRASS2 + x, y, 1, 1));
  grass(T.FLOWERS, 3);
  const fr = rng(9);
  for (let i = 0; i < 5; i++) {
    const x = 16 * T.FLOWERS + 2 + Math.floor(fr() * 12), y = 2 + Math.floor(fr() * 12);
    ctx.fillStyle = flowers[i % 3];
    ctx.fillRect(x, y, 1, 1); ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x, y + 1, 1, 1);
    ctx.fillStyle = '#c8a040'; ctx.fillRect(x, y, 1, 1);
  }
  noise(ctx, 16 * T.DIRT, P.dirt, [[P.dirtD, 20], [P.dirtL, 12]], 4);
  noise(ctx, 16 * T.DIRT2, P.dirt, [[P.dirtD, 14], [P.dirtL, 8]], 5);
  ctx.fillStyle = P.rockL; [[4, 5], [11, 9], [7, 13]].forEach(([x, y]) => ctx.fillRect(16 * T.DIRT2 + x, y, 2, 1));
  // trees: grass under, round canopy
  grass(T.TREE, 6); blob(ctx, 16 * T.TREE, 8, 8, 8.2, P.leaf, P.leafD, P.leafL, 11);
  grass(T.TREE2, 7); blob(ctx, 16 * T.TREE2, 8, 7.5, 7.6, shade(P.leaf, 8), P.leafD, shade(P.leafL, 10), 12);
  // water
  noise(ctx, 16 * T.WATER, P.water, [[P.waterD, 14]], 8);
  ctx.fillStyle = P.waterL; [[2, 4], [3, 4], [4, 4], [9, 10], [10, 10], [11, 10], [12, 3], [13, 3]].forEach(([x, y]) => ctx.fillRect(16 * T.WATER + x, y, 1, 1));
  noise(ctx, 16 * T.WATER2, P.water, [[P.waterD, 14]], 18);
  ctx.fillStyle = P.waterL; [[5, 6], [6, 6], [7, 6], [1, 12], [2, 12], [11, 13], [12, 13], [13, 13]].forEach(([x, y]) => ctx.fillRect(16 * T.WATER2 + x, y, 1, 1));
  // rock
  grass(T.ROCK, 10); blob(ctx, 16 * T.ROCK, 8, 9, 6.8, P.rock, P.rockD, P.rockL, 13);
  // stone floor
  const stone = (i: number, seed: number) => {
    noise(ctx, i * 16, P.stone, [[P.stoneD, 16], [P.stoneL, 10]], seed);
    ctx.fillStyle = P.stoneD;
    ctx.fillRect(i * 16, 0, 16, 1); ctx.fillRect(i * 16, 8, 16, 1);
    ctx.fillRect(i * 16, 0, 1, 8); ctx.fillRect(i * 16 + 8, 8, 1, 8);
  };
  stone(T.STONE, 14); stone(T.STONE2, 15);
  ctx.fillStyle = P.stoneD; [[3, 3], [4, 4], [5, 5], [5, 6], [11, 11], [12, 12]].forEach(([x, y]) => ctx.fillRect(16 * T.STONE2 + x, y, 1, 1));
  // wall
  noise(ctx, 16 * T.WALL, P.stoneD, [[P.outline, 10], [P.stone, 14]], 16);
  ctx.fillStyle = P.outline;
  ctx.fillRect(16 * T.WALL, 5, 16, 1); ctx.fillRect(16 * T.WALL, 11, 16, 1);
  ctx.fillRect(16 * T.WALL + 5, 0, 1, 5); ctx.fillRect(16 * T.WALL + 11, 5, 1, 6); ctx.fillRect(16 * T.WALL + 3, 11, 1, 5);
  ctx.fillStyle = P.stoneL; ctx.fillRect(16 * T.WALL, 6, 16, 1); ctx.fillRect(16 * T.WALL, 0, 16, 1);
  // bush
  grass(T.BUSH, 17); blob(ctx, 16 * T.BUSH, 8, 9, 6, shade(P.leaf, 20), P.leafD, shade(P.leafL, 20), 19);
  // withered tree (always breakable)
  // poison lake: the same sickly green in every land
  noise(ctx, 16 * T.POISON, '#5a2050', [['#3e1438', 24], ['#76306a', 12]], 31);
  ctx.fillStyle = '#a0489a'; [[2, 5], [3, 5], [4, 5], [9, 11], [10, 11], [11, 11], [12, 3], [13, 3]].forEach(([x, y]) => ctx.fillRect(16 * T.POISON + x, y, 1, 1));
  ctx.fillStyle = '#d870c0'; [[6, 8], [13, 12], [3, 13]].forEach(([x, y]) => ctx.fillRect(16 * T.POISON + x, y, 1, 1));
  ctx.fillStyle = '#ffb0f0'; [[6, 7]].forEach(([x, y]) => ctx.fillRect(16 * T.POISON + x, y, 1, 1));
  grass(T.TREE_DEAD, 20); blob(ctx, 16 * T.TREE_DEAD, 8, 8, 7.4, '#6b5a3a', '#4a3d26', '#8a7a52', 21);
  ctx.fillStyle = '#2a2016';
  [[5, 6], [6, 7], [7, 8], [10, 5], [9, 6], [8, 7], [8, 9], [8, 10], [6, 11], [10, 11]].forEach(([x, y]) => ctx.fillRect(16 * T.TREE_DEAD + x, y, 1, 1));
  // cracked rock (always breakable)
  grass(T.ROCK_CRACKED, 22); blob(ctx, 16 * T.ROCK_CRACKED, 8, 9, 6.8, '#8a8478', '#5f5a50', '#b0a998', 13);
  ctx.fillStyle = P.outline;
  [[8, 4], [8, 5], [7, 6], [7, 7], [8, 8], [9, 9], [9, 10], [10, 11], [6, 9], [5, 10]].forEach(([x, y]) => ctx.fillRect(16 * T.ROCK_CRACKED + x, y, 1, 1));
  // stump
  grass(T.STUMP, 23);
  ctx.fillStyle = P.outline; ctx.fillRect(16 * T.STUMP + 5, 6, 6, 6);
  ctx.fillStyle = '#7a5a36'; ctx.fillRect(16 * T.STUMP + 6, 7, 4, 4);
  ctx.fillStyle = '#a07a4a'; ctx.fillRect(16 * T.STUMP + 7, 8, 2, 2);
  ctx.fillStyle = P.leafD; [[3, 12], [12, 4], [11, 13], [2, 5]].forEach(([x, y]) => ctx.fillRect(16 * T.STUMP + x, y, 2, 1));
  if (cosy) {
    // Hearthwood: nothing goes to waste. A smaller stump, and the tree stacked beside it as firewood
    const sx = 16 * T.STUMP;
    grass(T.STUMP, 23);
    ctx.fillStyle = P.outline; ctx.fillRect(sx + 2, 2, 5, 5);
    ctx.fillStyle = '#8a6440'; ctx.fillRect(sx + 3, 3, 3, 3);
    ctx.fillStyle = '#c8a070'; ctx.fillRect(sx + 4, 4, 1, 1);
    // three logs at the bottom, two on top: round ends with rings
    const log = (x: number, y: number) => {
      ctx.fillStyle = P.outline; ctx.fillRect(sx + x, y + 1, 5, 3); ctx.fillRect(sx + x + 1, y, 3, 5);
      ctx.fillStyle = '#d8b480'; ctx.fillRect(sx + x + 1, y + 1, 3, 3);
      ctx.fillStyle = '#a07a4a'; ctx.fillRect(sx + x + 2, y + 2, 1, 1);
    };
    log(2, 11); log(6, 11); log(10, 11); log(4, 7); log(8, 7);
    ctx.fillStyle = '#8a6440'; ctx.fillRect(sx + 14, 13, 1, 2);
  }
  // rubble
  grass(T.RUBBLE, 24);
  ctx.fillStyle = P.rockD; [[4, 9], [9, 11], [11, 6], [6, 5]].forEach(([x, y]) => ctx.fillRect(16 * T.RUBBLE + x, y, 3, 2));
  ctx.fillStyle = P.rockL; [[4, 9], [9, 11], [11, 6], [6, 5]].forEach(([x, y]) => ctx.fillRect(16 * T.RUBBLE + x, y, 1, 1));
  ctx.restore();
}

// ---------- biomes ----------
export const BIOMES = ['meadow', 'autumn', 'rot', 'ash', 'athenaeum', 'golden', 'storm', 'depths', 'frost', 'forge', 'bloomwood', 'cloudreach',
  // the Angular path: a gothic, lamplit city under a pale moon (12-19)
  'lamplit', 'cathedral', 'painted', 'choir', 'hamlet', 'wharf', 'clinic', 'clocktower',
  // the Neon Path: a rain-soaked retro-future city (20-22)
  'rainline', 'vaults', 'ziggurat',
  // Hearthwood: a soft storybook forest (23-26)
  'hollowwood', 'lanternmeadow', 'rootcellar', 'windheights',
  // the Blueprint Path: Ironvale's brass-and-steam underworks (27)
  'ironcellar'] as const;
export type Biome = typeof BIOMES[number];
const BIOME_PAL: Record<Biome, { pal: typeof C; flowers: string[] }> = {
  meadow: { pal: C, flowers: ['#e8d36a', '#e07a9a', '#e8e8f0'] },
  autumn: { pal: { ...C, grass: '#6e6a32', grassD: '#5a5428', grassL: '#8a8240', leaf: '#a0521e', leafD: '#6e3414', leafL: '#d0803a', dirt: '#8a6a44', dirtD: '#6e5236', dirtL: '#a6845a' }, flowers: ['#e8a040', '#c85a2a', '#f0d070'] },
  // scarlet rot
  rot: { pal: { ...C, grass: '#6a2622', grassD: '#4a1614', grassL: '#86352a', leaf: '#8a2424', leafD: '#521010', leafL: '#c04a34', dirt: '#6e3e30', dirtD: '#542c22', dirtL: '#8a5240', water: '#a02a1c', waterD: '#7a1a12', waterL: '#e0703a', rock: '#7a5a56', rockD: '#4e3632', rockL: '#a0807a' }, flowers: ['#f0c040', '#e8e070', '#ff7050'] },
  ash: { pal: { ...C, grass: '#55545a', grassD: '#45444a', grassL: '#6a6970', leaf: '#3e3c44', leafD: '#2a2830', leafL: '#5a5862', dirt: '#6a645e', dirtD: '#55504a', dirtL: '#827a72', water: '#2a3442', waterD: '#1e2632', waterL: '#4a5a6e' }, flowers: ['#9a9aa8', '#c0c0d0', '#7a7a88'] },
  // Starlit Athenaeum: violet moss, star-blue crystal trees, deep blue lake, pale academy stone
  athenaeum: { pal: { ...C, grass: '#3a3a62', grassD: '#2c2c4e', grassL: '#4a4c7a', leaf: '#4a6ac8', leafD: '#2a3a8a', leafL: '#9ab8ff', dirt: '#6a6888', dirtD: '#54526e', dirtL: '#8482a2', water: '#1e3a8a', waterD: '#162a66', waterL: '#6aa0ff', rock: '#7a7a9a', rockD: '#54546e', rockL: '#a8a8c8', stone: '#6e6c8a', stoneD: '#55536e', stoneL: '#8a88a8' }, flowers: ['#9ab8ff', '#e0e8ff', '#c08aff'] },
  // Gilded Citadel: golden grass, white stone, gold canopies
  golden: { pal: { ...C, grass: '#8a7a3a', grassD: '#6e6230', grassL: '#a8964a', leaf: '#d8a830', leafD: '#9a7418', leafL: '#f8d870', dirt: '#b8a888', dirtD: '#9a8c70', dirtL: '#d4c6a6', water: '#3a6a9a', waterD: '#2a527a', waterL: '#8ac0e8', rock: '#c8c0b0', rockD: '#9a9282', rockL: '#ece6d8', stone: '#cfc6b0', stoneD: '#aaa28c', stoneL: '#e8e0ca' }, flowers: ['#f8e070', '#ffffff', '#f0b040'] },
  // Thunderspire: wet grey-green, dark stone, teal pools
  storm: { pal: { ...C, grass: '#3e4a44', grassD: '#303a36', grassL: '#4e5c54', leaf: '#2a3a34', leafD: '#1a2824', leafL: '#46605a', dirt: '#5a5e5c', dirtD: '#464a48', dirtL: '#727674', water: '#24484e', waterD: '#18363c', waterL: '#5a9aa0', rock: '#5c6066', rockD: '#40444a', rockL: '#7e848a', stone: '#4c5056', stoneD: '#3a3e44', stoneL: '#62666c' }, flowers: ['#8ad0d8', '#c8d8e0', '#e8e070'] },
  // Relational Depths: underground, dark blue rock, starlit water
  depths: { pal: { ...C, grass: '#1e2438', grassD: '#161a2a', grassL: '#2a3250', leaf: '#3a2a5a', leafD: '#24183a', leafL: '#6a5aa0', dirt: '#34384e', dirtD: '#282b3c', dirtL: '#464c66', water: '#1a2a5a', waterD: '#121e42', waterL: '#8ab0ff', rock: '#3a4058', rockD: '#262a3c', rockL: '#5a6280', stone: '#363a50', stoneD: '#282b3c', stoneL: '#4a5068' }, flowers: ['#a0c0ff', '#ffffff', '#c0a0ff'] },
  // Frostpeaks: snow
  frost: { pal: { ...C, grass: '#d8e0ea', grassD: '#bcc8d6', grassL: '#f0f4f8', leaf: '#3a5a5a', leafD: '#24403e', leafL: '#e8f0f4', dirt: '#a8b0bc', dirtD: '#8e96a4', dirtL: '#c4ccd6', water: '#5a8ab0', waterD: '#3e6a90', waterL: '#c8e4f8', rock: '#8a92a0', rockD: '#666e7c', rockL: '#b8c0cc', stone: '#9aa2b0', stoneD: '#7e8694', stoneL: '#b8c0cc' }, flowers: ['#a0d0ff', '#ffffff', '#c8e8ff'] },
  // Emberworks: black rock and lava
  forge: { pal: { ...C, grass: '#2e2622', grassD: '#221c1a', grassL: '#3e3430', leaf: '#4a2a1a', leafD: '#2e1a10', leafL: '#8a4a2a', dirt: '#4a3a32', dirtD: '#382c26', dirtL: '#5e4a40', water: '#c8461a', waterD: '#9a2e10', waterL: '#ffb040', rock: '#3a3230', rockD: '#241e1c', rockL: '#5a4e4a', stone: '#3a3230', stoneD: '#2a2422', stoneL: '#4e4442' }, flowers: ['#ff8a30', '#ffd060', '#e04a1a'] },
  // Bloomwood: frosty white ground, golden-white leaves
  bloomwood: { pal: { ...C, grass: '#c8c8b8', grassD: '#aeae9c', grassL: '#e2e2d4', leaf: '#e8c860', leafD: '#b0902a', leafL: '#fff0b0', dirt: '#b0a890', dirtD: '#968e76', dirtL: '#ccc4aa', water: '#6a8ab0', waterD: '#4e6e94', waterL: '#c0d8f0', rock: '#a8a8a0', rockD: '#84847c', rockL: '#d0d0c8', stone: '#d0ccbc', stoneD: '#b0ac9c', stoneL: '#e8e4d4' }, flowers: ['#f8e070', '#ffffff', '#f0a0c0'] },
  // Cloudreach Ruins: pale ruins under a violet storm
  // Lamplit Ward: wet cobbles, soot-black dead trees, gaslight amber
  lamplit: { pal: { ...C, grass: '#3c3a3e', grassD: '#2e2c30', grassL: '#4c4a4e', leaf: '#262328', leafD: '#171518', leafL: '#4a4048', dirt: '#5e5852', dirtD: '#4a4540', dirtL: '#77706a', water: '#1e2a30', waterD: '#141c22', waterL: '#4a6470', rock: '#5a565a', rockD: '#3e3a3e', rockL: '#7c787c', stone: '#625e60', stoneD: '#4a4648', stoneL: '#7e7a7c' }, flowers: ['#e8b060', '#c0302a', '#d8d0c0'] },
  // Cathedral of Strict Types: pale marble, candle gold, dark yew
  cathedral: { pal: { ...C, grass: '#4a4844', grassD: '#3a3834', grassL: '#5c5a54', leaf: '#232a24', leafD: '#151a16', leafL: '#3e4a3e', dirt: '#a8a294', dirtD: '#8a8478', dirtL: '#c4beb0', water: '#26303a', waterD: '#1a222a', waterL: '#6a7a8a', rock: '#b0aaa0', rockD: '#888278', rockL: '#d4cec4', stone: '#bcb6aa', stoneD: '#99938a', stoneL: '#dad4c8' }, flowers: ['#f0d080', '#ffffff', '#a02a2a'] },
  // Painted Quarter: faded rose plaster, ochre, ivy
  painted: { pal: { ...C, grass: '#4e3a40', grassD: '#3c2c32', grassL: '#62484e', leaf: '#3a4a34', leafD: '#263222', leafL: '#5e7050', dirt: '#8a6a5a', dirtD: '#6e5446', dirtL: '#a6826e', water: '#3a2a3e', waterD: '#2a1e2e', waterL: '#8a6aa0', rock: '#9a7e72', rockD: '#765e54', rockL: '#bca094', stone: '#a88676', stoneD: '#86685a', stoneL: '#c8a696' }, flowers: ['#e86a8a', '#f0c060', '#80d0c0'] },
  // Choir Cathedral: cold blue stone under a cosmic sky
  choir: { pal: { ...C, grass: '#2e3448', grassD: '#22283a', grassL: '#3c445c', leaf: '#1c2236', leafD: '#121626', leafL: '#4a5a8a', dirt: '#6c7088', dirtD: '#54586e', dirtL: '#888ca4', water: '#141c3a', waterD: '#0e142a', waterL: '#6a84e0', rock: '#767c94', rockD: '#585e74', rockL: '#9aa0b8', stone: '#7e8498', stoneD: '#60667a', stoneL: '#a0a6ba' }, flowers: ['#a0b8ff', '#ffffff', '#c8a0ff'] },
  // Tidewatch Hamlet: sea-grey planks, kelp, drowned lanterns
  hamlet: { pal: { ...C, grass: '#4a524e', grassD: '#3a423e', grassL: '#5c6660', leaf: '#2a3a36', leafD: '#1a2624', leafL: '#4a6a60', dirt: '#6e665a', dirtD: '#58524a', dirtL: '#888072', water: '#1e3a3e', waterD: '#14282c', waterL: '#5a9a96', rock: '#646c6a', rockD: '#4a5250', rockL: '#868e8c', stone: '#5e6664', stoneD: '#464e4c', stoneL: '#7c8482' }, flowers: ['#9ae0d0', '#e0e8e0', '#d8c060'] },
  // Fogbound Wharf: grey fog, wet black docks, signal lamps
  wharf: { pal: { ...C, grass: '#565a60', grassD: '#46494e', grassL: '#686c72', leaf: '#2e3236', leafD: '#1e2124', leafL: '#4e5458', dirt: '#4a4440', dirtD: '#3a3532', dirtL: '#625a54', water: '#2a3640', waterD: '#1c262e', waterL: '#6a8090', rock: '#6a6e74', rockD: '#4e5258', rockL: '#8c9096', stone: '#5a5e64', stoneD: '#44484e', stoneL: '#74787e' }, flowers: ['#f0a040', '#e04040', '#c0d0e0'] },
  // Clinic of the Last Vigil: sickly green lamplight, white tiles, rust
  clinic: { pal: { ...C, grass: '#3e4a3a', grassD: '#30392c', grassL: '#4e5c48', leaf: '#2a3426', leafD: '#1a2218', leafL: '#5a7a4a', dirt: '#a4a89a', dirtD: '#868a7c', dirtL: '#c0c4b6', water: '#2a4030', waterD: '#1c2e22', waterL: '#8ad0a0', rock: '#8a8a80', rockD: '#6a6a60', rockL: '#acaca2', stone: '#b4b8ac', stoneD: '#93978b', stoneL: '#d0d4c8' }, flowers: ['#b0f090', '#ffffff', '#c04a3a'] },
  // Celestial Clocktower: blood moon over brass and black iron
  clocktower: { pal: { ...C, grass: '#3e2428', grassD: '#2e1a1e', grassL: '#523036', leaf: '#2a1418', leafD: '#1a0a0e', leafL: '#5a2a30', dirt: '#5a4a3a', dirtD: '#463a2e', dirtL: '#76624c', water: '#4a1418', waterD: '#320c10', waterL: '#c04a4a', rock: '#5e5450', rockD: '#423a36', rockL: '#827672', stone: '#6a5a4a', stoneD: '#4e4236', stoneL: '#8a7660' }, flowers: ['#e0b050', '#ff5050', '#f0e0c0'] },
  // the Rainline: wet black asphalt, neon puddles, dead trees wrapped in cables
  // Thimblewick Hollow: fresh spring green, cream footpaths, round leafy oaks
  hollowwood: { pal: { ...C, grass: '#8cc06a', grassD: '#78ac58', grassL: '#a4d07e', leaf: '#5e9a48', leafD: '#467a36', leafL: '#8cc468', dirt: '#e6d4ae', dirtD: '#d2bc92', dirtL: '#f2e6c6', water: '#8cc8d8', waterD: '#6aaec4', waterL: '#c8ecf0', rock: '#b8b0a0', rockD: '#958c7c', rockL: '#d8d2c4', stone: '#cfc4ac', stoneD: '#b4a88e', stoneL: '#e6dcc6' }, flowers: ['#f6e070', '#f4a0b4', '#ffffff'] },
  // Lanternmeadow: golden summer grass, lots of flowers, warm paths
  lanternmeadow: { pal: { ...C, grass: '#b8c868', grassD: '#a0b254', grassL: '#d0dc80', leaf: '#7aa040', leafD: '#5e8230', leafL: '#a8c860', dirt: '#ead6a4', dirtD: '#d6be86', dirtL: '#f6e8c0', water: '#98d0d0', waterD: '#78b8bc', waterL: '#d8f4ee', rock: '#c4b494', rockD: '#a49474', rockL: '#e0d2b4', stone: '#d4c49c', stoneD: '#baa880', stoneL: '#ecdcb8' }, flowers: ['#f8c040', '#f080a0', '#a0a0f8', '#ffffff'] },
  // Rootcellar Deeps: warm earth, roots, glowing mushrooms
  rootcellar: { pal: { ...C, grass: '#8a6a4a', grassD: '#76583c', grassL: '#9e7c58', leaf: '#6a5a3a', leafD: '#4e4028', leafL: '#9a8a5a', dirt: '#b08a62', dirtD: '#967250', dirtL: '#c8a47a', water: '#5a7a8a', waterD: '#466272', waterL: '#a8d8e0', rock: '#7a6a5a', rockD: '#5e5044', rockL: '#9a8a78', stone: '#a08a6e', stoneD: '#84705a', stoneL: '#bca486' }, flowers: ['#f08060', '#ffd890', '#c0f0a0'] },
  // Windwhistle Heights: pale sage hills, blue-grey stone, sky-coloured ponds
  windheights: { pal: { ...C, grass: '#a8c890', grassD: '#94b67c', grassL: '#c0dca6', leaf: '#6e9e6a', leafD: '#548052', leafL: '#9cc894', dirt: '#e2dcc8', dirtD: '#cac2aa', dirtL: '#f0ecdc', water: '#9cc4e4', waterD: '#7eaad0', waterL: '#dcecfa', rock: '#a8b0b8', rockD: '#868e98', rockL: '#ccd2d8', stone: '#bcc2c4', stoneD: '#a0a6aa', stoneL: '#dadee0' }, flowers: ['#ffffff', '#c0d8ff', '#f8d0e0'] },
  rainline: { pal: { ...C, grass: '#24222e', grassD: '#18161f', grassL: '#302e3c', leaf: '#1e2a34', leafD: '#10161c', leafL: '#2a6a7a', dirt: '#3a3644', dirtD: '#2a2832', dirtL: '#4c4858', water: '#1a1036', waterD: '#100a24', waterL: '#ff4ad0', rock: '#3e4250', rockD: '#282a34', rockL: '#5a6070', stone: '#34323e', stoneD: '#24222c', stoneL: '#4a4858' }, flowers: ['#4af0ff', '#ff4ad0', '#ffb040'] },
  // the Memory Vaults: cold concrete, cyan cable runs, frozen coolant pools
  vaults: { pal: { ...C, grass: '#1e2a30', grassD: '#141e22', grassL: '#28383e', leaf: '#16303a', leafD: '#0c1e24', leafL: '#3a9aaa', dirt: '#3a4448', dirtD: '#2a3236', dirtL: '#4e5a5e', water: '#0e3a4a', waterD: '#082a36', waterL: '#6af0ff', rock: '#40505a', rockD: '#2a363e', rockL: '#5e7280', stone: '#3a464c', stoneD: '#2a3438', stoneL: '#506066' }, flowers: ['#6af0ff', '#d0f8ff', '#a07aff'] },
  // the Maker's Ziggurat: gold-lit stone above the smog, amber haze
  ziggurat: { pal: { ...C, grass: '#4a3e2a', grassD: '#382e1e', grassL: '#5e5036', leaf: '#3a2e1a', leafD: '#241c10', leafL: '#c89a40', dirt: '#8a7454', dirtD: '#6e5c42', dirtL: '#a68e6a', water: '#3a2a10', waterD: '#2a1e0a', waterL: '#ffc860', rock: '#9a8a6a', rockD: '#76684e', rockL: '#c0b08a', stone: '#a8946a', stoneD: '#86744e', stoneL: '#ccb68a' }, flowers: ['#ffc860', '#fff0c0', '#4af0ff'] },
  // the Cellar (Blueprint Path): soot-dark brick, brass-green pipes, oily water, lamp-amber flowers
  ironcellar: { pal: { ...C, grass: '#34302e', grassD: '#28241f', grassL: '#423c38', leaf: '#3a4a3a', leafD: '#26322a', leafL: '#8a9a5a', dirt: '#5a4a3e', dirtD: '#463a30', dirtL: '#72604e', water: '#1e2a3a', waterD: '#141c28', waterL: '#7aa8e0', rock: '#6a5a4a', rockD: '#4a3e34', rockL: '#8a7a64' }, flowers: ['#e0b45a', '#c8682a', '#7aa8e0'] },
  cloudreach: { pal: { ...C, grass: '#6a6070', grassD: '#564e5c', grassL: '#7e7484', leaf: '#5a4a6a', leafD: '#3e3250', leafL: '#8a7aa0', dirt: '#8a8478', dirtD: '#706a60', dirtL: '#a49e92', water: '#2a2440', waterD: '#1c1830', waterL: '#7a6ac0', rock: '#9a9488', rockD: '#76706a', rockL: '#c0bab0', stone: '#a8a296', stoneD: '#8a8478', stoneL: '#c4beb2' }, flowers: ['#b0a0ff', '#f0e0ff', '#e8c070'] },
};

/** All biome variants side by side: tile index = biome * TILE_COUNT + base tile. */
export function makeTileset(): HTMLCanvasElement {
  const [c, ctx] = canvas(16 * TILE_COUNT * BIOMES.length, 16);
  const COSY_BIOMES: string[] = ['hollowwood', 'lanternmeadow', 'rootcellar', 'windheights'];
  BIOMES.forEach((b, i) => drawTileset(ctx, BIOME_PAL[b].pal, i * 16 * TILE_COUNT, BIOME_PAL[b].flowers, COSY_BIOMES.includes(b)));
  return c;
}

// ---------- Chests, mimic, slash, flasks ----------
const chestPal: Palette = { k: '#151018', w: '#8a5a2e', W: '#b07a40', d: '#5a3a1e', y: '#e8c170', Y: '#fff0a0', i: '#3a2a18' };
const chestClosed = [
  '................', '................', '................', '...kkkkkkkkkk...', '..kWWWWWWWWWWk..',
  '..kWwwwwwwwwWk..', '..kwwwwwwwwwwk..', '..kyyyykkyyyyk..', '..kddddkYkdddk..', '..kwwwwkkwwwwk..',
  '..kwwwwwwwwwwk..', '..kwdwwwwwwdwk..', '..kddddddddddk..', '...kkkkkkkkkk...', '................', '................',
];
const chestOpen = [
  '................', '...kkkkkkkkkk...', '..kWWWWWWWWWWk..', '..kwwwwwwwwwwk..', '..kyyyyyyyyyyk..',
  '..kiiiiiiiiiik..', '..kiiYiiiiYiik..', '..kyyyykkyyyyk..', '..kddddkYkdddk..', '..kwwwwkkwwwwk..',
  '..kwwwwwwwwwwk..', '..kwdwwwwwwdwk..', '..kddddddddddk..', '...kkkkkkkkkk...', '................', '................',
];
const mimic = [
  '................', '..kkkkkkkkkkkk..', '.kWWWWWWWWWWWWk.', '.kwwrrwwwwrrwwk.', '.kwrRrwwwwrRrwk.',
  '.kkkkkkkkkkkkkk.', '.kwkwkwkwkwkwkk.', '.k.r.r.r.r.r..k.', '.kwkwkwkwkwkwkk.', '.kyyyykkyyyyyk..',
  '.kddddkYkddddk..', '.kwwwwkkwwwwwk..', '.kwdwwwwwwwdwk..', '.kddddddddddddk.', '..kkk......kkk..', '................',
];
export function makeChest(): HTMLCanvasElement {
  return strip([{ rows: chestClosed }, { rows: chestOpen }, { rows: mimic }], { ...chestPal, r: '#e03030', R: '#fff0a0' });
}

export function makeSlash(): HTMLCanvasElement {
  // arc pointing right, 3 frames
  const [c, ctx] = canvas(48, 16);
  for (let f = 0; f < 3; f++) {
    for (let a = -70; a <= 70; a += 4) {
      const t = (a + 70) / 140;
      if (t > (f + 1) / 3 + 0.15) continue;
      const rad = (a * Math.PI) / 180;
      for (const [r, col] of [[7, '#ffffff'], [6, '#d8e4ff'], [5, '#8ab0e0']] as [number, string][]) {
        const x = Math.round(4 + Math.cos(rad) * r), y = Math.round(8 + Math.sin(rad) * r);
        ctx.fillStyle = col; ctx.fillRect(f * 16 + x, y, 1, 1);
      }
    }
  }
  return c;
}

export const FLASK_COLORS = ['', '#6ab0f0', '#b07ad8', '#f0c040'];
export function makeFlaskIcon(level: 1 | 2 | 3): HTMLCanvasElement {
  const pal: Palette = { k: '#151018', g: '#d8e4f0', c: FLASK_COLORS[level], C: shade(FLASK_COLORS[level], 50), w: '#8a6440' };
  return strip([{ rows: [
    '................', '......kkkk......', '......kwwk......', '......kggk......', '.....kkggkk.....', '....kggggggk....',
    '...kgCcccccgk...', '...kCccccccck...', '...kccccccccck..', '...kccccccccck..', '...kcccccccck...', '....kccccccck...',
    '.....kkkkkkk....', '................', '................', '................',
  ] }], pal);
}

// ---------- Characters ----------
export const heroPal: Palette = {
  k: '#2b1d2e', h: '#8b9bb4', H: '#d0d9e8', d: '#5a6988', e: '#f0d070',
  c: '#a8323e', C: '#6e1f2a', b: '#5a4430', y: '#e8c170', l: '#3b3346', W: '#f4f0e8',
  s: '#f2c8a0', S: '#d8a07a', E: '#241a26', a: '#6a4428', A: '#4a2e1a', f: '#e0b050', F: '#a8782a', o: '#5a3a28',
};
// the hero itself is drawn by art/hero.ts (32 px); heroPal is its base palette

const snake = {
  pal: { k: '#151018', g: '#5a9e4b', G: '#9ad66f', n: '#2f5e2c', w: '#f0e060', r: '#d04040' } as Palette,
  rows: [
    '................',
    '................',
    '......kkkk......',
    '.....kGGggk.....',
    '.....kgwkgk.....',
    '.....kggggkrr...',
    '......kggk......',
    '....kkkggkkk....',
    '...kgGGgggggk...',
    '..kgGkkkkkkggk..',
    '..kgk.kkkk.kgk..',
    '..kggkGGggggnk..',
    '...kgggggggnnk..',
    '....kkkkkkkkk...',
    '................',
    '................',
  ],
};
const imp = {
  pal: { k: '#151018', p: '#7a4fa0', P: '#b08ad8', y: '#e8c170', w: '#ff6060', q: '#4e2e6e' } as Palette,
  rows: [
    '................',
    '...k........k...',
    '...kyk....kyk...',
    '....kykkkkyk....',
    '....kpPPPPpk....',
    '...kpPwkkwPpk...',
    '...kpppppppqk...',
    '....kpkkkkpk....',
    '..kkkppppppkkk..',
    '.kpPkpPPppqkPpk.',
    '.kpk.kppppqk.kpk',
    '..k..kpqqpqk..k.',
    '.....kpk.kpk....',
    '.....kqk.kqk....',
    '.....kkk.kkk....',
    '................',
  ],
};
const golem = {
  pal: { k: '#151018', s: '#8a8794', S: '#b5b2c0', d: '#5d5a68', c: '#60e0f0', m: '#4f8a4a' } as Palette,
  rows: [
    '................',
    '.....kkkkkk.....',
    '....kSSsssdk....',
    '....kscksckd....',
    '....ksssssdk....',
    '..kkkkmsskkkkk..',
    '.kSsskssssksddk.',
    '.ksssksSssksdk..',
    '.kssdkssssksddk.',
    '.kddk.kssk.kddk.',
    '..kk.kssddk.kk..',
    '.....ksdkdsk....',
    '....kssk.ksdk...',
    '....kddk.kddk...',
    '....kkkk.kkkk...',
    '................',
  ],
};
const slime = {
  pal: { k: '#151018', b: '#4ab0c0', B: '#9ae6f0', d: '#2f7a88', w: '#f4f4f4' } as Palette,
  rows: [
    '................', '................', '................', '................',
    '......kkkk......',
    '....kkBBbbkk....',
    '...kBBbbbbbbk...',
    '..kBbbbbbbbbdk..',
    '..kbbwkbbwkbdk..',
    '.kbbbkkbbkkbbdk.',
    '.kbbbbbbbbbbbdk.',
    '.kbbbbbkkbbbddk.',
    '.kdbbbbbbbbbddk.',
    '..kddddddddddk..',
    '...kkkkkkkkkk...',
    '................',
  ],
};
/** Iterath, the Wandering Interpreter: the first camp of the Cradle, a blue-and-gold wizard with a serpent staff and a hand mirror */
const wizard = {
  pal: { k: '#151018', b: '#2a4f8a', B: '#5a8ad0', y: '#e8c170', Y: '#fff0a0', s: '#e8c8a0', w: '#e8e8f0', g: '#6b4a2e', o: '#f8d040', O: '#4a90e0', m: '#c8d8f0', M: '#7a8aa8' } as Palette,
  rows: [
    '.......k.....k..',
    '......kBk...kOk.',
    '.....kbBBk..kok.',
    '....kbbbBBk.kgk.',
    '...kyYyyyyyykgk.',
    '....kssssssk.gk.',
    '....kskssksk.gk.',
    '....kwwwwwwk.gk.',
    '...kbwwwwwwbksk.',
    '..kbbbwwwwbbbgk.',
    '.kmkbBbwwbBbkgk.',
    'kmMmkbbyybbbkgk.',
    '.kmkbbbYybbbkgk.',
    '..kkbBbbbbBbkgk.',
    '...kbbbbbbbbbkk.',
    '...kkkkkkkkkkk..',
  ],
};
export const ENEMIES = { snake, imp, golem, slime, wizard };
export function makeEnemy(kind: keyof typeof ENEMIES): HTMLCanvasElement {
  const e = ENEMIES[kind];
  return strip([{ rows: e.rows }], e.pal);
}

// ---------- Props ----------
export function makeCampfire(): HTMLCanvasElement {
  const pal: Palette = { k: '#151018', w: '#6b4a2e', W: '#8a6440', r: '#e04a2a', o: '#f09a30', y: '#f8e070', s: '#7d7f86' };
  const a = [
    '................', '................', '.......y........', '......yo........', '......oyo.......',
    '.....orooy......', '.....rooyo......', '....rroyoor.....', '....roryyor.....', '...kwrooooWk....',
    '..kWWwrrrwWWk...', '..kwwWWwWWwwk...', '.s.kkwwkwwkk.s..', '..ss.kkkkk.ss...', '................', '................',
  ];
  const b = [
    '................', '................', '........y.......', '........oy......', '.......oyo......',
    '......yooro.....', '.....oyoor......', '....roooyrr.....', '....royyoor.....', '...kWrooooWk....',
    '..kWWwrrrwWWk...', '..kwwWWwWWwwk...', '.s.kkwwkwwkk.s..', '..ss.kkkkk.ss...', '................', '................',
  ];
  return strip([{ rows: a }, { rows: b }], pal);
}

export function makeAnvil(): HTMLCanvasElement {
  const pal: Palette = { k: '#151018', a: '#5a5a66', A: '#9a9aa8', d: '#3a3a44', o: '#f09a30', y: '#f8e070', w: '#6b4a2e' };
  return strip([{ rows: [
    '................', '................', '.........y......', '........yoy.....', '.........o......',
    '................', '..kkkkkkkkkkkk..', '.kAAAAAAAAAaaak.', 'kAaaaaaaaaaaadk.', '.kkkdaaaaadkkk..',
    '.....kaaaadk....', '.....kaaaadk....', '....kdaaaaddk...', '...kwwwwwwwwwk..', '...kkkkkkkkkkk..', '................',
  ] }], pal);
}

export function makePhantom(): HTMLCanvasElement {
  const pal: Palette = { k: '#3a3060', w: '#d8d4f4', W: '#ffffff', b: '#9a94d0', e: '#2a1a4a' };
  return strip([{ rows: [
    '................', '.....kkkkkk.....', '....kWWwwwwk....', '...kWwwwwwwbk...', '...kwekwwekbk...',
    '...kwekwwekbk...', '...kwwwwwwwbk...', '...kwwwkkwwbk...', '...kwwwwwwwbk...', '...kwwwwwwbbk...',
    '...kwwwwwbbbk...', '...kwbwwbwbbk...', '...kbkbbkbkbk...', '...k.k..k.k.k...', '................', '................',
  ] }], pal);
}

export function makeEmbersDrop(): HTMLCanvasElement {
  const pal: Palette = { r: '#a02030', o: '#f09a30', y: '#fff0a0', d: '#601020' };
  return strip([{ rows: [
    '................', '................', '................', '................', '.......y........',
    '......yoy.......', '.......o........', '................', '....dd.rr.dd....', '...drrroorrrd...',
    '..drroyyyoorrd..', '...drrroorrrd...', '....dd.rr.dd....', '................', '................', '................',
  ] }], pal);
}

export function makeBanner(): HTMLCanvasElement {
  // planted banner shown where a camp has been cleared
  const pal: Palette = { k: '#151018', w: '#6b4a2e', y: '#e8c170', b: '#3f6fb0', B: '#6a9ad8' };
  return strip([{ rows: [
    '................', '.....kk.........', '.....kykkkkkk...', '.....kwBBBBBBk..', '.....kwBByBBk...',
    '.....kwBBBBBBk..', '.....kwbbbbbk...', '.....kwkkkkkk...', '.....kwk........', '.....kwk........',
    '.....kwk........', '.....kwk........', '....kkwkk.......', '...kkkkkkk......', '................', '................',
  ] }], pal);
}

export function makeSign(): HTMLCanvasElement {
  const pal: Palette = { k: '#151018', w: '#8a6440', W: '#b08860', d: '#5a3e24' };
  return strip([{ rows: [
    '................', '................', '..kkkkkkkkkkkk..', '..kWWWWWWWWWWk..', '..kWddWdWddWWk..',
    '..kwwwwwwwwwwk..', '..kWdWddWdWWWk..', '..kwwwwwwwwwwk..', '..kkkkkwwkkkkk..', '......kwwk......',
    '......kwwk......', '......kwdk......', '......kwdk......', '.....kkkkkk.....', '................', '................',
  ] }], pal);
}

// Fog wall (Souls-style boss gate): a translucent white shimmer, 2 frames
export function makeFog(): HTMLCanvasElement {
  const [c, ctx] = canvas(32, 16);
  for (let f = 0; f < 2; f++) {
    const r = rng(40 + f);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const v = r();
      if (v < 0.45) continue;
      ctx.fillStyle = v > 0.9 ? 'rgba(255,255,255,0.85)' : v > 0.7 ? 'rgba(220,225,255,0.55)' : 'rgba(190,200,240,0.35)';
      ctx.fillRect(f * 16 + x, y, 1, 1);
    }
  }
  return c;
}

export function makeSealedGate(): HTMLCanvasElement {
  const [c, ctx] = canvas(16, 16);
  ctx.fillStyle = '#151018'; ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#2a2236'; ctx.fillRect(1, 1, 14, 14);
  ctx.fillStyle = '#7a4fa0';
  [[7, 3], [8, 3], [6, 5], [9, 5], [7, 7], [8, 7], [5, 9], [10, 9], [7, 11], [8, 11]].forEach(([x, y]) => ctx.fillRect(x, y, 1, 1));
  return c;
}

/** An open region gate: a glowing arch of blue light. */
export function makeWayGate(): HTMLCanvasElement {
  const [c, ctx] = canvas(16, 16);
  ctx.fillStyle = '#3a3448'; ctx.fillRect(1, 2, 3, 14); ctx.fillRect(12, 2, 3, 14); ctx.fillRect(1, 0, 14, 3);
  ctx.fillStyle = '#5a5470'; ctx.fillRect(2, 3, 1, 13); ctx.fillRect(13, 3, 1, 13); ctx.fillRect(2, 1, 12, 1);
  ctx.fillStyle = '#2a5a9a'; ctx.fillRect(4, 3, 8, 13);
  ctx.fillStyle = '#6ab0f0'; ctx.fillRect(5, 4, 6, 12);
  ctx.fillStyle = '#c8e8ff'; ctx.fillRect(7, 5, 2, 10); ctx.fillRect(6, 8, 4, 1); ctx.fillRect(6, 12, 4, 1);
  return c;
}

// ---------- Bosses (procedural, 48x48) ----------
export function makeSerpentBoss(): HTMLCanvasElement {
  const S = 48;
  const [c, ctx] = canvas(S, S);
  const cx = 24, cy = 25, R = 17, w = 5.5;
  const r = rng(77);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x - cx, dy = y - cy;
    const d = Math.sqrt(dx * dx + dy * dy);
    const off = Math.abs(d - R);
    if (off > w) continue;
    const ang = Math.atan2(dy, dx);
    // gap where the head bites the tail (top right)
    if (ang > -1.25 && ang < -0.75) continue;
    let col = '#3f8a3a';
    if (off > w - 1.2) col = '#151018';
    else if (d < R - 1.5) col = '#2c5e2a';
    else if (d > R + 2) col = '#6cbf55';
    if (col !== '#151018' && ((Math.floor(ang * 9) + Math.floor(d)) % 3 === 0) && r() > 0.3) col = '#c8b040';
    ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1);
  }
  // head
  const head = [
    '....kkkkkk....',
    '...kGGGgggk...',
    '..kGgggggggk..',
    '.kGgwwkgggggk.',
    '.kgwrrkggggggk',
    '.kgggggggggggk',
    '..kgggggkkkkk.',
    '..kggkkyyyyk..',
    '...kk.kyyyk...',
    '.......kkk....',
  ];
  drawRows(ctx, head, { k: '#151018', g: '#3f8a3a', G: '#6cbf55', w: '#f8f0a0', r: '#e03030', y: '#e8e0d0' }, 27, 3, false, 14);
  return c;
}

export function makeHoarderBoss(): HTMLCanvasElement {
  const S = 48;
  const [c, ctx] = canvas(S, S);
  const r = rng(91);
  // mound
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x - 24) / 21, dy = (y - 40) / 26;
    const d = dx * dx + dy * dy;
    if (y > 44 || d > 1) continue;
    let col = d > 0.9 ? '#151018' : r() > 0.7 ? '#6b5a3a' : '#857048';
    ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1);
  }
  // collected items: brackets, braces, boxes
  const items: [string, string, number, number][] = [
    ['[ ]', '#e8c170', 10, 26], ['{ }', '#6ab0f0', 26, 22], ['( )', '#e07a9a', 18, 32], ['[ ]', '#9ad66f', 30, 33], ['{ }', '#f09a30', 8, 36],
  ];
  ctx.font = '7px monospace';
  for (const [t, col, x, y] of items) { ctx.fillStyle = '#151018'; ctx.fillText(t, x + 1, y + 1); ctx.fillStyle = col; ctx.fillText(t, x, y); }
  // eyes peering out
  ctx.fillStyle = '#151018'; ctx.fillRect(17, 16, 14, 7);
  ctx.fillStyle = '#ff5040'; ctx.fillRect(19, 18, 3, 3); ctx.fillRect(26, 18, 3, 3);
  ctx.fillStyle = '#fff0a0'; ctx.fillRect(20, 19, 1, 1); ctx.fillRect(27, 19, 1, 1);
  // grabbing arms
  ctx.fillStyle = '#151018'; ctx.fillRect(2, 30, 6, 3); ctx.fillRect(40, 28, 6, 3);
  ctx.fillStyle = '#857048'; ctx.fillRect(3, 31, 5, 1); ctx.fillRect(40, 29, 5, 1);
  return c;
}

// Proving Grounds: a little coliseum (56x46) seen from above at an angle: tiers of seats around a sand
// floor, an outer wall of two arcaded storeys facing you, a gate in front, banners on the rim.
export function makeProvingGrounds(): HTMLCanvasElement {
  const W = 56, H = 46;
  const [c, ctx] = canvas(W, H);
  const r = rng(55);
  const px = (x: number, y: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  const cx = 28, cy = 19, RX = 26, RY = 15, WALL = 11;          // rim ellipse and wall height
  const ix = 14, iy = 7.5;                                       // the sand floor ellipse
  const norm = (x: number, y: number, rx: number, ry: number) => Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2);
  // ground shadow
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (norm(x, y - WALL - 1, RX + 1, RY + 1.5) <= 1) px(x, y, 'rgba(0,0,0,.28)');
  // outer wall face (the front half of the ellipse, extruded downward): two storeys of arches
  for (let x = 0; x < W; x++) {
    const dx = (x - cx) / RX;
    if (Math.abs(dx) > 1) continue;
    const yTop = Math.round(cy + RY * Math.sqrt(1 - dx * dx));
    for (let k = 0; k < WALL; k++) {
      const y = yTop + k;
      let col = k === 0 ? '#c8b89a' : k === 5 ? '#8a7a62' : (r() > 0.5 ? '#a8987e' : '#9e8e74');
      // arches: openings every 5 px, a storey on k 1-4 and one on k 6-10
      const ax = ((x + 2) % 5);
      const archTop = ax === 1 || ax === 3 ? 0 : 1;
      if ((k >= 2 + archTop && k <= 4 && ax >= 1 && ax <= 3) || (k >= 7 + archTop && k <= 10 && ax >= 1 && ax <= 3)) col = ax === 2 ? '#1a1210' : '#2a1e18';
      // shade toward the sides so it reads as a curve
      if (Math.abs(dx) > 0.82 && col !== '#1a1210' && col !== '#2a1e18') col = '#7a6c58';
      px(x, y, col);
    }
  }
  // the seating bowl: tiers stepping down from the rim to the floor
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = norm(x, y, RX, RY);
    if (d > 1) continue;
    const di = norm(x, y, ix, iy);
    if (di <= 1) continue;
    // which tier (0 at the rim)
    const tFrac = (1 - d) / (1 - ix / RX);
    const tier = Math.floor(tFrac * 5);
    const back = y < cy;
    const base = ['#d8c8a8', '#c4b494', '#b0a082', '#9c8c70', '#887860'][Math.min(4, tier)];
    let col = (Math.floor(tFrac * 15) % 3 === 0) ? '#6a5c48' : base;   // the step edges
    if (back && tier >= 1 && r() < 0.32) col = ['#a03030', '#3050a0', '#d0a040', '#408040', '#c8c0b0'][Math.floor(r() * 5)]; // spectators in the back stands
    if (d > 0.965) col = '#e0d2b4';                                       // the rim
    px(x, y, col);
  }
  // sand floor with a drawn ring and crossed swords
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const di = norm(x, y, ix, iy);
    if (di > 1) continue;
    let col = r() > 0.8 ? '#c8a868' : '#d8b878';
    if (di > 0.9) col = '#8a6a40';
    if (Math.abs(di - 0.55) < 0.06) col = '#b89058';
    px(x, y, col);
  }
  ctx.fillStyle = '#e8ecf4';
  for (let i = 0; i < 7; i++) { px(cx - 4 + i, cy - 3 + i, '#e8ecf4'); px(cx + 3 - i, cy - 3 + i, '#e8ecf4'); }
  px(cx - 4, cy + 3, '#e8c170'); px(cx + 3, cy + 3, '#e8c170');
  // the main gate in the middle of the front wall, with a portcullis
  const gy = Math.round(cy + RY) + 1;
  ctx.fillStyle = '#2a1e18'; ctx.fillRect(cx - 4, gy + 2, 8, WALL - 2);
  ctx.fillStyle = '#c8b89a'; ctx.fillRect(cx - 5, gy + 1, 10, 1); ctx.fillRect(cx - 5, gy + 1, 1, WALL - 1); ctx.fillRect(cx + 4, gy + 1, 1, WALL - 1);
  ctx.fillStyle = '#6a6a72'; for (let k = 0; k < 4; k++) ctx.fillRect(cx - 3 + k * 2, gy + 3, 1, WALL - 4); ctx.fillRect(cx - 3, gy + 5, 7, 1);
  // banners on poles around the rim
  for (const [bx, by, col] of [[6, 13, '#c0392b'], [16, 5, '#2e5aa8'], [28, 3, '#e8c170'], [40, 5, '#2e5aa8'], [50, 13, '#c0392b']] as [number, number, string][]) {
    ctx.fillStyle = '#3a2a1e'; ctx.fillRect(bx, by - 7, 1, 8);
    ctx.fillStyle = col; ctx.fillRect(bx + 1, by - 7, 3, 4); px(bx + 2, by - 3, col);
  }
  return c;
}

// ---------- wildlife (side view, facing right; 2 frames each) ----------
const animalPal: Palette = {
  k: '#151018', w: '#f0ece0', W: '#ffffff', g: '#c8c2b4', f: '#2a2228',
  b: '#8a5a34', B: '#b07a48', l: '#d8b088', h: '#e8dcc0',
  c: '#26222c', C: '#3e3a48', y: '#e8c040',
  r: '#7a3a34', R: '#a05048', p: '#e8d070', t: '#c08070',
};
const sheepA = [
  '................', '................', '................', '................', '................',
  '.....kkkkkk.....', '...kkwWwwWwkk...', '..kwwwwgwwwwwkkk', '..kwgwwwwwwgwkfk', '.kwwwwwwgwwwwkff',
  '.kgwwwwwwwwwgk.k', '..kkwwwgwwwkk...', '...kfk...kfk....', '...kfk...kfk....', '...kk.....kk....', '................',
];
const sheepB = [...sheepA.slice(0, 12), '..kfk.....kfk...', '..kfk.....kfk...', '..kk.......kk...', '................'];
const deerA = [
  '................', '...........k.k..', '...........kbk..', '............kkk.', '...........kbBbk',
  '...........kbbkk', '..kkkkkkkkkbbk..', '.kbBBBBBBBbbk...', 'kbbhBBBBBBbbk...', '.kbbbbbbbbbbk...',
  '..kbbbbbbbbk....', '..kbk...kbk.....', '..kbk...kbk.....', '..kbk...kbk.....', '..kk....kk......', '................',
];
const deerB = [...deerA.slice(0, 11), '.kbk.....kbk....', '.kbk.....kbk....', '.kbk.....kbk....', '.kk......kk.....', '................'];
const crowA = [
  '................', '................', '................', '................', '................', '................',
  '................', '................', '.........kkk....', '..kkkkkkkCckyy..', '.kccccccccck....',
  '..kkccccccck....', '....kkkkkkk.....', '.....k..k.......', '.....k..k.......', '................',
];
const crowB = [
  '................', '................', '................', '..k.........k...', '..kck......kck..',
  '...kcck..kcck...', '....kccCCcck.yy.', '.....kcccck.....', '......kkkk......', '................', '................',
  '................', '................', '................', '................', '................',
];
const ratA = [
  '................', '................', '................', '................', '................', '................',
  '................', '................', '..........kk....', '....kkkkkkRRk...', '...krrrrrrrrrkp.',
  '..krrprrrrprrkk.', 'tkkrrrrrrrrrk...', '.t.kkrkkkrkk....', '....kk...kk.....', '................',
];
const ratB = [...ratA.slice(0, 12), '.t.kkrkk.krkk...', '...kk.....kk....', '................', '................'];
// the Pack Mule: grey-brown, long ears, saddlebags with a little flask poking out
const muleA = [
  '..........kk.k..', '..........kGkGk.', '..........kGkGk.', '...........kGGk.', '..........kGhGGk',
  '..........kGGGkk', '..kkkkkkkkkGGk..', '.kGkrrRkrrRkGk..', 'kGGkrRRkrRRkGk..', '.kGkrrrkrrrkGk..',
  '..kGkkkkkkkGGk..', '..kfk...kfk.....', '..kfk...kfk.....', '..kGk...kGk.....', '..kk....kk......', '................',
];
const muleB = [...muleA.slice(0, 11), '.kfk.....kfk....', '.kfk.....kfk....', '.kGk.....kGk....', '.kk......kk.....', '................'];
/** frames: sheep 0-1, deer 2-3, crow 4 (peck) 5 (fly), rot rat 6-7, pack mule 8-9; facing right */
export function makeAnimals(): HTMLCanvasElement {
  return strip([sheepA, sheepB, deerA, deerB, crowA, crowB, ratA, ratB, muleA, muleB].map(rows => ({ rows })), { ...animalPal, G: '#8a8278' });
}

// ---------- generated bosses (48x48) ----------
type BossLook = { robe: string; robeD: string; trim: string; skin: string; head: 'crown' | 'helm' | 'horns' | 'hood'; weapon: 'staff' | 'sword' | 'hammer' | 'none'; aura: string; twin?: boolean };
const BOSS_LOOKS: Record<string, BossLook> = {
  mage: { robe: '#3a3a8a', robeD: '#24245a', trim: '#9ab8ff', skin: '#d8d0e8', head: 'crown', weapon: 'staff', aura: '#6aa0ff' },
  'knight-gold': { robe: '#b08a30', robeD: '#7a5e1a', trim: '#f8e070', skin: '#5a5040', head: 'horns', weapon: 'sword', aura: '#f8d870' },
  'knight-storm': { robe: '#3e4a52', robeD: '#262e34', trim: '#8ad0d8', skin: '#a0a8b0', head: 'helm', weapon: 'hammer', aura: '#8ad0ff' },
  twins: { robe: '#3a3a52', robeD: '#24243a', trim: '#c0a0ff', skin: '#8a8aa0', head: 'helm', weapon: 'sword', aura: '#a080ff', twin: true },
  colossus: { robe: '#4a3a32', robeD: '#2e241e', trim: '#ff8a30', skin: '#5a4e4a', head: 'helm', weapon: 'hammer', aura: '#ff6a20' },
  'knight-red': { robe: '#9a2a2a', robeD: '#5e1414', trim: '#f0c860', skin: '#e8d0b0', head: 'helm', weapon: 'sword', aura: '#ff6a5a' },
};

function drawHumanoid(ctx: CanvasRenderingContext2D, L: BossLook, ox: number, scale: number) {
  const k = '#151018';
  const R = (x: number, y: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(ox + Math.round(x * scale), Math.round(y * scale), Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))); };
  // robe / body (trapezoid)
  for (let y = 18; y < 46; y++) {
    const half = 6 + (y - 18) * 0.45;
    R(24 - half - 1, y, half * 2 + 2, 1, k);
    R(24 - half, y, half * 2, 1, y % 7 === 0 ? L.robeD : L.robe);
    R(24 - half, y, 2, 1, L.robeD);
  }
  R(22, 18, 4, 28, L.trim); // sash
  R(14, 44, 20, 2, L.robeD);
  // shoulders + arms
  R(12, 18, 24, 5, k); R(13, 19, 22, 3, L.robeD);
  R(10, 21, 5, 14, k); R(11, 22, 3, 12, L.robe); R(33, 21, 5, 14, k); R(34, 22, 3, 12, L.robe);
  R(11, 34, 3, 2, L.skin); R(34, 34, 3, 2, L.skin);
  // head
  R(19, 7, 10, 11, k); R(20, 8, 8, 9, L.skin);
  R(21, 11, 2, 2, L.aura); R(25, 11, 2, 2, L.aura);
  if (L.head === 'crown') { R(19, 3, 10, 4, k); R(20, 4, 8, 3, L.trim); R(20, 2, 1, 2, L.trim); R(23, 1, 2, 3, L.trim); R(27, 2, 1, 2, L.trim); }
  if (L.head === 'helm') { R(18, 6, 12, 6, k); R(19, 7, 10, 4, L.robeD); R(21, 10, 6, 1, L.aura); R(23, 4, 2, 3, L.trim); }
  if (L.head === 'horns') { R(16, 4, 3, 5, L.trim); R(29, 4, 3, 5, L.trim); R(15, 2, 2, 3, L.trim); R(31, 2, 2, 3, L.trim); }
  if (L.head === 'hood') { R(18, 5, 12, 6, L.robeD); }
  // weapon
  if (L.weapon === 'staff') { R(39, 6, 2, 38, '#6b4a2e'); R(37, 2, 6, 6, k); R(38, 3, 4, 4, L.aura); R(39, 4, 2, 2, '#ffffff'); }
  if (L.weapon === 'sword') { R(39, 8, 3, 26, k); R(40, 9, 1, 24, '#e0e8f0'); R(37, 33, 7, 2, L.trim); R(40, 35, 1, 4, '#6b4a2e'); }
  if (L.weapon === 'hammer') { R(40, 14, 2, 26, '#6b4a2e'); R(36, 8, 10, 7, k); R(37, 9, 8, 5, L.robeD); R(37, 9, 8, 1, L.trim); }
}

function drawWyrm(ctx: CanvasRenderingContext2D, body: string, dark: string, light: string, eye: string) {
  const k = '#151018';
  const R = (x: number, y: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  // coiled body
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
    const d1 = Math.hypot(x - 22, (y - 34) * 1.4), d2 = Math.hypot(x - 30, (y - 24) * 1.3);
    const inBody = (d1 < 15 && d1 > 7) || (d2 < 8 && x > 26 && y < 30);
    if (!inBody) continue;
    const edge = (d1 < 15 && d1 > 13.6) || (d1 > 7 && d1 < 8.3);
    ctx.fillStyle = edge ? k : ((x + y) % 5 === 0 ? light : (y > 36 ? dark : body));
    ctx.fillRect(x, y, 1, 1);
  }
  // head
  R(28, 6, 18, 14, k); R(29, 7, 16, 12, body); R(29, 15, 16, 4, dark);
  R(37, 9, 3, 3, eye); R(43, 16, 3, 1, '#ffffff'); R(39, 16, 1, 3, '#ffffff');
  // horns / spines
  R(30, 2, 2, 5, light); R(34, 1, 2, 6, light); R(14, 18, 3, 4, light); R(8, 26, 3, 4, light);
  // wings
  for (let i = 0; i < 12; i++) { R(4 + i, 8 + Math.floor(i * 0.6), 1, 10 - Math.floor(i * 0.6), dark); }
  R(3, 7, 14, 1, k);
}

export function makeBoss(kind: string): HTMLCanvasElement {
  const [c, ctx] = canvas(48, 48);
  if (drawBespoke(ctx, kind)) return c;
  if (kind === 'wyrm-frost') drawWyrm(ctx, '#9ac8e0', '#5a8aa8', '#e8f8ff', '#60e0ff');
  else if (kind === 'wyrm-dark') drawWyrm(ctx, '#4a3a6a', '#2a2040', '#9a8ad0', '#ff4040');
  else if (kind === 'wyrm-ember') drawWyrm(ctx, '#c0482a', '#7a2a18', '#f0c060', '#ffe040');
  else if (kind === 'spirit-stag') drawStag(ctx);
  else {
    const L = BOSS_LOOKS[kind] ?? BOSS_LOOKS['knight-red'];
    if (L.twin) { drawHumanoid(ctx, L, -9, 0.82); drawHumanoid(ctx, { ...L, robe: '#52363a', robeD: '#3a2024', trim: '#ff9a80' }, 13, 0.82); }
    else drawHumanoid(ctx, L, 0, 1);
  }
  return c;
}

// ---------- the Steed (24x24 frames: down x2, up x2, right x2, left x2) ----------
const horsePal: Palette = { k: '#151018', b: '#7a4a2a', B: '#9a6238', d: '#55321c', m: '#2a1e18', r: '#a8323e', y: '#e8c170', w: '#e8e0d0' };
const horseSide = [
  '........................', '........................', '........................', '........................',
  '........................', '........................', '...................kk...', '..................kmbk..',
  '.................kmbBbk.', '................kmbbbbwk', '...kk...........kmbbkkk.', '..kmmkkkkkkkkkkkkmbbk...',
  '..kmkbBBBrryrrBBbbbbk...', '...kkbBBBrrrrrBBBbbk....', '....kbbbbbbbbbbbbbbk....', '....kbbbbbbbbbbbbbbk....',
  '....kbdkkbdk..kbdkkbdk..', '....kbdk.kbdk.kbdk.kbk..', '....kbk..kbk..kbk..kbk..', '....kmk..kmk..kmk..kmk..',
  '....kk...kk...kk...kk...', '........................', '........................', '........................',
];
const horseSideB = [...horseSide.slice(0, 16),
  '....kbdkkbdk...kbdkbdk..', '...kbdk...kbdkkbdk.kbk..', '...kbk.....kbkkbk..kbk..', '...kmk.....kmkkmk..kmk..',
  '...kk......kk.kk...kk...', '........................', '........................', '........................'];
const horseFront = [
  '........................', '........................', '........................', '........................',
  '........................', '........................', '..........kkkk..........', '.........kmbbmk.........',
  '.........kbBBbk.........', '.........kbwwbk.........', '.........kbbbbk.........', '........kkbbbbkk........',
  '.......kbbrryrrbbk......', '.......kbbrrrrrbbk......', '.......kbbbbbbbbbk......', '.......kbbbbbbbbbk......',
  '........kbdk.kbdk.......', '........kbdk.kbdk.......', '........kbk..kbk........', '........kmk..kmk........',
  '........kk...kk.........', '........................', '........................', '........................',
];
const horseFrontB = [...horseFront.slice(0, 16), '........kbdk..kbdk......', '........kbk...kbdk......', '........kmk...kbk.......', '........kk....kmk.......', '..............kk........', '........................', '........................', '........................'];
const horseBack = [
  '........................', '........................', '........................', '........................',
  '........................', '........................', '..........kkkk..........', '.........kmmmmk.........',
  '.........kbmmbk.........', '.........kbbbbk.........', '........kkbbbbkk........', '.......kbbrrrrrbbk......',
  '.......kbbrryrrbbk......', '.......kbbbbbbbbbk......', '.......kbbbbbbbbbk......', '........kbbmmbbbk.......',
  '........kbdkmkbdk.......', '........kbdkmkbdk.......', '........kbk.m.kbk.......', '........kmk...kmk.......',
  '........kk....kk........', '........................', '........................', '........................',
];
const horseBackB = [...horseBack.slice(0, 16), '........kbdkmkbdk.......', '........kbk.m.kbdk......', '........kmk...kbk.......', '........kk....kmk.......', '..............kk........', '........................', '........................', '........................'];
export function makeHorse(): HTMLCanvasElement {
  return strip([
    { rows: horseFront }, { rows: horseFrontB }, { rows: horseBack }, { rows: horseBackB },
    { rows: horseSide }, { rows: horseSideB }, { rows: horseSide, flip: true }, { rows: horseSideB, flip: true },
  ], horsePal, 24);
}


// ---------- Ashwing: the dragon mount (32x32, frames down×2, up×2, right×2, left×2) ----------
const DRAGON_PAL: Palette = { k: '#151018', r: '#c0482a', R: '#7a2a18', g: '#f0c060', w: '#9a3424', W: '#5a1a14', h: '#f0e0c0', e: '#ffe040' };
/** Lampwing (the Angular path): pale, moth-grey hide, eyes like gas lamps */
const LAMPWING_PAL: Palette = { k: '#151018', r: '#b8b4c8', R: '#6e6a80', g: '#e8e4f0', w: '#8a8498', W: '#3e3a4c', h: '#f0ecf8', e: '#ffb050' };
export function dragonRows(view: 'down' | 'up' | 'side', flap: boolean): string[] {
  const N = 32, g: string[][] = Array.from({ length: N }, () => Array(N).fill('.'));
  const put = (x: number, y: number, c: string) => { x = Math.round(x); y = Math.round(y); if (x >= 1 && y >= 1 && x < N - 1 && y < N - 1) g[y][x] = c; };
  const ell = (cx: number, cy: number, rx: number, ry: number, c: string) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) put(x, y, c);
  };
  const line = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, c: string) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
    for (let i = 0; i <= n; i++) { const t = i / n; ell(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, (w0 + (w1 - w0) * t) / 2 + 0.01, (w0 + (w1 - w0) * t) / 2 + 0.01, c); }
  };
  const tri = (a: number[], b: number[], c: number[], col: string) => {
    const minX = Math.floor(Math.min(a[0], b[0], c[0])), maxX = Math.ceil(Math.max(a[0], b[0], c[0]));
    const minY = Math.floor(Math.min(a[1], b[1], c[1])), maxY = Math.ceil(Math.max(a[1], b[1], c[1]));
    const sgn = (p: number[], q: number[], r: number[]) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const p = [x, y], d1 = sgn(p, a, b), d2 = sgn(p, b, c), d3 = sgn(p, c, a);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) put(x, y, col);
    }
  };
  const wing = (root: number[], root2: number[], tip: number[], spread = 0) => {
    tri(root, root2, tip, 'w');
    if (spread) tri(root2, tip, [(root2[0] + tip[0]) / 2, Math.max(root2[1], tip[1]) + spread], 'w');
    line(root[0], root[1], tip[0], tip[1], 1, 1, 'W');
    const mid = [(root2[0] + tip[0]) / 2, (root2[1] + tip[1]) / 2];
    line(root[0], root[1], mid[0], mid[1], 1, 1, 'W');
    put(tip[0], tip[1], 'h');
  };
  if (view === 'side') {
    line(3, 21, 11, 19, 1, 3.5, 'r'); tri([1, 19], [4, 21], [2, 24], 'R');
    if (!flap) wing([13, 16], [19, 16], [7, 3]);
    ell(15.5, 19, 7, 4, 'r'); ell(15.5, 21.5, 5, 1.6, 'g');
    line(20, 17, 24, 12, 3.5, 3, 'r');
    ell(26, 11, 3.5, 2.6, 'r'); line(27, 12, 30, 12, 2, 2, 'r'); put(30, 13, 'R'); put(27, 10, 'e');
    line(24, 9, 21, 6, 1.4, 1, 'h');
    for (const x of [12, 18]) { line(x, 22, x, 25, 2, 2, 'R'); put(x + 1, 25, 'h'); }
    for (let x = 10; x <= 21; x += 2) put(x, 15, 'R');
    if (flap) wing([13, 18], [19, 18], [9, 28]);
  } else {
    const down = view === 'down';
    const tipY = flap ? 26 : 5;
    wing([12, 13], [12, 18], [1, tipY], flap ? 1 : 6); wing([20, 13], [20, 18], [31, tipY], flap ? 1 : 6);
    if (down) line(16, 11, 16, 2, 3.5, 1, 'r'); else line(16, 21, 16, 30, 3.5, 1, 'r');
    ell(16, 16, 5, 6, 'r');
    if (down) ell(16, 18, 3, 3.5, 'g');
    else for (let y = 11; y <= 21; y += 2) put(16, y, 'R');
    const hy = down ? 25 : 7;
    line(16, down ? 20 : 12, 16, hy, 3.5, 3.5, 'r');
    ell(16, hy, 3.4, 3, 'r');
    if (down) { put(15, hy, 'e'); put(17, hy, 'e'); put(16, hy + 2, 'R'); }
    line(14, hy - 2, 12, hy - 5, 1.2, 1, 'h'); line(18, hy - 2, 20, hy - 5, 1.2, 1, 'h');
    for (const x of [12, 20]) { put(x, down ? 21 : 11, 'R'); put(x, down ? 22 : 10, 'h'); }
  }
  // outline
  const out = g.map(r => r.slice());
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx] && g[y + dy][x + dx] !== '.')) out[y][x] = 'k';
  return out.map(r => r.join(''));
}
export function makeDragonMount(pale = false): HTMLCanvasElement {
  return strip([
    { rows: dragonRows('down', false) }, { rows: dragonRows('down', true) },
    { rows: dragonRows('up', false) }, { rows: dragonRows('up', true) },
    { rows: dragonRows('side', false) }, { rows: dragonRows('side', true) },
    { rows: dragonRows('side', false), flip: true }, { rows: dragonRows('side', true), flip: true },
  ], pale ? LAMPWING_PAL : DRAGON_PAL, 32);
}


/** Shrine stones: 4 frames, the rune glows with the medal you've won (none, bronze, silver, gold). */
export function makeShrine(): HTMLCanvasElement {
  const glow = ['#b07ad8', '#e0a070', '#e0e4f0', '#ffe060'];
  const [c, ctx] = canvas(64, 16);
  for (let f = 0; f < 4; f++) {
    const o = f * 16;
    ctx.fillStyle = '#151018'; ctx.fillRect(o + 4, 1, 8, 14); ctx.fillRect(o + 3, 13, 10, 3);
    ctx.fillStyle = '#5a5470'; ctx.fillRect(o + 5, 2, 6, 12); ctx.fillStyle = '#7a7490'; ctx.fillRect(o + 5, 2, 2, 12);
    ctx.fillStyle = '#3a3448'; ctx.fillRect(o + 4, 13, 8, 2);
    ctx.fillStyle = glow[f]; ctx.fillRect(o + 7, 4, 2, 1); ctx.fillRect(o + 6, 5, 4, 1); ctx.fillRect(o + 7, 6, 2, 3); ctx.fillRect(o + 6, 9, 1, 1); ctx.fillRect(o + 9, 9, 1, 1);
  }
  return c;
}
/** a small "!" speech bubble */
export function makeBubble(): HTMLCanvasElement {
  const [c, ctx] = canvas(10, 12);
  ctx.fillStyle = '#151018'; ctx.fillRect(1, 0, 8, 9); ctx.fillRect(0, 1, 10, 7); ctx.fillRect(3, 9, 3, 2);
  ctx.fillStyle = '#f8e070'; ctx.fillRect(2, 1, 6, 7); ctx.fillRect(1, 2, 8, 5); ctx.fillRect(4, 8, 1, 2);
  ctx.fillStyle = '#151018'; ctx.fillRect(4, 2, 2, 3); ctx.fillRect(4, 6, 2, 1);
  return c;
}


/** Elderhorn: a stag of pale light with great branching antlers. */
function drawStag(ctx: CanvasRenderingContext2D) {
  const R = (x: number, y: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const body = '#bfe4ff', mid = '#8ac4f0', dark = '#4a7ab0', glow = '#ffffff', k = '#14203a';
  // legs
  for (const lx of [14, 18, 30, 34]) { R(lx - 1, 30, 4, 14, k); R(lx, 30, 2, 13, mid); R(lx, 43, 2, 1, glow); }
  // body
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
    const d = ((x - 24) / 14) ** 2 + ((y - 27) / 6.5) ** 2;
    if (d < 1) R(x, y, 1, 1, d < 0.45 ? body : mid);
    else if (d < 1.25) R(x, y, 1, 1, k);
  }
  R(16, 31, 18, 2, dark);
  // neck and head
  for (let i = 0; i < 9; i++) R(31 + i * 0.6, 23 - i, 5, 3, i % 2 ? body : mid);
  R(34, 12, 8, 6, k); R(35, 13, 7, 4, body); R(41, 15, 3, 2, mid); R(39, 14, 1, 1, '#2a3a6a');
  R(34, 11, 2, 2, mid); // ear
  // antlers: two great branching crowns
  const ant = (x0: number, dir: number) => {
    const line = (x: number, y: number, dx: number, dy: number, n: number) => { for (let i = 0; i < n; i++) R(Math.round(x + dx * i), Math.round(y + dy * i), 1, 1, i % 3 === 2 ? glow : '#dff2ff'); };
    line(x0, 11, 0.3 * dir, -1, 9);
    line(x0 + 1 * dir, 8, 1 * dir, -0.6, 6);
    line(x0 + 2 * dir, 5, -0.8 * dir, -0.9, 5);
    line(x0 + 2 * dir, 3, 1 * dir, -0.3, 6);
    line(x0, 9, -1 * dir, -0.5, 5);
  };
  ant(36, -1); ant(40, 1);
  // spirit glow specks
  for (const [x, y] of [[10, 20], [12, 34], [40, 30], [22, 18], [6, 28], [44, 22]]) R(x, y, 1, 1, glow);
}

/** The hidden lift: a stone disc ringed with pale light. */
/** an opened hidden way: a ring of old stones around a dark well (the glow is added in the world) */
export function makeHiddenWay(): HTMLCanvasElement {
  const [c, ctx] = canvas(16, 16);
  ctx.fillStyle = '#151018'; ctx.beginPath(); ctx.ellipse(8, 9, 7.5, 5.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#6a6070'; ctx.beginPath(); ctx.ellipse(8, 8.5, 6.5, 4.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#0a0810'; ctx.beginPath(); ctx.ellipse(8, 8.5, 4.2, 2.6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#9a90a8'; for (const [x, y] of [[2, 7], [5, 5], [10, 5], [13, 7], [12, 11], [4, 11]]) ctx.fillRect(x, y, 2, 1);
  return c;
}

export function makeLift(): HTMLCanvasElement {
  const [c, ctx] = canvas(16, 16);
  ctx.fillStyle = '#151018'; ctx.beginPath(); ctx.ellipse(8, 9, 7.5, 5.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a4458'; ctx.beginPath(); ctx.ellipse(8, 8.5, 6.5, 4.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#6a6480'; ctx.beginPath(); ctx.ellipse(8, 8, 5, 3.2, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#9ad8ff'; ctx.fillRect(4, 8, 8, 1); ctx.fillRect(7, 6, 2, 5);
  return c;
}
