/**
 * Fertigung im Lauf (Werte in data/fab.ts): Chips → Superchip → Grafikkarte, Sockel im Level, Rechenknoten.
 * Kein Phaser, kein DOM: die Darstellung liest `w.fab` und die FX-Ereignisse.
 */
import { FAB } from '../data/fab';
import { FX } from './fx';
import { spriteId } from './sprites';
import { ELEM_IDX, SLOT_FAB, type World } from './world';
import { nearest } from './weapons';

/** 0 = leer, 1 = Superchip eingebaut, 2 = Grafikkarte eingebaut */
export type NodeKind = 0 | 1 | 2;
export interface Socket { x: number; y: number; pc: boolean; node: NodeKind; prog: number; cd: number; t: number; }
export interface FabState {
  /** Punkte in der laufenden Fertigung und Ziel für den nächsten Superchip */
  pts: number; need: number;
  /** vorrätige Superchips und Grafikkarten */
  chips: number; gpus: number;
  /** insgesamt gefertigt und eingebaut */
  made: number; gpuMade: number; installed: number; gpuInstalled: number;
  sockets: Socket[]; nextSocket: number;
}

export const freshFab = (): FabState => ({ pts: 0, need: FAB.need, chips: 0, gpus: 0, made: 0, gpuMade: 0, installed: 0, gpuInstalled: 0, sockets: [], nextSocket: FAB.socketFirst });

/** Ereignis-Codes für FX.FAB (a) */
export const FAB_EV = { CHIP: 1, GPU: 2, INSTALL: 3, INSTALL_GPU: 4, SOCKET: 5 } as const;

/** Ein Chip wurde eingesammelt */
export function fabPick(w: World, val: number): void {
  const f = w.fab;
  f.pts += FAB.chipPts[val >= 15 ? 2 : val >= 3 ? 1 : 0];
  while (f.pts >= f.need) {
    f.pts -= f.need; f.chips++; f.made++; f.need = FAB.need + FAB.needGrow * f.made;
    w.fx.push(FX.FAB, w.px, w.py, FAB_EV.CHIP);
    w.sound('chest', 1.3);
    if (f.chips >= FAB.perGpu) {
      f.chips -= FAB.perGpu; f.gpus++; f.gpuMade++;
      w.fx.push(FX.FAB, w.px, w.py, FAB_EV.GPU);
      w.sound('evolve', 1.2);
    }
  }
}

const SPR_CHIP = spriteId('proj_node'), SPR_GPU = spriteId('proj_gpu');

export function updateFab(w: World, dt: number): void {
  const f = w.fab;
  // neue Sockel in der Nähe, bevorzugt in Laufrichtung
  f.nextSocket -= dt;
  if (f.nextSocket <= 0) {
    f.nextSocket = FAB.socketEvery;
    let open = 0;
    for (const s of f.sockets) if (!s.node) open++;
    if (open < FAB.socketMax) {
      let a = w.rng.range(0, Math.PI * 2);
      if ((w.moveX || w.moveY) && w.rng.chance(0.6)) a = Math.atan2(w.moveY, w.moveX) + w.rng.range(-0.9, 0.9);
      const d = w.rng.range(FAB.socketNear, FAB.socketFar);
      const share = FAB.rackShare[w.stage.id] ?? 0.5;
      f.sockets.push({ x: w.px + Math.cos(a) * d, y: w.py + Math.sin(a) * d, pc: !w.rng.chance(share), node: 0, prog: 0, cd: 0, t: 0 });
      w.fx.push(FX.FAB, w.px + Math.cos(a) * d, w.py + Math.sin(a) * d, FAB_EV.SOCKET);
    }
  }
  const has = f.chips > 0 || f.gpus > 0;
  const mul = w.stats.might * (1 + FAB.perMin * (w.time / 60));
  for (let i = f.sockets.length - 1; i >= 0; i--) {
    const s = f.sockets[i];
    s.t += dt;
    const dx = w.px - s.x, dy = w.py - s.y, d2 = dx * dx + dy * dy;
    if (!s.node) {
      if (d2 > FAB.socketForget * FAB.socketForget) { f.sockets.splice(i, 1); continue; }
      if (has && d2 < FAB.installR * FAB.installR) {
        s.prog += dt;
        if (s.prog >= FAB.installTime) install(w, s);
      } else s.prog = Math.max(0, s.prog - dt * 2);
      continue;
    }
    if (d2 > FAB.sleepDist * FAB.sleepDist) continue;
    // Rechenknoten schießt auf den nächsten Gegner
    s.cd -= dt;
    if (s.cd > 0) continue;
    const c = s.node === 2 ? FAB.gpu : FAB.chip;
    const sy = s.y - 10;
    const e = nearest(w, s.x, sy, c.range);
    if (e < 0) { s.cd = 0.2; continue; }
    s.cd = c.every;
    const base = Math.atan2(w.eY[e] - sy, w.eX[e] - s.x);
    for (let k = 0; k < c.shots; k++) shoot(w, s.x, sy, base + (k - (c.shots - 1) / 2) * 0.16, c, c.dmg * mul, s.node === 2 ? SPR_GPU : SPR_CHIP);
    if (s.node === 2) w.fx.push(FX.FAB, s.x, sy, 6); // Mündungsblitz der Grafikkarte
  }
}

function install(w: World, s: Socket): void {
  const f = w.fab;
  const gpu = f.gpus > 0;
  if (gpu) { f.gpus--; f.gpuInstalled++; } else f.chips--;
  s.node = gpu ? 2 : 1; s.prog = 0; s.cd = 0.3;
  f.installed++;
  // zu viele Knoten: der am weitesten entfernte geht aus
  const nodes = f.sockets.filter((x) => x.node);
  if (nodes.length > FAB.maxNodes) {
    let far = nodes[0], fd = -1;
    for (const n of nodes) { const d = (n.x - w.px) ** 2 + (n.y - w.py) ** 2; if (n !== s && d > fd) { fd = d; far = n; } }
    f.sockets.splice(f.sockets.indexOf(far), 1);
  }
  w.fx.push(FX.FAB, s.x, s.y, gpu ? FAB_EV.INSTALL_GPU : FAB_EV.INSTALL);
  w.sound(gpu ? 'evolve' : 'chestOpen');
  if (gpu) w.recalc();
}

function shoot(w: World, x: number, y: number, a: number, c: { speed: number; range: number; pierce: number }, dmg: number, sprite: number): void {
  const j = w.allocProj();
  if (j < 0) return;
  w.pSlot[j] = SLOT_FAB; w.pMotion[j] = 0; w.pX[j] = x; w.pY[j] = y; w.pVX[j] = Math.cos(a) * c.speed; w.pVY[j] = Math.sin(a) * c.speed;
  w.pLife[j] = w.pMax[j] = c.range / c.speed + 0.15; w.pDmg[j] = dmg; w.pR[j] = 4; w.pPierce[j] = c.pierce; w.pElem[j] = ELEM_IDX.volt; w.pKnock[j] = 0.6;
  w.pEvery[j] = 0; w.pSprite[j] = sprite; w.pCrit[j] = 0; w.pScale[j] = 1; w.pRot[j] = a;
}

/** Nächster leerer Sockel (für den Wegweiser), oder null */
export function nearestSocket(w: World): Socket | null {
  let best: Socket | null = null, bd = Infinity;
  for (const s of w.fab.sockets) if (!s.node) { const d = (s.x - w.px) ** 2 + (s.y - w.py) ** 2; if (d < bd) { bd = d; best = s; } }
  return best;
}
