// ---------------------------------------------------------------------------
// The paint color: what the brush paints and the bucket fills with. Picked on
// the tool ring's color wheel (or the brush's own settings); a new palette
// starts it on that palette's brush color. Kept in this browser.

import { onPalette, palette } from './palettes';

const KEY = 'critterkiln/paint-color';
const hex = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
let color = palette().brush;
try {
  const saved = localStorage.getItem(KEY);
  if (hex(saved)) color = saved;
} catch {}

const listeners: (() => void)[] = [];

export function paintColor(): string {
  return color;
}

export function setPaintColor(c: string) {
  if (!hex(c) || c === color) return;
  color = c;
  try {
    localStorage.setItem(KEY, c);
  } catch {}
  for (const fn of listeners) fn();
}

/** Called whenever the paint color changes. */
export function onPaintColor(fn: () => void) {
  listeners.push(fn);
}

onPalette(() => setPaintColor(palette().brush));
