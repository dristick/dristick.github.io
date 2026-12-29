// 7 золотых клеверов, спрятаны по всему сайту. кто нашёл все, попадает в список
(function () {
  var HINTS = ['на холме что-то лежит за теликом', 'ночью одна звезда не такая, как все', 'утка в бассейне молчит, но если её достать…', 'во дворе за одним тёмным окном кто-то спрятал', 'выключи свет и поищи с фонариком', 'прокрути весь ник за один раз, от первой буквы до последней', 'на странице игры картридж пыльный, продуй как следует'];
  var ALL = HINTS.length, got = keep('gold'), stage = byId('stage'), box = byId('gold'), spots = {}, heroes = [], sure = calm;
  function count() { var n = 0; for (var i = 1; i <= ALL; i++) if (got[i]) n++; return n }
  function world() { return document.documentElement.dataset.w }

  // ---- сам клевер, который можно взять
  function spawn(n, host, x, y, size, cls) {
    if (got[n] || spots[n]) return spots[n];
    var b = make('button', {type: 'button', className: 'gold ' + (cls || ''), ariaLabel: 'Золотой клевер', tabIndex: -1}, make('i'));
    b.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + size + 'px';
    b.onclick = function (e) { e.stopPropagation(); take(n, b) };
    b.onpointerdown = function (e) { e.stopPropagation() };
    host.append(b); spots[n] = b;
    return b;
  }
  function drop(n) { if (spots[n]) { spots[n].remove(); delete spots[n] } }

  function take(n, b) {
    if (got[n]) return;
    got[n] = Date.now(); keep('gold', got);
    var r = b.getBoundingClientRect(), k = count(), i;
    drop(n);
    if (window.sfx) { sfx('star'); sfx('boing') }
    if (!sure) for (i = 0; i < 14; i++) { var s = make('i', {className: 'spark'}); speck(make('span', {}, s), r.left + r.width / 2, r.top + r.height / 2, Math.random() * 300 - 150, -80 - Math.random() * 200, Math.random() * 600 - 300, 800) }
    note(r, k);
    tell(n); draw(); place();
  }
  // клевер летит на середину экрана, под ним сколько найдено
  function note(r, k) {
    var old = byId('gold-note'); if (old) old.remove();
    var im = make('i'), d = make('div', {id: 'gold-note'}, im, make('b', {textContent: k < ALL ? k + ' из ' + ALL : 'все ' + ALL + '!'}), make('span', {textContent: k < ALL ? k === 1 ? 'золотой клевер! подсказки в «кто\u00a0я»' : 'золотой клевер' : 'впиши ник в «кто\u00a0я»'}));
    d.setAttribute('role', 'status'); document.body.append(d);
    if (!sure) {
      var q = im.getBoundingClientRect();
      im.animate([{transform: 'translate(' + (r.left + r.width / 2 - q.left - q.width / 2) + 'px,' + (r.top + r.height / 2 - q.top - q.height / 2) + 'px) scale(' + r.width / q.width + ')'}, {transform: 'translateY(-14px) scale(1.25) rotate(200deg)', offset: .75}, {transform: 'rotate(360deg)'}], {duration: 750, easing: 'cubic-bezier(.3,.1,.3,1)'});
      if (k === ALL) setTimeout(function () { for (var i = 0; i < 46; i++) speck(make('span', {}, make('i', {className: 'gcl'})), Math.random() * innerWidth, -30 - Math.random() * 200, Math.random() * 60 - 30, 40 + Math.random() * 120, Math.random() * 500 - 250, 2200) }, 600);
    }
    setTimeout(function () { d.classList.add('out'); setTimeout(function () { d.remove() }, 400) }, k === ALL ? 6000 : 2600);
  }
  // сервер помнит находки. не достучались, отправим в другой раз
  var sent = keep('gold-sent');
  function tell(n) { if (!works || sent[n]) return Promise.resolve(); return ask('/gold', 'POST', {me: me(), n: n}).then(function () { sent[n] = 1; keep('gold-sent', sent) }).catch(function () {}) }

  // ---- тайники
  // 1 за теликом, 2 звезда: стоят на своём месте, пока ты в нужной локации
  function place() {
    var s = window.scena, w = world(), P = byId('things'), t;
    if (!s) return;
    if (w === 'day' && !got[1]) { t = s.tv(); if (spots[1]) drop(1); var z = t.w * .32, g = spawn(1, P, t.cx - z / 2, t.cy + t.h * .10, z, 'behind'); P.prepend(g) } else drop(1);
    if (w === 'night' && !got[2]) { drop(2); spawn(2, P, s.vw() * .70, s.vh() * .345, 26, 'star') } else drop(2);
    if (w !== 'pool') drop(3);
    if (w !== 'yard') drop(4);
  }
  // 3 утка: надо покрякать пять раз, тогда отдаст
  var quacks = 0;
  addEventListener('krya', function (e) {
    if (got[3] || spots[3] || ++quacks < 5) return;
    quacks = 0;
    var z = 34, d = e.detail, b = spawn(3, byId('things'), d.x - z / 2, d.y + 6, z, 'float');
    if (!sure) b.animate([{transform: 'translateY(-46px) scale(.2) rotate(-160deg)', opacity: 0}, {transform: 'translateY(-70px) scale(1.1)', opacity: 1, offset: .45}, {transform: 'none'}], {duration: 750, easing: 'ease-in-out'});
    if (window.sfx) sfx('drop');
  });
  // 4 окно: у каждого посетителя своё, зажёг его и там клевер
  addEventListener('okno', function (e) {
    if (got[4]) return;
    var d = e.detail;
    if (!d.on) { if (spots[4] && spots[4].win === d.i) drop(4); return }
    if (!d.list.length || d.i !== d.list[parseInt(me().slice(0, 6), 16) % d.list.length]) return;
    var z = Math.min(d.w * .8, d.h * .8), b = spawn(4, byId('things'), d.x + d.w / 2 - z * .43, d.y + d.h / 2 - z / 2, z * .86, 'win'); b.win = d.i;
  });
  // 5 темнота: лежит где-то на странице, видно только лучом
  var wasDark = false;
  new MutationObserver(function () {
    var dark = document.body.classList.contains('night');
    if (dark === wasDark) return; wasDark = dark;
    if (!dark) { drop(5); return }
    if (got[5]) return;
    var p = byId('page').getBoundingClientRect(), top = Math.max(p.top + 40, 40), end = Math.min(innerHeight, p.bottom) - 130, L = byId('lamp').getBoundingClientRect(), x, y, i;
    for (i = 0; i < 20; i++) { x = p.left + 20 + Math.random() * (p.width - 90); y = top + Math.random() * Math.max(10, end - top); if (Math.hypot(x - L.left, y - L.top) > 230) break }
    spawn(5, byId('page'), x - p.left, y - p.top, 40, 'dark');
  }).observe(document.body, {attributes: true, attributeFilter: ['class']});
  // 6 ник: дождь из клеверов, один золотой
  addEventListener('liven', function () {
    if (got[6] || spots[6]) return;
    var H = stage.clientHeight, W = stage.clientWidth, z = 38, x = W * (.42 + Math.random() * .22), b = spawn(6, byId('things'), x, H * .80, z, 'fall');
    if (!sure) b.animate([{transform: 'translateY(' + -(H * .8 + 60) + 'px) rotate(-500deg)'}, {transform: 'translateY(0) rotate(0)', offset: .8, easing: 'ease-out'}, {transform: 'translateY(-22px)', offset: .9, easing: 'ease-in'}, {transform: 'none'}], {duration: 2600, easing: 'ease-in'});
    setTimeout(function () { if (spots[6] === b) { b.classList.add('gone'); setTimeout(function () { if (spots[6] === b) drop(6) }, 900) } }, 12000);
  });
  // 7 картридж на странице игры: третий раз продул и выпало
  var puffs = 0;
  addEventListener('produl', function (e) {
    if (got[7] || spots[7] || ++puffs < 3) return;
    puffs = 0;
    var c = e.detail, z = 38, b;
    b = spawn(7, c.parentNode, c.offsetLeft + c.offsetWidth * .42, c.offsetTop + c.offsetHeight - 14, z, 'out7');
    if (!sure) b.animate([{transform: 'translateY(-70px) rotate(-240deg) scale(.5)', opacity: 0}, {opacity: 1, offset: .25}, {transform: 'translateY(8px)', offset: .7}, {transform: 'translateY(-10px) rotate(12deg)', offset: .85}, {transform: 'none'}], {duration: 800, easing: 'ease-in'});
  });

  // ---- коробка в «кто я»
  function draw() {
    var k = count(), row = make('div', {className: 'slots'}), tip = make('p', {className: 'tip'}), mine = keep('gold-name').name;
    for (var i = 1; i <= ALL; i++) (function (i) {
      var b = make('button', {type: 'button', className: got[i] ? 'on' : '', ariaLabel: got[i] ? 'Найден' : 'Подсказка ' + i}, make('i'));
      b.onclick = function () { row.querySelectorAll('.now').forEach(function (e) { e.classList.remove('now') }); b.classList.add('now'); tip.textContent = got[i] ? 'этот уже у тебя' : 'подсказка: ' + HINTS[i - 1]; if (window.sfx) sfx('click') };
      row.append(b);
    })(i);
    tip.textContent = k === ALL ? 'Ты нашёл все!' : k ? 'Найдено ' + k + ' из ' + ALL + '. Жми на пустые, там подсказки.' : 'На сайте спрятаны 7 золотых клеверов. Найдёшь все, попадёшь в список. Жми на пустые, там подсказки.';
    box.replaceChildren(make('h2', {textContent: 'Золотые клеверы'}), row, tip);
    if (k === ALL && !mine && !heroes.some(function (h) { return h.mine })) box.append(form());
    if (heroes.length) box.append(make('ol', {className: 'heroes'}, ...heroes.map(function (h) {
      var li = make('li', {className: h.name === mine ? 'me' : ''}, make('span', {textContent: h.name}), make('small', {textContent: when(h.at)}));
      if (token) li.append(killer('heroes', h.id, li, function () { heroes = heroes.filter(function (o) { return o !== h }) }));
      return li;
    })));
    document.documentElement.classList.toggle('goldy', k === ALL);
  }
  function form() {
    var inp = make('input', {maxLength: 20, placeholder: 'ник', required: true, ariaLabel: 'Ник'}), m = make('span', {className: 'msg'}), f = make('form', {}, make('p', {}, inp, ' ', make('button', {type: 'submit', textContent: 'в список'})), m);
    f.onsubmit = async function (e) {
      e.preventDefault(); m.textContent = '';
      try {
        for (var i = 1; i <= ALL; i++) await tell(i); // вдруг что-то не дошло раньше
        var h = works ? await ask('/heroes', 'POST', {me: me(), name: inp.value}) : {id: 'x', at: new Date().toISOString(), name: inp.value};
        keep('gold-name', {name: h.name}); heroes.push(h); pop(f.querySelector('button')); draw();
      } catch (x) { m.textContent = x.message }
    };
    return f;
  }
  window.zoloto = function (list) { var k = JSON.stringify(list) + !!token; if (k === zoloto.was || box.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; zoloto.was = k; heroes = list.slice(); draw() };

  draw(); place();
  if (pull.heroes) zoloto(pull.heroes);
  for (var i = 1; i <= ALL; i++) if (got[i]) tell(i);
  addEventListener('mesto', place); // зашёл в дверь
  new ResizeObserver(function () { setTimeout(place, 60) }).observe(stage);
  window.zolotoTest = {spots: spots, got: got};
})();
