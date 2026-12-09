'use strict';
// Runs the game rules without a browser. No packages needed.
const assert = require('assert');
const { GAMES } = require('../games.js');

const game = (id) => GAMES.find((g) => g.id === id);
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const run = (s, seconds, each) => { for (let i = 0; i < seconds * 120 && !s.over; i++) { if (each) each(s); s.step(1 / 120); } };

let s = game('snake').create(seeded(1));
s.press('left'); // reversing is ignored
run(s, 0.2);
assert.strictEqual(s.over, false);
assert.strictEqual(s.state().head[0], 11);
run(s, 10);
assert.strictEqual(s.over, true, 'the wall ends the game');

// Steering to the coin scores and grows the snake.
s = game('snake').create(seeded(7));
run(s, 30, () => {
  if (s.score) return;
  const { head, coin } = s.state();
  if (coin[0] > head[0]) s.press('right'); else if (coin[0] < head[0]) s.press('left');
  if (coin[1] > head[1]) s.press('down'); else if (coin[1] < head[1]) s.press('up');
});
assert.ok(s.score >= 1, 'the snake can eat');
assert.strictEqual(s.state().length, 3 + s.score);

s = game('dodge').create(seeded(3));
s.press('left'); run(s, 0.5); s.release('left');
assert.ok(s.state().x < 240 - 100, 'the player moves left');
run(s, 120);
assert.strictEqual(s.over, true, 'standing still gets rugged in the end');

// A paddle that follows the ball clears bricks and stays alive.
s = game('bricks').create(seeded(5));
run(s, 20, () => s.point(s.state().ball.x + 12));
assert.strictEqual(s.over, false);
assert.ok(s.score > 3, 'bricks break: ' + s.score);
s.point(0);
run(s, 60, () => s.point(s.state().ball.x < 240 ? 480 : 0));
assert.strictEqual(s.over, true, 'missing the ball ends the game');

console.log('Game tests passed');
