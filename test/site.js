function byId(id) { return document.getElementById(id) }

function make(tag, props) {
  var e = Object.assign(document.createElement(tag), props || {});
  for (var i = 2; i < arguments.length; i++) if (arguments[i]) e.append(arguments[i]);
  return e;
}

function cart(cover) {
  return make('span', {className: 'cart'},
    make('img', {className: 'lab', src: cover, alt: '', draggable: false}),
    make('img', {className: 'shell', src: 'cart-shell.webp', alt: '', draggable: false}));
}

// ---- сервер: комменты, идеи, новости и лента

var token = '', works = !!SERVER;

async function ask(path, method, body) {
  var h = {};
  if (body) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = 'Bearer ' + token;
  var r;
  try { r = await fetch(SERVER + path, {method: method || 'GET', headers: h, body: body && JSON.stringify(body)}) }
  catch (e) { throw Error('не достучался до сервера, попробуй ещё раз') }
  var j = await r.json().catch(function () { return {} });
  if (r.status === 401 && token) throw Error('вход истёк, нажми "выйти" внизу и войди ещё раз');
  if (!r.ok) throw Error(j.error || 'ошибка ' + r.status);
  return j;
}

function add(what, data) {
  if (works) return ask('/' + what, 'POST', data);
  return Promise.resolve(Object.assign({id: 'x' + Math.random(), at: new Date().toISOString()}, data));
}
function del(what, id) { return ask('/' + what + '/' + id, 'DELETE') }
function setReply(id, text) { return ask('/comments/' + id + '/reply', 'POST', {text: text}) }

function plural(n, a, b, c) { var d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c }

// номер этого браузера, чтобы клевер и голос были по одному
function me() {
  var v = '';
  try { v = localStorage.getItem('me') || '' } catch (e) {}
  if (!/^[0-9a-f]{32}$/.test(v)) {
    v = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (x) { return x.toString(16).padStart(2, '0') }).join('');
    try { localStorage.setItem('me', v) } catch (e) {}
  }
  return v;
}
function keep(k, v) { if (/-test/.test(SERVER)) k = 'test-' + k; try { if (v === undefined) return JSON.parse(localStorage.getItem(k)) || {}; localStorage.setItem(k, JSON.stringify(v)) } catch (e) { return {} } }

// ---- мелочи, которые двигаются

var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function speck(e, x, y, vx, vy, spin, ms) {
  e.className = 'speck';
  document.body.append(e);
  var k = [];
  for (var i = 0; i <= 8; i++) {
    var t = i / 8 * ms / 1000;
    k.push({transform: 'translate(' + (x + vx * t) + 'px,' + (y + vy * t + 450 * t * t) + 'px) rotate(' + spin * t + 'deg)', opacity: i < 6 ? 1 : (8 - i) / 2});
  }
  e.animate(k, {duration: ms}).onfinish = function () { e.remove() };
}

// клеверы из кнопки, когда что-то отправил
function pop(btn) {
  if (calm) return;
  var r = btn.getBoundingClientRect();
  for (var i = 0; i < 14; i++) speck(make('img', {src: 'clover.png', width: 14 + Math.random() * 16, alt: ''}), r.left + r.width * Math.random(), r.top, Math.random() * 300 - 150, -180 - Math.random() * 260, Math.random() * 600 - 300, 1100);
}

// продуть картридж, как в детстве
function blow(c) {
  if (window.sfx) sfx('blow');
  if (calm) return;
  c.animate([{transform: 'none'}, {transform: 'rotate(-5deg) translateY(-8px)', offset: .2}, {transform: 'rotate(4deg) translateY(-8px)', offset: .4}, {transform: 'rotate(-3deg) translateY(-6px)', offset: .6}, {transform: 'translateY(4px)', offset: .85}, {transform: 'none'}], {duration: 620});
  var r = c.getBoundingClientRect();
  for (var i = 0; i < 26; i++) {
    var d = make('i'), s = 2 + Math.floor(Math.random() * 4);
    d.style.cssText = 'width:' + s + 'px;height:' + s + 'px;background:' + ['#8d8a80', '#b5b1a4', '#5f5c55'][i % 3];
    speck(d, r.left + r.width * (.15 + .7 * Math.random()), r.bottom - 8, Math.random() * 260 - 60, -40 - Math.random() * 190, 0, 700 + Math.random() * 500);
  }
}

function tilt(c) {
  c.onpointermove = function (e) {
    if (calm || e.pointerType !== 'mouse') return;
    var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.transform = 'perspective(600px) rotateY(' + x * 26 + 'deg) rotateX(' + -y * 20 + 'deg)';
  };
  c.onpointerleave = function () { c.style.transform = '' };
}

// иконки ссылок качаются, 17 кадров поворота в сетке 4 на 5
document.querySelectorAll('#links a').forEach(function (a) {
  var i = a.querySelector('i'), run = 0;
  a.onpointerenter = function () {
    if (calm || run) return;
    var t0 = performance.now();
    run = 1;
    requestAnimationFrame(function go(t) {
      var s = Math.max(0, (t - t0) / 1000), f = Math.round(8 + 8 * Math.sin(s * 9) * Math.exp(-s * 2.2));
      if (s > 1.8) { f = 8; run = 0 }
      i.style.backgroundPosition = f % 4 / 3 * 100 + '% ' + (f >> 2) * 25 + '%';
      if (run) requestAnimationFrame(go);
    });
  };
});

// ---- вкладки: открыта только одна, остальное не мешает

var TABS = ['news', 'games', 'dev', 'comments', 'ideas', 'me'], wide = matchMedia('(min-width: 641px)'), tab = '';

function openTab(name, quiet) {
  var sub = name.split('/'); name = sub[0]; sub = sub[1] || ''; // #games/имя это страница игры
  if (TABS.indexOf(name) < 0 || name === 'me' && wide.matches) name = 'news'; // на компе "кто я" и так сбоку
  var from = TABS.indexOf(tab), to = TABS.indexOf(name), menu = byId('menu');
  if (name !== tab) {
    tab = document.body.dataset.tab = name;
    document.querySelectorAll('.tab').forEach(function (t) { t.hidden = t.id !== 'tab-' + name });
    menu.querySelectorAll('a').forEach(function (a) {
      if (a.hash === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (name === 'dev' && filled.play) filled.play();
    if (!quiet && !calm) {
      var d = to > from ? 26 : -26, el = name === 'me' ? byId('side') : byId('tab-' + name);
      el.animate([{transform: 'translateX(' + d + 'px)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 190, easing: 'ease-out'});
      menu.querySelector('[aria-current] i').animate([{transform: 'none'}, {transform: 'translateY(2px) scale(1.15,.8)', offset: .2}, {transform: 'translateY(-11px) scale(.92,1.1) rotate(' + d / 2 + 'deg)', offset: .5}, {transform: 'translateY(0) scale(1.12,.86)', offset: .8}, {transform: 'none'}], {duration: 420});
    }
  }
  if (name === 'games') openGame(sub, quiet);
  // если пролистал ниже кнопок, возвращаемся к началу вкладки
  var y = byId('stage').offsetTop + byId('stage').offsetHeight;
  if (!quiet && scrollY > y) scrollTo({top: y, behavior: 'instant'});
}
byId('menu').onclick = function (e) {
  var a = e.target.closest('a');
  if (!a) return;
  e.preventDefault();
  if (window.sfx) sfx('click');
  if (a.hash !== location.hash) history.pushState(null, '', a.hash);
  openTab(a.hash.slice(1));
};
// с шапки: открыть вкладку и доехать до неё
function goTab(name) {
  openTab(name, true);
  scrollTo({top: byId('stage').offsetTop + byId('stage').offsetHeight, behavior: calm ? 'auto' : 'smooth'});
}
addEventListener('popstate', function () { openTab(location.hash.slice(1), true) });
wide.addEventListener('change', function () { if (tab === 'me') openTab('news', true) });

// ---- вывод

function when(s) {
  var d = s.length === 10 ? new Date(s + 'T12:00') : new Date(s);
  function z(n) { return (n < 10 ? '0' : '') + n }
  return z(d.getDate()) + '.' + z(d.getMonth() + 1) + '.' + d.getFullYear();
}

// текст с живыми ссылками, без html от посетителей
function rich(text, links) {
  var box = make('div', {className: 'txt'});
  text.split(/(https?:\/\/[^\s<>"]+)/).forEach(function (s, i) {
    box.append(i % 2 && links ? make('a', {href: s, textContent: s.replace(/^https?:\/\//, '')}) : s);
  });
  return box;
}

function killer(what, id, box, then) {
  var b = make('button', {type: 'button', className: 'link', textContent: 'удалить'});
  b.onclick = async function () {
    if (b.textContent === 'удалить') { b.textContent = 'точно удалить?'; return }
    try { await del(what, id); if (then) then(); box.remove() } catch (e) { b.textContent = 'не удалилось: ' + e.message }
  };
  return b;
}

// ---- клеверы вместо лайков, завядшие вместо дизлайков

var likes = {}, liked = keep('likes'); // likes: сколько за и против, liked: как голосовал я, 1 или -1

function rate(id) {
  var box = make('div', {className: 'under'}), wait = false;
  function set(v) { // меняем сразу, сервер догонит
    var n = (likes[id] || [0, 0]).slice(), was = liked[id] || 0;
    if (was) n[was > 0 ? 0 : 1] = Math.max(0, n[was > 0 ? 0 : 1] - 1);
    if (v) n[v > 0 ? 0 : 1]++;
    likes[id] = n;
    if (v) liked[id] = v; else delete liked[id];
    keep('likes', liked); show();
  }
  function show() { up.show(); down.show() }
  function button(v) {
    var n = make('span'), b = make('button', {type: 'button', className: v > 0 ? 'like' : 'like no', ariaLabel: v > 0 ? 'Нравится' : 'Не нравится'}, make('i'), n);
    b.show = function () { var on = liked[id] === v; n.textContent = (likes[id] || [0, 0])[v > 0 ? 0 : 1] || ''; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) };
    b.onclick = async function () {
      if (wait) return;
      var was = liked[id] || 0, on = was !== v;
      wait = true; b.title = '';
      set(on ? v : 0);
      if (!calm) juice(b, v, on);
      if (window.sfx) sfx(v > 0 || !on ? 'pop' : 'thud');
      try { if (works) { var r = await ask('/like', 'POST', {to: id, me: me(), v: on ? v : 0}); likes[id] = [r.n, r.d]; show() } }
      catch (x) { set(was); b.title = x.message }
      wait = false;
    };
    return b;
  }
  var up = button(1), down = button(-1);
  box.append(up, down); show();
  return box;
}

function juice(b, v, on) {
  var i = b.firstChild, r = b.getBoundingClientRect(), k;
  if (!on) { i.animate([{transform: 'scale(1.2)'}, {transform: 'scale(.6)'}, {transform: 'none'}], {duration: 240, easing: 'ease-out'}); return }
  if (v > 0) {
    i.animate([{transform: 'scale(.2) rotate(-200deg)'}, {transform: 'scale(1.7) rotate(15deg)', offset: .55}, {transform: 'none'}], {duration: 480, easing: 'ease-out'});
    for (k = 0; k < 6; k++) speck(make('img', {src: 'clover.png', width: 8 + Math.random() * 7, alt: ''}), r.left + 8, r.top + 4, Math.random() * 180 - 90, -130 - Math.random() * 130, Math.random() * 700 - 350, 750);
  } else { // вянет: вытянулся, обмяк, пара сухих листиков упала
    i.style.transformOrigin = '15% 95%';
    i.animate([{transform: 'scale(1, 1.35)'}, {transform: 'rotate(34deg) scale(1.15, .8)', offset: .4}, {transform: 'rotate(-8deg)', offset: .7}, {transform: 'none'}], {duration: 620, easing: 'ease-out'});
    for (k = 0; k < 4; k++) { speck(make('span', {}, make('i', {className: 'dry'})), r.left + 12 + Math.random() * 10, r.top + 10, Math.random() * 70 - 35, -20 - Math.random() * 30, Math.random() * 400 - 200, 800) }
  }
}

// ---- опросы, лежат в ленте вместе с новостями

var polls = [], voted = keep('voted');

function pollBox(p) {
  var body = make('div', {className: 'body'}), box = make('div', {className: 'post news'}, make('div', {className: 'from'}, make('i', {className: 'vote', title: 'опрос'})), body), msg = make('small'), busy = false;
  function show(grow) {
    var sum = p.n.reduce(function (a, b) { return a + b }, 0), my = voted[p.id], open = my !== undefined || p.closed || token;
    body.replaceChildren(make('b', {className: 'd', textContent: when(p.at)}), make('div', {className: 'q', textContent: p.q}));
    p.opts.forEach(function (o, i) {
      var k = sum ? Math.round(p.n[i] / sum * 100) : 0, bar = make('i'), b = make('button', {type: 'button', className: 'opt' + (open ? ' open' : '') + (my === i ? ' my' : ''), disabled: p.closed}, bar, make('span', {textContent: o}), open ? make('b', {textContent: k + '%'}) : '');
      bar.style.width = open ? k + '%' : 0;
      if (grow && open && !calm) bar.animate([{width: 0}, {width: k + '%'}], {duration: 550, delay: i * 60, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'backwards'});
      b.onclick = async function () {
        if (busy || my === i) return;
        busy = true;
        try {
          p.n = works ? (await ask('/polls/' + p.id + '/vote', 'POST', {me: me(), opt: i})).n : p.n.map(function (x, j) { return x + (i === j) });
          voted[p.id] = i; keep('voted', voted);
          if (window.sfx) sfx('click');
          show(true);
        } catch (x) { msg.textContent = x.message }
        busy = false;
      };
      body.append(b);
    });
    msg.textContent = sum + ' ' + plural(sum, 'голос', 'голоса', 'голосов') + (p.closed ? ', опрос закрыт' : my !== undefined ? ', можно передумать' : '');
    body.append(msg);
    if (token) {
      var c = make('button', {type: 'button', className: 'link', textContent: p.closed ? 'открыть снова' : 'закрыть опрос'});
      c.onclick = async function () { try { await ask('/polls/' + p.id + '/close', 'POST', {}); p.closed = !p.closed; show() } catch (x) { msg.textContent = x.message } };
      body.append(make('div', {}, c, ' ', killer('polls', p.id, box, function () { polls = polls.filter(function (o) { return o.id !== p.id }) })));
    }
  }
  show();
  return box;
}

// ---- вкладка "в разработке"

var dev = [];

// готовность: клевер наливается зелёным снизу вверх
function filled(done) {
  var top = make('i'), cut = function (d) { return 'inset(' + (80 - d * .8) + '% 0 0 0)' }; // ниже 80% стебель, он зелёный всегда
  top.style.clipPath = cut(done);
  filled.play = function () { if (!calm) top.animate([{clipPath: cut(0)}, {clipPath: cut(done)}], {duration: 500 + done * 9, easing: 'cubic-bezier(.3,.9,.4,1)'}) };
  return make('i', {}, top);
}

function drawDev() {
  var L = byId('dev-list'), now = byId('dev-now'), k = JSON.stringify(dev) + !!token;
  if (drawDev.was === k) { return }
  drawDev.was = k;
  if (!dev.length) { now.replaceChildren(); L.replaceChildren(make('p', {textContent: 'Пока пусто. Скоро покажу, что делаю.'})); return }
  var a = dev[0];
  now.replaceChildren(make('div', {className: 'grow'}, filled(a.done), make('div', {}, make('b', {textContent: a.name}), make('p', {textContent: a.done < 100 ? 'готово на ' + a.done + '%' : 'готово!'}))));
  L.replaceChildren(...dev.map(function (d) {
    var box = make('div', {className: 'post'}, make('b', {textContent: when(d.at)}), ' ', make('small', {textContent: d.name + ', ' + d.done + '%'}), rich(d.text, true));
    if (d.pic) box.append(make('img', {src: d.pic, alt: ''}));
    var u = rate(d.id);
    if (token) u.append(killer('dev', d.id, box, function () { dev = dev.filter(function (o) { return o.id !== d.id }); drawDev() }));
    box.append(u);
    return box;
  }));
}

// ---- новости: мои с сайта, телега и ютуб в одной куче

var FROM = {tg: ['telegram.webp', 'из телеграма'], yt: ['tv.webp', 'с ютуба'], tt: ['tiktok.webp', 'из тиктока']};
var own = [], live = null, shown = 6, boxes = {};

function icon(n) {
  var f = FROM[n.src];
  if (!f) return make('img', {className: 'mine', src: 'clover.png', alt: 'с сайта', title: 'с сайта'});
  var i = make('i');
  i.style.backgroundImage = 'url(' + f[0] + ')';
  return make('a', {href: n.url, title: f[1], ariaLabel: 'Открыть пост ' + f[1], target: '_blank', rel: 'noopener'}, i);
}

// картинка поста. у видео поверх кнопка, по ней видос включается прямо тут
function media(n) {
  if (!n.pic && !n.video) return;
  var a = make('a', {className: 'media' + (n.tall ? ' tall' : ''), href: n.url, target: '_blank', rel: 'noopener'});
  if (n.pic) {
    var im = make('img', {src: n.pic, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer'});
    im.onerror = function () { n.play ? im.remove() : a.remove() };
    a.append(im);
  }
  if (!n.play) return a;
  a.classList.add('vid');
  a.ariaLabel = 'Включить видео';
  a.append(make('b'));
  a.onclick = function (e) {
    var v;
    if (n.yt) v = make('iframe', {src: 'https://www.youtube-nocookie.com/embed/' + n.yt + '?autoplay=1', allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', allowFullscreen: true, title: n.text, referrerPolicy: 'strict-origin-when-cross-origin'});
    else if (n.video) {
      v = make('video', {src: n.video, controls: true, autoplay: true, playsInline: true});
      v.onerror = function () { box.replaceWith(a); a.onclick = null };
    } else return;
    e.preventDefault();
    var box = make('div', {className: a.className.replace('vid', 'plays')}, v);
    a.replaceWith(box);
  };
  return a;
}

function newsBox(n) {
  var body = make('div', {className: 'body'}, make('b', {className: 'd', textContent: when(n.at || n.date)}));
  if (n.text) body.append(rich(n.text, true));
  if (n.src) { var m = media(n); if (m) body.append(m) }
  else if (n.pic) body.append(make('img', {src: n.pic, alt: ''}));
  var box = make('div', {className: 'post news'}, make('div', {className: 'from'}, icon(n)), body);
  body.append(rate(n.id));
  if (token && !n.src) body.lastChild.append(killer('news', n.id, box, function () { own = own.filter(function (o) { return o.id !== n.id }) }));
  return box;
}

function drawNews() {
  var seen = {}, N = byId('news-list'), first = !N.firstChild;
  var all = own.concat(polls.map(function (p) { return {id: p.id, at: p.at, poll: p, text: ''} }), live || LENTA_OLD).filter(function (n) { return seen[n.id] ? false : seen[n.id] = true });
  all.sort(function (a, b) { return new Date(b.at || b.date) - new Date(a.at || a.date) });
  var list = all.slice(0, shown).map(function (n) {
    // коробку не трогаем, пока пост не поменялся, иначе видос собьётся
    var k = (n.poll ? JSON.stringify([n.poll.n, n.poll.closed]) : n.text + (n.pic ? 1 : 0) + (n.video ? 1 : 0)) + !!token, b = boxes[n.id];
    if (!b || b.key !== k) {
      b = boxes[n.id] = {key: k, el: n.poll ? pollBox(n.poll) : newsBox(n), fresh: !b && !first && shown === drawNews.was};
    }
    return b;
  });
  drawNews.was = shown;
  // убираем лишние и вставляем новые, остальных не двигаем, а то видос начнётся сначала
  Array.from(N.children).forEach(function (e) { if (!list.some(function (b) { return b.el === e })) e.remove() });
  list.forEach(function (b, i) { if (N.children[i] !== b.el) N.insertBefore(b.el, N.children[i] || null) });
  list.forEach(function (b) { if (b.fresh) { b.fresh = false; unfold(b.el) } });
  byId('more').hidden = all.length <= shown;
}
byId('more').onclick = function () { shown += 8; drawNews() };

function unfold(b) {
  if (calm) return;
  b.animate([{height: 0, opacity: 0, overflow: 'hidden'}, {height: b.offsetHeight + 'px', opacity: 1, overflow: 'hidden'}], {duration: 350, easing: 'ease-out'});
}

// раз в минуту смотрим, не вышло ли что новое
async function pull() {
  if (!works) return;
  try {
    var j = await ask('/');
    own = j.news; polls = j.polls; dev = j.dev; likes = j.likes;
    if (window.poliana) poliana(j.field); else pull.field = j.field;
    var posts = j.items.filter(function (n) { return FROM[n.src] && /^https:\/\//.test(n.url) });
    // если телега молчит, пусть остаются запасные посты
    live = posts.some(function (n) { return n.src === 'tg' }) ? posts : posts.concat(LENTA_OLD);
    drawNews(); drawComments(j.comments); drawDev();
    if (window.zoloto) zoloto(j.heroes || []); else pull.heroes = j.heroes;
    document.querySelectorAll('.like').forEach(function (b) { b.show() });
  } catch (e) {
    console.warn('сервер не ответил', e);
    if (!drawComments.was) byId('comment-list').replaceChildren(make('p', {textContent: 'Комменты не загрузились, обнови страницу.'}));
  }
}
setInterval(function () { if (!document.hidden) { pull(); here() } }, 60000);
document.addEventListener('visibilitychange', function () { if (!document.hidden) { pull(); here() } });

// сколько людей сейчас на сайте
function here() {
  if (!works) return;
  ask('/here', 'POST', {me: me()}).then(function (j) { if (window.svet) svet(j.n) }).catch(function () {});
}
addEventListener('load', here);

// тикток не отдаёт видосы списком, поэтому тут его собственный блок в отдельной рамке
if (TIKTOK) (function () {
  var url = 'https://www.tiktok.com/@' + TIKTOK;
  byId('news-end').append(make('div', {className: 'post news'}, make('div', {className: 'from'}, icon({src: 'tt', url: url})),
    make('div', {className: 'body'}, make('b', {className: 'd', textContent: 'TikTok'}), make('a', {href: url, target: '_blank', rel: 'noopener', textContent: TIKTOK_VIDEO ? 'мой тикток' : 'мой тикток, видосы скоро будут'}))));
  if (TIKTOK_VIDEO) byId('news-end').append(make('iframe', {id: 'tt', src: 'https://www.tiktok.com/embed/@' + TIKTOK, title: 'TikTok', loading: 'lazy', height: 480}));
})();

function commentBox(c) {
  var box = make('div', {className: 'post'}, make('b', {textContent: c.name}), ' ', make('small', {textContent: when(c.at)}), rich(c.text));
  box.append(rate(c.id));
  if (c.reply) box.append(make('div', {className: 'reply'}, make('b', {textContent: 'dristick: '}), c.reply));
  if (token) {
    var b = make('button', {type: 'button', className: 'link', textContent: 'ответить'});
    b.onclick = function () {
      var t = make('textarea', {rows: 2, maxLength: 1000, value: c.reply || ''}), ok = make('button', {type: 'submit', textContent: 'ответить'}), m = make('span', {className: 'msg'});
      var f = make('form', {}, t, ok, m);
      f.onsubmit = async function (e) {
        e.preventDefault();
        try { await setReply(c.id, t.value.trim()); c.reply = t.value.trim(); box.replaceWith(commentBox(c)) } catch (x) { m.textContent = ' не вышло: ' + x.message }
      };
      b.replaceWith(f); ink(t); t.focus();
    };
    box.append(b, ' ', killer('comments', c.id, box));
  }
  return box;
}

function ideaBox(c) {
  var box = make('div', {className: 'post'}, make('b', {textContent: c.name}), ' ', make('small', {textContent: when(c.at)}), rich(c.text));
  box.append(killer('ideas', c.id, box));
  return box;
}

function drawComments(a) {
  var C = byId('comment-list'), k = JSON.stringify(a) + !!token;
  if (k === drawComments.was || C.querySelector('form')) return;
  drawComments.was = k;
  C.replaceChildren(...(a.length ? a.map(commentBox) : [make('p', {textContent: 'Пока никто не написал.'})]));
}

function drawIdeas() {
  ask('/ideas').then(function (j) {
    byId('idea-list').replaceChildren(make('b', {textContent: 'Прислали: ' + j.ideas.length}), ...j.ideas.map(ideaBox));
  }).catch(function (e) { byId('idea-list').textContent = 'Идеи не открылись: ' + e.message });
}

// ---- игры: список и страница каждой

function gameHash(g) { return '#games/' + g.id }
function toGame(g) {
  history.pushState(null, '', g ? gameHash(g) : '#games');
  openTab(location.hash.slice(1));
}
// обычная ссылка, но без перезагрузки
function inner(a, g) { a.onclick = function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (window.sfx) sfx('click'); toGame(g) }; return a }
function getBtn(g) {
  return g.url ? make('a', {className: 'get', href: g.url, target: '_blank', rel: 'noopener', textContent: g.url.includes('itch.io') ? 'скачать на itch.io' : 'открыть'}) : make('b', {textContent: 'в разработке'});
}

byId('game-list').append(...GAMES.map(function (g) {
  var c = cart(g.cover), busy = false;
  tilt(c);
  c.title = 'открыть';
  c.onclick = function () { if (busy) return; busy = true; blow(c); setTimeout(function () { busy = false; toGame(g) }, calm ? 0 : 430) };
  return make('div', {className: 'game'}, c,
    make('p', {}, inner(make('a', {className: 'gname', href: gameHash(g), textContent: g.name}), g)), make('p', {textContent: g.text}),
    make('p', {}, inner(make('a', {href: gameHash(g), textContent: 'открыть страницу игры'}), g)),
    make('small', {textContent: g.info || ''}));
}));

function openGame(id, quiet) {
  var g = GAMES.find(function (x) { return x.id === id }), P = byId('game-page');
  byId('games').hidden = byId('game-list').hidden = !!g;
  P.hidden = !g;
  document.title = g ? g.name + ', dristick' : document.title.replace(/^.*, dristick/, 'dristick');
  if (!g) { P.replaceChildren(); openGame.id = ''; return }
  if (openGame.id === id) return;
  openGame.id = id;
  var c = cart(g.cover), shots = g.shots || [];
  tilt(c); c.title = 'продуть картридж'; c.onclick = function () { blow(c); dispatchEvent(new CustomEvent('produl', {detail: c})) };
  P.replaceChildren(
    make('p', {className: 'back'}, inner(make('a', {href: '#games', textContent: 'все игры'}), null)),
    make('h2', {textContent: g.name}),
    make('div', {className: 'game top'}, c, make('p', {textContent: g.text}), make('p', {}, getBtn(g)), make('small', {textContent: g.info || ''})));
  if (shots.length) P.append(make('h3', {textContent: 'Скрины'}), make('div', {className: 'shots'}, ...shots.map(function (s, i) {
    var b = make('button', {type: 'button', ariaLabel: 'Скрин ' + (i + 1)}, make('img', {src: s, alt: '', loading: 'lazy'}));
    b.onclick = function () { zoomShot(shots, i, b) };
    return b;
  })));
  if (g.about) P.append(make('h3', {textContent: 'Про что'}), ...g.about.map(function (t) { return make('p', {textContent: t}) }));
  if (g.keys) P.append(make('h3', {textContent: 'Управление'}), make('table', {className: 'keys'}, make('tbody', {}, ...g.keys.map(function (k) { return make('tr', {}, make('th', {textContent: k[0]}), make('td', {textContent: k[1]})) }))));
  if (!quiet && !calm) c.animate([{transform: 'translateY(-70px) rotate(-7deg)', opacity: 0}, {transform: 'translateY(6px) rotate(2deg)', opacity: 1, offset: .6}, {transform: 'none'}], {duration: 420, easing: 'ease-out'});
}

// скрин на весь экран: тык листает, мимо или Esc закрывает
function zoomShot(all, i, from) {
  var im = make('img', {alt: ''}), n = make('span'), d = make('div', {id: 'shot'}, im, n, make('button', {type: 'button', textContent: 'закрыть'}));
  function show(k) { i = (k + all.length) % all.length; im.src = all[i]; n.textContent = (i + 1) + ' из ' + all.length }
  function off() { d.remove(); removeEventListener('keydown', key); if (from) from.focus() }
  function key(e) { if (e.key === 'Escape') off(); if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1) }
  d.onclick = function (e) { if (e.target === im) show(i + 1); else off() };
  addEventListener('keydown', key);
  show(i); document.body.append(d); d.lastChild.focus();
  if (!calm) im.animate([{transform: 'scale(.86)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 170, easing: 'ease-out'});
}

openTab(location.hash.slice(1), true);

// ---- формы

var PREVIEW = 'скоро заработает, пока это видишь только ты';

function sender(form, what, done) {
  var f = byId(form), box = f.querySelectorAll('input,textarea'), msg = f.querySelector('.msg'), btn = f.querySelector('button');
  f.onsubmit = async function (e) {
    e.preventDefault();
    var name = box[0].value.trim(), text = box[1].value.trim();
    if (box[2].value || !name || !text) return;
    if (/https?:\/\//i.test(text)) { msg.textContent = 'ссылки нельзя, убери'; return }
    if (/dristi/i.test(name)) { msg.textContent = 'этот ник занят'; return }
    var last = 0; try { last = +localStorage.getItem('last') } catch (x) {}
    if (Date.now() - last < 20000) { msg.textContent = 'не так быстро, подожди 20 секунд'; return }
    btn.disabled = true; msg.textContent = 'отправляю';
    try {
      var c = await add(what, {name: name, text: text, site: box[2].value});
      box[1].value = '';
      try { localStorage.setItem('last', Date.now()); localStorage.setItem('nick', name) } catch (x) {}
      msg.textContent = works ? 'готово' : PREVIEW;
      done(c);
      pop(btn);
    } catch (x) { msg.textContent = x.message }
    btn.disabled = false;
  };
  try { box[0].value = localStorage.getItem('nick') || '' } catch (x) {}
}
sender('f-comment', 'comments', function (c) {
  var C = byId('comment-list');
  if (!C.querySelector('.post')) C.replaceChildren();
  var b = commentBox(c);
  C.prepend(b);
  unfold(b);
});
sender('f-idea', 'ideas', function (c) { if (token) byId('idea-list').append(ideaBox(c)) });

// картинку ужимаем, чтобы влезла в базу
async function squeeze(file) {
  var im = await createImageBitmap(file);
  for (var w = 900, q = .8; ; w *= .8, q -= .05) {
    var k = Math.min(1, w / im.width), c = make('canvas', {width: Math.round(im.width * k), height: Math.round(im.height * k)}), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    var s = c.toDataURL('image/jpeg', Math.max(.4, q));
    if (s.length < 220000 || w < 200) return s;
  }
}

byId('f-news').onsubmit = async function (e) {
  e.preventDefault();
  var msg = this.querySelector('.msg'), t = byId('news-text'), p = byId('news-pic');
  if (!t.value.trim()) return;
  msg.textContent = 'публикую';
  try {
    var d = {text: t.value.trim()};
    if (p.files[0]) d.pic = await squeeze(p.files[0]);
    own.unshift(await add('news', d)); drawNews();
    this.reset(); msg.textContent = 'готово, новость на сайте';
  } catch (x) { msg.textContent = 'не вышло: ' + x.message }
};

byId('poll-open').onclick = function () { var f = byId('f-poll'); f.hidden = !f.hidden; this.textContent = f.hidden ? 'сделать опрос' : 'не надо опрос'; if (!f.hidden) byId('poll-q').focus() };
byId('f-poll').onsubmit = async function (e) {
  e.preventDefault();
  var msg = this.querySelector('.msg'), o = byId('poll-o').value.split('\n').map(function (s) { return s.trim() }).filter(Boolean);
  if (o.length < 2) { msg.textContent = 'нужно хотя бы два варианта'; return }
  if (o.length > 8) { msg.textContent = 'вариантов до восьми'; return }
  try { polls.unshift(await ask('/polls', 'POST', {q: byId('poll-q').value, opts: o})); this.reset(); this.hidden = true; byId('poll-open').textContent = 'сделать опрос'; msg.textContent = ''; drawNews() }
  catch (x) { msg.textContent = 'не вышло: ' + x.message }
};

byId('f-dev').onsubmit = async function (e) {
  e.preventDefault();
  var msg = this.querySelector('.msg'), f = byId('dev-pic').files[0], d = {name: byId('dev-name').value, done: +byId('dev-done').value, text: byId('dev-text').value};
  msg.textContent = 'записываю';
  try {
    if (f) d.pic = await squeeze(f);
    dev.unshift(await ask('/dev', 'POST', d)); byId('dev-text').value = ''; byId('dev-pic').value = ''; msg.textContent = 'готово'; drawDev();
  } catch (x) { msg.textContent = 'не вышло: ' + x.message }
};

byId('field-clear').onclick = async function () {
  if (!confirm('Убрать все клеверы с поляны? Вернуть не получится.')) return;
  try { await ask('/field', 'DELETE'); if (window.poliana) poliana({n: 0, c: []}); pull() } catch (x) { alert(x.message) }
};

// ---- вход для меня

// если сайт засунули в рамку на чужой странице, вход прячем
if (top !== self) byId('in').hidden = true;

byId('in').onclick = function (e) {
  e.preventDefault();
  if (token) { ask('/logout', 'POST', {}).catch(function () {}).then(function () { location.reload() }); return }
  byId('f-login').hidden = !byId('f-login').hidden;
};

// из пароля делаем длинный ключ прямо в браузере, сам пароль никуда не уходит
async function strong(pass) {
  var e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pass), 'PBKDF2', false, ['deriveBits']);
  var b = await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('dristick.github.io'), iterations: 400000}, k, 256);
  return Array.from(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0') }).join('');
}

var code = (location.hash.match(/^#setup=(\w+)$/) || [])[1];
if (code) { // одноразовая ссылка, чтобы задать пароль
  history.replaceState(null, '', location.pathname);
  var L = byId('f-login');
  L.hidden = false;
  L.prepend(make('p', {textContent: 'Придумай пароль, от 10 символов. Его знаешь только ты.'}));
  byId('l-pass').autocomplete = byId('l-again').autocomplete = 'new-password';
  byId('l-pass').minLength = 10;
  byId('l-again').hidden = false; byId('l-again').required = true;
  L.querySelector('button').textContent = 'сохранить пароль';
  addEventListener('load', function () { L.scrollIntoView({block: 'center', behavior: 'instant'}); byId('l-pass').focus({preventScroll: true}) });
}

byId('f-login').onsubmit = async function (e) {
  e.preventDefault();
  var msg = this.querySelector('.msg'), p = byId('l-pass').value;
  if (!works) { msg.textContent = 'сервер ещё не подключён'; return }
  if (code && p !== byId('l-again').value) { msg.textContent = 'пароли не совпали'; return }
  msg.textContent = 'секунду';
  try {
    token = (await ask(code ? '/setup' : '/login', 'POST', code ? {code: code, key: await strong(p)} : {key: await strong(p)})).token;
    code = ''; msg.textContent = ''; this.reset(); this.hidden = true;
    byId('in').textContent = 'выйти'; document.body.classList.add('admin');
    if (dev[0]) { byId('dev-name').value = dev[0].name; byId('dev-done').value = dev[0].done }
    pull(); drawIdeas(); goTab('news');
  } catch (x) { msg.textContent = x.message }
};

drawNews();
if (!works) { drawComments([]); drawDev() }
pull();
