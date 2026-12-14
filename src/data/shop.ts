import type { ShopDef } from '../core/types';

/** Dauerhafte Upgrades im Gold-Shop. Preis Stufe n = cost × growth^(n-1). */
export const SHOP: ShopDef[] = [
  { id: 's_might', stat: 'might', per: 0.05, max: 10, cost: 120, growth: 1.45 },
  { id: 's_maxhp', stat: 'maxHp', per: 10, max: 10, cost: 100, growth: 1.45 },
  { id: 's_armor', stat: 'armor', per: 1, max: 5, cost: 250, growth: 1.7 },
  { id: 's_regen', stat: 'regen', per: 0.15, max: 5, cost: 200, growth: 1.7 },
  { id: 's_move', stat: 'move', per: 0.04, max: 5, cost: 150, growth: 1.6 },
  { id: 's_magnet', stat: 'magnet', per: 0.15, max: 5, cost: 120, growth: 1.6 },
  { id: 's_luck', stat: 'luck', per: 0.08, max: 5, cost: 200, growth: 1.7 },
  { id: 's_growth', stat: 'growth', per: 0.05, max: 5, cost: 180, growth: 1.6 },
  { id: 's_greed', stat: 'greed', per: 0.1, max: 8, cost: 100, growth: 1.5 },
  { id: 's_cooldown', stat: 'cooldown', per: -0.025, max: 5, cost: 300, growth: 1.75 },
  { id: 's_area', stat: 'area', per: 0.05, max: 5, cost: 250, growth: 1.7 },
  { id: 's_duration', stat: 'duration', per: 0.08, max: 5, cost: 200, growth: 1.6 },
  { id: 's_speed', stat: 'speed', per: 0.08, max: 5, cost: 150, growth: 1.6 },
  { id: 's_crit', stat: 'crit', per: 0.02, max: 5, cost: 250, growth: 1.7 },
  { id: 's_status', stat: 'status', per: 0.05, max: 5, cost: 200, growth: 1.7 },
  { id: 's_revive', stat: 'revive', per: 1, max: 2, cost: 2500, growth: 2.4 },
  { id: 's_amount', stat: 'amount', per: 1, max: 2, cost: 4000, growth: 3 },
  { id: 's_reroll', special: 'reroll', per: 1, max: 3, cost: 300, growth: 2 },
  { id: 's_skip', special: 'skip', per: 1, max: 3, cost: 150, growth: 2 },
  { id: 's_banish', special: 'banish', per: 1, max: 3, cost: 300, growth: 2 },
];
export const SHOP_BY_ID: Record<string, ShopDef> = Object.fromEntries(SHOP.map((s) => [s.id, s]));
export const shopPrice = (s: ShopDef, level: number): number => Math.round(s.cost * Math.pow(s.growth, level));
/** Ladungen ohne Shop/Relikte */
export const BASE_CHARGES = { reroll: 0, skip: 2, banish: 0 };
/** Ladungen, die ein Relikt freischaltet */
export const RELIC_CHARGES = { reroll: 2, banish: 2 };
