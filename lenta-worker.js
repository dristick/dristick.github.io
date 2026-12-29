// Сборщик ленты для сайта. Живёт на Cloudflare Workers
// Ходит в телеграм и ютуб и отдаёт сайту свежие посты одним списком

const TELEGRAM = 'dristidev';
const YOUTUBE = 'UCgKBAQCLrFmGXlQrdEDRSew';

// эти посты из телеги на сайт не попадут: номера и слова
const HIDE = [64, 65, 66, 68, 70, 71, 72];
const HIDE_WORDS = /день рожд|дн[её]м рожд|днюх|(^|\s)др(\s|[.,!)]|$)|исполнил\S* \d|мне \d+ (год|лет)/i;

const FRESH = 60; // как часто заглядывать в соцсети, в секундах
let saved = {tg: [], yt: []}, savedAt = 0;

export default {
  async fetch(request) {
    const head = {'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=30'};
    if (request.method !== 'GET') return new Response('{}', {status: 405, headers: head});
    const status = {};
    if (Date.now() - savedAt > FRESH * 1000) {
      await Promise.all([
        take('tg', 'https://t.me/s/' + TELEGRAM, telegram, status),
        take('yt', 'https://www.youtube.com/feeds/videos.xml?channel_id=' + YOUTUBE, youtube, status)
      ]);
      savedAt = Date.now();
    }
    const items = [...saved.tg, ...saved.yt].sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 40);
    return new Response(JSON.stringify({items, status}), {headers: head});
  }
};

// если соцсеть не ответила, остаётся то, что было
async function take(name, url, read, status) {
  try {
    const r = await fetch(url, {headers: {'Accept-Language': 'ru,en;q=0.8'}, cf: {cacheTtl: FRESH, cacheEverything: true}});
    if (!r.ok) throw Error('ответ ' + r.status);
    const posts = read(await r.text());
    if (posts.length) saved[name] = posts;
    status[name] = 'ок, постов: ' + posts.length;
  } catch (e) { status[name] = 'не вышло: ' + e.message }
}

function telegram(html) {
  const out = [];
  for (const p of html.split('tgme_widget_message_wrap').slice(1)) {
    const id = +(p.match(/data-post="[^"\/]+\/(\d+)"/) || [])[1];
    if (!id || HIDE.includes(id) || /service_message|tgme_widget_message_forwarded_from/.test(p)) continue;
    const text = clean((p.match(/js-message_text[^>]*>([\s\S]*?)<\/div>/) || [])[1] || '');
    if (HIDE_WORDS.test(text)) continue;
    const video = pick(p, /<video[^>]+src="([^"]+)"/), thumb = pick(p, /tgme_widget_message_video_thumb"[^>]*url\(['"]?([^'")]+)/);
    const pic = thumb || pick(p, /tgme_widget_message_photo_wrap[^>]*url\(['"]?([^'")]+)/) || pick(p, /link_preview_(?:right_)?image"[^>]*url\(['"]?([^'")]+)/);
    const times = [...p.matchAll(/datetime="([^"]+)"/g)];
    if (!times.length || !text && !pic && !video) continue;
    const post = {src: 'tg', id: 'tg' + id, url: 'https://t.me/' + TELEGRAM + '/' + id, date: new Date(times[times.length - 1][1]).toISOString(), text};
    if (pic) post.pic = pic;
    if (thumb || video) post.play = true;
    if (video) post.video = video;
    out.push(post);
  }
  return out;
}

function youtube(xml) {
  return xml.split('<entry>').slice(1).map(e => {
    const id = pick(e, /<yt:videoId>([^<]+)/), short = /youtube\.com\/shorts\//.test(e);
    return {src: 'yt', id: 'yt' + id, url: short ? 'https://www.youtube.com/shorts/' + id : 'https://www.youtube.com/watch?v=' + id, date: new Date(pick(e, /<published>([^<]+)/)).toISOString(), text: pick(e, /<title>([^<]*)/), pic: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg', play: true, yt: id, tall: short};
  });
}

function pick(s, re) { const m = s.match(re); return m ? decode(m[1]) : '' }

function clean(h) {
  return decode(h.replace(/<br\s*\/?>/g, '\n').replace(/<a [^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (m, href, t) => {
    t = t.replace(/<[^>]+>/g, '');
    return !/^https?:/.test(href) || /^[#@]/.test(t) ? t : /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/|$)/.test(t.trim()) ? href : t + ' ' + href;
  }).replace(/<[^>]+>/g, '')).trim();
}

function decode(s) {
  return s.replace(/&#(x?)([0-9a-f]+);/gi, (m, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}
