import { describe, it, expect } from 'vitest';
import { migrate, fresh, SAVE_VERSION, checkAchievements, applyRun, buyShop, buyChar } from '../../src/core/save';
import { world } from './helpers';

describe('Spielstand', () => {
  it('leere oder kaputte Daten → frischer Stand', () => {
    expect(migrate(null)).toEqual(fresh());
    expect(migrate('quatsch')).toEqual(fresh());
  });
  it('v1: coins → gold, Einstellungen ergänzt', () => {
    const s = migrate({ version: 1, coins: 321, chars: ['bit'] });
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.gold).toBe(321);
    expect((s as unknown as Record<string, unknown>).coins).toBeUndefined();
    expect(s.settings.music).toBeCloseTo(0.7);
  });
  it('v2: flaches seen → Kodex, Tasten als Liste', () => {
    const s = migrate({ version: 2, gold: 5, seen: ['pulse', 'spam', 'rack', 'overclock', 'dice', 'gibtsnicht'], settings: { keys: { up: 'KeyI' }, music: 0.2 } });
    expect(s.codex.weapons).toEqual(['pulse']);
    expect(s.codex.enemies).toEqual(['spam']);
    expect(s.codex.bosses).toEqual(['rack']);
    expect(s.codex.passives).toEqual(['overclock']);
    expect(s.codex.relics).toEqual(['dice']);
    expect(s.settings.keys.up).toEqual(['KeyI']);
    expect(s.settings.keys.down).toEqual(fresh().settings.keys.down);
    expect(s.settings.music).toBeCloseTo(0.2);
  });
  it('aktuelle Version bleibt erhalten', () => {
    const a = fresh(); a.gold = 99; a.chars.push('nox');
    expect(migrate(JSON.parse(JSON.stringify(a)))).toEqual(a);
  });
  it('Lauf übernehmen gibt Gold, Statistik und Erfolge', () => {
    const s = fresh(); const w = world();
    w.run.kills = 150; w.run.time = 330; w.run.gold = 40;
    const r = applyRun(s, w.run, 'hall', false, false, [], [], []);
    expect(r.gold).toBeGreaterThan(40);
    expect(s.stats.runs).toBe(1);
    expect(s.achievements).toContain('a_kills_100');
    expect(s.achievements).toContain('a_time_5');
    expect(checkAchievements(s)).toEqual([]); // nichts doppelt
  });
  it('Shop und Figurenkauf prüfen das Gold', () => {
    const s = fresh();
    expect(buyShop(s, 's_might')).toBe(false);
    s.gold = 10000;
    expect(buyShop(s, 's_might')).toBe(true);
    expect(s.shop.s_might).toBe(1);
    expect(buyChar(s, 'bulwark')).toBe(true);
    expect(buyChar(s, 'bulwark')).toBe(false);
    expect(s.chars).toContain('bulwark');
  });
});
