// Keyboard + mouse input. Keys are tracked by code so layout does not matter.
// Click-to-move: clicking the playfield sets a move target the turkey walks to.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    moveTarget: null, // {x, y} in canvas coordinates, or null
    clicked: false, // true for one frame after a click (used by menus)
    clickPos: null,
  };

  function keyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
  }
  function keyUp(e) {
    keys.delete(e.code);
  }
  function toCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  function pointerDown(e) {
    const p = toCanvas(e);
    state.moveTarget = p;
    state.clicked = true;
    state.clickPos = p;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointerdown', pointerDown);

  state.axis = function axis() {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  };
  state.sprinting = function sprinting() {
    return keys.has('ShiftLeft') || keys.has('ShiftRight');
  };
  state.pressed = function pressed(code) {
    return keys.has(code);
  };
  // Consume a one-frame click (menus call this so a click does not double-fire).
  state.consumeClick = function consumeClick() {
    const c = state.clicked;
    state.clicked = false;
    return c;
  };
  state.clearMoveTarget = function clearMoveTarget() {
    state.moveTarget = null;
  };
  return state;
}
