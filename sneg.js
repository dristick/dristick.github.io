// снег на кнопках, картинках и вещах: лежит, смахивается пальцем или мышкой, потом его опять наметает
(function () {
  var root = document.documentElement, page = byId('page'), stage = byId('stage'), still = calm;
  var STEP = 3, UP = 22, DOWN = 5; // шаг столбиков, место над краем и под краем
  var FULL = 24; // за сколько секунд наметает целиком
  var born = performance.now(), piles = [], flakes = [], crumbs = [], layer = make('div', {id: 'sneg'}), air = make('canvas', {id: 'vozduh'}), A = air.getContext('2d'), AW = 0, AH = 0, ptr = null;
  page.append(layer); document.body.append(air);

  // что засыпает: [что, где лежит [слева, справа, сверху] в долях, толщина, холст внутри самой вещи]
  var WHAT = [
    ['#menu a', [[0, 1, 0]], 7, true],
    ['#lamp', [[.02, .98, .012]], 9, true],
    ['#door', [[.02, .98, .004]], 7, true],
    ['.t[aria-label=YouTube]', [[.03, .97, .287]], 8, true],
    ['.t[aria-label="Игры"]', [[.075, .925, .022], [0, .075, .142], [.925, 1, .142]], 7, true],
    ['.t[aria-label="Радио"]', [[.19, .80, .238], [.06, .86, .39]], 6, true],
    ['#cols .cart', [[.075, .925, .003], [0, .075, .128], [.925, 1, .128]], 9],
    ['#cols .opt, #cols .get, #cols form button, #cols .shots button, #foot form button', [[0, 1, 0]], 8],
    ['#cols input:not(.hp):not([type=file]), #cols textarea', [[0, 1, 0]], 7],
    ['#side > img, #cols .post img, #side p img, #cols .media.vid', [[0, 1, 0]], 9],
    ['#cols .post, #cols .game, #foot', [[0, 1, 0]], 4]
  ];

  function snowing() { var w = root.dataset.w; return w === 'yard' || w !== 'pool' && root.classList.contains('ny') }
  function light() { return getComputedStyle(root).getPropertyValue('--cs').trim() !== 'dark' }

  function Pile(el, seg, cap, inside) {
    this.el = el; this.seg = seg; this.cap = cap; this.inside = inside; this.w = 0; this.h = []; this.hot = true;
    this.c = make('canvas'); this.g = this.c.getContext('2d'); this.seed = Math.random() * 99;
    (inside ? el : layer).append(this.c);
    this.fill = performance.now() - born < 6000 ? .62 : .12; // то, что появилось позже, засыпает с нуля
  }
  Pile.prototype.fit = function () {
    var e = this.el, W = e.offsetWidth, H = e.offsetHeight;
    if (!W || !e.isConnected || e.closest('[hidden]')) { this.off = true; this.c.style.display = 'none'; return }
    if (this.off) { this.off = false; this.c.style.display = '' }
    var w = Math.max(6, Math.round(W * (this.seg[1] - this.seg[0]))), x = W * this.seg[0], y = H * this.seg[2];
    if (this.inside) { x -= e.clientLeft; y -= e.clientTop } // отсчёт от рамки
    else { var r = e.getBoundingClientRect(), p = page.getBoundingClientRect(); x += r.left - p.left - page.clientLeft; y += r.top - p.top - page.clientTop }
    x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2;
    if (x !== this.x || y !== this.y) { this.x = x; this.y = y; this.c.style.transform = 'translate(' + (x - 3) + 'px,' + (y - UP) + 'px)' }
    if (Math.abs(w - this.w) > 1) this.size(w);
  };
  Pile.prototype.size = function (w) {
    var n = Math.max(2, Math.round(w / STEP) + 1), old = this.h, s = this.seed, q = Math.min(2, devicePixelRatio || 1), i, d, k;
    this.w = w; this.q = q; this.c.width = (w + 6) * q; this.c.height = (UP + DOWN) * q; this.c.style.width = w + 6 + 'px'; this.c.style.height = UP + DOWN + 'px';
    this.max = []; this.hang = []; this.h = [];
    var cap = Math.min(this.cap, 3 + w * .12);
    for (i = 0; i < n; i++) {
      d = Math.min(i, n - 1 - i) * STEP; k = Math.sqrt(Math.min(1, (d + 1.5) / 11));
      this.max.push(cap * k * (.70 + .17 * Math.sin(i * .19 + s) + .13 * Math.sin(i * .47 + s * 3)));
      this.hang.push(Math.max(0, .9 + 1.1 * Math.sin(i * .38 + s * 2) + .9 * Math.sin(i * .83 + s)) * k * Math.min(1, cap / 7));
      this.h.push(old.length ? old[Math.round(i / (n - 1) * (old.length - 1))] : this.max[i] * this.fill * (.8 + Math.random() * .4));
    }
    this.hot = true;
  };
  Pile.prototype.tick = function (dt, on) {
    var h = this.h, m = this.max, n = h.length, i, a, moved = false;
    if (!n) return;
    if (this.held) return;
    for (i = 0; i < n; i++) {
      if (on) { if (h[i] < m[i]) { h[i] = Math.min(m[i], h[i] + m[i] * dt / FULL * Math.random() * 2); moved = true } }
      else if (h[i] > 0) { h[i] = Math.max(0, h[i] - (1 + h[i]) * dt * 1.6); moved = true } // в бассейне тает
    }
    // крутые края осыпаются
    for (i = 1; i < n; i++) { a = h[i] - h[i - 1]; if (Math.abs(a) > 2.2) { a = (Math.abs(a) - 2.2) * .22 * Math.sign(a); h[i] -= a; h[i - 1] += a; moved = true } }
    if (moved) this.hot = true;
  };
  Pile.prototype.draw = function (day) {
    if (!this.hot && this.day === day || this.off) return;
    this.hot = false; this.day = day;
    var g = this.g, h = this.h, n = h.length, i = 0, j, k, X = function (i) { return 3 + Math.min(i * STEP, this.w) }.bind(this), W = this.w;
    g.setTransform(this.q, 0, 0, this.q, 0, 0); g.clearRect(0, 0, W + 6, UP + DOWN);
    var f = g.createLinearGradient(0, UP - 9, 0, UP + 3);
    f.addColorStop(0, '#ffffff'); f.addColorStop(.55, day ? '#f3f8ff' : '#eaf0fb'); f.addColorStop(1, day ? '#bcd0e8' : '#a9b8d6');
    while (i < n) {
      if (h[i] < .35) { i++; continue }
      j = i; while (j + 1 < n && h[j + 1] >= .35) j++;
      if (j > i) {
        g.beginPath(); g.moveTo(X(i) - 1, UP + .5);
        for (k = i; k < j; k++) g.quadraticCurveTo(X(k), UP - h[k], (X(k) + X(k + 1)) / 2, UP - (h[k] + h[k + 1]) / 2);
        g.quadraticCurveTo(X(j), UP - h[j], X(j) + 1, UP + .5);
        for (k = j; k >= i; k--) g.lineTo(X(k), UP + this.hang[k] * Math.min(1, h[k] / 3));
        g.closePath(); g.fillStyle = f; g.fill();
        if (day) { // на белой странице без контура снега не видно
          g.beginPath(); g.moveTo(X(i) - 1, UP + .5);
          for (k = i; k < j; k++) g.quadraticCurveTo(X(k), UP - h[k], (X(k) + X(k + 1)) / 2, UP - (h[k] + h[k + 1]) / 2);
          g.quadraticCurveTo(X(j), UP - h[j], X(j) + 1, UP + .5); g.strokeStyle = '#8fabcc'; g.lineWidth = .9; g.stroke();
        }
      }
      i = j + 1;
    }
  };
  Pile.prototype.box = function () { var r = this.c.getBoundingClientRect(); return {l: r.left + 3, t: r.top + UP, r: r.left + 3 + this.w} };
  // провели рядом: сгребаем, часть едет вперёд, остальное сыпется вниз
  Pile.prototype.sweep = function (x, y, dx, big) {
    if (this.off || !this.h.length) return 0;
    var b = this.box(), R = big ? 17 : 12;
    if (x < b.l - R || x > b.r + R || y < b.t - R - 8 || y > b.t + (big ? 15 : 9)) return 0;
    var h = this.h, n = h.length, c = (x - b.l) / STEP, r = R / STEP, i, d, a, sum = 0, dir = dx > .5 ? 1 : dx < -.5 ? -1 : 0, to;
    for (i = Math.max(0, Math.ceil(c - r)); i <= Math.min(n - 1, Math.floor(c + r)); i++) {
      d = (i - c) / r; a = h[i] * (1 - d * d) * .5;
      if (a < .02) continue;
      h[i] -= a; sum += a;
      to = i + dir * Math.round(r * (1 + Math.random() * .5));
      if (dir && to >= 0 && to < n) h[to] = Math.min(15, h[to] + a * .38);
      if (Math.random() < a * .5) crumb(b.l + i * STEP, b.t - h[i] - a * .5, dx * 9 + Math.random() * 40 - 20, -30 - Math.random() * 50);
    }
    if (sum) this.hot = true;
    return sum;
  };
  // стукнули по вещи: снег съезжает
  Pile.prototype.dump = function (part) {
    if (this.off || !this.h.length) return;
    var b = this.box(), h = this.h, i, a, room = 60;
    for (i = 0; i < h.length; i++) {
      a = h[i] * part * (.6 + Math.random() * .4); h[i] = Math.max(0, h[i] - a);
      if (a > .5 && room > 0 && Math.random() < 34 / h.length + .12) { room--; crumb(b.l + i * STEP, b.t - Math.random() * 5, Math.random() * 90 - 45, -20 - Math.random() * 80) }
    }
    this.hot = true;
  };

  function crumb(x, y, vx, vy) { if (!still && crumbs.length < 170) crumbs.push({x: x, y: y, vx: vx, vy: vy, r: .8 + Math.random() * 1.7, l: 1}) }

  // ---- ищем, на что падать
  function scan() {
    var seen = new Set();
    WHAT.forEach(function (w) {
      document.querySelectorAll(w[0]).forEach(function (el) {
        if (seen.has(el) || el.closest('.media, .shots') && el.tagName === 'IMG' && el.closest('.vid, .shots')) return;
        seen.add(el);
        if (el.sneg) return;
        el.sneg = w[1].map(function (s) { var p = new Pile(el, s, w[2], w[3]); piles.push(p); return p });
      });
    });
    piles = piles.filter(function (p) { if (p.el.isConnected) return true; p.c.remove(); return false });
    piles.forEach(function (p) { p.fit() });
  }
  var due = 0;
  function soon() { if (!due) due = setTimeout(function () { due = 0; scan() }, 60) }
  new MutationObserver(soon).observe(byId('cols'), {childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class']});
  new MutationObserver(soon).observe(document.body, {attributes: true, attributeFilter: ['data-tab', 'class']});
  new ResizeObserver(function () { soon(); size() }).observe(page);
  addEventListener('resize', size); addEventListener('load', soon);
  document.addEventListener('load', soon, true);

  // ---- палец и мышка
  var noisy = 0;
  function move(x, y, big) {
    var p = ptr, sum = 0;
    ptr = {x: x, y: y};
    if (!p) p = ptr;
    var L = Math.hypot(x - p.x, y - p.y), n = Math.min(14, Math.max(1, Math.ceil(L / 7))), i;
    if (L > 260) n = 1;
    for (i = 1; i <= n; i++) piles.forEach(function (q) { sum += q.sweep(p.x + (x - p.x) * i / n, p.y + (y - p.y) * i / n, (x - p.x) / n, big) });
    if (sum > 6 && window.sfx && performance.now() > noisy) { noisy = performance.now() + 180; sfx('snow') }
  }
  addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') move(e.clientX, e.clientY) }, {passive: true});
  addEventListener('touchstart', function (e) { ptr = null; var t = e.touches[0]; ptr = {x: t.clientX, y: t.clientY} }, {passive: true});
  addEventListener('touchmove', function (e) { var t = e.touches[0]; move(t.clientX, t.clientY, true) }, {passive: true});
  addEventListener('touchend', function () { ptr = null }, {passive: true});
  addEventListener('click', function (e) { // нажал на кнопку, с неё съехало
    for (var t = e.target; t && t !== document; t = t.parentNode) if (t.sneg && !t.matches('.post, .game, #foot, input, textarea')) { t.sneg.forEach(function (p) { p.dump(.8) }); break }
  }, true);

  // ---- хлопья в воздухе, те что пониже шапки
  function size() { AW = innerWidth; AH = innerHeight; if (air.width !== AW || air.height !== AH) { air.width = AW; air.height = AH } }
  function flake(top) {
    var s = stage.getBoundingClientRect(), y0 = Math.max(0, s.bottom);
    return {x: Math.random() * (AW + 60), y: top ? y0 - 4 : y0 + Math.random() * Math.max(0, AH - y0), z: Math.random(), p: Math.random() * 6.3};
  }
  var last = 0, slow = 0, on = false, day = true, wet = false;
  function frame(ms) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = ms; return }
    var dt = Math.min(.05, (ms - last) / 1000 || .016), t = ms / 1000, i, f; last = ms;
    if (ms - slow > 200) {
      var d = Math.min(.5, (ms - slow) / 1000); slow = ms; on = snowing(); day = light();
      piles.forEach(function (p) {
        p.fit();
        if (p.inside && p.el.classList.contains('g')) { // вещь потащили, снег слетает
          var r = p.el.getBoundingClientRect(), s = stage.getBoundingClientRect(), x = r.left - s.left, y = r.top - s.top;
          p.held = p.px !== undefined && Math.hypot(x - p.px, y - p.py) > 9; if (p.held) p.dump(.55); p.px = x; p.py = y;
        }
        p.tick(d, on);
      });
    }
    piles.forEach(function (p) { p.draw(day && !p.el.closest('#stage')) });

    var want = on && !still ? AW < 641 ? 20 : 38 : 0;
    if (flakes.length < want && Math.random() < .3) flakes.push(flake(true));
    if (!flakes.length && !crumbs.length) { if (wet) { A.clearRect(0, 0, AW, AH); wet = false } return }
    A.clearRect(0, 0, AW, AH); wet = true;
    A.fillStyle = day ? '#9fbcdc' : '#ffffff';
    var top = stage.getBoundingClientRect().bottom, boxes = null;
    for (i = flakes.length; i--;) {
      f = flakes[i]; var y1 = f.y; f.y += dt * (26 + f.z * 34); f.x += dt * (Math.sin(t * .8 + f.p) * 13 - 7);
      if (f.y > AH + 5 || f.y < top - 60) { if (flakes.length > want) flakes.splice(i, 1); else flakes[i] = flake(true); continue }
      // долетело до кнопки и осталось на ней
      if (!boxes) boxes = piles.filter(function (p) { return !p.off && !p.el.closest('#stage') }).map(function (p) { var b = p.box(); b.p = p; return b }).filter(function (b) { return b.t > 0 && b.t < AH });
      for (var k = 0; k < boxes.length; k++) { var b = boxes[k]; if (f.x > b.l && f.x < b.r && y1 < b.t - 2 && f.y >= b.t - 2) {
        var c = Math.round((f.x - b.l) / STEP), P = b.p; for (var q = -2; q <= 2; q++) if (P.h[c + q] !== undefined) P.h[c + q] = Math.min(P.max[c + q] * 1.25, P.h[c + q] + 1.1 / (1 + Math.abs(q)));
        P.hot = true; flakes[i] = flake(true); break } }
      A.globalAlpha = day ? .55 : .3 + f.z * .4; A.beginPath(); A.arc(f.x, f.y, .9 + f.z * 1.2, 0, 7); A.fill();
    }
    for (i = crumbs.length; i--;) {
      f = crumbs[i]; f.vy += 520 * dt; f.vx *= 1 - dt * 1.2; f.x += f.vx * dt; f.y += f.vy * dt; f.l -= dt * 1.15;
      if (f.l <= 0 || f.y > AH + 5) { crumbs.splice(i, 1); continue }
      A.globalAlpha = Math.min(1, f.l * 2); A.fillStyle = day && f.y > top ? '#a9c3e0' : '#fff'; A.beginPath(); A.arc(f.x, f.y, f.r, 0, 7); A.fill();
    }
    A.globalAlpha = 1;
  }
  size(); scan(); setTimeout(scan, 800); requestAnimationFrame(frame);
  window.snegTest = function () { return piles };
})();
