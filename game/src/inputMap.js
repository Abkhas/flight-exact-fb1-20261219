// Keyboard and pointer input map. Held keys drive axes; one-shot presses are queued as actions.
const HELD = {
  pitchUp: ['KeyW', 'ArrowUp'],
  pitchDown: ['KeyS', 'ArrowDown'],
  rollLeft: ['KeyA', 'ArrowLeft'],
  rollRight: ['KeyD', 'ArrowRight'],
  throttleUp: ['KeyR'],
  throttleDown: ['KeyF'],
  brakes: ['KeyB'],
};

const ONE_SHOT = {
  Space: 'action',
  Enter: 'confirm',
  NumpadEnter: 'confirm',
  Digit1: 'pick1',
  Numpad1: 'pick1',
  Digit2: 'pick2',
  Numpad2: 'pick2',
  Digit3: 'pick3',
  Numpad3: 'pick3',
  KeyC: 'view',
  KeyG: 'gear',
  KeyL: 'flaps',
  KeyM: 'chart',
  KeyP: 'pause',
  KeyR: 'retry',
  KeyS: 'seed',
  Escape: 'hangar',
};

const PREVENT = new Set([
  'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyR', 'KeyF', 'KeyB', 'KeyC', 'KeyG', 'KeyL', 'KeyM', 'KeyP',
  'Enter', 'Escape', 'Digit1', 'Digit2', 'Digit3',
]);

export function createInput(canvas) {
  const down = new Set();
  let queue = [];
  const pointer = { x: 0, y: 0, down: false, clicked: false, moved: false };

  function onKeyDown(event) {
    if (PREVENT.has(event.code)) event.preventDefault();
    if (!down.has(event.code)) {
      const action = ONE_SHOT[event.code];
      if (action && !event.repeat) queue.push(action);
    }
    down.add(event.code);
  }
  function onKeyUp(event) {
    down.delete(event.code);
  }
  function onBlur() {
    down.clear();
    pointer.down = false;
  }
  function setPointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 1280;
    pointer.y = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 800;
    pointer.moved = true;
  }
  function onPointerMove(event) {
    setPointer(event);
  }
  function onPointerDown(event) {
    setPointer(event);
    pointer.down = true;
    pointer.clicked = true;
    if (event.button === 0) queue.push('click');
  }
  function onPointerUp() {
    pointer.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  function any(list) {
    for (const code of list) if (down.has(code)) return true;
    return false;
  }

  return {
    axes() {
      return {
        pitchAxis: (any(HELD.pitchUp) ? 1 : 0) - (any(HELD.pitchDown) ? 1 : 0),
        rollAxis: (any(HELD.rollRight) ? 1 : 0) - (any(HELD.rollLeft) ? 1 : 0),
        throttleAxis: (any(HELD.throttleUp) ? 1 : 0) - (any(HELD.throttleDown) ? 1 : 0),
        brakes: any(HELD.brakes),
      };
    },
    takeActions() {
      const out = queue;
      queue = [];
      return out;
    },
    pointer,
    consumeClick() {
      const c = pointer.clicked;
      pointer.clicked = false;
      return c;
    },
    clearHeld() {
      down.clear();
    },
  };
}
