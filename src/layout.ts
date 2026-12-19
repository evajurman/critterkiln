/**
 * Panes: every control lives in a panel (a tab), and panels sit in panes that
 * float over the view, dock to its left or right side, or split one another.
 *
 * A pane is a group of tabs, one showing at a time. Panes stack top to bottom
 * in a window: a docked column on the left or right of the view, or a window
 * floating over it. Drag a tab (or a pane by the empty end of its tab strip):
 *   - onto a tab strip, or the middle of a pane: it joins that pane's tabs;
 *   - onto the top or bottom of a pane: it splits that pane;
 *   - onto the view's left or right edge: it docks there;
 *   - anywhere else: it floats.
 * Clicking the tab that's showing folds its pane down to its tab strip (the
 * panes below it take the room); clicking any of its tabs opens it again.
 * The tools themselves are the `.ck-tool`s of index.html, moved into the panel
 * showing them (or back to the pool). The layout is kept in this browser.
 */

import { openContextMenu, SEP, type MenuEntry, type MenuItem } from './contextMenu';

export type Gizmos = 'full' | 'part' | 'none';
/** wide: a row of its own; button and pill: side by side; own: brings its own look */
type Kind = 'wide' | 'button' | 'pill' | 'own';

interface ToolDef {
  kind: Kind;
  /** shown with nothing picked too */
  always?: boolean;
  /** only means anything with handles to drag */
  gizmo?: boolean;
}

const fa = (i: string) => `<i class="${i}" aria-hidden="true"></i>`;
const slab = (n: string) => `fa-slab-duo fa-regular fa-${n}`;
const duo = (n: string) => `fa-duotone fa-regular fa-${n}`;

const TOOLS: Record<string, ToolDef> = {
  scene: { kind: 'own', always: true },
  stuff: { kind: 'own', always: true },
  plan: { kind: 'wide' },
  blend: { kind: 'wide' },
  opacity: { kind: 'wide' },
  seamless: { kind: 'wide' },
  name: { kind: 'wide' },
  draw: { kind: 'wide' },
  thickness: { kind: 'wide' },
  apart: { kind: 'wide' },
  curve: { kind: 'wide' },
  wrap: { kind: 'wide' },
  width0: { kind: 'wide' },
  width1: { kind: 'wide' },
  'reset-shape': { kind: 'button' },
  bone: { kind: 'button' },
  extend: { kind: 'button' },
  split: { kind: 'button' },
  pattern: { kind: 'button' },
  detach: { kind: 'button' },
  attach: { kind: 'button' },
  parent: { kind: 'wide' },
  stand: { kind: 'button' },
  floor: { kind: 'button' },
  'keep-floor': { kind: 'wide' },
  swatches: { kind: 'wide' },
  'scene-colors': { kind: 'wide' },
  glow: { kind: 'wide' },
  'custom-color': { kind: 'button' },
  'color-blend': { kind: 'wide' },
  materials: { kind: 'wide' },
  'material-params': { kind: 'wide' },
  markings: { kind: 'wide' },
  'marking-params': { kind: 'wide' },
  eyes: { kind: 'own' },
  'backdrop-color': { kind: 'wide', always: true },
  ground: { kind: 'wide', always: true },
  'light-turn': { kind: 'wide', always: true },
  ao: { kind: 'wide', always: true },
  dof: { kind: 'wide', always: true },
  'photo-clear': { kind: 'wide', always: true },
  photo: { kind: 'wide', always: true },
  'anim-play': { kind: 'wide', always: true },
  anim: { kind: 'wide' },
};

interface PanelDef {
  name: string;
  icon: string;
  tools: string[];
  /** what it says when none of its tools has anything to show */
  empty: string;
}
const PANELS: Record<string, PanelDef> = {
  scene: { name: 'Scene', icon: duo('list-tree'), tools: ['scene'], empty: 'Nothing in the scene.' },
  part: { name: 'Part', icon: slab('pencil'), tools: ['name', 'draw', 'thickness', 'curve', 'apart', 'wrap', 'width0', 'width1', 'reset-shape'], empty: 'Pick a part to shape it.' },
  build: { name: 'Build', icon: slab('scissors'), tools: ['bone', 'extend', 'split', 'pattern', 'detach', 'attach', 'parent'], empty: 'Pick a part to grow from it.' },
  pose: { name: 'Pose', icon: slab('face-smile'), tools: ['stand', 'floor', 'keep-floor'], empty: 'Pick a part to pose the creature.' },
  plan: { name: 'Body plan', icon: slab('hand'), tools: ['plan'], empty: 'Pick a creature to change its body plan.' },
  stuff: { name: 'Stuff', icon: slab('briefcase'), tools: ['stuff'], empty: '' },
  joins: { name: 'Joins', icon: slab('wand-magic-sparkles'), tools: ['blend', 'seamless', 'color-blend'], empty: 'Pick a creature to change how its parts join.' },
  color: { name: 'Color', icon: slab('palette'), tools: ['custom-color', 'swatches', 'scene-colors', 'glow', 'opacity'], empty: 'Pick a part to color it.' },
  material: { name: 'Material', icon: slab('cloud'), tools: ['materials', 'material-params'], empty: 'Pick a part to change its material.' },
  markings: { name: 'Markings', icon: slab('circle'), tools: ['markings', 'marking-params'], empty: 'Pick a part to mark it.' },
  eyes: { name: 'Eyes', icon: slab('eye'), tools: ['eyes'], empty: 'Pick a part to put eyes on it.' },
  anim: { name: 'Animate', icon: slab('video'), tools: ['anim-play', 'anim'], empty: 'Nothing to animate.' },
  backdrop: { name: 'Backdrop', icon: slab('image'), tools: ['backdrop-color', 'ground', 'light-turn', 'ao', 'dof'], empty: '' },
  photo: { name: 'Photo', icon: slab('camera'), tools: ['photo-clear', 'photo'], empty: '' },
};
const PANEL_IDS = Object.keys(PANELS);

interface Group {
  id: string;
  tabs: string[];
  active: string;
  /** its share of the window's height */
  weight: number;
  /** folded down to its tab strip */
  folded?: boolean;
}
type Dock = 'left' | 'right';
interface Win {
  id: string;
  groups: Group[];
  dock: Dock | null;
  /** floating: where, in the view's own pixels */
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Workspace {
  wins: Win[];
  /** the panels there were when it was saved: one added since is put in beside Scene, once */
  known?: string[];
  leftW: number;
  rightW: number;
  /** the Pose tool's handles: on every part, or just the picked one */
  gizmos: Gizmos;
}

const uid = (p: string) => p + Math.random().toString(36).slice(2, 8);
const group = (tabs: string[], weight = 1): Group => ({ id: uid('g'), tabs, active: tabs[0], weight });
const FLOAT_W = 300;
const FLOAT_H = 400;
const DOCK_MIN = 220;
const DOCK_MAX = 560;

function defaults(): Workspace {
  return {
    wins: [
      { id: uid('w'), dock: 'left', groups: [group(['scene', 'stuff'], 1), group(['pose', 'build', 'plan'], 1.3)], x: 0, y: 0, w: 0, h: 0 },
      { id: uid('w'), dock: 'right', groups: [group(['part', 'color', 'material', 'markings', 'eyes'], 2), group(['anim', 'joins', 'backdrop', 'photo'], 1)], x: 0, y: 0, w: 0, h: 0 },
    ],
    leftW: 260,
    rightW: 320,
    gizmos: 'full',
    known: Object.keys(PANELS),
  };
}

/** A saved workspace, with anything stale dropped (each panel in one place at most). */
function repair(raw: unknown): Workspace {
  const d = defaults();
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as Workspace).wins)) return d;
  const r = raw as Workspace;
  const seen = new Set<string>();
  const num = (v: unknown, def: number) => (typeof v === 'number' && Number.isFinite(v) ? v : def);
  const wins: Win[] = [];
  for (const w of r.wins) {
    if (!w || !Array.isArray(w.groups)) continue;
    const dock = w.dock === 'left' || w.dock === 'right' ? w.dock : null;
    if (dock && wins.some((o) => o.dock === dock)) continue;
    const groups: Group[] = [];
    for (const g of w.groups) {
      const tabs = (Array.isArray(g?.tabs) ? g.tabs : []).filter((t: unknown): t is string => typeof t === 'string' && !!PANELS[t] && !seen.has(t));
      tabs.forEach((t) => seen.add(t));
      if (!tabs.length) continue;
      groups.push({ id: uid('g'), tabs, active: tabs.includes(g.active) ? g.active : tabs[0], weight: Math.max(0.1, num(g.weight, 1)), folded: g.folded === true || undefined });
    }
    if (!groups.length) continue;
    wins.push({ id: uid('w'), dock, groups, x: num(w.x, 40), y: num(w.y, 40), w: Math.max(200, num(w.w, FLOAT_W)), h: Math.max(120, num(w.h, FLOAT_H)) });
  }
  // panels new since this was saved: beside Scene (or in the first pane), once; closed after that, they stay closed
  const known = new Set(Array.isArray(r.known) ? r.known : ['scene', 'part', 'build', 'pose', 'plan', 'joins', 'color', 'material', 'markings', 'eyes', 'anim', 'backdrop', 'photo']);
  for (const id of PANEL_IDS) {
    if (known.has(id) || seen.has(id)) continue;
    const home = wins.flatMap((w) => w.groups).find((g) => g.tabs.includes('scene')) ?? wins[0]?.groups[0];
    if (home) {
      home.tabs.push(id);
      seen.add(id);
    }
  }
  return {
    wins,
    known: PANEL_IDS,
    leftW: Math.min(DOCK_MAX, Math.max(DOCK_MIN, num(r.leftW, d.leftW))),
    rightW: Math.min(DOCK_MAX, Math.max(DOCK_MIN, num(r.rightW, d.rightW))),
    gizmos: r.gizmos === 'part' ? 'part' : 'full',
  };
}

const KEY = 'critterkiln/panes-v1';
let ws: Workspace = defaults();
try {
  ws = repair(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
} catch {}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(ws));
  } catch {}
}

let idle = false;
const tools = new Map<string, HTMLElement>();
let onSections = () => {};
let onGizmos = () => {};

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** The Pose tool's handles: every part's, or the picked part's. */
export function gizmos(): Gizmos {
  return ws.gizmos;
}
export function setGizmos(g: Gizmos) {
  ws.gizmos = g;
  save();
  sync();
  onGizmos();
}

export function setLayoutIdle(v: boolean) {
  if (v === idle) return;
  idle = v;
  sync();
}

export function initLayout(opts: { onGizmos: () => void; onSections: () => void }) {
  onGizmos = opts.onGizmos;
  onSections = opts.onSections;
  for (const w of document.querySelectorAll<HTMLElement>('.ck-tool')) {
    const id = w.dataset.tool!;
    const d = TOOLS[id];
    if (!d) continue;
    w.dataset.kind = d.kind;
    tools.set(id, w);
  }
  // a tool that hides itself (no eyes yet, nothing worn) leaves an empty note behind instead
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      sync();
    });
  }).observe($('#app'), { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  new ResizeObserver(() => clampFloats()).observe($('#viewport'));
  $('#panes-btn').onclick = (e) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 4, 'Panes', panesMenu());
  };
  render();
}

// ---------------------------------------------------------------------------
// drawing the panes

const winOf = (g: Group) => ws.wins.find((w) => w.groups.includes(g))!;
const findGroup = (id: string) => ws.wins.flatMap((w) => w.groups).find((g) => g.id === id);
const groupWith = (panel: string) => ws.wins.flatMap((w) => w.groups).find((g) => g.tabs.includes(panel));
const viewRect = () => $('#viewport').getBoundingClientRect();

function render() {
  const pool = $('#ck-pool');
  for (const w of tools.values()) pool.append(w);
  const left = $('#ck-left');
  const right = $('#ck-right');
  const float = $('#ck-float');
  left.replaceChildren();
  right.replaceChildren();
  float.replaceChildren();
  const app = $('#app');
  const lw = ws.wins.find((w) => w.dock === 'left');
  const rw = ws.wins.find((w) => w.dock === 'right');
  app.style.setProperty('--left-w', lw ? `${ws.leftW}px` : '0px');
  app.style.setProperty('--right-w', rw ? `${ws.rightW}px` : '0px');
  for (const w of ws.wins) {
    evenOut(w);
    const e = winEl(w);
    if (w.dock === 'left') left.append(e);
    else if (w.dock === 'right') right.append(e);
    else float.append(e);
  }
  for (const [side, box] of [['left', left], ['right', right]] as const) {
    if (!(side === 'left' ? lw : rw)) continue;
    const edge = el('div', 'ck-dock-edge');
    edge.title = 'Drag to make this side wider or narrower';
    edge.addEventListener('pointerdown', (e) => resizeDock(e, side));
    box.append(edge);
  }
  clampFloats();
  sync();
  // the view's size changed with the docks
  window.dispatchEvent(new Event('resize'));
}

function winEl(w: Win): HTMLElement {
  const win = el('div', 'ck-win' + (w.dock ? ' docked' : ' floating'));
  win.dataset.win = w.id;
  win.classList.toggle('ck-all-folded', allFolded(w));
  if (!w.dock) placeFloat(win, w);
  w.groups.forEach((g, i) => {
    if (i > 0) {
      // (between two open panes it shares the height out; next to a folded one it's just a line)
      const live = !g.folded && !w.groups[i - 1].folded;
      const split = el('div', 'ck-split' + (live ? '' : ' still'));
      if (live) split.addEventListener('pointerdown', (e) => resizeSplit(e, w, i));
      win.append(split);
    }
    win.append(groupEl(g));
  });
  if (!w.dock && !allFolded(w)) {
    const grip = el('div', 'ck-resize');
    grip.title = 'Drag to resize';
    grip.addEventListener('pointerdown', (e) => resizeFloat(e, w));
    win.append(grip);
  }
  return win;
}

const allFolded = (w: Win) => w.groups.every((g) => g.folded);

/** Fold a pane to its strip, or open it: the panes left open in its window share out the room. */
function setFolded(g: Group, fold: boolean) {
  g.folded = fold || undefined;
}

/**
 * The open panes' shares of a window, scaled to add up to one each: flex hands
 * out only part of the room when the grow factors add up to less than one, which
 * would leave the panes short with nothing under them.
 */
function evenOut(w: Win) {
  const open = w.groups.filter((g) => !g.folded);
  const sum = open.reduce((t, g) => t + g.weight, 0);
  if (!open.length || !(sum > 0)) return;
  for (const g of open) g.weight = (g.weight * open.length) / sum;
}

/** A floating window where it goes; folded right down, just as tall as its tab strips. */
function placeFloat(box: HTMLElement, w: Win) {
  Object.assign(box.style, { left: `${w.x}px`, top: `${w.y}px`, width: `${w.w}px`, height: allFolded(w) ? '' : `${w.h}px` });
}

function groupEl(g: Group): HTMLElement {
  const box = el('div', 'ck-group' + (g.folded ? ' ck-folded' : ''));
  box.dataset.group = g.id;
  box.style.flex = g.folded ? 'none' : `${g.weight} 1 0`;
  const strip = el('div', 'ck-tabs');
  for (const t of g.tabs) {
    const p = PANELS[t];
    const b = el('button', 'ck-tab' + (t === g.active ? ' active' : ''), `${fa(p.icon)}<span class="ck-tab-name">${esc(p.name)}</span>`);
    b.dataset.panel = t;
    b.title = t === g.active ? `${p.name}: click to ${g.folded ? "open" : "fold"} this pane; drag to move it` : `${p.name}: drag to move it to another pane, the side of the view, or off on its own`;
    b.addEventListener('pointerdown', (e) => startDrag(e, { kind: 'tab', panel: t }, b));
    b.onclick = () => {
      if (dragged) return;
      // the tab showing: fold the pane down to its strip (or open it again); another: show it, open
      setFolded(g, t === g.active && !g.folded);
      g.active = t;
      save();
      render();
    };
    b.onauxclick = (e) => {
      if (e.button === 1) closeTab(t);
    };
    if (t === g.active && g.tabs.length > 1) {
      const x = el('span', 'ck-tab-x', fa(duo('xmark')));
      x.title = 'Close this tab (bring it back with + or the Panes menu)';
      x.onpointerdown = (e) => e.stopPropagation();
      x.onclick = (e) => {
        e.stopPropagation();
        closeTab(t);
      };
      b.append(x);
    }
    strip.append(b);
  }
  const add = el('button', 'ck-tab-add piece-icon', fa(duo('plus')));
  add.title = 'Add a tab to this pane';
  add.onclick = (e) => {
    e.stopPropagation();
    const r = add.getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 4, 'Add a tab', panelItems((p) => moveTabs([p], { kind: 'tabs', group: g.id, index: g.tabs.length })));
  };
  const grip = el('div', 'ck-grip', fa(duo('grip-dots-vertical')));
  grip.title = winOf(g).dock || winOf(g).groups.length > 1 ? 'Drag to move this pane' : 'Drag to move this window';
  grip.addEventListener('pointerdown', (e) => startDrag(e, { kind: 'group', group: g.id }, grip));
  const more = el('button', 'ck-more piece-icon', fa(duo('ellipsis')));
  more.title = 'This pane: show something else here, float it, dock it, close it';
  more.onclick = (e) => {
    e.stopPropagation();
    const r = more.getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 4, PANELS[g.active].name, groupMenu(g));
  };
  strip.append(add, grip, more);
  strip.addEventListener('pointerdown', (e) => {
    if (e.target === strip) startDrag(e, { kind: 'group', group: g.id }, grip);
  });
  box.append(strip);
  if (!g.folded) {
    const body = el('div', 'ck-gbody');
    body.append(sectionEl(g.active));
    box.append(body);
  }
  return box;
}

function sectionEl(panel: string): HTMLElement {
  const p = PANELS[panel];
  const sec = el('section', 'ck-sec');
  sec.dataset.sec = panel;
  sec.append(el('h3', 'ck-title', esc(p.name)));
  const body = el('div', 'ck-body');
  for (const id of p.tools) {
    const t = tools.get(id);
    if (t) body.append(t);
  }
  sec.append(body);
  if (p.empty) sec.append(el('p', 'ck-empty-note muted small', esc(p.empty)));
  return sec;
}

/** Which tools have anything to show right now, and so which panels do. */
function sync() {
  for (const [id, w] of tools) {
    const d = TOOLS[id];
    const own = [...w.children] as HTMLElement[];
    w.classList.toggle('ck-off', (idle && !d.always) || own.every((c) => c.hidden));
  }
  for (const sec of document.querySelectorAll<HTMLElement>('.ck-sec')) {
    const live = [...sec.querySelectorAll<HTMLElement>(':scope > .ck-body > .ck-tool')].filter((t) => !t.classList.contains('ck-off'));
    sec.classList.toggle('ck-empty', !live.length);
  }
  onSections();
}

// ---------------------------------------------------------------------------
// changing the layout

type Target =
  | { kind: 'tabs'; group: string; index: number }
  | { kind: 'split'; group: string; below: boolean }
  | { kind: 'dock'; side: Dock; index: number }
  | { kind: 'float'; x: number; y: number };

/** Take panels out of wherever they are (dropping panes and windows left empty). */
function takePanels(panels: string[]) {
  for (const w of ws.wins) {
    for (const g of w.groups) {
      g.tabs = g.tabs.filter((t) => !panels.includes(t));
      if (!g.tabs.includes(g.active)) g.active = g.tabs[0];
    }
    w.groups = w.groups.filter((g) => g.tabs.length);
  }
  ws.wins = ws.wins.filter((w) => w.groups.length);
}

/** Put whole panes (or loose panels) somewhere. `groups` are already out of the layout. */
function place(groups: Group[], t: Target) {
  const into = t.kind === 'tabs' || t.kind === 'split' ? findGroup(t.group) : undefined;
  if ((t.kind === 'tabs' || t.kind === 'split') && !into) {
    const r = viewRect();
    return place(groups, { kind: 'float', x: r.width / 2 - FLOAT_W / 2, y: 40 });
  }
  if (t.kind === 'tabs') {
    const panels = groups.flatMap((g) => g.tabs);
    into!.tabs.splice(Math.min(t.index, into!.tabs.length), 0, ...panels);
    into!.active = groups[0]?.active ?? panels[0];
  } else if (t.kind === 'split') {
    const w = winOf(into!);
    const at = w.groups.indexOf(into!) + (t.below ? 1 : 0);
    // the new pane takes half of the one it split
    const share = into!.weight / 2;
    into!.weight = share;
    for (const g of groups) g.weight = share / groups.length;
    w.groups.splice(at, 0, ...groups);
  } else if (t.kind === 'dock') {
    const w = ws.wins.find((o) => o.dock === t.side);
    if (w) w.groups.splice(Math.min(t.index, w.groups.length), 0, ...groups);
    else ws.wins.push({ id: uid('w'), dock: t.side, groups, x: 0, y: 0, w: 0, h: 0 });
  } else {
    ws.wins.push({ id: uid('w'), dock: null, groups, x: t.x, y: t.y, w: FLOAT_W, h: FLOAT_H });
  }
}

function moveTabs(panels: string[], t: Target) {
  takePanels(panels);
  place([group(panels)], t);
  save();
  render();
}

function moveGroup(id: string, t: Target) {
  const g = findGroup(id);
  if (!g) return;
  const w = winOf(g);
  w.groups = w.groups.filter((o) => o !== g);
  ws.wins = ws.wins.filter((o) => o.groups.length);
  place([g], t);
  save();
  render();
}

function closeTab(panel: string) {
  takePanels([panel]);
  save();
  render();
}

/** Open a panel: brought to the front where it is, or a new floating window. */
export function showPanel(panel: string) {
  const g = groupWith(panel);
  if (g) {
    g.active = panel;
    setFolded(g, false);
  } else {
    const r = viewRect();
    place([group([panel])], { kind: 'float', x: r.width - FLOAT_W - 160, y: 24 });
  }
  save();
  render();
}

function resetLayout() {
  ws = { ...defaults(), gizmos: ws.gizmos };
  save();
  render();
}

/** Every panel, as menu items: ones not showing first. */
function panelItems(pick: (p: string) => void): MenuItem[] {
  const shown = new Set(ws.wins.flatMap((w) => w.groups.flatMap((g) => g.tabs)));
  const item = (p: string): MenuItem => ({ label: PANELS[p].name, icon: PANELS[p].icon, note: shown.has(p) ? 'Moves it here' : undefined, run: () => pick(p) });
  return [...PANEL_IDS.filter((p) => !shown.has(p)).map(item), ...PANEL_IDS.filter((p) => shown.has(p)).map(item)];
}

function groupMenu(g: Group): MenuEntry[] {
  const w = winOf(g);
  const r = viewRect();
  return [
    {
      label: 'Show here instead',
      icon: duo('arrows-repeat'),
      sub: panelItems((p) => {
        if (p === g.active) return;
        const at = g.tabs.indexOf(g.active);
        takePanels([p]);
        // (this pane may have gone, if it held only that panel: it can't, p isn't its active one)
        const still = findGroup(g.id);
        if (still) {
          still.tabs[still.tabs.indexOf(g.active)] = p;
          still.active = p;
        } else place([group([p])], { kind: 'float', x: 40, y: 40 });
        void at;
        save();
        render();
      }),
    },
    SEP,
    w.dock !== null || w.groups.length > 1 ? { label: 'Float', icon: duo('window-restore'), run: () => moveGroup(g.id, { kind: 'float', x: r.width / 2 - FLOAT_W / 2, y: 40 }) } : null,
    w.dock !== 'left' ? { label: 'Dock left', icon: duo('arrow-left-to-line'), run: () => moveGroup(g.id, { kind: 'dock', side: 'left', index: 99 }) } : null,
    w.dock !== 'right' ? { label: 'Dock right', icon: duo('arrow-right-to-line'), run: () => moveGroup(g.id, { kind: 'dock', side: 'right', index: 99 }) } : null,
    SEP,
    { label: g.tabs.length > 1 ? 'Close this pane and its tabs' : 'Close this pane', icon: duo('xmark'), run: () => {
      takePanels([...g.tabs]);
      save();
      render();
    } },
  ];
}

/** The top bar's Panes menu: open any panel, the Pose handles, reset. */
function panesMenu(): MenuEntry[] {
  return [
    { label: 'Open', icon: duo('plus'), sub: panelItems(showPanel) },
    SEP,
    { label: 'Reset panes', icon: duo('rotate-left'), title: 'Back to the panes CritterKiln starts with', run: resetLayout },
  ];
}

/** Right-clicking in a pane: its own menu. */
export function paneMenu(at: HTMLElement): MenuItem | null {
  const box = at.closest<HTMLElement>('.ck-group');
  const g = box && findGroup(box.dataset.group!);
  if (!g) return null;
  return { label: 'Pane', icon: duo('window'), sub: groupMenu(g).filter((x): x is MenuItem => !!x && x !== SEP) };
}

// ---------------------------------------------------------------------------
// dragging panes and tabs

type Payload = { kind: 'tab'; panel: string } | { kind: 'group'; group: string };

/** set while a drag that moved ends: the click that follows isn't a click */
let dragged = false;
let drag: {
  what: Payload;
  x0: number;
  y0: number;
  from: HTMLElement;
  /** a floating window with this one pane: it moves with the pointer itself */
  live?: { w: Win; dx: number; dy: number; box: HTMLElement };
  started?: boolean;
  ghost?: HTMLElement;
  mark?: HTMLElement;
  target?: Target | null;
} | null = null;

function startDrag(e: PointerEvent, what: Payload, from: HTMLElement) {
  if (e.button !== 0) return;
  e.preventDefault();
  dragged = false;
  drag = { what, x0: e.clientX, y0: e.clientY, from };
  if (what.kind === 'group') {
    const g = findGroup(what.group)!;
    const w = winOf(g);
    if (!w.dock && w.groups.length === 1) {
      const box = document.querySelector<HTMLElement>(`.ck-win[data-win="${w.id}"]`)!;
      const vr = viewRect();
      drag.live = { w, dx: e.clientX - vr.left - w.x, dy: e.clientY - vr.top - w.y, box };
    }
  }
  window.addEventListener('pointermove', moveDrag);
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
}

function moveDrag(e: PointerEvent) {
  const d = drag;
  if (!d) return;
  if (!d.started) {
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) return;
    d.started = true;
    dragged = true;
    d.mark = el('div', 'ck-drop');
    d.mark.hidden = true;
    document.body.append(d.mark);
    document.body.classList.add('ck-dragging');
    if (!d.live) {
      const label = d.what.kind === 'tab' ? PANELS[d.what.panel] : PANELS[findGroup(d.what.group)!.active];
      d.ghost = el('div', 'ck-ghost', `${fa(label.icon)} ${esc(label.name)}`);
      document.body.append(d.ghost);
      (d.what.kind === 'tab' ? d.from : d.from.closest('.ck-group'))?.classList.add('ck-lifted');
    } else d.live.box.classList.add('ck-moving');
  }
  if (d.live) {
    const vr = viewRect();
    d.live.w.x = e.clientX - vr.left - d.live.dx;
    d.live.w.y = e.clientY - vr.top - d.live.dy;
    Object.assign(d.live.box.style, { left: `${d.live.w.x}px`, top: `${d.live.w.y}px` });
  }
  if (d.ghost) d.ghost.style.translate = `${e.clientX + 12}px ${e.clientY + 8}px`;
  d.target = targetAt(e.clientX, e.clientY);
}

/** Where a drop at (x, y) would go, with the blue box showing it. */
function targetAt(x: number, y: number): Target | null {
  const d = drag!;
  const mark = d.mark!;
  const show = (r: { left: number; top: number; width: number; height: number }) => {
    mark.hidden = false;
    Object.assign(mark.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  };
  mark.hidden = true;
  // (the window being moved is under the pointer: look through it)
  const hits = document.elementsFromPoint(x, y) as HTMLElement[];
  const hit = hits.find((h) => !d.live || !d.live.box.contains(h));
  const own = d.what.kind === 'group' ? d.what.group : null;
  const src = d.what.kind === 'tab' ? groupWith(d.what.panel) : findGroup(own!);
  const boxEl = hit?.closest<HTMLElement>('.ck-group');
  const g = boxEl && findGroup(boxEl.dataset.group!);
  if (g && boxEl && g.id !== own) {
    const strip = boxEl.querySelector<HTMLElement>('.ck-tabs')!;
    const sr = strip.getBoundingClientRect();
    const br = boxEl.getBoundingClientRect();
    // its own pane with only it in it: nowhere to go but where it is
    const alone = d.what.kind === 'tab' && src === g && g.tabs.length === 1;
    if (!alone && y <= sr.bottom) {
      const tabs = [...strip.querySelectorAll<HTMLElement>('.ck-tab')];
      const next = tabs.findIndex((t) => {
        const r = t.getBoundingClientRect();
        return x < r.left + r.width / 2;
      });
      const index = next < 0 ? tabs.length : next;
      const at = next < 0 ? (tabs.length ? tabs[tabs.length - 1].getBoundingClientRect().right : sr.left) : tabs[next].getBoundingClientRect().left;
      show({ left: at - 2, top: sr.top + 3, width: 4, height: sr.height - 6 });
      return { kind: 'tabs', group: g.id, index };
    }
    if (!alone) {
      const rel = (y - br.top) / br.height;
      if (rel < 0.3 || rel > 0.7) {
        const below = rel > 0.7;
        show({ left: br.left, top: below ? br.top + br.height / 2 : br.top, width: br.width, height: br.height / 2 });
        return { kind: 'split', group: g.id, below };
      }
      if (src !== g) {
        show(br);
        return { kind: 'tabs', group: g.id, index: g.tabs.length };
      }
    }
  }
  const vr = viewRect();
  const inView = x >= vr.left && x <= vr.right && y >= vr.top && y <= vr.bottom;
  const edge = 56;
  for (const side of ['left', 'right'] as Dock[]) {
    const docked = ws.wins.find((w) => w.dock === side);
    const col = $(side === 'left' ? '#ck-left' : '#ck-right').getBoundingClientRect();
    const near = side === 'left' ? x < vr.left + edge && x >= vr.left - (docked ? 0 : edge) : x > vr.right - edge && x <= vr.right + (docked ? 0 : edge);
    if (!near || y < vr.top) continue;
    // already docked there alone: nowhere new
    if (docked && src && docked.groups.length === 1 && docked.groups[0] === src && (d.what.kind === 'group' || src.tabs.length === 1)) continue;
    const w = docked ? col.width : side === 'left' ? ws.leftW : ws.rightW;
    // with a column there: above or below its panes, by where the pointer is
    const index = docked ? (y < vr.top + vr.height / 2 ? 0 : 99) : 0;
    const left = side === 'left' ? vr.left : vr.right - Math.min(w, 120);
    const top = docked ? (index === 0 ? vr.top : vr.top + vr.height / 2) : vr.top;
    show({ left, top, width: Math.min(w, 120), height: docked ? vr.height / 2 : vr.height });
    return { kind: 'dock', side, index };
  }
  if (inView || d.live) {
    if (d.live) return null;
    show({ left: x - 20, top: y - 14, width: FLOAT_W * 0.5, height: FLOAT_H * 0.4 });
    return { kind: 'float', x: x - vr.left - 20, y: y - vr.top - 14 };
  }
  return null;
}

function endDrag() {
  window.removeEventListener('pointermove', moveDrag);
  window.removeEventListener('pointerup', endDrag);
  window.removeEventListener('pointercancel', endDrag);
  const d = drag;
  drag = null;
  if (!d?.started) return;
  // (the click after a drag isn't a click)
  setTimeout(() => (dragged = false));
  d.ghost?.remove();
  d.mark?.remove();
  document.body.classList.remove('ck-dragging');
  document.querySelector('.ck-lifted')?.classList.remove('ck-lifted');
  d.live?.box.classList.remove('ck-moving');
  const t = d.target;
  if (!t) {
    if (d.live) {
      clampFloats();
      save();
    }
    return;
  }
  if (d.what.kind === 'tab') moveTabs([d.what.panel], t);
  else moveGroup(d.what.group, t);
}

// ---------------------------------------------------------------------------
// resizing

function dragWith(e: PointerEvent, move: (dx: number, dy: number) => void, cursor: string) {
  if (e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  const x0 = e.clientX;
  const y0 = e.clientY;
  document.body.style.cursor = cursor;
  document.body.classList.add('ck-resizing');
  const mv = (m: PointerEvent) => move(m.clientX - x0, m.clientY - y0);
  const up = () => {
    window.removeEventListener('pointermove', mv);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    document.body.style.cursor = '';
    document.body.classList.remove('ck-resizing');
    save();
    window.dispatchEvent(new Event('resize'));
  };
  window.addEventListener('pointermove', mv);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}

function resizeDock(e: PointerEvent, side: Dock) {
  const w0 = side === 'left' ? ws.leftW : ws.rightW;
  const app = $('#app');
  dragWith(e, (dx) => {
    const w = Math.min(DOCK_MAX, Math.max(DOCK_MIN, w0 + (side === 'left' ? dx : -dx)));
    if (side === 'left') ws.leftW = w;
    else ws.rightW = w;
    app.style.setProperty(side === 'left' ? '--left-w' : '--right-w', `${w}px`);
    window.dispatchEvent(new Event('resize'));
  }, 'ew-resize');
}

function resizeSplit(e: PointerEvent, w: Win, i: number) {
  const a = w.groups[i - 1];
  const b = w.groups[i];
  const winBox = (e.currentTarget as HTMLElement).parentElement!;
  const aBox = winBox.querySelector<HTMLElement>(`[data-group="${a.id}"]`)!;
  const bBox = winBox.querySelector<HTMLElement>(`[data-group="${b.id}"]`)!;
  const ha = aBox.offsetHeight;
  const hb = bBox.offsetHeight;
  const sum = a.weight + b.weight;
  dragWith(e, (_dx, dy) => {
    const na = Math.min(ha + hb - 60, Math.max(60, ha + dy));
    a.weight = (sum * na) / (ha + hb);
    b.weight = sum - a.weight;
    aBox.style.flex = `${a.weight} 1 0`;
    bBox.style.flex = `${b.weight} 1 0`;
  }, 'ns-resize');
}

function resizeFloat(e: PointerEvent, w: Win) {
  const box = (e.currentTarget as HTMLElement).parentElement!;
  const w0 = w.w;
  const h0 = w.h;
  dragWith(e, (dx, dy) => {
    w.w = Math.max(200, w0 + dx);
    w.h = Math.max(120, h0 + dy);
    Object.assign(box.style, { width: `${w.w}px`, height: `${w.h}px` });
  }, 'nwse-resize');
}

/** Floating windows kept on the view (at least their tab strips), however it's resized. */
function clampFloats() {
  const vr = viewRect();
  if (!vr.width || !vr.height) return;
  for (const w of ws.wins) {
    if (w.dock) continue;
    w.w = Math.min(w.w, vr.width - 8);
    w.h = Math.min(w.h, vr.height - 8);
    w.x = Math.min(Math.max(0, w.x), vr.width - Math.min(w.w, 120));
    w.y = Math.min(Math.max(0, w.y), vr.height - 40);
    const box = document.querySelector<HTMLElement>(`.ck-win[data-win="${w.id}"]`);
    if (box) placeFloat(box, w);
  }
}
