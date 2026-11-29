// Input keyboard + mouse. Mouse memberi koordinat kanvas; keyboard memberi aksi
// sekali-tekan (diambil main loop lewat takeActions) dan arah angin yang ditahan.
export const ACTION_PAUSE = 1;
export const ACTION_RESET = 2;
export const ACTION_SLOWMO = 4;
export const ACTION_GRAVITY_FLIP = 8;
export const ACTION_ROTATE = 16;

export function createInput(canvas, callbacks) {
  let actions = 0;
  let windHeld = 0; // -1 kiri, 1 kanan, selama panah ditahan
  const keyState = new Set();

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const p = canvasPoint(e.clientX, e.clientY);
    callbacks.onPress(p.x, p.y, e.button);
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = canvasPoint(e.clientX, e.clientY);
    callbacks.onMove(p.x, p.y);
  });
  canvas.addEventListener('pointerup', (e) => {
    callbacks.onRelease();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keyState.add(e.key.toLowerCase());
    const k = e.key.toLowerCase();
    if (k === 'p' || k === 'escape') actions |= ACTION_PAUSE;
    else if (k === 's') actions |= ACTION_SLOWMO;
    else if (k === 'g') actions |= ACTION_GRAVITY_FLIP;
    else if (k === 'r') actions |= ACTION_ROTATE;
    else if (k === 'backspace' || k === 'delete') actions |= ACTION_RESET;
    else if (callbacks.onKey) callbacks.onKey(k);
    if (['arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    keyState.delete(e.key.toLowerCase());
  });

  return {
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    windDirection() {
      if (keyState.has('arrowleft')) return -1;
      if (keyState.has('arrowright')) return 1;
      return windHeld;
    },
    setWind(v) { windHeld = v; },
  };
}
