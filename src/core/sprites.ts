/** Sprite-Namen als Zahlen, damit Geschosse und Effekte im Kern keine Strings tragen */
const names: string[] = [];
const ids = new Map<string, number>();
export function spriteId(name: string): number {
  let id = ids.get(name);
  if (id === undefined) { id = names.length; names.push(name); ids.set(name, id); }
  return id;
}
export const spriteName = (id: number): string => names[id];
export const spriteCount = (): number => names.length;
