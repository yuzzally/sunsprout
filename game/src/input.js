// SUNSPROUT input: mouse position (scaled to the 1280x720 view), clicks,
// and the keyboard. Clicks and keys share one queue in arrival order, so a
// tool key pressed just before a click always applies to that click, even
// when both land between two frames. The game is fully playable with
// either hand alone.
import { VIEW_W, VIEW_H } from './config.js';

export function newInput() {
  return {
    mouseX: VIEW_W / 2,
    mouseY: VIEW_H / 2,
    mouseDown: false,
    events: [], // { type: 'click', x, y } or { type: 'key', key }, in order
  };
}

// Convert a pointer event on the canvas to view coordinates.
export function pointerToView(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  const sx = VIEW_W / rect.width;
  const sy = VIEW_H / rect.height;
  return {
    x: (ev.clientX - rect.left) * sx,
    y: (ev.clientY - rect.top) * sy,
  };
}

export function attachInput(canvas, input) {
  canvas.addEventListener('pointermove', (ev) => {
    const p = pointerToView(canvas, ev);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const p = pointerToView(canvas, ev);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.events.push({ type: 'click', x: p.x, y: p.y });
    ev.preventDefault();
  });
  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    input.events.push({ type: 'key', key: ev.key });
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(ev.key)) {
      ev.preventDefault();
    }
  });
  window.addEventListener('blur', () => {
    input.mouseDown = false;
  });
}

// Take every queued event, in the order it arrived.
export function drainEvents(input) {
  const out = input.events;
  input.events = [];
  return out;
}
