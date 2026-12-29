// мини-игра в телике: дядя Джон собирает клеверы, а Боб идёт на звук
(function () {
  var T = 16, root, cv, g, dark, dg, glow, lg, atlas = new Image(), raf = 0, last = 0;
  var W, H, map, N, vis, seen, floorPic, john, bob, clovers, stones, fly, rings, puffs, level, score, got, need, exit, state = '', runId = '', keys = {}, stick = null, aimed = {x: 0, y: 1}, warn = 0, beat = 0, shake = 0, msg = '', msgT = 0, t0 = 0;
  atlas.src = 'igra.png';

  // ---- звук, свой и тихий
  var ac, out, mute = false;
  try { mute = localStorage.getItem('igra-mute') === '1' } catch (e) {}
  function sound() {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = mute ? 0 : .5; out.connect(ac.destination) }
    if (ac.state === 'suspended') ac.resume();
  }
  function tone(f, to, len, vol, type, wait) {
    if (!ac || mute) return;
    var o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + (wait || 0);
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(v); v.connect(out); o.start(t); o.stop(t + len);
  }
  function hiss(len, freq, vol) {
    if (!ac || mute) return;
    var n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0), f = ac.createBiquadFilter(), v = ac.createGain();
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    f.type = 'lowpass'; f.frequency.value = freq; v.gain.value = vol; n.buffer = b; n.connect(f); f.connect(v); v.connect(out); n.start();
  }

  // ---- подземелье
  function R(n) { return Math.floor(Math.random() * n) }
  function wall(x, y) { return x < 0 || y < 0 || x >= N || y >= N || map[y * N + x] }
  function spread(x, y) { // сколько шагов от точки до каждой клетки
    var d = new Int16Array(N * N).fill(-1), q = [y * N + x];
    d[q[0]] = 0;
    for (var i = 0; i < q.length; i++) {
      var c = q[i], cx = c % N, cy = c / N | 0;
      if (!wall(cx + 1, cy) && d[c + 1] < 0) { d[c + 1] = d[c] + 1; q.push(c + 1) }
      if (!wall(cx - 1, cy) && d[c - 1] < 0) { d[c - 1] = d[c] + 1; q.push(c - 1) }
      if (!wall(cx, cy + 1) && d[c + N] < 0) { d[c + N] = d[c] + 1; q.push(c + N) }
      if (!wall(cx, cy - 1) && d[c - N] < 0) { d[c - N] = d[c] + 1; q.push(c - N) }
    }
    return d;
  }
  function build() {
    N = 15 + 2 * Math.min(level, 9);
    map = new Uint8Array(N * N).fill(1);
    var x, y, i, st = [[1, 1]], D = [[2, 0], [-2, 0], [0, 2], [0, -2]];
    map[N + 1] = 0;
    while (st.length) {
      var p = st[st.length - 1], o = D.filter(function (d) { var a = p[0] + d[0], b = p[1] + d[1]; return a > 0 && b > 0 && a < N - 1 && b < N - 1 && map[b * N + a] });
      if (!o.length) { st.pop(); continue }
      var d = o[R(o.length)];
      map[(p[1] + d[1] / 2) * N + p[0] + d[0] / 2] = 0; map[(p[1] + d[1]) * N + p[0] + d[0]] = 0;
      st.push([p[0] + d[0], p[1] + d[1]]);
    }
    // комнаты
    for (i = 0; i < 2 + level / 2; i++) {
      var rw = 3 + 2 * R(2), rh = 3 + 2 * R(2), rx = 1 + 2 * R((N - rw) / 2 | 0), ry = 1 + 2 * R((N - rh) / 2 | 0);
      for (y = ry; y < ry + rh; y++) for (x = rx; x < rx + rw; x++) if (x < N - 1 && y < N - 1) map[y * N + x] = 0;
    }
    // убираем тупики, чтобы от Боба было куда бежать
    for (y = 1; y < N - 1; y += 2) for (x = 1; x < N - 1; x += 2) {
      var w = D.filter(function (d) { return wall(x + d[0] / 2, y + d[1] / 2) });
      if (w.length === 3 && Math.random() < .85) {
        w = w.filter(function (d) { return x + d[0] > 0 && y + d[1] > 0 && x + d[0] < N - 1 && y + d[1] < N - 1 });
        if (w.length) { var k = w[R(w.length)]; map[(y + k[1] / 2) * N + x + k[0] / 2] = 0 }
      }
    }
    var far = spread(1, 1), cells = [];
    for (i = 0; i < N * N; i++) if (far[i] > 0) cells.push(i);
    // дверь там, где над полом есть стена, и подальше
    var ex = cells.filter(function (c) { return map[c - N] }).sort(function (a, b) { return far[b] - far[a] });
    ex = ex[R(Math.min(4, ex.length))];
    exit = {x: ex % N, y: ex / N | 0, open: false};
    john = {x: T * 1.5, y: T * 1.5 + 4, face: 1, back: 0, step: 0, noise: 0, stones: 3, still: 0};
    var bc = cells.filter(function (c) { return far[c] >= (level < 3 ? 17 : 14) });
    bc = bc.length ? bc[R(bc.length)] : ex;
    bob = {x: (bc % N + .5) * T, y: ((bc / N | 0) + .5) * T, mode: 'walk', path: [], wait: 1, step: 0, lost: 0, think: 0, alert: 0, face: 1};
    // клеверы раскидываем подальше друг от друга
    need = Math.min(5 + level, 14); got = 0; clovers = [];
    for (i = 0; i < need; i++) {
      var best = null, bd = -1;
      for (var j = 0; j < 14; j++) {
        var c = cells[R(cells.length)], m = far[c];
        if (c === ex) continue;
        clovers.forEach(function (q) { m = Math.min(m, Math.hypot(q.x - c % N, q.y - (c / N | 0))) });
        if (m > bd) { bd = m; best = c }
      }
      clovers.push({x: best % N, y: best / N | 0, p: Math.random() * 6});
    }
    stones = []; fly = []; rings = []; puffs = [];
    for (i = 0; i < 2; i++) { var s = cells[R(cells.length)]; stones.push({x: (s % N + .5) * T, y: ((s / N | 0) + .5) * T, w: 0}) }
    vis = new Float32Array(N * N); seen = new Uint8Array(N * N);
    // пол и стены рисуем один раз
    floorPic = make('canvas', {width: N * T, height: N * T});
    var f = floorPic.getContext('2d');
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var v = Math.random(), sx = map[y * N + x] ? (wall(x, y + 1) ? 7 : 4 + (v < .7 ? 0 : v < .88 ? 1 : 2)) : v < .78 ? 0 : v < .86 ? 1 : v < .95 ? 2 : 3;
      f.drawImage(atlas, sx * T, 0, T, T, x * T, y * T, T, T);
      // тень от стены на пол
      if (!map[y * N + x] && wall(x, y - 1)) { f.fillStyle = 'rgba(0,0,0,.35)'; f.fillRect(x * T, y * T, T, 4) }
    }
  }

  // ---- шум и Боб
  function noise(x, y, r, loud) {
    rings.push({x: x, y: y, r: r * T, t: 0, loud: loud});
    if (bob.mode === 'chase' || Math.hypot(bob.x - x, bob.y - y) > r * T) return;
    if (bob.mode !== 'hear') { bob.alert = 1; tone(110, 70, .35, .12, 'sawtooth') }
    bob.mode = 'hear'; bob.wait = 0; goTo(x, y);
  }
  function goTo(x, y) {
    var tx = Math.max(1, Math.min(N - 2, x / T | 0)), ty = Math.max(1, Math.min(N - 2, y / T | 0));
    if (wall(tx, ty)) return;
    var d = spread(tx, ty), cx = bob.x / T | 0, cy = bob.y / T | 0, p = [], c = cy * N + cx;
    if (d[c] < 0) return;
    while (d[c] > 0) { c = [c + 1, c - 1, c + N, c - N].find(function (n) { return d[n] === d[c] - 1 }); p.push(c) }
    bob.path = p;
  }
  function sees(ax, ay, bx, by) {
    var n = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
    for (var i = 1; i < n; i++) if (wall((ax + (bx - ax) * i / n) / T | 0, (ay + (by - ay) * i / n) / T | 0)) return false;
    return true;
  }
  function stepBob(dt) {
    var d = Math.hypot(john.x - bob.x, john.y - bob.y), eye = sees(bob.x, bob.y, john.x, john.y);
    if (eye && d < (john.still > .4 ? 2.4 : 3.6 + level * .15) * T) {
      if (bob.mode !== 'chase') { bob.alert = 1; tone(220, 55, .7, .2, 'sawtooth'); tone(233, 58, .7, .2, 'sawtooth') }
      bob.mode = 'chase'; bob.lost = 0;
    }
    if (bob.mode === 'chase') {
      bob.lost = eye ? 0 : bob.lost + dt;
      if (bob.lost > 2.4) { bob.mode = 'hear'; bob.wait = 0 }
      else if ((bob.think -= dt) < 0) { bob.think = .22; if (bob.lost < 1.2) goTo(john.x, john.y) }
    }
    var v = bob.mode === 'chase' ? Math.min(62, 43 + level * 2) : bob.mode === 'hear' ? Math.min(52, 34 + level * 1.7) : 21 + level;
    if (bob.path.length) {
      var c = bob.path[0], tx = (c % N + .5) * T, ty = ((c / N | 0) + .5) * T, q = Math.hypot(tx - bob.x, ty - bob.y), s = v * dt;
      if (q <= s) { bob.x = tx; bob.y = ty; bob.path.shift() } else { bob.x += (tx - bob.x) / q * s; bob.y += (ty - bob.y) / q * s; if (Math.abs(tx - bob.x) > 1) bob.face = tx > bob.x ? 1 : -1 }
      var was = bob.step | 0;
      bob.step += v * dt / 9;
      if ((bob.step | 0) !== was && d < 9 * T) hiss(.09, 180, .5 * (1 - d / (9 * T)));
    } else if ((bob.wait -= dt) < 0) {
      // ничего не нашёл: постоял и пошёл дальше, чаще в твою сторону
      if (bob.mode !== 'walk') { bob.mode = 'walk'; bob.wait = 1.1; return }
      bob.wait = .4 + Math.random();
      for (var i = 0; i < 20; i++) {
        var near = Math.random() < .3 + level * .03, x = near ? (john.x / T | 0) + R(13) - 6 : R(N), y = near ? (john.y / T | 0) + R(13) - 6 : R(N);
        if (!wall(x, y)) { goTo((x + .5) * T, (y + .5) * T); break }
      }
    }
    bob.alert = Math.max(0, bob.alert - dt * .9);
    // сердце стучит чаще, когда он рядом
    warn += ((d < 7 * T ? 1 - d / (7 * T) : 0) - warn) * Math.min(1, dt * 4);
    if (warn > .08 && (beat -= dt) < 0) { beat = 1.05 - warn * .72; tone(62, 38, .13, .35 * warn + .1, 'sine'); tone(56, 34, .13, .25 * warn + .06, 'sine', .15) }
    if (d < 9) die();
  }

  // ---- Джон
  function free(x, y) { return !wall((x - 4) / T | 0, (y - 3) / T | 0) && !wall((x + 4) / T | 0, (y - 3) / T | 0) && !wall((x - 4) / T | 0, (y + 3) / T | 0) && !wall((x + 4) / T | 0, (y + 3) / T | 0) }
  function stepJohn(dt) {
    var x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0), slow = keys.slow;
    if (stick && stick.on) { var l = Math.hypot(stick.dx, stick.dy); x = stick.dx / (l || 1); y = stick.dy / (l || 1); slow = l < 34; if (l < 9) x = y = 0 }
    var n = Math.hypot(x, y);
    if (!n) { john.still += dt; john.step = 0; return }
    john.still = 0; x /= n; y /= n; aimed = {x: x, y: y};
    var v = (slow ? 24 : 52) * dt;
    var ox = john.x, oy = john.y;
    if (free(john.x + x * v, john.y)) john.x += x * v; else if (!y || Math.abs(y) < .3) nudge(0, v);
    if (free(john.x, john.y + y * v)) john.y += y * v; else if (!x || Math.abs(x) < .3) nudge(1, v);
    if (Math.abs(x) > .2) john.face = x > 0 ? 1 : -1;
    john.back = y < -.5 ? 1 : 0;
    var moved = Math.hypot(john.x - ox, john.y - oy), was = john.step | 0;
    if (moved < .05) return;
    john.step += moved / 7;
    if ((john.step | 0) !== was) hiss(.05, slow ? 260 : 620, slow ? .05 : .2);
    if ((john.noise -= dt) < 0) { john.noise = slow ? .7 : .36; noise(john.x, john.y, slow ? 1.4 : 5.2, !slow) }
  }
  function nudge(axis, v) { // помогаем завернуть в проход, если чуть промахнулся
    var k = axis ? 'x' : 'y', c = (Math.floor(john[k] / T) + .5) * T, d = c - john[k];
    if (Math.abs(d) > .4) { var s = Math.sign(d) * Math.min(Math.abs(d), v * .7), q = {x: john.x, y: john.y}; q[k] += s; if (free(q.x, q.y)) john[k] = q[k] }
  }
  function toss(dx, dy) {
    if (state !== 'play') return;
    if (!john.stones) { say('камней нет, подбери'); return }
    var l = Math.hypot(dx, dy) || 1, far = Math.min(l, 6.5 * T), x = john.x, y = john.y;
    if (l < 12) far = 5 * T;
    for (var i = 0; i < far; i += 3) { var a = x + dx / l * 3, b = y + dy / l * 3; if (wall(a / T | 0, b / T | 0)) break; x = a; y = b }
    john.stones--; hud();
    fly.push({ax: john.x, ay: john.y - 6, bx: x, by: y, t: 0}); tone(300, 500, .09, .06, 'triangle');
  }

  function step(dt) {
    stepJohn(dt); stepBob(dt);
    if (state !== 'play') return;
    clovers = clovers.filter(function (c) {
      if (Math.hypot((c.x + .5) * T - john.x, (c.y + .5) * T - john.y) > 10) return true;
      got++; score += 10; tone(520, 780, .1, .16, 'triangle'); tone(780, 1170, .16, .14, 'triangle', .08);
      for (var i = 0; i < 9; i++) puffs.push({x: (c.x + .5) * T, y: (c.y + .5) * T, vx: Math.random() * 60 - 30, vy: -20 - Math.random() * 50, t: .6, c: Math.random() < .7 ? '#6cc72f' : '#dff7bd'});
      noise(john.x, john.y, 3.2, true);
      if (got === need) { exit.open = true; say('дверь открылась, беги к свету'); tone(90, 180, .8, .2, 'sawtooth'); noise((exit.x + .5) * T, (exit.y + .5) * T, 5, true) }
      hud();
      return false;
    });
    stones = stones.filter(function (s) {
      s.w -= dt;
      if (s.w > 0 || Math.hypot(s.x - john.x, s.y - john.y) > 9) return true;
      john.stones++; tone(240, 300, .06, .1, 'square'); hud();
      return false;
    });
    fly = fly.filter(function (f) {
      f.t += dt / .42;
      if (f.t < 1) return true;
      stones.push({x: f.bx, y: f.by, w: .7}); hiss(.12, 1800, .4); tone(190, 90, .1, .2, 'square'); noise(f.bx, f.by, 7.5, true);
      return false;
    });
    rings = rings.filter(function (r) { return (r.t += dt / .7) < 1 });
    puffs = puffs.filter(function (p) { p.vy += 130 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return (p.t -= dt) > 0 });
    if (exit.open && Math.hypot((exit.x + .5) * T - john.x, (exit.y + .5) * T - john.y) < 9) win();
    // что видно с фонариком
    var jx = john.x / T | 0, jy = john.y / T | 0;
    for (var y = Math.max(0, jy - 8); y <= Math.min(N - 1, jy + 8); y++) for (var x = Math.max(0, jx - 8); x <= Math.min(N - 1, jx + 8); x++) {
      var i = y * N + x, ok = lit(x, y);
      vis[i] += ((ok ? 1 : 0) - vis[i]) * Math.min(1, dt * 11);
      if (ok) seen[i] = 1;
    }
  }
  function lit(x, y) {
    var cx = (x + .5) * T, cy = (y + .5) * T;
    if (Math.hypot(cx - john.x, cy - john.y) > 7 * T) return false;
    if (!wall(x, y)) return sees(john.x, john.y, cx, cy);
    // стену видно, если виден пол рядом с ней
    for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) if ((a || b) && !wall(x + a, y + b) && sees(john.x, john.y, (x + a + .5) * T, (y + b + .5) * T)) return true;
    return false;
  }

  // камера за Джоном, с запасом по краям, чтобы счётчики ничего не закрывали
  function camera() {
    function one(p, view, m) { var a = -m, b = N * T - view + m; return a > b ? (N * T - view) / 2 : Math.max(a, Math.min(b, p - view / 2)) }
    return [one(john.x, W, 20), one(john.y, H, 34)];
  }

  // ---- рисуем
  function draw(now) {
    var k = shake > 0 ? 2 : 0, c0 = camera(), cx = Math.round(c0[0] + (Math.random() * 2 - 1) * k), cy = Math.round(c0[1] + (Math.random() * 2 - 1) * k);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#060908'; g.fillRect(0, 0, W, H); g.translate(-cx, -cy);
    g.drawImage(floorPic, 0, 0);
    g.drawImage(atlas, (exit.open ? 9 : 8) * T, 0, T, T, exit.x * T, (exit.y - 1) * T, T, T);
    if (exit.open) { g.fillStyle = 'rgba(255,248,205,.32)'; g.beginPath(); g.moveTo(exit.x * T + 4, exit.y * T); g.lineTo(exit.x * T + 12, exit.y * T); g.lineTo(exit.x * T + 17, exit.y * T + 15); g.lineTo(exit.x * T - 1, exit.y * T + 15); g.fill() }
    stones.forEach(function (s) { g.drawImage(atlas, 7 * T, T, T, T, Math.round(s.x) - 8, Math.round(s.y) - 9, T, T) });
    clovers.forEach(function (c) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(c.x * T + 5, c.y * T + 13, 6, 1); g.drawImage(atlas, 6 * T, T, T, T, c.x * T, Math.round(c.y * T - 1 + Math.sin(now * 3 + c.p) * 1.5), T, T) });
    var who = [[john.y, man], [bob.y, monster]].sort(function (a, b) { return a[0] - b[0] });
    who.forEach(function (w) { w[1]() });
    fly.forEach(function (f) { var x = f.ax + (f.bx - f.ax) * f.t, y = f.ay + (f.by - f.ay) * f.t - Math.sin(f.t * Math.PI) * 16; g.drawImage(atlas, 7 * T, T, T, T, Math.round(x) - 8, Math.round(y) - 9, T, T) });
    puffs.forEach(function (p) { g.fillStyle = p.c; g.fillRect(p.x | 0, p.y | 0, 2, 2) });

    // темнота: фонарик светит только туда, куда видно
    lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, W, H);
    var L = 100 + Math.sin(now * 9) * 1.2 + Math.sin(now * 23) * .8, q = lg.createRadialGradient(john.x - cx, john.y - 5 - cy, 6, john.x - cx, john.y - 5 - cy, L);
    q.addColorStop(0, '#000'); q.addColorStop(.5, 'rgba(0,0,0,.95)'); q.addColorStop(.82, 'rgba(0,0,0,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)');
    lg.fillStyle = q; lg.fillRect(0, 0, W, H);
    dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, W, H); dg.fillStyle = '#030505'; dg.fillRect(0, 0, W, H);
    dg.globalCompositeOperation = 'destination-out'; lg.globalCompositeOperation = 'destination-out';
    for (var y = Math.max(0, cy / T | 0); y <= Math.min(N - 1, (cy + H) / T | 0); y++) for (var x = Math.max(0, cx / T | 0); x <= Math.min(N - 1, (cx + W) / T | 0); x++) {
      var i = y * N + x;
      if (seen[i]) { dg.fillStyle = 'rgba(0,0,0,.27)'; dg.fillRect(x * T - cx, y * T - cy, T, T) }
      if (vis[i] < .99) { lg.fillStyle = 'rgba(0,0,0,' + (1 - vis[i]) + ')'; lg.fillRect(x * T - cx, y * T - cy, T, T) }
    }
    dg.drawImage(glow, 0, 0);
    if (exit.open) { var ex = (exit.x + .5) * T - cx, ey = exit.y * T - 2 - cy; q = dg.createRadialGradient(ex, ey, 2, ex, ey, 34); q.addColorStop(0, 'rgba(0,0,0,.95)'); q.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = q; dg.fillRect(ex - 34, ey - 34, 68, 68) }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(dark, 0, 0); g.translate(-cx, -cy);

    // круги шума видны и в темноте
    rings.forEach(function (r) {
      var a = (1 - r.t) * (r.loud ? .5 : .28), n = 18 + r.r / 3 | 0, R_ = r.r * (1 - Math.pow(1 - r.t, 2));
      g.fillStyle = 'rgba(205,240,170,' + a + ')';
      for (var i = 0; i < n; i++) g.fillRect(Math.round(r.x + Math.cos(i / n * 6.283) * R_), Math.round(r.y + Math.sin(i / n * 6.283) * R_ * .92), 1, 1);
    });
    // глаза в темноте
    var d = Math.hypot(john.x - bob.x, john.y - bob.y);
    if (d < 10 * T && d > 40 && sees(john.x, john.y, bob.x, bob.y) && now % 3.7 > .14) {
      g.fillStyle = bob.mode === 'chase' ? '#ff5a3c' : '#e9ecdd';
      g.fillRect(Math.round(bob.x) - 6, Math.round(bob.y) - 13, 2, 2); g.fillRect(Math.round(bob.x) + 4, Math.round(bob.y) - 13, 2, 2);
    }
    if (bob.alert > 0 && d < 11 * T) { g.fillStyle = bob.mode === 'chase' ? '#ff5a3c' : '#ffe45c'; var ax = Math.round(bob.x) - 1, ay = Math.round(bob.y) - 34 - Math.round(Math.sin(bob.alert * 3) * 3); g.fillRect(ax, ay, 3, 6); g.fillRect(ax, ay + 7, 3, 2) }
    g.setTransform(1, 0, 0, 1, 0, 0);
    // где дверь, если её не видно
    if (exit.open) {
      var px = (exit.x + .5) * T - cx, py = exit.y * T - cy;
      if (px < 6 || py < 6 || px > W - 6 || py > H - 6) { var an = Math.atan2(py - H / 2, px - W / 2), m = Math.min((W / 2 - 9) / Math.abs(Math.cos(an) || 1e-6), (H / 2 - 9) / Math.abs(Math.sin(an) || 1e-6)); g.fillStyle = now % .7 < .45 ? '#fff6c8' : '#a99f6a'; for (var j = 0; j < 4; j++) g.fillRect(Math.round(W / 2 + Math.cos(an) * (m - j * 2) - (j + 1) / 2), Math.round(H / 2 + Math.sin(an) * (m - j * 2) - (j + 1) / 2), j + 2, j + 2) }
    }
    if (warn > .1) { q = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .38, W / 2, H / 2, Math.max(W, H) * .62); q.addColorStop(0, 'rgba(120,0,0,0)'); q.addColorStop(1, 'rgba(120,0,0,' + warn * (.42 + Math.sin(now * 8) * .1) + ')'); g.fillStyle = q; g.fillRect(0, 0, W, H) }
    if (stick && stick.on && state === 'play') { // джойстик под пальцем
      var s = cv.clientWidth / W, bx = stick.x / s, by = stick.y / s, l = Math.hypot(stick.dx, stick.dy), z = Math.min(1, 58 / (l || 1));
      g.strokeStyle = 'rgba(230,240,215,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(bx, by, 58 / s, 0, 7); g.stroke(); g.beginPath(); g.arc(bx, by, 34 / s, 0, 7); g.stroke();
      g.fillStyle = l < 34 ? 'rgba(108,199,47,.7)' : 'rgba(255,200,90,.75)'; g.beginPath(); g.arc(bx + stick.dx * z / s, by + stick.dy * z / s, 15 / s, 0, 7); g.fill();
    }
  }
  function man() {
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(Math.round(john.x) - 5, Math.round(john.y) + 2, 10, 2);
    put((john.step ? 1 + (john.step & 1) : 0) + (john.back ? 3 : 0), 1, john.x, john.y - 5, john.face, 16);
  }
  function monster() {
    if (exit.dead) return;
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(Math.round(bob.x) - 8, Math.round(bob.y) + 4, 16, 3);
    put(bob.path.length ? 1 + (bob.step & 1) : 0, 1, bob.x + (bob.mode === 'chase' ? Math.random() * 1.6 - .8 : 0), bob.y - 10, bob.face, 32);
  }
  function put(n, row, x, y, face, z) { g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(face, 1); g.drawImage(atlas, n * z, z === 32 ? 32 : 16, z, z, -z / 2, -z / 2, z, z); g.restore() }

  // ---- ход игры
  function frame(ms) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(.04, (ms - last) / 1000 || .016); last = ms;
    if (document.hidden) return;
    if (state === 'play') step(dt);
    if (shake > 0) shake -= dt;
    if (msgT > 0 && (msgT -= dt) <= 0) byId('ig-msg').textContent = '';
    if (map) draw(ms / 1000);
  }
  function hud() {
    byId('ig-got').textContent = got + '/' + need; byId('ig-st').textContent = john.stones; byId('ig-lv').textContent = 'уровень ' + level; byId('ig-sc').textContent = score;
  }
  function say(s) { byId('ig-msg').textContent = s; msgT = 3 }

  function start() {
    sound(); level = 1; score = 0; runId = ''; t0 = Date.now();
    if (works) ask('/run', 'POST', {}).then(function (j) { runId = j.run }).catch(function () {});
    next();
  }
  function next() { build(); hud(); panel(); state = 'play'; warn = 0; last = performance.now(); say(level === 1 ? 'собери все клеверы' : 'уровень ' + level + ', он стал быстрее') }
  function win() {
    state = 'wait'; score += 50 + john.stones * 5; level++;
    tone(392, 392, .16, .15, 'triangle'); tone(523, 523, .16, .15, 'triangle', .13); tone(659, 659, .3, .16, 'triangle', .26);
    hud(); snow(420, next);
  }
  function die() {
    state = 'dead'; shake = .5; stick = null;
    tone(140, 40, 1.3, .5, 'sawtooth'); tone(149, 43, 1.3, .5, 'sawtooth'); hiss(.9, 2400, .5);
    var f = make('div', {className: 'ig-face'});
    root.append(f);
    setTimeout(function () { f.remove(); if (root) over() }, 1000);
  }
  function snow(ms, then) { var s = byId('ig-snow'); s.hidden = false; hiss(ms / 1000, 5200, .12); setTimeout(function () { s.hidden = true; if (root) then() }, ms) }

  // ---- таблички
  function panel() {
    var p = byId('ig-panel');
    p.replaceChildren(...arguments);
    p.hidden = !arguments.length;
  }
  function table(list, mine) {
    var ol = make('ol', {className: 'ig-top'});
    if (!list) return make('p', {className: 'ig-dim', textContent: 'рекорды загружаются'});
    if (!list.length) return make('p', {className: 'ig-dim', textContent: 'рекордов ещё нет, будь первым'});
    list.forEach(function (r) {
      var li = make('li', {className: r.name === mine ? 'me' : ''}, make('span', {textContent: r.name}), make('b', {textContent: r.score}));
      if (token) { var x = make('button', {type: 'button', textContent: '×', title: 'удалить рекорд'}); x.onclick = function () { ask('/scores/' + encodeURIComponent(r.name), 'DELETE').then(function () { li.remove() }).catch(function () {}) }; li.append(x) }
      ol.append(li);
    });
    return ol;
  }
  function top10(box, mine) {
    if (!works) { box.replaceChildren(table([])); return }
    ask('/scores').then(function (j) { box.replaceChildren(table(j.scores, mine)) }).catch(function () { box.replaceChildren(make('p', {className: 'ig-dim', textContent: 'рекорды не загрузились'})) });
  }
  function btn(text, fn) { var b = make('button', {type: 'button', className: 'ig-go', textContent: text}); b.onclick = fn; return b }

  function title() {
    state = 'title';
    var touch = matchMedia('(pointer: coarse)').matches, t = make('div', {}, table());
    panel(make('h3', {textContent: 'Боб всё слышит'}),
      make('p', {textContent: 'Собери клеверы и найди дверь. Бежишь, и он слышит. Крадёшься, и почти нет. Кинь камень, и он пойдёт проверять туда.'}),
      make('p', {className: 'ig-dim', textContent: touch ? 'Веди пальцем: чуть-чуть, и крадёшься, дальше, и бежишь. Тыкни, и кинешь камень.' : 'WASD или стрелки, Shift красться, клик или пробел кинуть камень.'}),
      btn('играть', start), t);
    top10(t);
  }
  function over() {
    state = 'over';
    var t = make('div', {}, table()), f = make('form', {className: 'ig-save'}), n = make('input', {maxLength: 20, placeholder: 'ник', ariaLabel: 'Ник'}), b = make('button', {type: 'submit', textContent: 'в таблицу'}), m = make('p', {className: 'ig-dim'}), pts = score, lv = level;
    try { n.value = localStorage.getItem('nick') || '' } catch (e) {}
    f.append(n, b);
    f.onsubmit = async function (e) {
      e.preventDefault();
      if (!n.value.trim()) return;
      b.disabled = true; m.textContent = '';
      try {
        if (!runId) throw Error('рекорд не записать, не было связи с сервером');
        var j = await ask('/scores', 'POST', {name: n.value.trim(), score: pts, level: lv, run: runId});
        try { localStorage.setItem('nick', n.value.trim()) } catch (x) {}
        f.remove(); t.replaceChildren(table(j.scores, n.value.trim()));
      } catch (x) { m.textContent = x.message; b.disabled = false }
    };
    panel(make('h3', {textContent: 'Боб услышал'}), make('p', {textContent: 'Очков ' + pts + ', уровень ' + lv}), pts > 0 && works ? f : '', m, btn('ещё раз', start), t);
    top10(t);
  }

  // ---- включить и выключить телик
  var KEY = {ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ShiftLeft: 'slow', ShiftRight: 'slow'};
  function onkey(e) {
    if (!root || e.target.tagName === 'INPUT') return;
    if (e.code === 'Escape' && e.type === 'keydown') { close(); return }
    if (KEY[e.code]) { keys[KEY[e.code]] = e.type === 'keydown'; e.preventDefault() }
    if (e.code === 'Space' && e.type === 'keydown' && state === 'play') { e.preventDefault(); if (!e.repeat) toss(aimed.x, aimed.y) }
  }
  function fit() {
    var w = cv.clientWidth, h = cv.clientHeight, s = Math.max(2, Math.round(Math.min(w, h) / 185));
    W = cv.width = dark.width = glow.width = Math.ceil(w / s); H = cv.height = dark.height = glow.height = Math.ceil(h / s);
    g.imageSmoothingEnabled = false;
  }

  window.igra = function (from) {
    if (root) return;
    sound();
    root = make('div', {id: 'igra'});
    var hudBox = make('div', {id: 'ig-hud'}, make('span', {className: 'ig-c'}, make('i', {className: 'c1'}), make('b', {id: 'ig-got'})), make('span', {className: 'ig-c'}, make('i', {className: 'c2'}), make('b', {id: 'ig-st'})), make('span', {id: 'ig-lv'}), make('b', {id: 'ig-sc'}));
    var off = make('button', {type: 'button', textContent: 'выключить'}), snd = make('button', {type: 'button', textContent: mute ? 'звук: нет' : 'звук: да'});
    cv = make('canvas', {id: 'ig-cv'});
    root.append(cv, make('div', {id: 'ig-crt'}), hudBox, make('p', {id: 'ig-msg'}), make('div', {id: 'ig-panel', hidden: true}), make('div', {id: 'ig-snow', hidden: true}), make('div', {id: 'ig-btn'}, snd, off));
    document.body.append(root);
    document.documentElement.classList.add('playing');
    g = cv.getContext('2d'); dark = make('canvas'); dg = dark.getContext('2d'); glow = make('canvas'); lg = glow.getContext('2d');
    off.onclick = close;
    snd.onclick = function () { mute = !mute; sound(); out.gain.value = mute ? 0 : .5; snd.textContent = mute ? 'звук: нет' : 'звук: да'; try { localStorage.setItem('igra-mute', mute ? '1' : '0') } catch (e) {} };
    fit(); addEventListener('resize', fit); addEventListener('keydown', onkey); addEventListener('keyup', onkey); addEventListener('blur', calmKeys);
    history.pushState({igra: 1}, '', location.href); addEventListener('popstate', back);

    // палец или мышка: потянул, и идёшь, просто ткнул, и летит камень
    cv.onpointerdown = function (e) {
      if (state !== 'play') return;
      if (e.pointerType === 'mouse') { shot(e); return }
      if (stick) { shot(e); return }
      stick = {id: e.pointerId, x: e.offsetX, y: e.offsetY, dx: 0, dy: 0, t: e.timeStamp, on: false};
      try { cv.setPointerCapture(e.pointerId) } catch (x) {}
    };
    cv.onpointermove = function (e) {
      if (!stick || stick.id !== e.pointerId) return;
      stick.dx = e.offsetX - stick.x; stick.dy = e.offsetY - stick.y;
      var l = Math.hypot(stick.dx, stick.dy);
      if (l > 9) stick.on = true;
      if (l > 70) { stick.x += stick.dx * (1 - 70 / l); stick.y += stick.dy * (1 - 70 / l); stick.dx *= 70 / l; stick.dy *= 70 / l } // база едет за пальцем
    };
    cv.onpointerup = cv.onpointercancel = function (e) {
      if (!stick || stick.id !== e.pointerId) return;
      if (!stick.on && e.type === 'pointerup' && e.timeStamp - stick.t < 350) shot(e);
      stick = null;
    };
    function shot(e) {
      var s = cv.clientWidth / W, c = camera();
      toss(e.offsetX / s + c[0] - john.x, e.offsetY / s + c[1] - john.y);
    }

    raf = requestAnimationFrame(frame);
    byId('ig-snow').hidden = false;
    // экран телика вырастает на весь монитор
    if (from && !calm) root.animate([{clipPath: 'inset(' + from.top + 'px ' + (innerWidth - from.right) + 'px ' + (innerHeight - from.bottom) + 'px ' + from.left + 'px round 12px)'}, {clipPath: 'inset(0px 0px 0px 0px round 0px)'}], {duration: 520, easing: 'cubic-bezier(.6,0,.2,1)'});
    snow(from && !calm ? 850 : 300, title);
  };
  function calmKeys() { keys = {}; stick = null }
  function back() { if (root) shut() }
  function close() { if (root) { shut(); if (history.state && history.state.igra) history.back() } }
  function shut() {
    cancelAnimationFrame(raf); root.remove(); root = null; map = null; state = ''; calmKeys();
    document.documentElement.classList.remove('playing');
    removeEventListener('resize', fit); removeEventListener('keydown', onkey); removeEventListener('keyup', onkey); removeEventListener('blur', calmKeys); removeEventListener('popstate', back);
    if (ac) ac.suspend();
  }
  window.igraTest = function () { return {john: john, bob: bob, clovers: clovers, exit: exit, N: N, map: map, state: state, score: score, level: level, T: T, spread: spread, step: step, toss: toss, runId: runId, go: function (x, y) { stick = x || y ? {on: true, dx: x, dy: y, x: 0, y: 0} : null }} };
})();
