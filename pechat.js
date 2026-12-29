// буквы оживают, пока печатаешь. сам текст живёт в обычном поле, а поверх лежит его копия с анимацией
(function () {
  window.ink = function () {};
  if (calm) return;

  var BORN = 620; // сколько живёт анимация одной буквы

  window.ink = function (el) {
    var one = el.tagName === 'INPUT', box = make('div', {className: one ? 'ink one' : 'ink'}), clip = make('div', {className: 'clip', ariaHidden: 'true'}), m = make('div', {className: 'mir'});
    var proto = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'), old = el.value, live = [], timer;
    el.replaceWith(box);
    clip.append(m);
    box.append(el, clip);
    el.classList.add('inked');

    function draw() {
      var now = performance.now(), at = 0, bits = [];
      live = live.filter(function (k) { return now - k.t < BORN });
      live.forEach(function (k) {
        if (k.i > at) bits.push(old.slice(at, k.i));
        var c = old.slice(k.i, k.i + k.n), s = make('span', {className: 'k k' + k.v, textContent: c});
        s.dataset.c = c;
        s.style.setProperty('--d', -(now - k.t) / 1000 + k.w + 's');
        s.style.setProperty('--r', k.r + 'deg');
        bits.push(s);
        at = k.i + k.n;
      });
      bits.push(old.slice(at) + '\u200b');
      m.replaceChildren(...bits);
      follow();
      clearTimeout(timer);
      if (live.length) timer = setTimeout(draw, BORN + 60);
    }

    // копия должна совпадать с полем точка в точку
    function follow() {
      var st = getComputedStyle(el);
      m.style.fontSize = st.fontSize; m.style.lineHeight = st.lineHeight; m.style.fontFamily = st.fontFamily;
      clip.style.width = el.offsetWidth + 'px'; clip.style.height = el.offsetHeight + 'px';
      if (!one) m.style.width = el.clientWidth + 2 + 'px';
      clip.style.overflow = one ? (el.scrollWidth > el.clientWidth + 1 ? 'hidden' : '') : (el.scrollHeight > el.clientHeight + 1 ? 'hidden' : '');
      m.style.transform = 'translate(' + -el.scrollLeft + 'px,' + -el.scrollTop + 'px)';
    }

    // где на экране стоит буква номер i
    function place(i) {
      var w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT), n;
      while (n = w.nextNode()) {
        if (i < n.length) { var r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); return r.getBoundingClientRect() }
        i -= n.length;
      }
    }

    // стёртые буквы сыплются вниз, отправленные улетают вверх
    function scatter(from, n, up) {
      var z = getComputedStyle(el).fontSize, b = el.getBoundingClientRect();
      for (var i = from; i < from + Math.min(n, 70); i++) {
        if (!old[i].trim()) continue;
        var r = place(i);
        if (!r || !r.width || r.top < b.top - 2 || r.bottom > b.bottom + 4) continue;
        var s = make('span', {textContent: old[i]});
        s.style.fontSize = z;
        speck(s, r.left, r.top, Math.random() * 160 - 80, up ? -330 - Math.random() * 260 : -40 - Math.random() * 110, Math.random() * 720 - 360, up ? 1000 : 650);
      }
    }

    function typed() {
      var v = proto.get.call(el);
      if (v === old) return;
      // сравниваем с тем, что было: что добавили и что стёрли
      var a = 0, max = Math.min(old.length, v.length), caret = el.selectionStart;
      while (a < max && old[a] === v[a]) a++;
      if (v.length > old.length && caret != null) a = Math.max(0, Math.min(a, caret - (v.length - old.length)));
      var z = 0;
      while (z < max - a && old[old.length - 1 - z] === v[v.length - 1 - z]) z++;
      var gone = old.length - a - z, came = v.slice(a, v.length - z), now = performance.now();
      if (gone) scatter(a, gone);
      live = live.filter(function (k) { return k.i + k.n <= a || k.i >= a + gone });
      live.forEach(function (k) { if (k.i >= a + gone) k.i += came.length - gone });
      if (came.length <= 60) {
        // смайлик из нескольких кусков не режем
        var parts = /\p{Extended_Pictographic}/u.test(came) ? [came] : Array.from(came), i = a;
        parts.forEach(function (c, j) {
          if (c.trim()) live.push({i: i, n: c.length, t: now, w: Math.min(.3, j * .03), v: 1 + Math.floor(Math.random() * 4), r: Math.round(Math.random() * 60 - 30)});
          i += c.length;
        });
        live.sort(function (x, y) { return x.i - y.i });
      }
      old = v;
      draw();
      if (window.sfx && came.trim()) sfx('key');
      extra(came, a + came.length);
    }

    function extra(came, end) {
      var word = old.slice(0, end).toLowerCase();
      if (came === ' ' && word.trim() && Math.random() < .45) {
        var r = place(end - 1), b = el.getBoundingClientRect();
        if (r && r.top >= b.top) speck(make('img', {src: 'clover.png', width: 13, alt: ''}), r.left - 4, r.top, Math.random() * 60 - 30, -190, Math.random() * 500 - 250, 850);
      }
      if (/[!?]$/.test(came)) box.animate([{transform: 'none'}, {transform: 'translate(-3px,1px) rotate(-.4deg)'}, {transform: 'translate(3px,-1px) rotate(.4deg)'}, {transform: 'translate(-2px,0)'}, {transform: 'none'}], {duration: 220});
      if (!came.trim()) return;
      if (/(^|[^а-яё])боб$/.test(word)) hello();
      if (/клевер$|clover$/.test(word)) pop(box);
    }

    // если написать про Боба, он услышит
    function hello() {
      if (box.querySelector('.heard')) return;
      var h = make('div', {className: 'heard'}, make('i'));
      box.append(h);
      if (window.sfx) sfx('thud');
      h.firstChild.animate([{transform: 'translateY(102%)'}, {transform: 'none', offset: .2, easing: 'linear'}, {transform: 'none', offset: .88, easing: 'ease-in'}, {transform: 'translateY(102%)'}], {duration: 2600, easing: 'ease-out'}).onfinish = function () { h.remove() };
    }

    // когда поле очищают или заполняют из кода
    Object.defineProperty(el, 'value', {configurable: true, get: function () { return proto.get.call(el) }, set: function (v) {
      if (!v && old) scatter(0, old.length, true);
      proto.set.call(el, v); old = proto.get.call(el); live = []; draw();
    }});
    el.addEventListener('input', typed);
    el.addEventListener('scroll', follow);
    el.addEventListener('change', typed);
    if (el.form) el.form.addEventListener('reset', function () { setTimeout(function () { old = proto.get.call(el); live = []; draw() }) });
    addEventListener('pageshow', function () { old = proto.get.call(el); draw() });
    new ResizeObserver(follow).observe(el);
    draw();
  };

  document.querySelectorAll('form textarea, #c-name, #i-name, #poll-q, #dev-name').forEach(ink);
})();
