// Unified keyboard and mouse input controller with logical 1280x800 canvas hit-region dispatch.

import { CANVAS } from './config.js';

export function mapClientToLogical(canvas, clientX, clientY, fallback) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return fallback;
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS.width,
    y: ((clientY - rect.top) / rect.height) * CANVAS.height,
  };
}

export function createInputController(canvas) {
  const keys = new Set();
  const justPressed = new Set();
  const mouse = {
    x: CANVAS.width * 0.5,
    y: CANVAS.height * 0.5,
    down: false,
    rightDown: false,
    justClicked: false,
    hoverId: null,
  };
  let hitRegions = [];

  const toLogical = (clientX, clientY) => mapClientToLogical(canvas, clientX, clientY, { x: mouse.x, y: mouse.y });

  const onKeyDown = (ev) => {
    const code = ev.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      ev.preventDefault();
    }
    if (!keys.has(code)) justPressed.add(code);
    keys.add(code);
  };

  const onKeyUp = (ev) => {
    keys.delete(ev.code);
  };

  const onMouseMove = (ev) => {
    const pt = toLogical(ev.clientX, ev.clientY);
    mouse.x = pt.x;
    mouse.y = pt.y;
    mouse.hoverId = null;
    for (let i = hitRegions.length - 1; i >= 0; i -= 1) {
      const r = hitRegions[i];
      if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
        mouse.hoverId = r.id;
        break;
      }
    }
  };

  const onMouseDown = (ev) => {
    const pt = toLogical(ev.clientX, ev.clientY);
    mouse.x = pt.x;
    mouse.y = pt.y;
    if (ev.button === 2) {
      mouse.rightDown = true;
      return;
    }
    if (ev.button === 0) {
      mouse.down = true;
      mouse.justClicked = true;
      for (let i = hitRegions.length - 1; i >= 0; i -= 1) {
        const r = hitRegions[i];
        if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
          if (r.onClick) r.onClick(pt);
          mouse.justClicked = false;
          break;
        }
      }
    }
  };

  const onMouseUp = (ev) => {
    if (ev.button === 2) mouse.rightDown = false;
    if (ev.button === 0) mouse.down = false;
  };

  const onContextMenu = (ev) => ev.preventDefault();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('blur', () => { keys.clear(); mouse.down = false; mouse.rightDown = false; });

  return {
    keys,
    mouse,
    isDown: (code) => keys.has(code),
    consumePress: (code) => {
      if (!justPressed.has(code)) return false;
      justPressed.delete(code);
      return true;
    },
    consumeClick: () => {
      if (!mouse.justClicked) return false;
      mouse.justClicked = false;
      return true;
    },
    endFrame: () => {
      justPressed.clear();
      mouse.justClicked = false;
    },
    clearHitRegions: () => {
      hitRegions = [];
    },
    addHitRegion: (id, rect, onClick) => {
      hitRegions.push({ id, x: rect.x, y: rect.y, w: rect.w, h: rect.h, onClick });
    },
    isHovered: (id) => mouse.hoverId === id,
  };
}
