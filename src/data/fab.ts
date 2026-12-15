/**
 * Fertigung: Gesammelte Chips füllen die Fertigung. Ist sie voll, entsteht ein Superchip; drei Superchips werden
 * zu einer Grafikkarte. Beides baust du in Sockel ein (Rack-Einschub oder PC), die im Level auftauchen. Ein
 * eingebauter Sockel wird zum Rechenknoten und schießt selbst. Grafikkarten schießen stärker und geben Kraft.
 */
export const FAB = {
  /** Punkte je Chip nach Stufe (klein, mittel, groß) */
  chipPts: [1, 2, 3],
  /** Punkte bis zum ersten Superchip, danach je gefertigtem Superchip mehr */
  need: 300, needGrow: 120,
  /** so viele Superchips ergeben eine Grafikkarte */
  perGpu: 3,
  /** Sockel: der erste nach so vielen Sekunden, dann im Takt; höchstens so viele leere zugleich */
  socketFirst: 35, socketEvery: 40, socketMax: 3,
  /** Abstand neuer Sockel zur Figur; leere Sockel weiter weg verschwinden */
  socketNear: 200, socketFar: 360, socketForget: 1400,
  /** Rack-Einschub oder PC: Anteil der Racks je Sektor */
  rackShare: { hall: 0.8, cooling: 0.6, voltage: 0.3, neural: 0.4 } as Record<string, number>,
  /** so lange auf dem Sockel stehen, bis eingebaut ist (s), und wie nah */
  installTime: 0.7, installR: 22,
  /** höchstens so viele Rechenknoten; Knoten weiter weg ruhen */
  maxNodes: 12, sleepDist: 900,
  /** Rechenknoten mit Superchip */
  chip: { range: 230, every: 0.75, dmg: 16, shots: 1, speed: 340, pierce: 1 },
  /** Rechenknoten mit Grafikkarte; might = Kraft je eingebauter Grafikkarte */
  gpu: { range: 300, every: 0.55, dmg: 24, shots: 3, speed: 380, pierce: 2, might: 0.06 },
  /** Schaden der Knoten wächst je Minute um diesen Anteil */
  perMin: 0.07,
};
