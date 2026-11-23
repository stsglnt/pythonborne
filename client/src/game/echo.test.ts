import { describe, expect, it } from 'vitest';
import { finishWalk, idleTail, nearIndex, othersOnly, pathLength, pickEcho, sampleAt, WALK_MIN } from './echo';

const line = (n: number, step = 5) => Array.from({ length: n }, (_, i) => [100 + i * step, 200]);

describe('echoes', () => {
  it('trims standing still at both ends and rejects short walks', () => {
    const still = Array.from({ length: 10 }, () => [100, 200]);
    const walk = finishWalk([...still, ...line(60), ...Array.from({ length: 10 }, () => [395, 200])])!;
    expect(walk[0]).toEqual([100, 200]);
    expect(walk[walk.length - 1]).toEqual([395, 200]);
    expect(walk.length).toBe(60);
    expect(finishWalk(line(WALK_MIN - 1))).toBeNull();          // too short in time
    expect(finishWalk(line(60, 1))).toBeNull();                  // too short in distance (pacing on the spot)
  });

  it('counts idle samples at the end', () => {
    expect(idleTail([...line(5), [120, 200], [120, 200], [121, 200]])).toBe(3);
    expect(idleTail(line(5))).toBe(0);
  });

  it('glides between samples but snaps across teleports', () => {
    const pts = [[0, 0], [10, 0], [500, 0], [510, 0]];
    expect(sampleAt(pts, 100, 50)).toMatchObject({ x: 5, y: 0, done: false });
    expect(sampleAt(pts, 100, 150)).toMatchObject({ x: 10, dx: 0 });     // the jump: stay put, then appear
    expect(sampleAt(pts, 100, 250).x).toBe(505);
    expect(sampleAt(pts, 100, 9999)).toMatchObject({ x: 510, done: true });
    expect(pathLength(pts)).toBe(20);
  });

  it('starts an echo near you, not on top of you', () => {
    const pts = line(80);
    const i = nearIndex(pts, 100, 200, 70, 190);
    expect(i).toBe(14); // 70 px away
    expect(nearIndex(pts, 9999, 200, 70, 190)).toBe(-1);
  });

  it('never invents an echo: an empty pool gives nothing', () => {
    expect(pickEcho([], new Set(), 100, 200, () => false)).toBeNull();
  });

  it('picks a real recording from another player when one passes nearby', () => {
    const rec = { id: 7, points: line(80) };
    expect(pickEcho([rec], new Set(), 100, 200, () => false)).toEqual({ rec, from: 14 });
    expect(pickEcho([rec], new Set([rec]), 100, 200, () => false)).toBeNull();      // already shown
    expect(pickEcho([rec], new Set(), 100, 200, () => true)).toBeNull();            // starts in a hidden place
    expect(pickEcho([rec], new Set(), 9999, 9999, () => false)).toBeNull();         // nowhere near you
  });

  it('never shows a recording you uploaded yourself', () => {
    const a = { id: 1, points: line(80) }, b = { id: 2, points: line(80) }, old = { points: line(80) };
    expect(othersOnly([a, b, old], new Set([1]))).toEqual([b, old]);
  });
});
