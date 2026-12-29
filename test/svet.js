// выключатель света. в темноте остаётся фонарик
(function () {
  var lamp = byId('lamp'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var on = false, x, y, tx, ty, R, W, H, dark, back, last = 0;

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
    back = make('button', {id: 'back', className: 'switch', type: 'button', ariaLabel: 'Включить свет'});
    back.onclick = function () { press(back, 4, 0, off) };
    document.body.append(dark, back);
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

  function frame(t) {
    if (!on) return;
    requestAnimationFrame(frame);
    var dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    var k = still ? 1 : 1 - Math.exp(-dt * 9), s = t / 1000;
    x += (tx - x) * k; y += (ty - y) * k;
    var sx = still ? 0 : Math.sin(s * 1.3) * 5 + Math.sin(s * 3.1) * 2, sy = still ? 0 : Math.cos(s * 1.7) * 5;
    dark.style.transform = 'translate(' + (x + sx - dark.offsetWidth / 2).toFixed(1) + 'px,' + (y + sy - dark.offsetHeight / 2).toFixed(1) + 'px)';
  }

  function aim(e) { var p = e.touches ? e.touches[0] : e; if (p) { tx = p.clientX; ty = p.clientY - (e.touches ? 46 : 0) } }

  function turn() {
    if (on) { off(); return }
    if (!dark) build();
    on = true; last = 0; cut();
    var r = lamp.getBoundingClientRect();
    x = tx = r.left + r.width / 2; y = ty = Math.min(H * .7, r.top + 60);
    document.body.classList.add('night');
    dark.className = ''; lamp.ariaLabel = 'Включить свет'; key(back, 5);
    requestAnimationFrame(frame);
  }
  function off() {
    on = false;
    document.body.classList.remove('night'); lamp.ariaLabel = 'Выключить свет'; key(lamp, 0);
  }

  lamp.onclick = function () { on ? press(lamp, 4, 0, off) : press(lamp, 0, 4, turn) };
  addEventListener('pointermove', function (e) { if (on && e.pointerType === 'mouse') aim(e) }, {passive: true});
  addEventListener('touchstart', function (e) { if (on) aim(e) }, {passive: true});
  addEventListener('touchmove', function (e) { if (on) aim(e) }, {passive: true});
  addEventListener('keydown', function (e) { if (on && e.key === 'Escape') off() });
  addEventListener('resize', function () { if (on) cut() });
})();
