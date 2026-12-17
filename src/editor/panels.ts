// ---------------------------------------------------------------------------
// The scene or the Stuff bench (setMode), and redrawing every panel (renderUI).

import { enterBench, leaveBench } from './focus';
import { unlock } from '../achievements';
import { stopMarkTools } from '../markingPanel';
import { $ } from './dom';
import { alsoPicked, creature, idle, type Mode, mode, selected, setModeValue, setSelected, state, world } from './state';
import { creatureLabel, syncIdle, updateSkeletonVisibility } from './controls';
import { drawState, exitDraw } from './drawing';
import { renderCreatureBar } from './creatureBar';
import { allPicked, partLabel, pickedSrcs, renderColors, renderPartCard, renderRigs, renderStyles, shapeTips } from './partPanel';
import { renderEyes } from './eyesPanel';
import { renderMarkings } from './markingsUi';
import { partName, renderRigPanel } from './rigEdit';
import { applyDof } from './dof';
import { renderMerge } from './blendPanel';
import { renderAnim } from './animateTab';
import { renderScope } from './scope';
import { stopPattern } from './pattern';

export function renderUI() {
  if (!creature.bones.has(selected)) setSelected(creature.list[0].def.id);
  // parts picked along with it that are gone now (removed, undone)
  for (const id of alsoPicked) if (!creature.bones.has(id)) alsoPicked.delete(id);
  renderAnim();
  renderRigs();
  renderPartCard();
  renderColors();
  renderStyles();
  renderMarkings();
  renderMerge();
  renderEyes();
  renderRigPanel();
  renderCreatureBar();
  renderInspectorHead();
  syncIdle();
  renderScope();
}

export function setMode(m: Mode) {
  if (drawState) exitDraw();
  const was = mode;
  // (a pattern's preview is for the tab it was started in)
  stopPattern();
  setModeValue(m);
  stopMarkTools();
  applyDof();
  tintMode();
  $('#bench-btn').classList.toggle('on', m === 'stuff');
  $('#bench-bar').hidden = m !== 'stuff';
  // the bench works on one thing on its own: no new creatures from there
  $('#cr-add').hidden = m === 'stuff';
  // the bench: the blueprint out (or away again)
  if (m === 'stuff' && was !== 'stuff') {
    unlock('stuff');
    enterBench();
  } else if (was === 'stuff' && m !== 'stuff') leaveBench();
  updateSkeletonVisibility();
  syncIdle();
  renderRigPanel();
  if (m === 'shape' && !idle) shapeTips();
}

/** The inspector's head: the picked part, under the creature and the part it hangs off. */
function renderInspectorHead() {
  const b = creature.bones.get(selected);
  const side = (n: string) => n.replace(/ \((L|R)\)$/, '');
  const srcs = pickedSrcs();
  const several = !idle && srcs.length > 1;
  const path = idle ? '' : several ? creatureLabel(world.active) : [creatureLabel(world.active), b?.parent && side(b.parent.def.name)].filter(Boolean).join(' › ');
  let name = idle ? 'Nothing picked' : partName() || (b ? side(b.def.name) : '');
  if (several) name = allPicked() ? `All ${Object.keys(state.parts).length} parts` : srcs.length === 2 ? srcs.map(partLabel).join(' + ') : `${srcs.length} parts`;
  $('#inspector-path').textContent = path;
  $('#inspector-name').textContent = name;
}

/** The Color theme tints the panels green on the Stuff bench. */
export function tintMode() {
  document.documentElement.dataset.mode = mode;
}
