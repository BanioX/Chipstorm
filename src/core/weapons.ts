/**
 * Waffen-Mechaniken. Jede Waffe wählt über `behavior` (data/weapons.ts) eine Abschuss-Funktion; die Geschosse
 * bewegen sich nach ihrer Bewegungsart (M_*) und treffen über das räumliche Raster.
 */
import { FX } from './fx';
import { spriteId } from './sprites';
import { ELEM_IDX, TYPE_PILLAR, P_CAP, SLOTS, SLOT_ALLY, distToSeg, type World, type WeaponInst } from './world';
import { hitEnemy } from './status';

export const M = {
  STRAIGHT: 0, ORBIT: 1, BOOM: 2, HOMING: 3, ZONE: 4, MINE: 5, MINION: 6, LOB: 7, STRIKE: 8, RING: 9, SLASH: 10,
  AURA: 11, BEAM: 12, NODE: 13, DRONE: 14, HELIX: 15, MOEBIUS: 16,
} as const;
/** Flags je Geschoss */
const F_FRAG = 1, F_MINI = 2, F_TRAIL = 4, F_EXEC = 8, F_ZAP = 16, F_SPLIT = 32, F_PULL = 64;

const sprCache: Record<string, number> = {};
const spr = (n: string): number => (sprCache[n] ??= spriteId(n));
const TAU = Math.PI * 2;
let allyCount = 0;

const isPermanent = (inst: WeaponInst): boolean => inst.def.behavior === 'aura' || inst.st.duration >= 99 || inst.def.behavior === 'plasmanet' || inst.def.behavior === 'eclipse' || inst.def.behavior === 'botnet' || inst.def.behavior === 'moebius';

/**
 * Möbiusschleife im Stil von ONESTRAND: ein Ring um die Figur, schräg von oben gesehen (Neigung MOEBIUS_TILT),
 * mit einem Band, das sich auf einem Umlauf um eine halbe Drehung verdreht. u läuft von 0 bis 2: auf 0..1 die eine
 * Schiene (Mensch, silbern), auf 1..2 die andere (Maschine, blau). Beide sind in Wahrheit ein einziger Strang.
 * rot dreht den Ring um die Figur, spin lässt die halbe Drehung um den Ring wandern. out = [dx, dy, Tiefe -1..1].
 */
export const MOEBIUS_TILT = 1.05, MOEBIUS_BAND = 0.33;
export function moebiusPoint(u: number, R: number, rot: number, spin: number, out: Float32Array | number[]): void {
  const th = TAU * u + rot, ph = Math.PI * u + spin, b = R * MOEBIUS_BAND;
  const off = Math.cos(ph) * b, z = Math.sin(ph) * b;
  const x = Math.cos(th) * (R + off), y = Math.sin(th) * (R + off);
  const ct = Math.cos(MOEBIUS_TILT), st = Math.sin(MOEBIUS_TILT);
  out[0] = x; out[1] = y * ct - z * st; out[2] = (y * st + z * ct) / (R + b);
}
export const moebiusRot = (time: number): number => time * 0.35;
export const moebiusSpin = (time: number): number => time * 0.9;
const mp = new Float32Array(3);

/** Nächster Gegner (ohne Datensäulen) im Umkreis, -1 wenn keiner */
export function nearest(w: World, x: number, y: number, range: number): number {
  const n = w.grid.query(x, y, range);
  let best = -1, bd = range * range;
  for (let k = 0; k < n; k++) {
    const e = w.grid.out[k];
    if (!w.eAlive[e] || w.eType[e] === TYPE_PILLAR || w.eState[e] === 9) continue;
    const dx = w.eX[e] - x, dy = w.eY[e] - y, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
/** Zufälliger Gegner im Umkreis */
export function randomTarget(w: World, x: number, y: number, range: number): number {
  const n = w.grid.query(x, y, range);
  if (!n) return -1;
  for (let tries = 0; tries < 8; tries++) {
    const e = w.grid.out[w.rng.int(n)];
    if (!w.eAlive[e] || w.eType[e] === TYPE_PILLAR) continue;
    const dx = w.eX[e] - x, dy = w.eY[e] - y;
    if (dx * dx + dy * dy < range * range) return e;
  }
  return -1;
}

function spawn(w: World, inst: WeaponInst, motion: number, x: number, y: number, vx: number, vy: number, life: number, r: number, sprite: string): number {
  const i = w.allocProj();
  if (i < 0) return -1;
  w.pSlot[i] = inst.slot; w.pMotion[i] = motion; w.pX[i] = x; w.pY[i] = y; w.pVX[i] = vx; w.pVY[i] = vy;
  w.pLife[i] = life; w.pMax[i] = life; w.pDmg[i] = inst.st.dmg; w.pR[i] = r; w.pPierce[i] = inst.st.pierce;
  w.pElem[i] = ELEM_IDX[inst.def.element]; w.pKnock[i] = inst.st.knock; w.pEvery[i] = 0; w.pSprite[i] = spr(sprite);
  w.pCrit[i] = inst.st.crit; w.pRot[i] = Math.atan2(vy, vx);
  return i;
}

/** Bei geänderten Werten: dauerhafte Waffen neu aufbauen */
export function refreshWeapon(w: World, inst: WeaponInst): void {
  if (!isPermanent(inst)) return;
  w.killSlotProjectiles(inst.slot);
  const st = inst.st, b = inst.def.behavior;
  if (b === 'aura') {
    const i = spawn(w, inst, M.AURA, w.px, w.py, 0, 0, 1e9, st.extra * st.area, inst.def.sprite);
    if (i >= 0) { w.pEvery[i] = st.cooldown; w.pScale[i] = (st.extra * st.area * 2) / 64; w.pPierce[i] = 9999; }
  } else if (b === 'orbit' || b === 'plasmanet') {
    for (let k = 0; k < st.amount; k++) orbiter(w, inst, k, st.amount, 1e9, b === 'plasmanet' ? M.NODE : M.ORBIT);
  } else if (b === 'beam' || b === 'eclipse') {
    for (let k = 0; k < st.amount; k++) {
      const i = spawn(w, inst, M.BEAM, w.px, w.py, 0, 0, 1e9, 6 * st.area, inst.def.sprite);
      if (i < 0) continue;
      w.pA[i] = (k / st.amount) * TAU; w.pB[i] = st.speed; w.pC[i] = st.extra * st.area; w.pEvery[i] = 0.25;
      if (b === 'eclipse') w.pElem[i] = k % 2 ? ELEM_IDX.shadow : ELEM_IDX.light;
    }
  } else if (b === 'summon') {
    for (let k = 0; k < st.amount; k++) minion(w, inst, w.px, w.py, 1e9);
  } else if (b === 'moebius') {
    const R = st.extra * Math.sqrt(st.area);
    for (let k = 0; k < st.amount; k++) {
      const i = spawn(w, inst, M.MOEBIUS, w.px, w.py, 0, 0, 1e9, 8 * Math.sqrt(st.area), inst.def.sprite);
      if (i >= 0) { w.pA[i] = (k / st.amount) * 2; w.pB[i] = R; w.pC[i] = st.speed; w.pEvery[i] = 0.35; }
    }
  } else if (b === 'botnet') {
    for (let k = 0; k < st.amount; k++) {
      const i = spawn(w, inst, M.DRONE, w.px, w.py, 0, 0, 1e9, 6, inst.def.sprite);
      if (i >= 0) { w.pA[i] = (k / st.amount) * TAU; w.pTick[i] = w.rng.range(0, st.cooldown); w.pEvery[i] = 0.5; }
    }
  }
}

function orbiter(w: World, inst: WeaponInst, k: number, n: number, life: number, motion: number): void {
  const st = inst.st;
  const i = spawn(w, inst, motion, w.px, w.py, 0, 0, life, 7 * Math.sqrt(st.area), inst.def.sprite);
  if (i < 0) return;
  w.pA[i] = st.extra * (motion === M.NODE ? st.area : Math.sqrt(st.area)); w.pB[i] = (k / n) * TAU; w.pC[i] = st.speed; w.pEvery[i] = 0.45;
  w.pScale[i] = Math.sqrt(st.area);
  if (inst.def.id === 'orbit_evo') { w.pFlag[i] |= F_ZAP; w.pTick[i] = w.rng.range(0, 1); }
}

function minion(w: World, inst: WeaponInst, x: number, y: number, life: number): number {
  const i = spawn(w, inst, M.MINION, x + w.rng.range(-10, 10), y + w.rng.range(-10, 10), 0, 0, life, 5 * Math.sqrt(inst.st.area), inst.def.sprite);
  if (i >= 0) { w.pA[i] = -1; w.pEvery[i] = 0.4; w.pB[i] = inst.st.speed * w.rng.range(0.85, 1.15); w.pC[i] = w.rng.range(0, TAU); }
  return i;
}

/** Verbündete aus Tötungen (Botnetz, Polymorpher Wurm) */
export function spawnAllyBot(w: World, x: number, y: number, kind: 'worm' | 'bot', inst: WeaponInst): void {
  if (w.pCount > P_CAP - 150 || allyCount > 24) return;
  if (kind === 'worm') {
    const a = w.rng.range(0, TAU);
    const i = spawn(w, inst, M.HOMING, x, y, Math.cos(a) * inst.st.speed, Math.sin(a) * inst.st.speed, 1.6, 5, inst.def.sprite);
    if (i >= 0) { w.pA[i] = -1; w.pFlag[i] |= F_MINI; w.pDmg[i] *= 0.6; }
  } else {
    const i = spawn(w, inst, M.MINION, x, y, 0, 0, 5, 5, 'proj_botnet');
    if (i >= 0) { w.pSlot[i] = SLOT_ALLY; w.pA[i] = -1; w.pEvery[i] = 0.4; w.pB[i] = 200; w.pDmg[i] *= 0.6; w.pFlag[i] |= F_MINI; allyCount++; }
  }
}

export function updateWeapons(w: World, dt: number): void {
  for (const inst of w.weapons) {
    inst.timer -= dt;
    const perm = isPermanent(inst);
    if (perm) {
      if (inst.def.behavior === 'plasmanet' && inst.timer <= 0) { inst.timer = inst.st.cooldown; plasmaLinks(w, inst); }
      if (inst.def.behavior === 'moebius' && inst.timer <= 0) { inst.timer = inst.st.cooldown; moebiusBand(w, inst); }
      continue;
    }
    if (inst.timer > 0) continue;
    const extraTime = fire(w, inst);
    inst.timer += inst.st.cooldown + extraTime;
    if (inst.timer < 0) inst.timer = inst.st.cooldown;
    // Die Spirale feuert sehr oft: nur jede vierte Salve klingt
    if (inst.def.behavior !== 'spiral' || ((inst.alt = (inst.alt + 1) & 3) === 0)) w.sound(inst.def.sfx);
  }
}

/** Feuert eine Waffe. Rückgabe: zusätzliche Wartezeit (z. B. Dauer der Orbits) */
function fire(w: World, inst: WeaponInst): number {
  const st = inst.st, px = w.px, py = w.py, def = inst.def;
  const tgt = nearest(w, px, py, w.targetRange);
  const aimA = tgt >= 0 ? Math.atan2(w.eY[tgt] - py, w.eX[tgt] - px) : Math.atan2(w.faceY, w.faceX);
  const faceA = Math.atan2(w.faceY, w.faceX);
  switch (def.behavior) {
    case 'projectile': {
      for (let k = 0; k < st.amount; k++) {
        const a = aimA + (k - (st.amount - 1) / 2) * 0.1;
        const i = spawn(w, inst, M.STRAIGHT, px, py, Math.cos(a) * st.speed, Math.sin(a) * st.speed, st.duration, 4 * st.area, def.sprite);
        if (i >= 0) w.pScale[i] = st.area;
      }
      return 0;
    }
    case 'orbit': for (let k = 0; k < st.amount; k++) orbiter(w, inst, k, st.amount, st.duration, M.ORBIT); return st.duration;
    case 'beam': {
      for (let k = 0; k < st.amount; k++) {
        const i = spawn(w, inst, M.BEAM, px, py, 0, 0, st.duration, 6 * st.area, def.sprite);
        if (i < 0) continue;
        const dir = k % 2 ? -1 : 1;
        w.pA[i] = aimA + (k % 2 ? Math.PI : 0) - dir * 0.9; w.pB[i] = (dir * 1.8) / Math.max(0.5, st.duration); w.pC[i] = st.extra * st.area; w.pEvery[i] = 0.25;
      }
      return st.duration;
    }
    case 'chain': {
      for (let k = 0; k < st.amount; k++) chain(w, inst, k === 0 ? tgt : randomTarget(w, px, py, 260));
      return 0;
    }
    case 'boomerang': {
      for (let k = 0; k < st.amount; k++) {
        const a = aimA + (k - (st.amount - 1) / 2) * 0.5;
        const i = spawn(w, inst, M.BOOM, px, py, Math.cos(a) * st.speed, Math.sin(a) * st.speed, st.duration * 2.2, 7 * st.area, def.sprite);
        if (i >= 0) { w.pEvery[i] = 0.4; w.pScale[i] = st.area; w.pA[i] = st.duration; if (st.extra) w.pFlag[i] |= F_PULL; }
      }
      return 0;
    }
    case 'trap': {
      for (let k = 0; k < st.amount; k++) {
        const a = w.rng.range(0, TAU), r = k === 0 ? 0 : w.rng.range(20, 60);
        const i = spawn(w, inst, M.MINE, px + Math.cos(a) * r, py + Math.sin(a) * r, 0, 0, st.duration, st.extra * st.area, def.sprite);
        if (i >= 0) { w.pA[i] = 0.4; if (st.amount >= 3 && def.special) w.pFlag[i] |= F_SPLIT; }
      }
      return 0;
    }
    case 'summon': for (let k = 0; k < st.amount; k++) minion(w, inst, px, py, st.duration); return 0;
    case 'zone': {
      for (let k = 0; k < st.amount; k++) {
        const t = randomTarget(w, px, py, Math.min(w.targetRange, 300));
        const x = t >= 0 ? w.eX[t] : px + w.rng.range(-120, 120), y = t >= 0 ? w.eY[t] : py + w.rng.range(-120, 120);
        const i = spawn(w, inst, M.ZONE, x, y, 0, 0, st.duration, st.extra * st.area, def.sprite);
        if (i >= 0) { w.pEvery[i] = 0.5; w.pScale[i] = st.area; if (def.special) w.pFlag[i] |= F_EXEC; }
      }
      return 0;
    }
    case 'strike': {
      for (let k = 0; k < st.amount; k++) {
        const t = randomTarget(w, px, py, Math.min(w.targetRange, 340));
        const x = t >= 0 ? w.eX[t] : px + w.rng.range(-200, 200), y = t >= 0 ? w.eY[t] : py + w.rng.range(-140, 140);
        const i = spawn(w, inst, M.STRIKE, x, y, 0, 0, st.duration + k * 0.07, st.extra * st.area, def.sprite);
        if (i >= 0) w.pScale[i] = st.area;
      }
      return 0;
    }
    case 'rear': {
      const back = faceA + Math.PI, spread = st.extra ? Math.PI * 0.9 : 0.55;
      for (let k = 0; k < st.amount; k++) {
        const a = back + (st.amount > 1 ? (k / (st.amount - 1) - 0.5) * spread : 0);
        const i = spawn(w, inst, M.STRAIGHT, px, py, Math.cos(a) * st.speed, Math.sin(a) * st.speed, st.duration, 4 * st.area, def.sprite);
        if (i >= 0) { w.pScale[i] = st.area; if (st.extra) w.pFlag[i] |= F_TRAIL; }
      }
      return 0;
    }
    case 'cone': {
      const spread = 0.55 + st.amount * 0.025;
      for (let k = 0; k < st.amount; k++) {
        const a = aimA + (k / Math.max(1, st.amount - 1) - 0.5) * spread + w.rng.range(-0.04, 0.04);
        const s = st.speed * w.rng.range(0.85, 1.1);
        const i = spawn(w, inst, M.STRAIGHT, px, py, Math.cos(a) * s, Math.sin(a) * s, st.duration * w.rng.range(0.85, 1.15), 3.5 * st.area, def.sprite);
        if (i >= 0 && st.extra) w.pFlag[i] |= F_FRAG;
      }
      return 0;
    }
    case 'homing': {
      for (let k = 0; k < st.amount; k++) {
        const a = aimA + w.rng.range(-1.2, 1.2);
        const i = spawn(w, inst, M.HOMING, px, py, Math.cos(a) * st.speed, Math.sin(a) * st.speed, st.duration, 5 * Math.sqrt(st.area), def.sprite);
        if (i >= 0) w.pA[i] = -1;
      }
      return 0;
    }
    case 'ring': case 'thermo': {
      for (let k = 0; k < st.amount; k++) {
        const i = spawn(w, inst, M.RING, px, py, 0, 0, st.duration + k * 0.22 + 0.5, 0, def.sprite);
        if (i < 0) continue;
        w.pA[i] = 4; w.pB[i] = k * 0.22; w.pC[i] = st.extra * st.area; w.pEvery[i] = 0.35;
        if (def.behavior === 'thermo') { inst.alt ^= 1; w.pElem[i] = inst.alt ? ELEM_IDX.fire : ELEM_IDX.ice; }
      }
      return 0;
    }
    case 'slash': {
      const dirs = [0, Math.PI, Math.PI / 2, -Math.PI / 2];
      for (let k = 0; k < st.amount; k++) {
        const i = spawn(w, inst, M.SLASH, px, py, 0, 0, st.duration, st.extra * st.area, def.sprite);
        if (i < 0) continue;
        w.pA[i] = aimA + dirs[k % 4]; w.pEvery[i] = 0.3; w.pScale[i] = st.area; w.pRot[i] = w.pA[i];
        if (def.special) w.pFlag[i] |= F_EXEC;
      }
      return 0;
    }
    case 'lob': {
      for (let k = 0; k < st.amount; k++) {
        const t = randomTarget(w, px, py, Math.min(w.targetRange, 320));
        const x = t >= 0 ? w.eX[t] + w.rng.range(-10, 10) : px + w.rng.range(-160, 160), y = t >= 0 ? w.eY[t] + w.rng.range(-10, 10) : py + w.rng.range(-120, 120);
        const i = spawn(w, inst, M.LOB, px, py, 0, 0, st.speed + k * 0.05, st.extra * st.area, def.sprite);
        if (i < 0) continue;
        w.pA[i] = x; w.pB[i] = y; w.pC[i] = px; w.pD[i] = py;
        if (def.special) w.pFlag[i] |= F_SPLIT;
      }
      return 0;
    }
    case 'spiral': {
      // wie die Spiralkugeln des Endbosses: Arme gleichmäßig verteilt, die Spirale dreht sich je Salve weiter.
      // Die Evolution dreht jeden zweiten Arm gegenläufig: zwei Spiralen kreuzen sich.
      inst.ang += st.extra;
      const two = def.special === 'evo';
      for (let k = 0; k < st.amount; k++) {
        const a = (two && k % 2 ? -inst.ang : inst.ang) + (k / st.amount) * TAU;
        const i = spawn(w, inst, M.STRAIGHT, px, py, Math.cos(a) * st.speed, Math.sin(a) * st.speed, st.duration, 4 * Math.sqrt(st.area), def.sprite);
        if (i >= 0) w.pScale[i] = Math.sqrt(st.area);
      }
      return 0;
    }
    case 'helix': {
      // je Paar zwei Perlen mit halber Drehung Versatz: sie umkreisen einander auf dem Weg nach vorn
      const amp = st.extra * Math.sqrt(st.area);
      for (let k = 0; k < st.amount; k++) {
        const a = aimA + (k - (st.amount - 1) / 2) * 0.5;
        let first = -1;
        for (let h = 0; h < 2; h++) {
          const i = spawn(w, inst, M.HELIX, px, py, Math.cos(a) * st.speed, Math.sin(a) * st.speed, st.duration, 5 * Math.sqrt(st.area), def.sprite);
          if (i < 0) continue;
          w.pA[i] = a; w.pB[i] = h * Math.PI; w.pC[i] = px; w.pD[i] = py; w.pE[i] = amp; w.pEvery[i] = 0.4;
          w.pScale[i] = Math.sqrt(st.area); w.pTick[i] = -1;
          if (h === 0) first = i; else if (first >= 0) { w.pTick[i] = first; w.pTick[first] = i; }
        }
      }
      return 0;
    }
    default: return 0;
  }
}

/** Möbiusschleife: das ganze Band schneidet alle Gegner, die darauf stehen */
function moebiusBand(w: World, inst: WeaponInst): void {
  const st = inst.st, R = st.extra * Math.sqrt(st.area), band = R * MOEBIUS_BAND, ct = Math.cos(MOEBIUS_TILT);
  const n = w.grid.query(w.px, w.py, R + band + 20);
  for (let k = 0; k < n; k++) {
    const e = w.grid.out[k];
    if (!w.eAlive[e] || w.eType[e] === TYPE_PILLAR) continue;
    const dx = w.eX[e] - w.px, dy = (w.eY[e] - w.py) / ct;
    if (Math.abs(Math.hypot(dx, dy) - R) > band + w.eR[e]) continue;
    hitEnemy(w, e, st.dmg * 0.45, ELEM_IDX.volt, inst.slot, 0.2, dx, dy, st.crit);
  }
}

const visited = new Int32Array(64);
function chain(w: World, inst: WeaponInst, first: number): void {
  if (first < 0) return;
  const st = inst.st, jumps = st.extra, fork = inst.def.special === 'evo';
  let cur = first, fx = w.px, fy = w.py, nv = 0;
  for (let j = 0; j <= jumps && cur >= 0 && nv < 60; j++) {
    visited[nv++] = cur;
    const cx = w.eX[cur], cy = w.eY[cur];
    w.fx.push(FX.LINE, fx, fy, cx, cy, 3, 0.18);
    hitEnemy(w, cur, st.dmg, ELEM_IDX.volt, inst.slot, st.knock, cx - fx, cy - fy, st.crit);
    fx = cx; fy = cy;
    // nächstes Ziel: nächster nicht getroffener Gegner
    const n = w.grid.query(cx, cy, 110 * st.area);
    let best = -1, bd = (110 * st.area) ** 2, second = -1;
    for (let k = 0; k < n; k++) {
      const e = w.grid.out[k];
      if (!w.eAlive[e] || w.eType[e] === TYPE_PILLAR) continue;
      let seen = false; for (let v = 0; v < nv; v++) if (visited[v] === e) { seen = true; break; }
      if (seen) continue;
      const d = (w.eX[e] - cx) ** 2 + (w.eY[e] - cy) ** 2;
      if (d < bd) { bd = d; second = best; best = e; }
    }
    if (fork && second >= 0 && w.eAlive[second] && nv < 60) {
      visited[nv++] = second;
      w.fx.push(FX.LINE, cx, cy, w.eX[second], w.eY[second], 3, 0.18);
      hitEnemy(w, second, st.dmg * 0.7, ELEM_IDX.volt, inst.slot, st.knock, w.eX[second] - cx, w.eY[second] - cy, st.crit);
    }
    cur = best;
  }
}

/** Plasmanetz: Blitzlinien zwischen benachbarten Knoten */
const nodeIdx = new Int32Array(16);
function plasmaLinks(w: World, inst: WeaponInst): void {
  let n = 0;
  for (let i = 0; i < w.pHigh && n < 16; i++) if (w.pAlive[i] && w.pSlot[i] === inst.slot && w.pMotion[i] === M.NODE) nodeIdx[n++] = i;
  for (let k = 0; k < n; k++) {
    const a = nodeIdx[k], b = nodeIdx[(k + 1) % n];
    const ax = w.pX[a], ay = w.pY[a], bx = w.pX[b], by = w.pY[b];
    w.fx.push(FX.LINE, ax, ay, bx, by, 3, inst.st.cooldown + 0.04);
    const mx = (ax + bx) / 2, my = (ay + by) / 2, r = Math.hypot(bx - ax, by - ay) / 2 + 12;
    const q = w.grid.query(mx, my, r);
    for (let j = 0; j < q; j++) {
      const e = w.grid.out[j];
      if (!w.eAlive[e]) continue;
      if (distToSeg(w.eX[e], w.eY[e], ax, ay, bx, by) < w.eR[e] + 5) hitEnemy(w, e, inst.st.dmg * 0.6, ELEM_IDX.volt, inst.slot, 0.3, w.eX[e] - w.px, w.eY[e] - w.py, inst.st.crit);
    }
  }
}

/** Kollision eines Geschosses mit Gegnern im Radius r; gibt false zurück, wenn das Geschoss verbraucht ist */
function collide(w: World, i: number, x: number, y: number, r: number): boolean {
  const n = w.grid.query(x, y, r + 20);
  const every = w.pEvery[i], slot = w.pSlot[i];
  for (let k = 0; k < n; k++) {
    const e = w.grid.out[k];
    if (!w.eAlive[e]) continue;
    const dx = w.eX[e] - x, dy = w.eY[e] - y, rr = r + w.eR[e];
    if (dx * dx + dy * dy > rr * rr) continue;
    if (every > 0) {
      const c = e * SLOTS + slot;
      if (w.eHitCd[c] > w.time) continue;
      w.eHitCd[c] = w.time + every;
    } else {
      const b = i * 4;
      if (w.pLast[b] === e || w.pLast[b + 1] === e || w.pLast[b + 2] === e || w.pLast[b + 3] === e) continue;
      w.pLast[b + 3] = w.pLast[b + 2]; w.pLast[b + 2] = w.pLast[b + 1]; w.pLast[b + 1] = w.pLast[b]; w.pLast[b] = e;
    }
    const kx = w.pMotion[i] === M.STRAIGHT || w.pMotion[i] === M.HOMING ? w.pVX[i] : dx, ky = w.pMotion[i] === M.STRAIGHT || w.pMotion[i] === M.HOMING ? w.pVY[i] : dy;
    const dealt = hitEnemy(w, e, w.pDmg[i], w.pElem[i], slot, w.pKnock[i], kx, ky, w.pCrit[i]);
    if (dealt <= 0) continue;
    w.fx.push(FX.HIT, w.eX[e] - dx * 0.3, w.eY[e] - dy * 0.3, w.pElem[i]);
    if (w.pFlag[i] & F_EXEC && w.eAlive[e] && w.eType[e] < 1000 && w.eHp[e] < w.eMax[e] * 0.15) hitEnemy(w, e, w.eHp[e] + 1, 0, slot, 0, 0, 0, 0);
    if (w.pFlag[i] & F_FRAG) {
      for (let f = 0; f < 3; f++) {
        const a = Math.atan2(w.pVY[i], w.pVX[i]) + (f - 1) * 0.7, j = w.allocProj();
        if (j < 0) break;
        w.pSlot[j] = slot; w.pMotion[j] = M.STRAIGHT; w.pX[j] = w.eX[e]; w.pY[j] = w.eY[e]; w.pVX[j] = Math.cos(a) * 260; w.pVY[j] = Math.sin(a) * 260;
        w.pLife[j] = w.pMax[j] = 0.25; w.pDmg[j] = w.pDmg[i] * 0.45; w.pR[j] = 3; w.pPierce[j] = 1; w.pElem[j] = w.pElem[i]; w.pKnock[j] = 0.5;
        w.pEvery[j] = 0; w.pSprite[j] = w.pSprite[i]; w.pCrit[j] = w.pCrit[i]; w.pScale[j] = 0.7; w.pRot[j] = a;
        w.pLast[j * 4] = e;
      }
    }
    if (w.pMotion[i] === M.HOMING) {
      // Wurm: kleine Virus-Explosion
      const r2 = 18 * (w.pFlag[i] & F_MINI ? 0.7 : 1) * w.stats.area;
      w.fx.push(FX.EXPLO, x, y, r2, 4);
      const q = w.grid.query(x, y, r2 + 10);
      for (let j = 0; j < q; j++) { const o = w.grid.out[j]; if (o !== e && w.eAlive[o] && (w.eX[o] - x) ** 2 + (w.eY[o] - y) ** 2 < r2 * r2) hitEnemy(w, o, w.pDmg[i] * 0.5, 4, slot, 0.5, w.eX[o] - x, w.eY[o] - y, 0); }
    }
    if (every <= 0) {
      w.pPierce[i]--;
      if (w.pPierce[i] <= 0) { onExpire(w, i); w.freeProj(i); return false; }
    }
  }
  return true;
}

/** Was beim Ende eines Geschosses passiert (Schattenspur …) */
function onExpire(w: World, i: number): void {
  if (w.pFlag[i] & F_TRAIL) {
    const j = w.allocProj();
    if (j < 0) return;
    w.pSlot[j] = w.pSlot[i]; w.pMotion[j] = M.ZONE; w.pX[j] = w.pX[i]; w.pY[j] = w.pY[i]; w.pVX[j] = w.pVY[j] = 0;
    w.pLife[j] = w.pMax[j] = 1.6; w.pDmg[j] = w.pDmg[i] * 0.35; w.pR[j] = 22; w.pPierce[j] = 99; w.pElem[j] = w.pElem[i]; w.pKnock[j] = 0;
    w.pEvery[j] = 0.4; w.pSprite[j] = spr('zone_cryo'); w.pCrit[j] = 0; w.pScale[j] = 0.75; w.pFlag[j] = 128; // 128 = Schattenzone (Darstellung färbt)
  }
}

function explodeAt(w: World, i: number, x: number, y: number, r: number): void {
  w.blast(x, y, r, w.pDmg[i], w.pElem[i], w.pSlot[i]);
  w.sound('explosion', 1.2);
}

export function updateProjectiles(w: World, dt: number): void {
  const px = w.px, py = w.py;
  for (let i = 0; i < w.pHigh; i++) {
    if (!w.pAlive[i]) continue;
    w.pLife[i] -= dt;
    const m = w.pMotion[i];
    if (w.pLife[i] <= 0) {
      if (m === M.LOB) landLob(w, i);
      else if (m === M.STRIKE) { explodeAt(w, i, w.pX[i], w.pY[i], w.pR[i]); w.fx.push(FX.SHAKE, 0, 0, 1.2); }
      else if (m === M.MINE && w.pFlag[i] & F_MINI) explodeAt(w, i, w.pX[i], w.pY[i], w.pR[i]);
      else onExpire(w, i);
      if (w.pSlot[i] === SLOT_ALLY) allyCount--;
      w.freeProj(i);
      continue;
    }
    switch (m) {
      case M.STRAIGHT: {
        w.pX[i] += w.pVX[i] * dt; w.pY[i] += w.pVY[i] * dt;
        collide(w, i, w.pX[i], w.pY[i], w.pR[i]);
        break;
      }
      case M.ORBIT: case M.NODE: {
        w.pB[i] += w.pC[i] * dt;
        w.pX[i] = px + Math.cos(w.pB[i]) * w.pA[i]; w.pY[i] = py + Math.sin(w.pB[i]) * w.pA[i];
        w.pRot[i] += dt * 6;
        if (w.pFlag[i] & F_ZAP) {
          w.pTick[i] -= dt;
          if (w.pTick[i] <= 0) {
            w.pTick[i] = 1;
            const t = nearest(w, w.pX[i], w.pY[i], 100);
            if (t >= 0) { w.fx.push(FX.LINE, w.pX[i], w.pY[i], w.eX[t], w.eY[t], 3, 0.15); hitEnemy(w, t, w.pDmg[i] * 0.6, 3, w.pSlot[i], 0.3, w.eX[t] - w.pX[i], w.eY[t] - w.pY[i], w.pCrit[i]); }
          }
        }
        collide(w, i, w.pX[i], w.pY[i], w.pR[i]);
        break;
      }
      case M.BOOM: {
        const age = w.pMax[i] - w.pLife[i], half = w.pA[i] / 2;
        if (age < half) {
          const f = 1 - age / half;
          w.pX[i] += w.pVX[i] * f * dt; w.pY[i] += w.pVY[i] * f * dt;
          if (w.pFlag[i] & F_PULL && age + dt >= half * 0.95 && !(w.pD[i])) {
            w.pD[i] = 1;
            const j = w.allocProj();
            if (j >= 0) { // Wirbel am Wendepunkt
              w.pSlot[j] = w.pSlot[i]; w.pMotion[j] = M.ZONE; w.pX[j] = w.pX[i]; w.pY[j] = w.pY[i]; w.pLife[j] = w.pMax[j] = 2; w.pDmg[j] = w.pDmg[i] * 0.5;
              w.pR[j] = 34 * w.stats.area; w.pPierce[j] = 99; w.pElem[j] = 7; w.pKnock[j] = -1.2; w.pEvery[j] = 0.35; w.pSprite[j] = spr('ring_wave_evo'); w.pScale[j] = w.pR[j] / 16; w.pCrit[j] = 0; w.pFlag[j] = F_PULL;
            }
          }
        } else {
          const dx = px - w.pX[i], dy = py - w.pY[i], d = Math.hypot(dx, dy) || 1, s = Math.hypot(w.pVX[i], w.pVY[i]) * Math.min(1.4, (age - half) / half + 0.2);
          w.pX[i] += (dx / d) * s * dt; w.pY[i] += (dy / d) * s * dt;
          if (d < 14) { w.freeProj(i); break; }
        }
        w.pRot[i] += dt * 14;
        collide(w, i, w.pX[i], w.pY[i], w.pR[i]);
        break;
      }
      case M.HOMING: {
        let t = w.pA[i] | 0;
        if (t < 0 || !w.eAlive[t]) { t = nearest(w, w.pX[i], w.pY[i], 300); w.pA[i] = t; }
        const sp = Math.hypot(w.pVX[i], w.pVY[i]);
        if (t >= 0) {
          const want = Math.atan2(w.eY[t] - w.pY[i], w.eX[t] - w.pX[i]);
          let cur = Math.atan2(w.pVY[i], w.pVX[i]), diff = want - cur;
          while (diff > Math.PI) diff -= TAU; while (diff < -Math.PI) diff += TAU;
          cur += Math.max(-7 * dt, Math.min(7 * dt, diff));
          w.pVX[i] = Math.cos(cur) * sp; w.pVY[i] = Math.sin(cur) * sp;
        }
        w.pX[i] += w.pVX[i] * dt; w.pY[i] += w.pVY[i] * dt; w.pRot[i] = Math.atan2(w.pVY[i], w.pVX[i]);
        collide(w, i, w.pX[i], w.pY[i], w.pR[i]);
        break;
      }
      case M.ZONE: case M.AURA: {
        if (m === M.AURA) { w.pX[i] = px; w.pY[i] = py; }
        w.pTick[i] -= dt;
        if (w.pTick[i] <= 0) {
          w.pTick[i] = w.pEvery[i];
          const r = w.pR[i], x = w.pX[i], y = w.pY[i];
          const n = w.grid.query(x, y, r + 20);
          for (let k = 0; k < n; k++) {
            const e = w.grid.out[k];
            if (!w.eAlive[e]) continue;
            const dx = w.eX[e] - x, dy = w.eY[e] - y;
            if (dx * dx + dy * dy > (r + w.eR[e]) ** 2) continue;
            if (w.pFlag[i] & F_PULL) { w.eKX[e] -= dx * 3; w.eKY[e] -= dy * 3; }
            hitEnemy(w, e, w.pDmg[i], w.pElem[i], w.pSlot[i], w.pKnock[i], dx, dy, w.pCrit[i]);
            if (w.pFlag[i] & F_EXEC && w.eAlive[e]) { w.sChill[e] += 2; w.sSlowT[e] = 2.5; if (w.eType[e] < 1000 && w.sChill[e] >= 5) { w.sFrozenT[e] = 1.5; w.sChill[e] = 0; } }
          }
        }
        break;
      }
      case M.MINE: {
        if (w.pA[i] > 0) { w.pA[i] -= dt; break; }
        const t = nearest(w, w.pX[i], w.pY[i], 18);
        if (t >= 0) {
          explodeAt(w, i, w.pX[i], w.pY[i], w.pR[i]);
          if (w.pFlag[i] & F_SPLIT) for (let k = 0; k < 3; k++) {
            const j = w.allocProj();
            if (j < 0) break;
            const a = w.rng.range(0, TAU), r = w.rng.range(25, 50);
            w.pSlot[j] = w.pSlot[i]; w.pMotion[j] = M.MINE; w.pX[j] = w.pX[i] + Math.cos(a) * r; w.pY[j] = w.pY[i] + Math.sin(a) * r;
            w.pLife[j] = w.pMax[j] = 0.7; w.pDmg[j] = w.pDmg[i] * 0.5; w.pR[j] = w.pR[i] * 0.7; w.pPierce[j] = 1; w.pElem[j] = w.pElem[i];
            w.pKnock[j] = 1; w.pEvery[j] = 0; w.pSprite[j] = w.pSprite[i]; w.pCrit[j] = 0; w.pScale[j] = 0.7; w.pA[j] = 0.2; w.pFlag[j] = F_MINI;
          }
          w.freeProj(i);
        }
        break;
      }
      case M.MINION: {
        let t = w.pA[i] | 0;
        if (t < 0 || !w.eAlive[t]) { t = nearest(w, w.pX[i], w.pY[i], 260); w.pA[i] = t; }
        let tx: number, ty: number;
        if (t >= 0) { tx = w.eX[t]; ty = w.eY[t]; }
        else { w.pC[i] += dt * 2; tx = px + Math.cos(w.pC[i]) * 30; ty = py + Math.sin(w.pC[i]) * 30; }
        const dx = tx - w.pX[i], dy = ty - w.pY[i], d = Math.hypot(dx, dy) || 1, s = Math.min(d, w.pB[i] * dt);
        w.pX[i] += (dx / d) * s + Math.sin(w.time * 9 + i) * 0.4; w.pY[i] += (dy / d) * s + Math.cos(w.time * 8 + i) * 0.4;
        w.pVX[i] = dx; w.pVY[i] = dy;
        // Minions bleiben in der Nähe des Spielers
        if ((w.pX[i] - px) ** 2 + (w.pY[i] - py) ** 2 > 360 * 360) { w.pX[i] = px; w.pY[i] = py; w.pA[i] = -1; }
        collide(w, i, w.pX[i], w.pY[i], w.pR[i]);
        break;
      }
      case M.DRONE: {
        w.pA[i] += dt * 1.3;
        const r = 46 + Math.sin(w.time * 2 + i) * 8;
        w.pX[i] = px + Math.cos(w.pA[i]) * r; w.pY[i] = py + Math.sin(w.pA[i]) * r;
        w.pTick[i] -= dt;
        if (w.pTick[i] <= 0) {
          const inst = w.weapons.find((x) => x.slot === w.pSlot[i]);
          if (inst) {
            w.pTick[i] = inst.st.cooldown;
            const t = nearest(w, w.pX[i], w.pY[i], w.targetRange);
            if (t >= 0) {
              const a = Math.atan2(w.eY[t] - w.pY[i], w.eX[t] - w.pX[i]);
              const j = spawn(w, inst, M.HOMING, w.pX[i], w.pY[i], Math.cos(a) * inst.st.speed, Math.sin(a) * inst.st.speed, 2.5, 5, 'proj_worm');
              if (j >= 0) w.pA[j] = t;
            }
          }
        }
        collide(w, i, w.pX[i], w.pY[i], w.pR[i]);
        break;
      }
      case M.LOB: {
        const f = 1 - w.pLife[i] / w.pMax[i];
        w.pX[i] = w.pC[i] + (w.pA[i] - w.pC[i]) * f; w.pY[i] = w.pD[i] + (w.pB[i] - w.pD[i]) * f;
        w.pRot[i] += dt * 8;
        break;
      }
      case M.STRIKE: break;
      case M.RING: {
        if (w.pB[i] > 0) { w.pB[i] -= dt; w.pX[i] = px; w.pY[i] = py; break; }
        const inst = w.weapons.find((x) => x.slot === w.pSlot[i]);
        const speed = inst ? inst.st.speed : 200;
        w.pA[i] += speed * dt;
        if (w.pA[i] > w.pC[i]) { w.freeProj(i); break; }
        w.pScale[i] = (w.pA[i] * 2) / 32;
        const r = w.pA[i], x = w.pX[i], y = w.pY[i];
        const n = w.grid.query(x, y, r + 16);
        for (let k = 0; k < n; k++) {
          const e = w.grid.out[k];
          if (!w.eAlive[e]) continue;
          const dx = w.eX[e] - x, dy = w.eY[e] - y, d = Math.sqrt(dx * dx + dy * dy);
          if (Math.abs(d - r) > 10 + w.eR[e]) continue;
          const c = e * SLOTS + w.pSlot[i];
          if (w.eHitCd[c] > w.time) continue;
          w.eHitCd[c] = w.time + w.pEvery[i];
          hitEnemy(w, e, w.pDmg[i], w.pElem[i], w.pSlot[i], w.pKnock[i], dx, dy, w.pCrit[i]);
        }
        break;
      }
      case M.SLASH: {
        w.pX[i] = px; w.pY[i] = py;
        const r = w.pR[i], a0 = w.pA[i];
        const n = w.grid.query(px, py, r + 20);
        for (let k = 0; k < n; k++) {
          const e = w.grid.out[k];
          if (!w.eAlive[e]) continue;
          const dx = w.eX[e] - px, dy = w.eY[e] - py, d = Math.hypot(dx, dy);
          if (d > r + w.eR[e]) continue;
          let da = Math.atan2(dy, dx) - a0; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
          if (Math.abs(da) > 1.15 && d > 14) continue;
          const c = e * SLOTS + w.pSlot[i];
          if (w.eHitCd[c] > w.time) continue;
          w.eHitCd[c] = w.time + w.pEvery[i];
          hitEnemy(w, e, w.pDmg[i], w.pElem[i], w.pSlot[i], w.pKnock[i], dx, dy, w.pCrit[i]);
          if (w.pFlag[i] & F_EXEC && w.eAlive[e] && w.eType[e] < 1000 && w.eHp[e] < w.eMax[e] * 0.15) hitEnemy(w, e, w.eHp[e] + 1, 6, w.pSlot[i], 0, 0, 0, 0);
        }
        break;
      }
      case M.HELIX: {
        const age = w.pMax[i] - w.pLife[i], ph = age * 7 + w.pB[i], a = w.pA[i];
        const s = Math.sin(ph) * w.pE[i] * Math.min(1, age * 5);
        w.pX[i] = w.pC[i] + w.pVX[i] * age - Math.sin(a) * s;
        w.pY[i] = w.pD[i] + w.pVY[i] * age + Math.cos(a) * s;
        w.pScale[i] = (w.pR[i] / 5) * (0.85 + 0.25 * Math.cos(ph));
        collide(w, i, w.pX[i], w.pY[i], w.pR[i]);
        break;
      }
      case M.MOEBIUS: {
        w.pA[i] += w.pC[i] * dt;
        if (w.pA[i] >= 2) w.pA[i] -= 2;
        moebiusPoint(w.pA[i], w.pB[i], moebiusRot(w.time), moebiusSpin(w.time), mp);
        w.pX[i] = px + mp[0]; w.pY[i] = py + mp[1];
        w.pScale[i] = (w.pR[i] / 8) * (0.8 + 0.3 * mp[2]);
        const human = w.pA[i] < 1;
        w.pSprite[i] = spr(human ? 'proj_moebius_a' : 'proj_moebius_b'); w.pElem[i] = human ? 0 : ELEM_IDX.volt;
        collide(w, i, w.pX[i], w.pY[i], w.pR[i]);
        break;
      }
      case M.BEAM: {
        w.pX[i] = px; w.pY[i] = py;
        w.pA[i] += w.pB[i] * dt;
        w.pRot[i] = w.pA[i];
        const len = w.pC[i], ex = px + Math.cos(w.pA[i]) * len, ey = py + Math.sin(w.pA[i]) * len;
        const mx = (px + ex) / 2, my = (py + ey) / 2;
        const n = w.grid.query(mx, my, len / 2 + 16);
        for (let k = 0; k < n; k++) {
          const e = w.grid.out[k];
          if (!w.eAlive[e]) continue;
          if (distToSeg(w.eX[e], w.eY[e], px, py, ex, ey) > w.pR[i] + w.eR[e]) continue;
          const c = e * SLOTS + w.pSlot[i];
          if (w.eHitCd[c] > w.time) continue;
          w.eHitCd[c] = w.time + w.pEvery[i];
          hitEnemy(w, e, w.pDmg[i], w.pElem[i], w.pSlot[i], w.pKnock[i], w.eX[e] - px, w.eY[e] - py, w.pCrit[i]);
        }
        break;
      }
    }
  }
}

function landLob(w: World, i: number): void {
  const x = w.pA[i], y = w.pB[i];
  explodeAt(w, i, x, y, w.pR[i]);
  const subs = w.pFlag[i] & F_SPLIT ? 3 : 0;
  for (let k = 0; k < subs; k++) { const a = (k / 3) * TAU + 0.5; w.blast(x + Math.cos(a) * w.pR[i], y + Math.sin(a) * w.pR[i], w.pR[i] * 0.6, w.pDmg[i] * 0.5, 2, w.pSlot[i]); }
  const j = w.allocProj();
  if (j < 0) return;
  w.pSlot[j] = w.pSlot[i]; w.pMotion[j] = M.ZONE; w.pX[j] = x; w.pY[j] = y; w.pVX[j] = w.pVY[j] = 0;
  const inst = w.weapons.find((q) => q.slot === w.pSlot[i]);
  w.pLife[j] = w.pMax[j] = inst ? inst.st.duration : 2; w.pDmg[j] = w.pDmg[i] * 0.15; w.pR[j] = w.pR[i] * 0.9; w.pPierce[j] = 99; w.pElem[j] = 2;
  w.pKnock[j] = 0; w.pEvery[j] = 0.5; w.pSprite[j] = spr('zone_frost'); w.pCrit[j] = 0; w.pScale[j] = (w.pR[j] * 2) / 32; w.pFlag[j] = 0;
}

export const resetAllies = (): void => { allyCount = 0; };
