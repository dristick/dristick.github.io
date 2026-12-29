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

// Боб выглядывает внизу страницы и прячется, если подойти
(function () {
  var b = byId('peek'), t, near = false;
  function soon(ms) {
    clearTimeout(t);
    t = setTimeout(function () { b.style.left = 50 + Math.random() * 24 + '%'; b.classList.add('up') }, ms);
  }
  function hide() {
    if (!b.classList.contains('up')) return;
    b.classList.remove('up');
    if (window.sfx) sfx('thud');
    soon(3500 + Math.random() * 4000);
  }
  new IntersectionObserver(function (e) {
    near = e[0].isIntersecting;
    if (near) soon(1200); else { clearTimeout(t); b.classList.remove('up') }
  }).observe(byId('hole'));
  b.onclick = hide;
  addEventListener('pointermove', function (e) {
    if (!near || e.pointerType !== 'mouse') return;
    var r = b.getBoundingClientRect();
    if (Math.hypot(e.clientX - r.left - 42, e.clientY - r.top - 30) < 95) hide();
  }, {passive: true});
})();

// ---- вкладки: открыта только одна, остальное не мешает

var TABS = ['news', 'games', 'comments', 'ideas', 'me'], wide = matchMedia('(min-width: 641px)'), tab = '';

function openTab(name, quiet) {
  if (TABS.indexOf(name) < 0 || name === 'me' && wide.matches) name = 'news'; // на компе "кто я" и так сбоку
  var from = TABS.indexOf(tab), to = TABS.indexOf(name), menu = byId('menu');
  if (name !== tab) {
    tab = document.body.dataset.tab = name;
    document.querySelectorAll('.tab').forEach(function (t) { t.hidden = t.id !== 'tab-' + name });
    menu.querySelectorAll('a').forEach(function (a) {
      if (a.hash === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (!quiet && !calm) {
      var d = to > from ? 26 : -26, el = name === 'me' ? byId('side') : byId('tab-' + name);
      el.animate([{transform: 'translateX(' + d + 'px)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 190, easing: 'ease-out'});
      menu.querySelector('[aria-current] i').animate([{transform: 'none'}, {transform: 'translateY(2px) scale(1.15,.8)', offset: .2}, {transform: 'translateY(-11px) scale(.92,1.1) rotate(' + d / 2 + 'deg)', offset: .5}, {transform: 'translateY(0) scale(1.12,.86)', offset: .8}, {transform: 'none'}], {duration: 420});
    }
  }
  // если пролистал ниже кнопок, возвращаемся к началу вкладки
  var y = byId('stage').offsetTop + byId('stage').offsetHeight;
  if (!quiet && scrollY > y) scrollTo({top: y, behavior: 'instant'});
}
byId('menu').onclick = function (e) {
  var a = e.target.closest('a');
  if (!a) return;
  e.preventDefault();
  if (window.sfx) sfx('click');
  if (a.hash.slice(1) !== tab) history.pushState(null, '', a.hash);
  openTab(a.hash.slice(1));
};
// с шапки: открыть вкладку и доехать до неё
function goTab(name) {
  openTab(name, true);
  scrollTo({top: byId('stage').offsetTop + byId('stage').offsetHeight, behavior: calm ? 'auto' : 'smooth'});
}
addEventListener('popstate', function () { openTab(location.hash.slice(1), true) });
wide.addEventListener('change', function () { if (tab === 'me') openTab('news', true) });
openTab(location.hash.slice(1), true);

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
  if (token && !n.src) body.append(killer('news', n.id, box, function () { own = own.filter(function (o) { return o.id !== n.id }) }));
  return box;
}

function drawNews() {
  var seen = {}, N = byId('news-list'), first = !N.firstChild;
  var all = own.concat(live || LENTA_OLD).filter(function (n) { return seen[n.id] ? false : seen[n.id] = true });
  all.sort(function (a, b) { return new Date(b.at || b.date) - new Date(a.at || a.date) });
  var list = all.slice(0, shown).map(function (n) {
    // коробку не трогаем, пока пост не поменялся, иначе видос собьётся
    var k = n.text + (n.pic ? 1 : 0) + (n.video ? 1 : 0) + !!token, b = boxes[n.id];
    if (!b || b.key !== k) {
      b = boxes[n.id] = {key: k, el: newsBox(n), fresh: !b && !first && shown === drawNews.was};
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
    own = j.news;
    var posts = j.items.filter(function (n) { return FROM[n.src] && /^https:\/\//.test(n.url) });
    // если телега молчит, пусть остаются запасные посты
    live = posts.some(function (n) { return n.src === 'tg' }) ? posts : posts.concat(LENTA_OLD);
    drawNews(); drawComments(j.comments);
  } catch (e) {
    console.warn('сервер не ответил', e);
    if (!drawComments.was) byId('comment-list').replaceChildren(make('p', {textContent: 'Комменты не загрузились, обнови страницу.'}));
  }
}
setInterval(function () { if (!document.hidden) pull() }, 60000);
document.addEventListener('visibilitychange', function () { if (!document.hidden) pull() });

// тикток не отдаёт видосы списком, поэтому тут его собственный блок в отдельной рамке
if (TIKTOK) (function () {
  var url = 'https://www.tiktok.com/@' + TIKTOK;
  byId('news-end').append(make('div', {className: 'post news'}, make('div', {className: 'from'}, icon({src: 'tt', url: url})),
    make('div', {className: 'body'}, make('b', {className: 'd', textContent: 'TikTok'}), make('a', {href: url, target: '_blank', rel: 'noopener', textContent: TIKTOK_VIDEO ? 'мой тикток' : 'мой тикток, видосы скоро будут'}))));
  if (TIKTOK_VIDEO) byId('news-end').append(make('iframe', {id: 'tt', src: 'https://www.tiktok.com/embed/@' + TIKTOK, title: 'TikTok', loading: 'lazy', height: 480}));
})();

function commentBox(c) {
  var box = make('div', {className: 'post'}, make('b', {textContent: c.name}), ' ', make('small', {textContent: when(c.at)}), rich(c.text));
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

byId('game-list').append(...GAMES.map(function (g) {
  var c = cart(g.cover);
  c.title = 'продуть картридж';
  c.onclick = function () { blow(c) };
  tilt(c);
  return make('div', {className: 'game'}, c,
    make('p', {}, make('b', {textContent: g.name})), make('p', {textContent: g.text}),
    make('p', {}, g.url ? make('a', {href: g.url, textContent: g.url.includes('itch.io') ? 'скачать на itch.io' : 'открыть'}) : 'в разработке'),
    make('small', {textContent: g.info || ''}));
}));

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
    pull(); drawIdeas(); goTab('news');
  } catch (x) { msg.textContent = x.message }
};

drawNews();
if (!works) drawComments([]);
pull();
