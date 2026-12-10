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

// Sky Hop: from every ledge the next solid one up can be reached, whatever the layout.
for (let seed = 1; seed <= 40; seed++) {
  s = game('hop').create(seeded(seed * 991));
  let was = 1, aim = 0; // aim: the height of the ledge being steered to
  const across = (p, k) => ((k.x - p.x + 720) % 480) - 240; // the short way round
  run(s, 90, () => {
    const p = s.state();
    const solid = p.ledges.filter((k) => k.kind !== 'crumbling').sort((a, b) => a.y - b.y);
    if (p.vy > was + 100) { // just bounced: go up, or take another bounce here until a moving ledge comes close
      const next = solid.find((k) => k.y > p.y + 1);
      aim = next && (next.kind === 'solid' || Math.abs(across(p, next)) < 110) ? next.y : p.y;
      // A spring scrolls its own ledge away, so pick a landing high up, with time to get there.
      if (p.vy > 700) aim = solid.filter((k) => k.y < p.y + 260).pop().y;
    }
    was = p.vy;
    const top = p.vy > 0 ? p.y + (p.vy * p.vy) / 3000 - 6 : p.y; // the highest it can still land on
    const below = solid.filter((k) => k.y <= top);
    const to = below.find((k) => k.y === aim) || below[below.length - 1];
    s.release('left'); s.release('right');
    if (to && Math.abs(across(p, to)) > 10) s.press(across(p, to) > 0 ? 'right' : 'left');
  });
  assert.strictEqual(s.over, false, 'seed ' + seed + ' fell at ' + s.score);
  assert.ok(s.score > 500, 'seed ' + seed + ' only reached ' + s.score);
}
// Falling off the bottom ends the game: careless steering gets there in some layouts.
const fell = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((seed) => {
  const r = game('hop').create(seeded(seed));
  let t = 0;
  run(r, 60, () => { r.release('left'); r.release('right'); r.press((t++ % 170) < 90 ? 'right' : 'left'); });
  return r.over;
});
assert.ok(fell.length > 0, 'nothing ever fell');

console.log('Game tests passed');
