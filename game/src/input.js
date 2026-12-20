// Keyboard and mouse input. Keys are tracked as a held set; the mouse steers
// by position (the plane chases the pointer's sky position) and only takes
// over while it has moved recently, so keyboard pilots are never fought.

export function createInput(canvas, onAction) {
  const keys = new Set();
  const mouse = { x: 0.5, y: 0.5, movedAt: -1e9, down: false };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) onAction(key);
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  const trackPointer = (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) / rect.width;
    mouse.y = (event.clientY - rect.top) / rect.height;
    mouse.movedAt = performance.now();
  };
  canvas.addEventListener('pointermove', trackPointer);
  canvas.addEventListener('pointerdown', (event) => {
    trackPointer(event);
    mouse.down = true;
    onAction('click');
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });

  const held = (...names) => names.some((name) => keys.has(name));

  return {
    // -1..1 steering axes plus throttle/boost intent for this frame.
    axes(now) {
      let steerX = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0);
      let steerY = (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0);
      let mouseTarget = null;
      if (now - mouse.movedAt < 2600 && steerX === 0 && steerY === 0) {
        mouseTarget = {
          x: (mouse.x - 0.5) * 2.3,
          y: (0.58 - mouse.y) * 1.9,
        };
      }
      return {
        steerX,
        steerY,
        mouseTarget,
        boost: held('shift', ' ') || mouse.down,
        throttleUp: held('e'),
        throttleDown: held('q'),
      };
    },
  };
}
