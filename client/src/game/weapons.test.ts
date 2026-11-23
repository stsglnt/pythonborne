// Weapon arts are derived from the save: nothing new is stored, and nothing is unlocked by accident.
import { describe, it, expect, afterEach } from 'vitest';
import { freshState } from './state';
import { setActivePath } from '../content';
import { WEAPONS, pathWeapons, weaponUnlocked, wielded } from './weapons';

afterEach(() => setActivePath('python'));
const w = (id: string) => WEAPONS.find(x => x.id === id)!;

describe('weapon arts', () => {
  it('a new hero swings the steel sword, and only it is open', () => {
    const s = freshState('python');
    expect(wielded(s).id).toBe('steel');
    expect(pathWeapons().filter(x => weaponUnlocked(s, x)).map(x => x.id)).toEqual(['steel']);
  });

  it('bosses, gear and the forge unlock weapons; a chosen weapon is only held once it is yours', () => {
    const s = freshState('python');
    s.look = { ...(s.look ?? {}), head: 'none', chest: 'crimson', legs: 'charcoal', weapon: 'storm-rod' } as typeof s.look;
    expect(wielded(s).id).toBe('steel');
    s.bosses['sk-boss'] = { defeated: true, attempts: 1, at: 1 } as (typeof s.bosses)[string];
    expect(wielded(s).id).toBe('storm-rod');
    expect(w('storm-rod').magic).toBe(true);
    s.weapon = 3;
    expect(weaponUnlocked(s, w('tempered'))).toBe(true);
    s.gear['fastapi-staff'] = true;
    expect(weaponUnlocked(s, w('staff'))).toBe(true);
  });

  it('each path shows only its own weapons plus the shared ones', () => {
    setActivePath('angular');
    const ids = pathWeapons().map(x => x.id);
    expect(ids).toContain('ng-rapier');
    expect(ids).not.toContain('ember-axe');
    expect(ids).toContain('steel');
  });
});
