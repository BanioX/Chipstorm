import { World } from '../src/core/world';
import { botSteer, botChoose } from '../src/core/bot';
const stage = process.argv[2] ?? 'hall', char = process.argv[3] ?? 'bit', mins = Number(process.argv[4] ?? 10), skill = Number(process.argv[5] ?? 1);
const w = new World({ char, stage, hard: false, seed: 7, shop: {}, relics: [], unlockedWeapons: ['strike','rear','worm','wave','slash','mortar'], unlockedPassives: ['rng'], relicToFind: 'dice' });
const dt = 1 / 60; let t0 = performance.now(), maxE = 0, maxP = 0, maxG = 0;
let worst = 0;
while (!w.over && w.time < mins * 60) {
  botSteer(w, { skill });
  const s = performance.now();
  w.update(dt);
  worst = Math.max(worst, performance.now() - s);
  w.fx.clear();
  botChoose(w, { skill });
  maxE = Math.max(maxE, w.eCount); maxP = Math.max(maxP, w.pCount); maxG = Math.max(maxG, w.gCount);
  if (Math.floor(w.time) % 60 === 0 && Math.floor(w.time - dt) % 60 !== 0) console.log(`t=${(w.time/60).toFixed(0)}m lvl=${w.level} hp=${w.hp.toFixed(0)} e=${w.eCount} p=${w.pCount} g=${w.gCount} kills=${w.run.kills} weapons=${w.weapons.map(x=>x.def.id+':'+x.level).join(',')} pas=${w.passives.map(p=>p.id+':'+p.level).join(',')}`);
}
console.log(`Ende t=${(w.time/60).toFixed(2)}m dead=${w.dead} won=${w.won} lvl=${w.level} kills=${w.run.kills} bosses=${w.run.bosses} gold=${w.run.gold.toFixed(0)} combos=${w.run.combos} evo=${w.run.evolutions} fus=${w.run.fusions}`);
console.log(`max e=${maxE} p=${maxP} g=${maxG}  real ${((performance.now()-t0)/1000).toFixed(1)}s, schlimmster Schritt ${worst.toFixed(2)} ms`);
console.log(Object.entries(w.run.damage).map(([k,v])=>k+':'+Math.round(v)).join(' '));
