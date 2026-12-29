// выключатель света. в темноте остаётся фонарик и Боб
(function () {
  var page = byId('page'), lamp = byId('lamp'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var on = false, x, y, tx, ty, R, W, H, dark, eyes, bob, back, found = 0, spot = null, seenFor = 0, timer, last = 0;

  // клавиша: кадр 0 нажата сверху, 4 снизу, 5 в темноте с лампочкой
  var busy = false;
  function key(b, f) { b.style.backgroundPosition = f * 20 + '% 0' }
  function press(b, from, to, then) {
    if (busy) return;
    busy = true;
    if (window.sfx) sfx('click');
    var f = from, d = to > from ? 1 : -1;
    key(b, f);
    var t = setInterval(function () {
      f += d; key(b, f);
      if (f === to) { clearInterval(t); setTimeout(function () { busy = false; then() }, 70) }
    }, still ? 1 : 24);
  }

  function build() {
    dark = make('canvas', {id: 'dark'});
    bob = make('div', {id: 'dbob'});
    eyes = make('div', {id: 'eyes'}, make('i'), make('i')); // глаза светятся поверх темноты
    back = make('button', {id: 'back', className: 'switch', type: 'button', ariaLabel: 'Включить свет'});
    back.onclick = function () { press(back, 4, 0, off) };
    page.append(bob);
    document.body.append(dark, eyes, back);
  }

  // темнота это картинка вдвое больше экрана с дыркой посередине, её просто двигаем
  function cut() {
    W = innerWidth; H = innerHeight; R = Math.min(190, W * .36);
    var q = 5, g = dark.getContext('2d'), w = dark.width = Math.ceil(W * 2.2 / q), h = dark.height = Math.ceil(H * 2.2 / q);
    dark.style.width = w * q + 'px'; dark.style.height = h * q + 'px';
    var c = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, R / q);
    c.addColorStop(0, 'rgba(20,12,0,.05)'); c.addColorStop(.55, 'rgba(16,10,2,.22)'); c.addColorStop(.82, 'rgba(8,6,4,.72)'); c.addColorStop(1, 'rgba(3,3,5,.965)');
    g.fillStyle = c; g.fillRect(0, 0, w, h);
  }

  function hideBob(ms) {
    spot = null; seenFor = 0; bob.className = '';
    clearTimeout(timer); timer = setTimeout(putBob, ms);
  }
  function putBob() {
    if (!on) return;
    var r = page.getBoundingClientRect(), top = Math.max(50, byId('menu').getBoundingClientRect().bottom + 12), end = Math.min(H - 170, r.bottom - 190);
    if (end < top) { timer = setTimeout(putBob, 800); return }
    // не вылезать прямо в луч
    for (var i = 0, v, left; i < 12; i++) {
      v = top + Math.random() * (end - top); left = Math.random() < .5;
      if (Math.hypot((left ? r.left + 40 : r.right - 40) - x, v + 40 - y) > R * 1.25) break;
    }
    bob.style.top = v - r.top + 'px';
    bob.dataset.side = left ? 'l' : 'r';
    bob.className = 'here ' + (left ? 'l' : 'r');
    spot = true; seenFor = 0;
  }

  function caught() {
    found++;
    if (window.sfx) sfx('thud');
    if (found < 3) { hideBob(1800 + Math.random() * 2200); return }
    found = 0; spot = null; bob.className = ''; clearTimeout(timer);
    dark.classList.add('out');
    setTimeout(function () {
      if (!on) return;
      var f = make('div', {id: 'face'});
      document.body.append(f);
      if (window.sfx) sfx('growl');
      setTimeout(function () { f.remove(); off(); pop(lamp) }, 900);
    }, 1100);
  }

  function frame(t) {
    if (!on) return;
    requestAnimationFrame(frame);
    var dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    var k = still ? 1 : 1 - Math.exp(-dt * 9), s = t / 1000;
    x += (tx - x) * k; y += (ty - y) * k;
    var sx = still ? 0 : Math.sin(s * 1.3) * 5 + Math.sin(s * 3.1) * 2, sy = still ? 0 : Math.cos(s * 1.7) * 5;
    dark.style.transform = 'translate(' + (x + sx - dark.offsetWidth / 2).toFixed(1) + 'px,' + (y + sy - dark.offsetHeight / 2).toFixed(1) + 'px)';
    if (!spot) { eyes.className = ''; return }
    var b = bob.getBoundingClientRect(), d = Math.hypot(b.left + b.width / 2 - x, b.top + b.height * .55 - y);
    if (b.bottom < 0 || b.top > H) { eyes.className = ''; hideBob(900); return }
    // глаза на картинке стоят на 23% и 77% ширины, чуть ниже середины
    var tilt = bob.dataset.side === 'l' ? 1 : -1;
    eyes.style.transform = 'translate(' + (b.left + b.width / 2).toFixed(1) + 'px,' + (b.top + b.height * .565).toFixed(1) + 'px) rotate(' + tilt * 9 + 'deg)';
    eyes.className = d < R * .95 || s % 4.3 < .16 ? '' : 'on';
    // посветил, он смотрит на тебя, потом сваливает
    bob.classList.toggle('lit', d < R * .8);
    if (d < R * .7) { seenFor += dt; if (seenFor > .75) caught() } else seenFor = Math.max(0, seenFor - dt);
  }

  function aim(e) { var p = e.touches ? e.touches[0] : e; if (p) { tx = p.clientX; ty = p.clientY - (e.touches ? 46 : 0) } }

  function turn() {
    if (on) { off(); return }
    if (!dark) build();
    on = true; found = 0; last = 0; cut();
    var r = lamp.getBoundingClientRect();
    x = tx = r.left + r.width / 2; y = ty = Math.min(H * .7, r.top + 60);
    document.body.classList.add('night');
    dark.className = ''; lamp.ariaLabel = 'Включить свет'; key(back, 5);
    hideBob(2200); requestAnimationFrame(frame);
  }
  function off() {
    on = false; clearTimeout(timer); spot = null; bob.className = '';
    document.body.classList.remove('night'); lamp.ariaLabel = 'Выключить свет'; key(lamp, 0);
  }

  lamp.onclick = function () { on ? press(lamp, 4, 0, off) : press(lamp, 0, 4, turn) };
  addEventListener('pointermove', function (e) { if (on && e.pointerType === 'mouse') aim(e) }, {passive: true});
  addEventListener('touchstart', function (e) { if (on) aim(e) }, {passive: true});
  addEventListener('touchmove', function (e) { if (on) aim(e) }, {passive: true});
  addEventListener('keydown', function (e) { if (on && e.key === 'Escape') off() });
  addEventListener('resize', function () { if (on) cut() });
})();
