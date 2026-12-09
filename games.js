// Game Pad arcade: three small canvas games. No libraries, no wallet, no server calls. Best scores stay in this browser.
// To add a game, add an entry to GAMES: create(rnd) returns { score, over, step(dt), draw(g), press(dir), release(dir), point(x) }.
(function () {
  var W = 480, H = 480;
  var INK = '#f6f3ff', BG = '#0a0816', GOLD = '#ffcf3f', PINK = '#ff5d8f', TEAL = '#3fe0c5', VIOLET = '#8b6cff';

  function box(g, x, y, w, h, colour) { g.fillStyle = colour; g.fillRect(x, y, w, h); }
  function dot(g, x, y, r, colour) { g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }

  // ---- Coin Snake ----
  function snake(rnd) {
    var N = 20, C = W / N, DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
    var body = [[10, 10], [9, 10], [8, 10]], dir = [1, 0], turns = [], wait = 0, coin;
    var s = { score: 0, over: false };
    function taken(x, y) { return body.some(function (p) { return p[0] === x && p[1] === y; }); }
    function place() {
      var free = [];
      for (var x = 0; x < N; x++) for (var y = 0; y < N; y++) if (!taken(x, y)) free.push([x, y]);
      coin = free.length ? free[Math.floor(rnd() * free.length)] : null;
      if (!coin) s.over = true;
    }
    place();
    s.press = function (d) {
      var v = DIRS[d], last = turns.length ? turns[turns.length - 1] : dir;
      // No reversing into yourself. Two quick turns are remembered in order.
      if (v && turns.length < 2 && v[0] !== -last[0] && v[1] !== -last[1] && (v[0] !== last[0] || v[1] !== last[1])) turns.push(v);
    };
    s.release = function () {};
    s.point = function () {};
    s.step = function (dt) {
      wait += dt;
      var every = Math.max(0.07, 0.14 - s.score * 0.002);
      if (s.over || wait < every) return;
      wait -= every;
      if (turns.length) dir = turns.shift();
      var x = body[0][0] + dir[0], y = body[0][1] + dir[1];
      var eats = !!coin && coin[0] === x && coin[1] === y;
      var tail = eats ? null : body.pop(); // the tail moves out of the way first
      if (x < 0 || y < 0 || x >= N || y >= N || taken(x, y)) { if (tail) body.push(tail); s.over = true; return; }
      body.unshift([x, y]);
      if (eats) { s.score++; place(); }
    };
    s.draw = function (g) {
      body.forEach(function (p, i) { box(g, p[0] * C + 1, p[1] * C + 1, C - 2, C - 2, i ? TEAL : INK); });
      if (coin) dot(g, coin[0] * C + C / 2, coin[1] * C + C / 2, C * 0.38, GOLD);
    };
    s.state = function () { return { head: body[0].slice(), length: body.length, coin: coin && coin.slice() }; };
    return s;
  }

  // ---- Rug Dodge ----
  function dodge(rnd) {
    var s = { score: 0, over: false };
    var x = W / 2, left = false, right = false, target = null, things = [], next = 0, time = 0;
    var PY = H - 34, R = 14;
    s.press = function (d) { if (d === 'left') { left = true; target = null; } if (d === 'right') { right = true; target = null; } };
    s.release = function (d) { if (d === 'left') left = false; if (d === 'right') right = false; };
    s.point = function (px) { target = Math.max(R, Math.min(W - R, px)); };
    s.step = function (dt) {
      if (s.over) return;
      time += dt; next -= dt;
      if (next <= 0) {
        var rug = rnd() < 0.7, w = rug ? 50 + rnd() * 60 : 20;
        things.push({ rug: rug, x: rnd() * (W - w), y: -24, w: w, h: rug ? 18 : 20, v: 150 + rnd() * 70 + time * 5 });
        next = Math.max(0.22, 0.6 - time * 0.008);
      }
      var move = (right ? 1 : 0) - (left ? 1 : 0);
      if (target != null) move = Math.max(-1, Math.min(1, (target - x) / (340 * dt)));
      x = Math.max(R, Math.min(W - R, x + move * 340 * dt));
      things = things.filter(function (t) {
        t.y += t.v * dt;
        var nx = Math.max(t.x, Math.min(x, t.x + t.w)), ny = Math.max(t.y, Math.min(PY, t.y + t.h));
        if (Math.hypot(x - nx, PY - ny) < R) {
          if (t.rug) { s.over = true; return true; }
          s.score++; return false;
        }
        return t.y < H;
      });
    };
    s.draw = function (g) {
      things.forEach(function (t) {
        if (!t.rug) return dot(g, t.x + 10, t.y + 10, 10, GOLD);
        box(g, t.x, t.y, t.w, t.h, PINK);
        for (var i = t.x + 4; i < t.x + t.w - 3; i += 10) box(g, i, t.y + t.h, 3, 5, PINK); // the fringe
        box(g, t.x + 6, t.y + 6, t.w - 12, 6, VIOLET);
      });
      dot(g, x, PY, R, TEAL); dot(g, x - 5, PY - 3, 3, BG); dot(g, x + 5, PY - 3, 3, BG);
    };
    s.state = function () { return { x: x, things: things.length }; };
    return s;
  }

  // ---- Brick Breaker ----
  function bricks(rnd) {
    var s = { score: 0, over: false };
    var PW = 84, PY = H - 28, R = 7, x = W / 2, left = false, right = false, target = null, wall = [], level = 0, ball;
    var COLOURS = [PINK, VIOLET, TEAL, GOLD, INK];
    function build() {
      level++; wall = [];
      for (var r = 0; r < 5; r++) for (var c = 0; c < 8; c++) wall.push({ x: 8 + c * 58.5, y: 46 + r * 22, w: 54, h: 17, colour: COLOURS[r] });
      var a = -Math.PI / 2 + (rnd() - 0.5) * 0.9, v = 270 + (level - 1) * 30;
      ball = { x: x, y: PY - R - 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, v: v };
    }
    build();
    s.press = function (d) { if (d === 'left') { left = true; target = null; } if (d === 'right') { right = true; target = null; } };
    s.release = function (d) { if (d === 'left') left = false; if (d === 'right') right = false; };
    s.point = function (px) { target = Math.max(PW / 2, Math.min(W - PW / 2, px)); };
    s.step = function (dt) {
      if (s.over) return;
      var move = (right ? 1 : 0) - (left ? 1 : 0);
      if (target != null) move = Math.max(-1, Math.min(1, (target - x) / (420 * dt)));
      x = Math.max(PW / 2, Math.min(W - PW / 2, x + move * 420 * dt));
      var b = ball;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); }
      if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); }
      if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); }
      // Where the ball meets the paddle sets its angle.
      if (b.vy > 0 && b.y + R >= PY && b.y - R <= PY + 10 && Math.abs(b.x - x) <= PW / 2 + R) {
        var a = Math.max(-1, Math.min(1, (b.x - x) / (PW / 2))) * 1.05;
        b.vx = Math.sin(a) * b.v; b.vy = -Math.cos(a) * b.v; b.y = PY - R;
      }
      for (var i = 0; i < wall.length; i++) {
        var k = wall[i];
        if (b.x + R < k.x || b.x - R > k.x + k.w || b.y + R < k.y || b.y - R > k.y + k.h) continue;
        var ox = Math.min(b.x + R - k.x, k.x + k.w - (b.x - R)), oy = Math.min(b.y + R - k.y, k.y + k.h - (b.y - R));
        if (ox < oy) b.vx = -b.vx; else b.vy = -b.vy;
        wall.splice(i, 1); s.score++;
        break;
      }
      if (b.y > H + R) s.over = true;
      else if (!wall.length) build();
    };
    s.draw = function (g) {
      wall.forEach(function (k) { box(g, k.x, k.y, k.w, k.h, k.colour); });
      box(g, x - PW / 2, PY, PW, 10, INK); dot(g, ball.x, ball.y, R, GOLD);
    };
    s.state = function () { return { x: x, bricks: wall.length, level: level, ball: { x: ball.x, y: ball.y } }; };
    return s;
  }

  var GAMES = [
    { id: 'snake', name: 'Coin Snake', blurb: 'Eat coins, grow, and do not bite yourself.', help: 'Arrow keys or WASD. On a phone, swipe or use the buttons.', pad: ['left', 'up', 'down', 'right'], create: snake },
    { id: 'dodge', name: 'Rug Dodge', blurb: 'Catch the coins. Do not get rugged.', help: 'Left and right arrows, or drag on the screen.', pad: ['left', 'right'], create: dodge },
    { id: 'bricks', name: 'Brick Breaker', blurb: 'Keep the ball up and clear the wall.', help: 'Left and right arrows, or drag on the screen.', pad: ['left', 'right'], create: bricks },
  ];

  if (typeof module !== 'undefined' && module.exports) { module.exports = { GAMES: GAMES, W: W, H: H }; return; }

  // ---- the arcade on the page ----
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('gcanvas'), g = canvas.getContext('2d');
  var game = null, run = null, frame = 0, last = 0, spare = 0, mode = 'ready'; // ready, playing, paused, over
  var KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
  var ARROW = { left: '←', right: '→', up: '↑', down: '↓' };

  function best(id, score) {
    var key = 'gamepad-best-' + id, old = 0;
    try { old = Number(localStorage.getItem(key)) || 0; } catch (e) { /* storage is off */ }
    if (score > old) { try { localStorage.setItem(key, String(score)); } catch (e) { /* storage is off */ } return score; }
    return old;
  }
  function paint() {
    box(g, 0, 0, W, H, BG);
    run.draw(g);
    $('gscore').textContent = run.score;
    $('gbest').textContent = best(game.id, run.score);
  }
  function show(m) {
    mode = m;
    $('gover').hidden = m === 'playing';
    $('gtitle').textContent = m === 'over' ? 'Game over: ' + run.score : m === 'paused' ? 'Paused' : game.name;
    $('gstart').textContent = m === 'over' ? 'Play again' : m === 'paused' ? 'Resume' : 'Start';
  }
  function halt() { cancelAnimationFrame(frame); frame = 0; }
  function tick(now) {
    // Fixed steps, so a fast screen does not make a faster game.
    spare += Math.min(0.1, (now - last) / 1000); last = now;
    while (spare >= 1 / 120 && !run.over) { run.step(1 / 120); spare -= 1 / 120; }
    paint();
    if (run.over) { halt(); show('over'); drawCards(); return; }
    frame = requestAnimationFrame(tick);
  }
  function start() {
    if (!game || mode === 'playing') return;
    if (mode === 'over') run = game.create(Math.random);
    show('playing'); spare = 0; last = performance.now(); frame = requestAnimationFrame(tick);
    canvas.focus({ preventScroll: true });
  }
  function pause() { if (mode === 'playing') { halt(); show('paused'); } }
  function release() { if (run) ['left', 'right', 'up', 'down'].forEach(run.release); }
  function open(id) {
    var found = GAMES.filter(function (x) { return x.id === id; })[0];
    if (!found) return;
    halt(); game = found; run = game.create(Math.random);
    $('stage').hidden = false; $('gname').textContent = game.name; $('ghelp').textContent = game.help;
    var pad = $('gpad'); pad.textContent = '';
    game.pad.forEach(function (d) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = ARROW[d]; b.setAttribute('aria-label', d);
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); if (mode !== 'playing') start(); run.press(d); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { b.addEventListener(n, function () { run.release(d); }); });
      pad.appendChild(b);
    });
    show('ready'); paint(); drawCards();
    $('stage').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    $('gstart').focus({ preventScroll: true });
  }
  // Called when the visitor leaves the Play tab.
  function stop() { pause(); release(); }

  function drawCards() {
    var list = $('games'); list.textContent = '';
    GAMES.forEach(function (x) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'gamecard' + (game === x ? ' on' : ''); b.dataset.game = x.id;
      [['b', x.name], ['span', x.blurb], ['i', 'Best: ' + best(x.id, 0)]].forEach(function (p) { var e = document.createElement(p[0]); e.textContent = p[1]; b.appendChild(e); });
      b.addEventListener('click', function () { open(x.id); });
      list.appendChild(b);
    });
  }

  document.addEventListener('keydown', function (e) {
    if (!game || $('tab-play').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    var d = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (mode === 'playing') {
      if (d) { e.preventDefault(); run.press(d); }
      else if (e.key === 'Escape' || e.key.toLowerCase() === 'p') pause();
      else if (e.key === ' ') e.preventDefault();
    } else if (e.key === ' ' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { e.preventDefault(); start(); }
  });
  document.addEventListener('keyup', function (e) {
    var d = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (run && d) run.release(d);
  });
  window.addEventListener('blur', stop);
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });

  var down = null;
  function at(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
  canvas.addEventListener('pointerdown', function (e) { down = at(e); if (run && mode === 'playing') run.point(down.x); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* not needed */ } });
  canvas.addEventListener('pointermove', function (e) {
    if (!run || mode !== 'playing') return;
    var p = at(e);
    if (down || e.pointerType === 'mouse') run.point(p.x);
    // A swipe turns the snake.
    if (down) {
      var dx = p.x - down.x, dy = p.y - down.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 30) { if (game.id === 'snake') run.press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); down = p; }
    }
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function () { down = null; }); });
  $('gstart').addEventListener('click', start);
  $('gpause').addEventListener('click', function () { if (mode === 'playing') pause(); else start(); });
  $('gclose').addEventListener('click', function () { halt(); game = run = null; mode = 'ready'; $('stage').hidden = true; drawCards(); });

  drawCards();
  window.GamePadArcade = { open: open, stop: stop };
})();
