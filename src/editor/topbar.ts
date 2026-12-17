// ---------------------------------------------------------------------------
// The top bar: fitting its buttons, the panes, the bench, and undo, redo,
// spin and new.

import { unlock } from '../achievements';
import { installScrollbars } from '../scrollbars';
import { initLayout } from '../layout';
import { installCursorPress } from '../cursorPress';
import { installTooltips } from '../tooltip';
import { $ } from './dom';
import { mode } from './state';
import { controls, updateSkeletonVisibility } from './controls';
import { newCreation } from './creations';
import { setMode } from './panels';
import { renderScope } from './scope';

/** Drops the top bar's button labels whenever they'd overflow it (narrow window or zoomed in). */
export function fitTopbar() {
  const bar = $('.topbar');
  bar.classList.remove('compact');
  // on a phone the tools scroll rather than overflow the bar
  const tools = $('.topbar .tools');
  bar.classList.toggle('compact', bar.scrollWidth > bar.clientWidth || tools.scrollWidth > tools.clientWidth);
}

export function initTopbar() {
  // wire up static controls
  new ResizeObserver(fitTopbar).observe($('.topbar'));
  document.fonts.ready.then(fitTopbar); // the icon font and the text font change the buttons' widths
  installScrollbars();
  installCursorPress();
  installTooltips();
  initLayout({
    onGizmos: updateSkeletonVisibility,
    // what each panel changes (part or everything): its title's chip, and the toggle up top
    onSections: renderScope,
  });
  // the Stuff bench: in and out
  $('#bench-btn').onclick = () => setMode(mode === 'stuff' ? 'shape' : 'stuff');
  $('#bench-done').onclick = () => setMode('shape');
  $('#spin').onclick = () => {
    controls.autoRotate = !controls.autoRotate;
    $('#spin').classList.toggle('on', controls.autoRotate);
    if (controls.autoRotate) unlock('spin');
  };
  $('#new').onclick = () => newCreation();
}
