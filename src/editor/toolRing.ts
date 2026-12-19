// ---------------------------------------------------------------------------
// The tool ring, in the view's bottom left corner: what a click or drag in the
// view does. Select (just pick parts), Pose (the bones' handles: bend, slide,
// stretch), Move, Rotate and Scale (arrows on the picked part, or the whole
// creature), Draw (the picked part's outline), Paint (the brush on the picked
// part) and Fill (the bucket: a click colors a whole part, a double-click the
// whole creature). Its color is the paint color: a click opens the palette in a
// wheel round the ring. In the middle: undo (right-click: redo).

import { openContextMenu } from '../contextMenu';
import { gizmos, setGizmos, showPanel } from '../layout';
import { MAX_BRUSH, MIN_BRUSH, brushHasPaint, brushOpts, brushSurface, brushUp, eraseBrushPaint, markGizmoMode, markToolsOut, setBrushErase, setBrushMirror, setBrushSize, setBrushSurface, stopMarkTools } from '../markingPanel';
import { syncSliderNumbers } from './settings';
import { keyLabel, type ShortcutId } from '../shortcuts';
import { palette, paletteButton, onPalette } from '../palettes';
import { onPaintColor, paintColor, setPaintColor } from '../paintColor';
import { $ } from './dom';
import { activate, creature, idle, redo, undo } from './state';
import { gizmoMode, setGizmoMode, type GizmoMode } from './gizmoMode';
import { drawState, enterDraw } from './drawing';
import { paintPicked } from './markingsUi';
import { animOn, setAnimOn } from './animateTab';
import { hint } from './hints';
import { pickOtherCreature, pickPart } from './controls';
import { fillParts, selectAllParts, selectPart } from './partPanel';

type ToolId = 'select' | 'pose' | 'move' | 'rotate' | 'scale' | 'draw' | 'paint' | 'fill';

const TOOLS: { id: ToolId; name: string; icon: string; key: ShortcutId; title: string }[] = [
  { id: 'select', name: 'Select', icon: 'arrow-pointer', key: 'select', title: 'Just pick parts: no handles in the way' },
  { id: 'pose', name: 'Pose', icon: 'bone', key: 'pose', title: 'The bones’ handles: bend joints, slide and stretch parts. Right-click: on every part, or just the picked one' },
  { id: 'move', name: 'Move', icon: 'arrows-up-down-left-right', key: 'move', title: 'Move the picked part (and everything on it); nothing picked: the whole creature' },
  { id: 'rotate', name: 'Rotate', icon: 'rotate', key: 'rotate', title: 'Turn the picked part (and everything on it); nothing picked: the whole creature' },
  { id: 'scale', name: 'Scale', icon: 'expand', key: 'scale', title: 'Resize the picked part (and everything on it); nothing picked: the whole creature' },
  { id: 'draw', name: 'Draw', icon: 'pencil', key: 'draw', title: 'Draw the picked part’s outline: it puffs up like a balloon' },
  { id: 'paint', name: 'Paint', icon: 'paintbrush', key: 'paint', title: 'Paint on the picked part in the paint color (or the whole creature, as Markings is set)' },
  { id: 'fill', name: 'Fill', icon: 'fill-drip', key: 'fill', title: 'Click a part to fill it with the paint color; double-click to fill the whole creature' },
];

const MODE_OF: Partial<Record<ToolId, GizmoMode>> = { select: 'off', pose: 'pose', move: 'translate', rotate: 'rotate', scale: 'scale' };

/** The bucket: on until another tool is picked (no handles meanwhile). */
let filling = false;
export const fillOn = () => filling && !drawState;

/** The tool in use now. */
function current(): ToolId {
  if (drawState) return 'draw';
  if (brushUp()) return 'paint';
  if (filling) return 'fill';
  return (Object.entries(MODE_OF).find(([, m]) => m === gizmoMode)?.[0] as ToolId) ?? 'select';
}

/** Pick a tool (the ring, or its key). */
export function useTool(id: ToolId) {
  // drawing has its own tools until Done or Cancel
  if (drawState) return;
  if (id === 'draw') {
    if (idle) return hint('Pick a part first, then draw its shape', 2000);
    stopMarkTools();
    filling = false;
    enterDraw();
    return;
  }
  if (id === 'paint') {
    if (brushUp()) return stopMarkTools();
    // nothing picked (several creatures about): the one being edited, whole
    if (idle) selectAllParts(false);
    filling = false;
    if (paintPicked()) showPanel('markings');
    return;
  }
  if (id === 'fill') {
    stopMarkTools();
    filling = true;
    // nothing to drag while filling: the handles step aside
    setGizmoMode('off');
    hint('Click a part to fill it; double-click to fill the whole creature', 2200);
    return;
  }
  filling = false;
  const m = MODE_OF[id]!;
  // a marking's own arrows take Move, Rotate and Scale while they're out
  if ((id === 'move' || id === 'rotate' || id === 'scale') && markToolsOut() && !brushUp() && markGizmoMode(m as 'translate')) return;
  if (brushUp()) stopMarkTools();
  setGizmoMode(m);
}

/**
 * A click in the view with the bucket: the part under the pointer filled (on
 * another creature, that one's made the one being edited first). True: taken.
 */
export function fillClick(x: number, y: number, whole: boolean): boolean {
  if (!fillOn()) return false;
  const other = pickOtherCreature(x, y);
  if (other) activate(other.index);
  const id = other?.boneId && creature.bones.has(other.boneId) ? other.boneId : pickPart(x, y);
  if (!id) return true;
  // a double-click's first click already filled one part: that comes off, so the whole fill is one undo
  if (whole && performance.now() - lastFill < 600) undo();
  selectPart(id, false);
  fillParts(whole ? null : id, paintColor());
  lastFill = whole ? 0 : performance.now();
  return true;
}
let lastFill = 0;

/** Play every motion in the scene, or stop: the creatures back still. */
export function toggleAnim() {
  setAnimOn(!animOn());
}

// ---- the color wheel ----

const wheel = () => $('#color-wheel');

function closeWheel() {
  wheel().hidden = true;
  $('#ring-color').classList.remove('open');
  $('#tool-dock').classList.remove('wheel-open');
}

/**
 * The palette round the ring's corner: two arcs of swatches from straight up
 * round to the right (the ring sits in the bottom left, so the rest would be
 * off the view), a custom color at the end of one and the palette's switch at
 * the end of the other.
 */
function openWheel() {
  const box = wheel();
  const colors = palette().colors;
  const half = Math.ceil(colors.length / 2);
  const arcs = [colors.slice(0, half), colors.slice(half)];
  const now = paintColor().toLowerCase();
  const items: HTMLElement[] = [];
  const place = (e: HTMLElement, r: number, deg: number, i: number) => {
    const a = (deg * Math.PI) / 180;
    e.style.left = `${r * Math.sin(a)}px`;
    e.style.bottom = `${r * Math.cos(a)}px`;
    e.style.transitionDelay = `${i * 12}ms`;
    items.push(e);
  };
  arcs.forEach((list, k) => {
    const r = k ? 150 : 112;
    const slots = list.length + 1;
    const from = -6;
    const to = 84;
    list.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'wheel-swatch' + (c.toLowerCase() === now ? ' active' : '');
      b.style.background = c;
      b.title = c;
      b.onclick = () => {
        setPaintColor(c);
        closeWheel();
      };
      place(b, r, from + ((to - from) * i) / (slots - 1), i + k * half);
    });
    const end = from + (to - from);
    if (!k) {
      // any color at all
      const own = document.createElement('label');
      own.className = 'wheel-swatch wheel-custom';
      own.title = 'Any color';
      const input = document.createElement('input');
      input.type = 'color';
      input.value = paintColor();
      input.oninput = () => setPaintColor(input.value);
      input.onchange = () => closeWheel();
      own.append(input);
      place(own, r, end, list.length);
    } else {
      const pal = paletteButton(false);
      pal.classList.add('wheel-pal');
      place(pal, r, end, list.length + half);
    }
  });
  box.replaceChildren(...items);
  box.hidden = false;
  $('#ring-color').classList.add('open');
  // (the pills beside the ring step aside for it)
  $('#tool-dock').classList.add('wheel-open');
  // (next frame: the swatches fan out from the ring)
  box.classList.remove('fanned');
  requestAnimationFrame(() => box.classList.add('fanned'));
}

// ---- drawing the ring ----

let shownKey = '';
const buttons = new Map<ToolId, HTMLButtonElement>();

function render() {
  // handles put back some other way (a part's arrows, a key elsewhere): the bucket's down
  if (filling && gizmoMode !== 'off') filling = false;
  const now = current();
  renderOpts(drawState ? 'select' : now);
  const key = `${now}|${!!drawState}|${paintColor()}|${TOOLS.map((t) => keyLabel(t.key)).join()}`;
  if (key === shownKey) return;
  shownKey = key;
  for (const t of TOOLS) {
    const b = buttons.get(t.id)!;
    b.classList.toggle('active', t.id === now);
    // while drawing, the drawing's own bar has the tools
    b.disabled = !!drawState && t.id !== 'draw';
    const k = keyLabel(t.key);
    b.title = `${t.name}${k ? ` (${k})` : ''}: ${t.title}`;
  }
  const c = $('#ring-color');
  c.style.setProperty('--paint', paintColor());
  c.title = `Paint color ${paintColor()}: what Paint and Fill use. Click for the palette`;
  $('#ring-name').textContent = TOOLS.find((t) => t.id === now)!.name;
}

// ---- the options beside the ring ----

let optsKey = '';

/** A row of choices, the one in use marked. */
function seg<T>(choices: [T, string, string][], now: T, pick: (v: T) => void): HTMLElement {
  const el = document.createElement('div');
  el.className = 'seg';
  for (const [v, icon, label] of choices) {
    const b = document.createElement('button');
    b.className = v === now ? 'active' : '';
    b.innerHTML = `<i class="fa-duotone fa-regular fa-${icon}" aria-hidden="true"></i> ${label}`;
    b.onclick = () => pick(v);
    el.append(b);
  }
  return el;
}

function note(text: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'opts-note';
  el.textContent = text;
  return el;
}

/**
 * What the tool in use can do, beside the ring: Paint's brush, Pose's handles
 * and pulling, the mirror for whatever has two sides. Rebuilt only when what
 * it shows changes (a slider being dragged is left alone).
 */
function renderOpts(now: ToolId) {
  const box = $('#tool-opts');
  const b = brushOpts();
  const surface = now === 'paint' ? brushSurface() : null;
  const key = JSON.stringify([now, !!drawState, now === 'paint' ? [b.erase, b.mirror, b.canMirror, surface !== null, brushHasPaint()] : 0, now === 'pose' ? gizmos() : 0]);
  // (these change from elsewhere too: the brush size's key, the Markings panel)
  for (const [opt, v] of [['size', b.size], ['surface', surface]] as const) {
    const input = box.querySelector<HTMLInputElement>(`input[data-opt=${opt}]`);
    if (input && v !== null && document.activeElement !== input && Math.abs(+input.value - v) > 1e-6) input.value = String(v);
  }
  if (key === optsKey) return;
  optsKey = key;
  const own = $('#tool-opts-own');
  const parts: HTMLElement[] = [];
  // the rig's pills: pulling limbs is posing's; the mirror is for anything that changes a pair
  let pull = false;
  let mirror = false;
  if (now === 'paint') {
    parts.push(seg<boolean>([[false, 'paintbrush', 'Paint'], [true, 'eraser', 'Erase']], b.erase, (v) => setBrushErase(v)));
    const slider = (opt: string, label: string, title: string, min: number, max: number, step: number, v: number, set: (v: number, done?: boolean) => void, def?: number) => {
      const row = document.createElement('label');
      row.className = 'opts-slider';
      row.title = title;
      const name = document.createElement('span');
      name.textContent = label;
      const input = document.createElement('input');
      input.type = 'range';
      input.dataset.opt = opt;
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(v);
      if (def !== undefined) input.dataset.default = String(def);
      input.oninput = () => set(+input.value);
      input.onchange = () => set(+input.value, true);
      row.append(name, input);
      parts.push(row);
    };
    slider('size', 'Size', 'How broad the brush is', MIN_BRUSH, MAX_BRUSH, 0.001, b.size, setBrushSize);
    // the paint's own surface: pressed in, flat, or raised (all of this paint, not just new strokes)
    if (surface !== null) slider('surface', 'Surface', 'This paint pressed into the surface or raised from it', -1, 1, 0.01, surface, setBrushSurface, 0);
    const foot = document.createElement('div');
    foot.className = 'opts-foot';
    if (b.canMirror) {
      const m = document.createElement('label');
      m.className = 'pill-toggle' + (b.mirror ? ' on' : '');
      m.title = 'Each stroke goes on the other side too';
      m.innerHTML = `<input type="checkbox" ${b.mirror ? 'checked' : ''} /> <i class="fa-slab-duo fa-regular fa-arrow-right-arrow-left" aria-hidden="true"></i> Mirror`;
      m.querySelector('input')!.onchange = (e) => setBrushMirror((e.target as HTMLInputElement).checked);
      foot.append(m);
    }
    // all of this paint off at once (one undo brings it back)
    const clear = document.createElement('button');
    clear.className = 'opts-clear';
    clear.innerHTML = '<i class="fa-duotone fa-regular fa-trash-can" aria-hidden="true"></i> Erase all';
    clear.title = 'Take all of this paint off (Ctrl+Z brings it back)';
    clear.disabled = !brushHasPaint();
    clear.onclick = eraseBrushPaint;
    foot.append(clear);
    parts.push(foot);
  } else if (now === 'pose') {
    const label = document.createElement('div');
    label.className = 'opts-label';
    label.textContent = 'Handles on';
    parts.push(label, seg<'full' | 'part'>([['full', 'bone', 'Every part'], ['part', 'hand-pointer', 'Picked part']], gizmos() === 'part' ? 'part' : 'full', (v) => setGizmos(v)));
    pull = mirror = true;
  } else if (now === 'move' || now === 'rotate' || now === 'scale') {
    parts.push(note(`The picked part and everything on it; nothing picked: the whole creature.`));
    mirror = true;
  } else if (now === 'fill') {
    parts.push(note('Click a part to fill it with the paint color; double-click to fill the whole creature.'));
  }
  own.replaceChildren(...parts);
  box.querySelector<HTMLElement>('.ck-tool[data-tool=pull]')!.hidden = !pull;
  box.querySelector<HTMLElement>('.ck-tool[data-tool=mirror]')!.hidden = !mirror;
  // Select has nothing to set; Draw has its own bar
  box.hidden = !parts.length && !pull && !mirror;
  if (now === 'paint') syncSliderNumbers();
}

export function initToolRing() {
  const ring = $('#tool-ring');
  const r = 60;
  const c = 78;
  const slots = TOOLS.length + 1;
  const at = (e: HTMLElement, i: number) => {
    const a = (i / slots) * Math.PI * 2;
    e.style.left = `${c + r * Math.sin(a)}px`;
    e.style.top = `${c - r * Math.cos(a)}px`;
  };
  TOOLS.forEach((t, i) => {
    const b = document.createElement('button');
    b.className = 'ring-btn';
    b.innerHTML = `<i class="fa-duotone fa-regular fa-${t.icon}" aria-hidden="true"></i>`;
    b.setAttribute('aria-label', t.name);
    at(b, i);
    b.onclick = () => {
      useTool(t.id);
      render();
    };
    if (t.id === 'pose') {
      b.oncontextmenu = (e) => {
        e.preventDefault();
        e.stopPropagation();
        openContextMenu(e.clientX, e.clientY, 'Pose handles', [
          { label: 'On every part', checked: gizmos() === 'full', run: () => setGizmos('full') },
          { label: 'Just on the picked part', checked: gizmos() === 'part', run: () => setGizmos('part') },
        ]);
      };
    }
    buttons.set(t.id, b);
    ring.append(b);
  });
  // the paint color, the last spot round the ring
  const color = document.createElement('button');
  color.id = 'ring-color';
  color.className = 'ring-btn ring-color';
  color.setAttribute('aria-label', 'Paint color');
  at(color, TOOLS.length);
  color.onclick = (e) => {
    e.stopPropagation();
    if (wheel().hidden) openWheel();
    else closeWheel();
  };
  // the middle: undo, and redo on a right-click
  const back = document.createElement('button');
  back.id = 'undo';
  back.className = 'ring-undo';
  back.dataset.shortcut = 'undo';
  back.innerHTML = '<i class="fa-slab-duo fa-regular fa-arrow-rotate-left" aria-hidden="true"></i>';
  back.title = 'Undo (Ctrl+Z). Right-click: redo (Ctrl+Shift+Z)';
  back.setAttribute('aria-label', 'Undo');
  back.onclick = () => undo();
  back.oncontextmenu = (e) => {
    e.preventDefault();
    e.stopPropagation();
    redo();
  };
  const name = document.createElement('span');
  name.id = 'ring-name';
  name.className = 'ring-name';
  ring.append(color, back, name);
  // the wheel shuts on a click anywhere else, or Esc
  document.addEventListener('pointerdown', (e) => {
    if (!wheel().hidden && !(e.target as HTMLElement).closest('#color-wheel, #ring-color, .ctx-menu')) closeWheel();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !wheel().hidden) closeWheel();
  });
  onPaintColor(() => {
    render();
    // (marked in place: redrawing would close a custom color picker that's open)
    const now = paintColor().toLowerCase();
    for (const b of wheel().querySelectorAll<HTMLElement>('button.wheel-swatch')) b.classList.toggle('active', b.title.toLowerCase() === now);
  });
  onPalette(() => {
    if (!wheel().hidden) openWheel();
  });
  // (cheap: only touches the page when something it shows has changed)
  const tick = () => {
    render();
    requestAnimationFrame(tick);
  };
  tick();
}
