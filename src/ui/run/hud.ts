/** Anzeige im Lauf: Erfahrung, Zeit, Kills, Gold, Waffen/Passive, Bossleben, Warn-Banner, Kombo-Hinweis, Pause-Knopf */
import type { App } from '../../app';
import type { World } from '../../core/world';
import { TYPE_BOSS } from '../../core/world';
import { h, icon, iconFit, fmtTime, fmtNum } from '../dom';
import { weaponIcon } from './describe';
import { MAX_WEAPON_LEVEL } from '../../data/weapons';
import { MAX_PASSIVE_LEVEL } from '../../data/passives';
import { t } from '../../i18n';

export class Hud {
  readonly el: HTMLElement;
  private xp: HTMLElement; private lv: HTMLElement; private timer: HTMLElement; private kills: HTMLElement; private gold: HTMLElement;
  private wRow: HTMLElement; private pRow: HTMLElement; private boss: HTMLElement; private bossName: HTMLElement; private bossFill: HTMLElement;
  private bannerEl: HTMLElement; private comboEl: HTMLElement; private hpFill: HTMLElement; private hpText: HTMLElement; private rev: HTMLElement;
  private fabFill: HTMLElement; private fabChips: HTMLElement; private fabGpus: HTMLElement;
  private last = { lv: -1, time: -1, kills: -1, gold: -1, sig: '', boss: -1, hp: -1, rev: -1, fab: '' };
  private frame = 0;
  private bannerT: ReturnType<typeof setTimeout> | null = null;
  private comboT: ReturnType<typeof setTimeout> | null = null;

  constructor(private app: App, private host: { pause(): void }) {
    this.xp = h('i'); this.lv = h('span.lv');
    this.timer = h('div.timer', '00:00');
    this.kills = h('span'); this.gold = h('span');
    this.hpFill = h('i'); this.hpText = h('span.hptext');
    this.rev = h('span.rev', { title: t('hud.revives') });
    this.fabFill = h('i'); this.fabChips = h('span.n'); this.fabGpus = h('span.n');
    this.wRow = h('div.slots.wslots'); this.pRow = h('div.slots.pslots');
    this.bossName = h('span.bname'); this.bossFill = h('i');
    this.boss = h('div.bossbar', this.bossName, h('div.bar', this.bossFill));
    this.bannerEl = h('div.banner'); this.comboEl = h('div.combo');
    const pauseBtn = h('button.btn.icon-only.pausebtn.silent', { 'aria-label': t('key.pause'), onclick: () => this.host.pause() }, icon('icon_ui_pause', 2));
    this.el = h('div.hud',
      h('div.xpbar', this.xp, this.lv),
      h('div.hudtop',
        h('div.hudleft', h('div.hp', h('div.bar', this.hpFill), this.hpText, this.rev), h('div.stat', icon('icon_ui_kill', 1), this.kills), h('div.stat.gold', icon('icon_ui_gold', 1), this.gold),
          h('div.fab', { title: t('fab.title') }, iconFit('part_chip', 14), h('div.bar', this.fabFill), this.fabChips, iconFit('part_gpu', 22), this.fabGpus)),
        this.timer,
        h('div.hudright', pauseBtn)),
      h('div.build', this.wRow, this.pRow),
      this.boss, this.bannerEl, this.comboEl);
  }

  show(w: World): void {
    this.last = { lv: -1, time: -1, kills: -1, gold: -1, sig: '', boss: -1, hp: -1, rev: -1, fab: '' };
    this.boss.classList.remove('on');
    this.bannerEl.classList.remove('on');
    if (!this.el.isConnected) this.app.ui.appendChild(this.el);
    this.update(w);
  }
  hide(): void { this.el.remove(); }
  setBlocked(b: boolean): void { this.el.classList.toggle('blocked', b); }

  banner(text: string, kind: 'boss' | 'warn' | 'event' | 'revive' | 'fab'): void {
    this.bannerEl.textContent = text;
    this.bannerEl.className = 'banner on ' + kind;
    if (this.bannerT) clearTimeout(this.bannerT);
    this.bannerT = setTimeout(() => this.bannerEl.classList.remove('on'), 2600);
  }
  combo(kind: number): void {
    this.comboEl.textContent = t('combo.' + kind);
    this.comboEl.className = 'combo on c' + kind;
    if (this.comboT) clearTimeout(this.comboT);
    this.comboT = setTimeout(() => this.comboEl.classList.remove('on'), 900);
  }

  update(w: World): void {
    this.frame++;
    const L = this.last;
    this.xp.style.transform = `scaleX(${Math.min(1, w.xp / w.need)})`;
    if (w.level !== L.lv) { L.lv = w.level; this.lv.textContent = t('hud.level', { n: w.level }); }
    const sec = Math.floor(w.time);
    if (sec !== L.time) { L.time = sec; this.timer.textContent = fmtTime(sec); }
    if (w.run.kills !== L.kills) { L.kills = w.run.kills; this.kills.textContent = fmtNum(w.run.kills); }
    const g = Math.floor(w.run.gold);
    if (g !== L.gold) { L.gold = g; this.gold.textContent = fmtNum(g); }
    const hp = Math.ceil(Math.max(0, w.hp));
    if (hp !== L.hp) {
      L.hp = hp;
      const f = Math.max(0, w.hp / w.stats.maxHp);
      this.hpFill.style.transform = `scaleX(${f})`;
      this.hpFill.className = f < 0.3 ? 'low' : f < 0.6 ? 'mid' : '';
      this.hpText.textContent = `${hp}/${Math.round(w.stats.maxHp)}`;
    }
    if (w.revives !== L.rev) {
      L.rev = w.revives;
      this.rev.replaceChildren(...Array.from({ length: w.revives }, () => icon('icon_ui_heart', 1)));
      this.rev.classList.toggle('on', w.revives > 0);
    }
    // Fertigung
    const fb = w.fab;
    this.fabFill.style.transform = `scaleX(${Math.min(1, fb.pts / fb.need)})`;
    const fsig = fb.chips + ':' + fb.gpus;
    if (fsig !== L.fab) { L.fab = fsig; this.fabChips.textContent = '×' + fb.chips; this.fabGpus.textContent = '×' + fb.gpus; this.fabGpus.parentElement?.classList.toggle('gpu', fb.gpus > 0); }
    // Build-Leiste alle 10 Bilder prüfen
    if (this.frame % 10 === 0) {
      let sig = '';
      for (const x of w.weapons) sig += x.def.id + x.level + ',';
      sig += '|';
      for (const p of w.passives) sig += p.id + p.level + ',';
      if (sig !== L.sig) { L.sig = sig; this.buildSlots(w); }
    }
    // Boss
    let be = -1;
    for (const b of w.bosses) if (w.eAlive[b.e] && w.eType[b.e] >= TYPE_BOSS) { be = b.e; if (be !== L.boss) { L.boss = be; this.bossName.textContent = t('b.' + b.def.id + '.name'); } break; }
    if (be >= 0) { this.boss.classList.add('on'); this.bossFill.style.transform = `scaleX(${Math.max(0, w.eHp[be] / w.eMax[be])})`; }
    else if (L.boss !== -1) { L.boss = -1; this.boss.classList.remove('on'); }
  }

  private buildSlots(w: World): void {
    this.wRow.replaceChildren(...w.weapons.slice().sort((a, b) => a.slot - b.slot).map((x) => {
      const max = x.def.special ? 1 : MAX_WEAPON_LEVEL;
      const lv = x.def.special ? 1 : x.level;
      return h('div.slot' + (x.def.special ? '.special' : '') + (lv >= max ? '.max' : ''), iconFit(weaponIcon(x.def.id), 20), x.def.special ? null : h('b', String(x.level)));
    }));
    this.pRow.replaceChildren(...w.passives.map((p) => h('div.slot' + (p.level >= MAX_PASSIVE_LEVEL ? '.max' : ''), iconFit('icon_p_' + p.id, 20), h('b', String(p.level)))));
  }
}
