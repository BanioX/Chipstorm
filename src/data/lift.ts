/**
 * Lift nach jedem Boss (außer dem letzten): Er hält dort, wo der Boss fiel. Wer einsteigt, bekommt eine kurze
 * Pause zum Planen (Build, Evolutionen, Fusionen, Fertigung), wählt eine Wartung und fährt eine Etage tiefer:
 * neuer Boden mit Kabelschächten und Brücken, die Gegner im Bild bleiben oben.
 */
export const LIFT = {
  /** so lange nach dem Bosstod, bis der Lift ankommt (s) */
  arrive: 2.5,
  /** Abstand zur Stelle des Bosses, Radius zum Einsteigen, Zeit im Lift bis zur Abfahrt */
  offset: 40, radius: 22, enterTime: 0.6,
  /** so lange wartet der Lift, dann fährt er ohne dich */
  wait: 75,
  /** Schutz nach der Ankunft unten (s) */
  invuln: 2.5,
};

/** Wartung im Lift: eine von drei zufälligen wählen */
export interface BoonDef { id: string; /** Kraft dauerhaft */ might?: number; /** Leben (Anteil) */ heal?: number; reroll?: number; skip?: number; banish?: number; chips?: number; magnet?: boolean; }
export const BOONS: BoonDef[] = [
  { id: 'repair', heal: 0.5 },
  { id: 'tune', reroll: 2, banish: 1 },
  { id: 'fab', chips: 1 },
  { id: 'overclock', might: 0.06 },
  { id: 'sweep', magnet: true, skip: 1 },
];
export const BOON_BY_ID: Record<string, BoonDef> = Object.fromEntries(BOONS.map((b) => [b.id, b]));

/**
 * Tiefere Etagen: je Bodenkachel (256 px) ein waagerechter und ein senkrechter Kabelschacht, darüber Gitterbrücken.
 * Im Schacht (nicht auf einer Brücke) bist du langsamer. Boden (art/floors.ts) und Kern lesen dieselbe Form.
 */
export const LOWER = { tile: 256, hy: [176, 48, 112], vx: [88, 200, 24], w: 28, bridge: 20, slow: 0.72 };
export interface LowerGeo { hy: number; vx: number; hb: number[]; vb: number[]; }
const geoCache: LowerGeo[] = [];
const wrap = (v: number) => ((v % LOWER.tile) + LOWER.tile) % LOWER.tile;
export function lowerGeo(level: number): LowerGeo {
  const k = level % 3;
  if (geoCache[k]) return geoCache[k];
  const hy = LOWER.hy[k], vx = LOWER.vx[k], W = LOWER.w, B = LOWER.bridge;
  const inH = (y: number) => wrap(y - hy) < W, inV = (x: number) => wrap(x - vx) < W;
  const hb: number[] = [], vb: number[] = [];
  for (let x = wrap(vx + W + 20), n = 0; n < 2; n++, x = wrap(x + 110)) if (!inV(x) && !inV(x + B)) hb.push(x);
  for (let y = wrap(hy + W + 30), n = 0; n < 2; n++, y = wrap(y + 120)) if (!inH(y) && !inH(y + B)) vb.push(y);
  return (geoCache[k] = { hy, vx, hb, vb });
}
/** Steht der Punkt im Schacht (und nicht auf einer Brücke)? */
export function inTrench(level: number, x: number, y: number): boolean {
  if (level <= 0) return false;
  const g = lowerGeo(level), W = LOWER.w, B = LOWER.bridge;
  const tx = wrap(x), ty = wrap(y);
  const h = wrap(ty - g.hy) < W, v = wrap(tx - g.vx) < W;
  if (!h && !v) return false;
  if (h && !v && g.hb.some((b) => wrap(tx - b) < B)) return false;
  if (v && !h && g.vb.some((b) => wrap(ty - b) < B)) return false;
  return true;
}
