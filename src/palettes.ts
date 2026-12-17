// ---------------------------------------------------------------------------
// Palettes: the colors offered wherever a color is picked (a part's swatches,
// the eyes', the floor's, the backdrop's, a marking's and the brush's), and the
// colors new things start with. Switching one changes what's offered from then
// on; nothing already colored changes. Kept in this browser.

import { openContextMenu, type MenuItem } from './contextMenu';

export interface Palette {
  id: string;
  name: string;
  /** what it's like, under its name in the menu */
  note: string;
  /** a part's swatches: warm to cool, then browns and neutrals */
  colors: string[];
  /** a new creature's body is one of these */
  starts: string[];
  eyes: string[];
  floor: string[];
  backdrops: string[];
  /** the paint brush's first color */
  brush: string;
}

export const PALETTES: Palette[] = [
  {
    id: 'kiln',
    name: 'Kiln',
    note: 'Soft and bright: the colors CritterKiln started with',
    colors: ['#f26b5b', '#ff9f6b', '#f7c873', '#fff1c9', '#9fd98b', '#5fbf9f', '#7cc6e8', '#6d8fe0', '#b9a3e3', '#f6a5b5', '#e86aa6', '#c98b5e', '#8d6e63', '#fdfaf4', '#9a9aa6', '#3a3340'],
    starts: ['#7cc6a4', '#f6a5b5', '#8fb8ec', '#f7c873', '#b9a3e3'],
    eyes: ['#1d1a22', '#2a2730', '#3b2a20', '#1f3a5a', '#2f5d3a', '#6a1f2a', '#8a6d3b', '#f4f1ea'],
    floor: ['#d6c7b3', '#b9a58a', '#8d6e63', '#ece6da', '#a9c2a4', '#a3b3cf', '#4a4350', '#2b2f3a'],
    backdrops: ['#f5efe4', '#fbe3e1', '#e3efe0', '#dfe9f5', '#ebe3f5', '#fff4c7', '#3a3340', '#1d2433'],
    brush: '#e04a4a',
  },
  {
    id: 'sorbet',
    name: 'Sorbet',
    note: 'Pale pastels, chalky and light',
    colors: ['#ffb3ab', '#ffcfa8', '#ffe8a3', '#fff6dc', '#cdeeb5', '#a8e0cc', '#b5e3f5', '#b3c6f7', '#d8cdf5', '#ffd0dc', '#f7b2d4', '#e5c3a6', '#c7b3ac', '#ffffff', '#d4d4dc', '#7d7486'],
    starts: ['#a8e0cc', '#ffd0dc', '#b5e3f5', '#ffe8a3', '#d8cdf5'],
    eyes: ['#3d3446', '#5a4e66', '#6b4f3f', '#4a6a8c', '#4f7a5a', '#8c4a5a', '#a88c5a', '#ffffff'],
    floor: ['#f3e9dc', '#f6dcd6', '#dcefe0', '#dbe6f5', '#e8def5', '#fff1c9', '#cfc6d6', '#8f8698'],
    backdrops: ['#fbf6ee', '#fde8e6', '#e8f5ea', '#e6eefa', '#f0e9fa', '#fff7d6', '#d9d2e0', '#4a4252'],
    brush: '#f7b2d4',
  },
  {
    id: 'clay',
    name: 'Clay',
    note: 'Earthy: terracotta, moss, ochre and slate',
    colors: ['#b5523b', '#d9804f', '#e0b15a', '#efe0c0', '#8fa06a', '#5e7d5a', '#6f9aa0', '#4f6a85', '#8a7299', '#d49a8f', '#a8566a', '#a0704c', '#6b4a3a', '#f4ece0', '#8c857c', '#2f2a26'],
    starts: ['#d9804f', '#8fa06a', '#e0b15a', '#6f9aa0', '#a0704c'],
    eyes: ['#1c1714', '#2f2a26', '#4a3324', '#2c3e4a', '#33452e', '#5a2a2a', '#7a5a2e', '#efe6d6'],
    floor: ['#cbb595', '#a8896a', '#7a5c45', '#e6dccb', '#9aa58a', '#8c9aa3', '#4a3f38', '#2a2622'],
    backdrops: ['#efe6d6', '#f0dccf', '#dde3cf', '#d8e0e2', '#e3d8de', '#f3e4bf', '#4a3f38', '#1f1c1a'],
    brush: '#6b4a3a',
  },
  {
    id: 'tide',
    name: 'Tide',
    note: 'Sea glass, coral and deep water',
    colors: ['#e86f5c', '#f2a07b', '#f0d58c', '#f4f0e6', '#9fd3b8', '#4fb3a6', '#3aa0c8', '#2f6fb3', '#6d7fc9', '#f3b3b8', '#c76b98', '#b08968', '#5c6b73', '#ffffff', '#a3b1ba', '#1f3140'],
    starts: ['#4fb3a6', '#3aa0c8', '#9fd3b8', '#f0d58c', '#6d7fc9'],
    eyes: ['#0f1a24', '#1f3140', '#2e2a24', '#1d4a6e', '#1f4d3f', '#5a1f2a', '#8a7040', '#f4f0e6'],
    floor: ['#e6dcc6', '#cbbf9f', '#8e8774', '#f2efe8', '#a9cbc0', '#9fbcd6', '#3b4c5a', '#1b2833'],
    backdrops: ['#eef5f7', '#dcecf2', '#dff1ea', '#d3e4f5', '#e6e3f3', '#f7f0dc', '#24394a', '#0f1d29'],
    brush: '#1f3140',
  },
  {
    id: 'arcade',
    name: 'Arcade',
    note: 'Loud neons on a dark stage',
    colors: ['#ff3b5c', '#ff8a1f', '#ffe01a', '#f4ffb8', '#4dff7a', '#00e0b0', '#00c8ff', '#3d6bff', '#9b4dff', '#ff6ec7', '#ff2fa0', '#c47a2c', '#5a3d2b', '#ffffff', '#8a8aa0', '#1a1726'],
    starts: ['#00e0b0', '#ff6ec7', '#00c8ff', '#ffe01a', '#9b4dff'],
    eyes: ['#0d0b14', '#1a1726', '#2b1d3a', '#002a4a', '#00351f', '#4a0020', '#ffe01a', '#ffffff'],
    floor: ['#1a1726', '#2a2440', '#3d2b5a', '#0f2a3a', '#123a2a', '#e8e4f0', '#8a8aa0', '#000000'],
    backdrops: ['#14111f', '#1f1235', '#0b2233', '#102a1f', '#2a0f22', '#f2eefa', '#e8f9ff', '#fff0fa'],
    brush: '#ffe01a',
  },
  {
    id: 'ink',
    name: 'Ink',
    note: 'Greys, black and white, and four spot colors',
    colors: ['#000000', '#1f1f22', '#36363b', '#4d4d54', '#66666e', '#80808a', '#9a9aa4', '#b4b4bd', '#cdcdd4', '#e2e2e7', '#f2f2f5', '#ffffff', '#d94a3a', '#e8b33a', '#3a7bd9', '#3aa36a'],
    starts: ['#e2e2e7', '#9a9aa4', '#4d4d54', '#cdcdd4', '#80808a'],
    eyes: ['#000000', '#1f1f22', '#36363b', '#66666e', '#9a9aa4', '#d94a3a', '#3a7bd9', '#ffffff'],
    floor: ['#ffffff', '#e2e2e7', '#cdcdd4', '#9a9aa4', '#66666e', '#36363b', '#1f1f22', '#000000'],
    backdrops: ['#ffffff', '#f2f2f5', '#e2e2e7', '#cdcdd4', '#9a9aa4', '#4d4d54', '#1f1f22', '#000000'],
    brush: '#000000',
  },
];

const KEY = 'critterkiln/palette';
let current: Palette = PALETTES[0];
try {
  current = PALETTES.find((p) => p.id === localStorage.getItem(KEY)) ?? PALETTES[0];
} catch {}

const listeners: (() => void)[] = [];

export function palette(): Palette {
  return current;
}

/** Called whenever the palette changes (each swatch row redraws itself). */
export function onPalette(fn: () => void) {
  listeners.push(fn);
}

export function setPalette(id: string) {
  const p = PALETTES.find((o) => o.id === id);
  if (!p || p === current) return;
  current = p;
  try {
    localStorage.setItem(KEY, id);
  } catch {}
  for (const fn of listeners) fn();
  mountPaletteSlots();
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const strip = (p: Palette, n = 8) => {
  const step = p.colors.length / n;
  return `<span class="pal-strip">${Array.from({ length: n }, (_, i) => `<span style="background:${p.colors[Math.floor(i * step)]}"></span>`).join('')}</span>`;
};

function paletteItems(): MenuItem[] {
  return PALETTES.map((p) => ({ label: p.name, colors: p.colors, checked: p === current, run: () => setPalette(p.id) }));
}

/** A small button showing the palette in use; a click switches it. */
export function paletteButton(named = true): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = 'pal-btn';
  b.innerHTML = `${strip(current)}${named ? esc(current.name) : ''}`;
  b.title = `Palette: ${current.name}. Click to switch: every swatch changes, nothing already colored does`;
  b.onclick = (e) => {
    e.stopPropagation();
    const r = b.getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 4, 'Palette', paletteItems());
  };
  return b;
}

/** Every `.pal-slot` in the page gets the palette button (again, once it changes). */
export function mountPaletteSlots() {
  for (const slot of document.querySelectorAll<HTMLElement>('.pal-slot')) slot.replaceChildren(paletteButton());
}

/** A row of swatches from `colors`, the one matching `now` marked; a click picks it. */
export function swatchRow(el: HTMLElement, colors: string[], now: string | undefined, pick: (c: string) => void) {
  const cur = now?.toLowerCase();
  el.replaceChildren(
    ...colors.map((c) => {
      const b = document.createElement('button');
      b.style.background = c;
      b.title = c;
      b.classList.toggle('active', c.toLowerCase() === cur);
      b.onclick = () => pick(c);
      return b;
    }),
  );
}
