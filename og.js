'use strict';
// Game Pad's icon (apple-touch-icon and favicon.ico): a controller on a neon tile, drawn pixel by pixel.
const { encodePng } = require('./png');

function render(size) {
  const D = [16, 13, 34], G = [34, 232, 255], px = Buffer.alloc(size * size * 3);
  const near = (u, v, x1, y1, x2, y2, r) => Math.hypot(u - Math.max(x1, Math.min(x2, u)), v - Math.max(y1, Math.min(y2, v))) <= r;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) * 64 / size, v = (y + 0.5) * 64 / size;
    const body = near(u, v, 21, 33, 43, 33, 13);
    const keys = near(u, v, 20, 27, 20, 39, 2) || near(u, v, 14, 33, 26, 33, 2) || Math.hypot(u - 40, v - 36) <= 3.5 || Math.hypot(u - 47, v - 29) <= 3.5;
    px.set(body && !keys ? D : G, (y * size + x) * 3);
  }
  return encodePng(px, size, size);
}
const cache = new Map();
function brandPng(size) { size = size || 180; if (!cache.has(size)) cache.set(size, render(size)); return cache.get(size); }

module.exports = { brandPng };
