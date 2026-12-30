// золотые клеверы, спрятаны по всему сайту. кто нашёл все, попадает в список. подсказки видит только хозяин
(function () {
  var ALL = 15, got = keep('zoloto'), stage = byId('stage'), things = byId('things'), box = byId('gold'), spots = {}, heroes = [], hints = null;
  function count() { var n = 0; for (var i = 1; i <= ALL; i++) if (got[i]) n++; return n }
  function world() { return document.documentElement.dataset.w }
  var sheet = new Image(); sheet.src = 'zoloto3d.webp'; // 72 кадра, полный оборот
  var FW = 60, FH = 73;

  // ---- клевер, который можно взять
  function spawn(n, host, x, y, size, cls) {
    if (got[n] || spots[n]) return spots[n];
    var b = make('button', {type: 'button', className: 'gold ' + (cls || ''), ariaLabel: 'Золотой клевер', tabIndex: -1}, make('i'));
    b.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + size + 'px';
    b.onclick = function (e) { e.stopPropagation(); e.preventDefault(); take(n, b) };
    b.onpointerdown = function (e) { e.stopPropagation() };
    host.append(b); spots[n] = b;
    return b;
  }
  function drop(n) { if (spots[n]) { spots[n].remove(); delete spots[n] } }
  // выпрыгивает откуда-то и падает на своё место
  function hop(b, up, side) {
    if (calm) return b;
    b.animate([{transform: 'translate(' + (side || 0) + 'px,0) scale(.1)'}, {transform: 'translate(' + (side || 0) * .5 + 'px,' + -up + 'px) scale(1.15)', offset: .38, easing: 'ease-in'}, {transform: 'translateY(0) scale(1.15,.8)', offset: .74, easing: 'ease-out'}, {transform: 'translateY(' + -up * .22 + 'px)', offset: .87, easing: 'ease-in'}, {transform: 'none'}], {duration: 720, easing: 'ease-out'});
    return b;
  }

  function take(n, b) {
    if (got[n]) return;
    got[n] = Date.now(); keep('zoloto', got);
    var r = b.getBoundingClientRect(), k = count();
    drop(n); tell(n);
    if (H_.hidden) { hud(); H_.style.visibility = 'hidden' } // первый клевер должен знать, куда лететь
    show(r, k, function () { draw(); hud(true); if (k === ALL) toList() });
    place();
  }
  function toList() { if (wide.matches) box.scrollIntoView({block: 'center', behavior: calm ? 'auto' : 'smooth'}); else { history.pushState(null, '', '#me'); openTab('me'); box.scrollIntoView({block: 'center'}) } var i = box.querySelector('input'); if (i) i.focus({preventScroll: true}) }

  // ---- звук находки, 8 бит
  var ac;
  function jingle(last) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      var t0 = ac.currentTime + .02, N = last ? [[659, 0], [659, .12], [659, .24], [880, .36], [784, .60], [880, .72], [988, .84], [1319, 1.02]] : [[988, 0], [1319, .08], [523, .50], [659, .57], [784, .64], [1047, .71], [1319, .78], [1568, .85]];
      N.forEach(function (q, i) {
        var o = ac.createOscillator(), g = ac.createGain(), t = t0 + q[1], L = i === N.length - 1 ? .5 : i === 1 && !last ? .28 : .13;
        o.type = 'square'; o.frequency.value = q[0]; g.gain.setValueAtTime(.035, t); g.gain.exponentialRampToValueAtTime(.0005, t + L); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + L + .02);
      });
    } catch (e) {}
  }

  // ---- цифры, нарисованы по пикселям
  var DIG = {0: '.##.#..##..##..##..#.##.', 1: '..#..##...#...#...#..###', 2: '###....#..#..#..#...####', 3: '###....#.##....#...####.', 4: '#..##..#####...#...#...#', 5: '#####...###....#...####.', 6: '.##.#...###.#..##..#.##.', 7: '####...#..#..#...#...#..', 8: '.##.#..#.##.#..##..#.##.', 9: '.##.#..##..#.###...#.##.', '/': '...#...#..#..#..#...#...'};
  function digits(s, z) { // z пикселей на точку
    var w = s.length * 5 + 1, c = make('canvas', {width: w * z + 2, height: 8 * z + 2}), g = c.getContext('2d');
    function pass(dx, dy, col) { [].forEach.call(s, function (ch, i) { for (var k = 0; k < 24; k++) if (DIG[ch][k] === '#') { g.fillStyle = typeof col === 'function' ? col(k >> 2) : col; g.fillRect((1 + i * 5 + k % 4) * z + dx, (1 + (k >> 2)) * z + dy, z, z) } }) }
    [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1], [1, 2], [0, 2]].forEach(function (d) { pass(d[0] + 1, d[1] + 1, '#1e0f03') });
    pass(1, 1, function (row) { return row < 2 ? '#ffe88a' : row < 4 ? '#ffc62c' : '#dc8c12' });
    return c;
  }

  // ---- сама находка. рисуется крупными пикселями на весь экран
  var playing = null;
  function show(r, k, done) {
    if (playing) playing(); // прошлую досматривать не заставляем
    if (calm || !sheet.naturalWidth) { jingle(k === ALL); done(); return }
    var last = k === ALL, S = 3, W = Math.ceil(innerWidth / S), H = Math.ceil(innerHeight / S), c = make('canvas', {id: 'nahodka', width: W, height: H}), g = c.getContext('2d'), t0 = performance.now(), P = [], num = digits(k + '/' + ALL, last ? 3 : 2), over = false, boom = false, END = last ? 3.1 : 1.75, FLY = END - .45;
    var x0 = (r.left + r.width / 2) / S, y0 = (r.top + r.height / 2) / S, s0 = Math.max(.12, r.width / S / FW), X = W / 2, Y = Math.min(H * .44, H / 2), big = Math.min(1.35, W / 95), hx, hy;
    g.imageSmoothingEnabled = false; document.body.append(c); jingle(last);
    function finish() { if (over) return; over = true; playing = null; c.remove(); done() }
    playing = finish; c.onpointerdown = function () { if (performance.now() - t0 > 500) finish() };
    function bit(x, y, v, up, life, gr) { var a = Math.random() * 6.283, q = v * (.35 + Math.random() * .65); P.push({x: x, y: y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - up, l: life * (.6 + Math.random() * .4), m: life, c: ['#fff6c8', '#ffd84a', '#ffb81e', '#c9760c'][Math.random() * 4 | 0], z: 1 + (Math.random() * 2.4 | 0), g: gr}) }
    for (var i = 0; i < 16; i++) bit(x0, y0, 46, 12, .5, 130);
    var prev = t0, spin = 0;
    (function frame(ms) {
      if (over) return;
      var t = (ms - t0) / 1000, dt = Math.min(.04, Math.max(0, (ms - prev) / 1000)), x, y, s, a; prev = ms;
      if (t > END) { finish(); return }
      requestAnimationFrame(frame);
      g.clearRect(0, 0, W, H);
      var inn = Math.min(1, t / .42), out = Math.max(0, (t - FLY) / .45), dim = Math.min(1, t / .25) * (1 - out);
      g.fillStyle = 'rgba(10,6,14,' + (dim * .62).toFixed(3) + ')'; g.fillRect(0, 0, W, H);
      if (!hx || out > 0) { var hb = byId('hud').getBoundingClientRect(); hx = (hb.left + 14) / S; hy = (hb.top + 14) / S; if (hb.bottom < 0) hy = -20 }
      if (out <= 0) { // прыжок дугой к середине с перелётом
        var e = inn >= 1 ? 1 + Math.exp(-(t - .42) * 9) * Math.sin((t - .42) * 22) * .10 : 1 - Math.pow(1 - inn, 3);
        x = x0 + (X - x0) * Math.min(1, e); y = y0 + (Y - y0) * Math.min(1, e) - Math.sin(inn * Math.PI) * H * .09; s = s0 + (big - s0) * e;
        if (inn >= 1) y += Math.sin(t * 3) * 1.2;
      } else { var q = out * out * (3 - 2 * out); x = X + (hx - X) * q; y = Y + (hy - Y) * q - Math.sin(out * Math.PI) * H * .10; s = big + (.32 - big) * q; if (Math.random() < .9) bit(x, y, 8, 0, .4, 20) }
      // быстро крутится, потом встаёт лицом
      var stop = last ? 1.5 : 1.0, u = Math.min(1, t / stop); spin = 72 * (last ? 5 : 4) * (1 - Math.pow(1 - u, 2.6)); if (out > 0) spin += out * 72 * 1.5;
      if (inn >= 1 && !boom) { boom = true; for (i = 0; i < (last ? 120 : 54); i++) bit(X, Y, last ? 150 : 105, 34, 1, 150) }
      if (last && t > .5 && t < 2.4 && Math.random() < .5) bit(Math.random() * W, -4, 14, -20, 2.4, 60);
      // лучи
      if (inn >= 1 && out < 1) {
        var R = Math.max(W, H) * .75, n = 9, L = Math.min(1, (t - .42) / .3) * (1 - out);
        g.save(); g.translate(X, Y); g.rotate(t * .55); g.fillStyle = 'rgba(255,214,84,' + (.20 * L).toFixed(3) + ')';
        for (i = 0; i < n; i++) { a = i / n * 6.283; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - .15) * R * L, Math.sin(a - .15) * R * L); g.lineTo(Math.cos(a + .15) * R * L, Math.sin(a + .15) * R * L); g.fill() }
        g.restore();
        var ring = (t - .42) / .35; if (ring < 1) { g.strokeStyle = 'rgba(255,244,190,' + (1 - ring).toFixed(3) + ')'; g.lineWidth = 5 * (1 - ring) + 1; g.beginPath(); g.arc(X, Y, 14 + ring * 70, 0, 7); g.stroke() }
      }
      for (i = P.length; i--;) { var p = P[i]; p.l -= dt; if (p.l <= 0) { P.splice(i, 1); continue } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.l < .22 && Math.random() < .4) continue; g.fillStyle = p.c; g.fillRect(p.x | 0, p.y | 0, p.z, p.z) }
      // клевер
      var f = Math.round(spin) % 72, w = Math.round(FW * s), h = Math.round(FH * s), px = Math.round(x - w / 2), py = Math.round(y - h / 2);
      g.drawImage(sheet, f % 9 * FW, (f / 9 | 0) * FH, FW, FH, px, py, w, h);
      if (t < .10) { g.globalCompositeOperation = 'lighter'; g.drawImage(sheet, f % 9 * FW, (f / 9 | 0) * FH, FW, FH, px, py, w, h); g.drawImage(sheet, f % 9 * FW, (f / 9 | 0) * FH, FW, FH, px, py, w, h); g.globalCompositeOperation = 'source-over' }
      // блик пробегает, когда остановился
      var gl = (t - stop + .12) / .38;
      if (gl > 0 && gl < 1 && out <= 0) { var G = show.tmp = show.tmp || make('canvas', {width: 90, height: 110}), k2 = G.getContext('2d'); k2.globalCompositeOperation = 'source-over'; k2.clearRect(0, 0, 90, 110); k2.drawImage(sheet, 0, 0, FW, FH, 0, 0, w, h); k2.globalCompositeOperation = 'source-in'; k2.fillStyle = '#fffbe6'; k2.beginPath(); var gx = -20 + gl * (w + 50); k2.moveTo(gx, 0); k2.lineTo(gx + 9, 0); k2.lineTo(gx - 21, h); k2.lineTo(gx - 30, h); k2.fill(); g.globalAlpha = .85; g.drawImage(G, px, py); g.globalAlpha = 1 }
      // сколько нашёл
      var d = (t - .62) / .22;
      if (d > 0 && out < .25) { var z = d < 1 ? d * 1.35 : Math.max(1, 1.35 - (d - 1) * .6), nw = Math.round(num.width * z), nh = Math.round(num.height * z); g.globalAlpha = 1 - out * 4; g.drawImage(num, Math.round(X - nw / 2), Math.round(Y + FH * big / 2 + 8 + num.height / 2 - nh / 2), nw, nh); g.globalAlpha = 1 }
    })(t0);
  }

  // ---- счётчик в углу шапки, появляется с первой находки
  var H_ = byId('hud');
  function hud(jump) {
    var k = count(); H_.hidden = !k; H_.style.visibility = ''; if (!k) return;
    H_.replaceChildren(make('i'), digits(k + '/' + ALL, 2)); H_.setAttribute('aria-label', 'Золотых клеверов ' + k + ' из ' + ALL);
    if (jump && !calm) H_.animate([{transform: 'none'}, {transform: 'scale(1.5,1.3)', offset: .25}, {transform: 'scale(.88,1.1)', offset: .55}, {transform: 'none'}], {duration: 380, easing: 'ease-out'});
  }
  H_.onclick = function () { if (window.sfx) sfx('click'); if (wide.matches) box.scrollIntoView({block: 'center', behavior: calm ? 'auto' : 'smooth'}); else { if (location.hash !== '#me') history.pushState(null, '', '#me'); goTab('me') } };

  // сервер помнит находки. не достучались, отправим в другой раз
  var sent = keep('zoloto-sent');
  function tell(n) { if (!works || sent[n]) return Promise.resolve(); return ask('/gold', 'POST', {me: me(), n: n}).then(function () { sent[n] = 1; keep('zoloto-sent', sent) }).catch(function () {}) }

  // ---- тайники
  function near(n, el, dy, up, side) { // рядом с чем-то в шапке
    var a = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    return hop(spawn(n, things, Math.max(4, Math.min(s.width - 44, a.left - s.left + a.width / 2 - 18)), Math.min(s.height - 48, a.top - s.top + a.height * dy), 36), up, side);
  }
  var loops = 0, wasSnow = false;
  function place() {
    var s = window.scena, w = world(), t;
    if (!s) return;
    if (w === 'day' && !got[1]) { t = s.tv(); drop(1); var z = t.w * .32; things.prepend(spawn(1, things, t.cx - z / 2, t.cy + t.h * .10, z, 'behind')) } else drop(1);
    if (w === 'night' && !got[2]) { drop(2); spawn(2, things, s.vw() * .70, s.vh() * .345, 24, 'star') } else drop(2);
    if (w !== 'pool') drop(3);
    if (w !== 'yard') { drop(4); drop(8); wasSnow = false }
    if (w !== 'night') { drop(9) }
    if (w === 'day' && loops >= 8 && !got[12] && !spots[12]) { var d = s.door(); hop(spawn(12, things, (d[0] + d[2]) / 2 - 14, d[3] - 26, 34), 60) }
    if (w !== 'day') { drop(12); drop(11) }
  }
  var quacks = 0;
  addEventListener('krya', function (e) { if (got[3] || spots[3] || ++quacks < 5) return; quacks = 0; var d = e.detail; hop(spawn(3, things, d.x - 17, Math.min(stage.clientHeight - 48, d.y + 4), 34, 'float'), 70); if (window.sfx) sfx('drop') });
  addEventListener('okno', function (e) {
    if (got[4]) return; var d = e.detail;
    if (!d.on) { if (spots[4] && spots[4].win === d.i) drop(4); return }
    if (!d.list.length || d.i !== d.list[parseInt(me().slice(0, 6), 16) % d.list.length]) return;
    var z = Math.min(d.w * .8, d.h * .8); spawn(4, things, d.x + d.w / 2 - z * .41, d.y + d.h / 2 - z / 2, z * .82, 'win').win = d.i;
  });
  var wasDark = false;
  new MutationObserver(function () {
    var dark = document.body.classList.contains('night');
    if (dark === wasDark) return; wasDark = dark;
    if (!dark) { drop(5); return }
    if (got[5]) return;
    var p = byId('page').getBoundingClientRect(), top = Math.max(p.top + 40, 40), end = Math.min(innerHeight, p.bottom) - 130, L = byId('lamp').getBoundingClientRect(), M = byId('menu').getBoundingClientRect(), x, y, i;
    for (i = 0; i < 60; i++) { x = p.left + 20 + Math.random() * (p.width - 90); y = top + Math.random() * Math.max(10, end - top); if (Math.hypot(x - L.left, y - L.top) > (i < 30 ? 210 : 90) && (y + 50 < M.top || y > M.bottom)) break }
    spawn(5, byId('page'), x - p.left, y - p.top, 38, 'dark');
  }).observe(document.body, {attributes: true, attributeFilter: ['class']});
  addEventListener('liven', function () {
    if (got[6] || spots[6]) return;
    var h = stage.clientHeight, b = spawn(6, things, stage.clientWidth * (.42 + Math.random() * .22), h * .80, 36, 'fall');
    if (!calm) b.animate([{transform: 'translateY(' + -(h * .8 + 60) + 'px)'}, {transform: 'none', offset: .8, easing: 'ease-out'}, {transform: 'translateY(-22px)', offset: .9, easing: 'ease-in'}, {transform: 'none'}], {duration: 2600, easing: 'ease-in'});
    setTimeout(function () { if (spots[6] === b) { b.classList.add('gone'); setTimeout(function () { if (spots[6] === b) drop(6) }, 900) } }, 12000);
  });
  var puffs = 0;
  addEventListener('produl', function (e) { if (got[7] || spots[7] || ++puffs < 4) return; puffs = 0; var c = e.detail; hop(spawn(7, c.parentNode, c.offsetLeft + c.offsetWidth * .42, c.offsetTop + c.offsetHeight - 14, 36), 60) });
  // двор: смахнуть снег со всех вкладок. радио ночью: послушать
  var heard = 0;
  setInterval(function () {
    if (document.hidden || !window.scena) return;
    if (world() === 'yard' && !got[8] && !spots[8] && window.snegTest) {
      var a = 0, b = 0; snegTest().forEach(function (p) { if (p.el.closest('#menu') && !p.off) p.h.forEach(function (h, i) { a += h; b += p.max[i] }) });
      if (b && a / b > .5) wasSnow = true;
      if (wasSnow && b && a / b < .2) { wasSnow = false; var m = byId('menu'), l = m.querySelector('.t3'); hop(spawn(8, m, l.offsetLeft + 6, -26, 34), 50) }
    }
    if (world() === 'night' && !got[9] && !spots[9] && scena.playing()) { if (++heard > 24) { heard = 0; near(9, scena.radio().e, -.12, 60) } } else heard = 0;
  }, 500);
  // волшебное слово в любом поле
  document.addEventListener('input', function (e) {
    var t = e.target; if (got[10] || spots[10] || !t.value || t.type === 'password' || !/золот(ой|ые|ых)\s+клевер/i.test(t.value)) return;
    var c = byId('page').getBoundingClientRect(), r = t.getBoundingClientRect(); hop(spawn(10, byId('page'), r.left - c.left + Math.min(r.width - 40, 150), r.top - c.top - 30, 36, 'dark'), 50);
  });
  addEventListener('samolet', function (e) { if (got[11] || spots[11]) return; hop(spawn(11, things, Math.max(4, Math.min(stage.clientWidth - 44, e.detail.x - 18)), stage.clientHeight * .80, 36), stage.clientHeight * .4) });
  addEventListener('mesto', function () { loops++; place() });
  var pokes = 0, photo = document.querySelector('#side > img');
  photo.addEventListener('click', function () {
    if (!calm) photo.animate([{transform: 'none'}, {transform: 'rotate(' + (pokes % 2 ? 2 : -2) + 'deg) scale(.98)'}, {transform: 'none'}], {duration: 180});
    if (got[13] || spots[13] || ++pokes < 7) return; pokes = 0; hop(spawn(13, photo.parentNode, photo.offsetLeft + photo.offsetWidth * .42, photo.offsetTop + photo.offsetHeight - 22, 38), 90);
  });
  addEventListener('raskrut', function (e) { if (got[14] || spots[14]) return; near(14, e.detail, .9, 40, 30) });
  addEventListener('svetlyak', function (e) { if (got[15] || spots[15]) return; hop(spawn(15, things, Math.max(4, Math.min(stage.clientWidth - 44, e.detail.x - 18)), Math.max(6, Math.min(stage.clientHeight - 48, e.detail.y - 10)), 36), 30) });

  // ---- в «кто я»
  function draw() {
    var k = count(), row = make('div', {className: 'slots'}), mine = keep('zoloto-name').name, tip = make('p', {className: 'tip'});
    for (var i = 1; i <= ALL; i++) (function (i) {
      var b = make(token ? 'button' : 'span', {className: got[i] ? 'on' : ''}, make('i'));
      if (token) { b.type = 'button'; b.ariaLabel = 'Подсказка ' + i; b.onclick = function () { row.querySelectorAll('.now').forEach(function (e) { e.classList.remove('now') }); b.classList.add('now'); tip.textContent = hints ? i + '. ' + hints[i - 1] : 'подсказки ещё грузятся' } }
      row.append(b);
    })(i);
    box.replaceChildren(make('h2', {textContent: 'Золотые клеверы'}), make('p', {textContent: k === ALL ? 'Ты нашёл все ' + ALL + '.' : 'Спрятал на сайте ' + ALL + ' штук. Кто найдёт все, попадёт сюда.'}), row);
    if (token) { tip.textContent = 'Жми на клевер, покажу где он. Подсказки видишь только ты.'; box.append(tip); if (!hints) ask('/hints').then(function (j) { hints = j.hints }).catch(function (x) { tip.textContent = 'подсказки не открылись: ' + x.message }) }
    if (k === ALL && !mine) box.append(form());
    if (heroes.length) box.append(make('ol', {className: 'heroes'}, ...heroes.map(function (h) {
      var li = make('li', {className: h.name === mine ? 'me' : ''}, make('span', {textContent: h.name}), make('small', {textContent: when(h.at)}));
      if (token) li.append(killer('heroes', h.id, li, function () { heroes = heroes.filter(function (o) { return o !== h }) }));
      return li;
    })));
    document.documentElement.classList.toggle('goldy', k === ALL);
  }
  function form() {
    var inp = make('input', {maxLength: 20, placeholder: 'твой ник', required: true, ariaLabel: 'Ник'}), m = make('span', {className: 'msg'}), f = make('form', {}, make('p', {}, inp, ' ', make('button', {type: 'submit', textContent: 'записать'})), m);
    f.onsubmit = async function (e) {
      e.preventDefault(); m.textContent = '';
      try {
        for (var i = 1; i <= ALL; i++) await tell(i); // вдруг что-то не дошло раньше
        var h = works ? await ask('/heroes', 'POST', {me: me(), name: inp.value}) : {id: 'x', at: new Date().toISOString(), name: inp.value};
        keep('zoloto-name', {name: h.name}); heroes.push(h); pop(f.querySelector('button')); draw();
      } catch (x) { m.textContent = x.message }
    };
    return f;
  }
  window.zoloto = function (list) { var k = JSON.stringify(list) + !!token; if (k === zoloto.was || box.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; zoloto.was = k; heroes = list.slice(); draw() };

  draw(); hud(); place();
  if (pull.heroes) zoloto(pull.heroes);
  for (var i = 1; i <= ALL; i++) if (got[i]) tell(i);
  new ResizeObserver(function () { setTimeout(place, 60) }).observe(stage);
  window.zolotoTest = {spots: spots, got: got, show: show};
})();
