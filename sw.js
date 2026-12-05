/*
 * Service Worker：ホーム画面に追加したとき（PWA）に、オフラインでも最後まで遊べるようにする
 *
 *  画面と仕組み（index.html・*.js・manifest） … ネット優先。つながれば常に最新を使い、保存もしておく。
 *                                             2.5秒たっても返事がない・つながらないときは保存分を使う
 *  絵など（assets/ ほか）                     … 保存分を優先（一度読んだら次からは通信しない）。
 *                                             起動のたびに「変わったか」だけを軽く確かめ（ETag）、変わっていれば次の起動から新しい絵になる
 *  書体（Google Fonts）                       … 保存分を優先し、CSS は裏で更新
 *
 *  まだ見ていない場面の絵と、シナリオの文字を含む書体ファイルも、タイトル画面が出たあとに
 *  index.html から頼まれて裏で保存する（message "warm"）。
 *  VERSION を上げると、保存分をすべて捨てて取り直す（仕組みを大きく変えたときに）。
 */
const VERSION = "v1";
const CACHE = `ron-ec-${VERSION}`;
const NET_TIMEOUT = 2500;                  // ネット優先のとき、保存分に切り替えるまでの待ち時間（ミリ秒）

const CORE = [                             // インストール時に必ず保存するもの（これだけでタイトルまで出る）
  "index.html", "scenario.js", "sound.js", "manifest.webmanifest",
  "assets/bg/title.png",
  "assets/pwa/icon-192.png", "assets/pwa/icon-512.png", "assets/pwa/maskable-512.png",
  "assets/pwa/apple-touch-icon.png", "assets/pwa/favicon-32.png"
];

const SCOPE = self.registration.scope;     // 例 https://nobbytasso.github.io/ron-ec-game2/
const inflight = new Map();                // 取りに行っている途中のもの（同じ絵を二重に落とさない）
const MATCH = { ignoreVary: true };        // Google Fonts などの Vary で取り出せなくならないように

// 保存するときの名前：?t=… などの検索部分を落とし、「…/」は「…/index.html」にそろえる
function keyOf(url) {
  const u = new URL(url, SCOPE);
  u.search = ""; u.hash = "";
  if (u.pathname.endsWith("/")) u.pathname += "index.html";
  return u.href;
}

// ---------------------------------------------------------------- install / activate
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(CORE.map((p) => new Request(new URL(p, SCOPE), { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("ron-ec-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// ---------------------------------------------------------------- fetch
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (!req.url.startsWith(SCOPE)) return;
    if (req.headers.has("range")) return;  // 音声ファイルの部分読み込みはブラウザに任せる
    if (url.pathname.includes("/assets/pwa/screenshot-")) return;   // インストール画面の見本はゲームでは使わない
    const key = keyOf(req.url);
    if (req.mode === "navigate" || /\.(html|js|mjs|json|webmanifest)$/i.test(new URL(key).pathname)) {
      networkFirst(e, key);
    } else {
      e.respondWith(cacheFirst(req, key));
    }
  } else if (url.hostname === "fonts.googleapis.com") {
    staleWhileRevalidate(e);
  } else if (url.hostname === "fonts.gstatic.com") {
    e.respondWith(cacheFirst(req, req.url));
  }
});

// ネット優先：最新を取りに行き、遅い・つながらないときは保存分
function networkFirst(e, key) {
  const req = e.request;
  let stored = Promise.resolve();
  const net = fetch(req).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      stored = caches.open(CACHE).then((c) => c.put(key, copy));
    }
    return res;
  });
  e.waitUntil(net.then(() => stored, () => {}).catch(() => {}));   // 保存分で答えたあとも、最新の保存は続ける

  e.respondWith((async () => {
    const cached = (await caches.match(key, MATCH)) ||
                   (req.mode === "navigate" ? await caches.match(keyOf(SCOPE), MATCH) : undefined);
    const fresh = net.then((res) => (res.ok || !cached ? res : cached),
                           (err) => { if (cached) return cached; throw err; });
    if (!cached) return fresh;
    return Promise.race([fresh, new Promise((ok) => setTimeout(ok, NET_TIMEOUT, cached))]);
  })());
}

// 取りに行って保存する（同じものを同時に頼まれたら1回だけ）。結果は HTTP ステータス
function fetchAndStore(key, req) {
  if (inflight.has(key)) return inflight.get(key);
  const p = fetch(req || key)
    .then(async (res) => {
      if (res.ok || res.type === "opaque") await (await caches.open(CACHE)).put(key, res.clone());
      return res.status;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

// 保存分を優先
async function cacheFirst(req, key) {
  const hit = await caches.match(key, MATCH);
  if (hit) return hit;
  const status = await fetchAndStore(key, req);           // つながらなければここで失敗（＝絵の読み込み失敗。ゲームは次の候補へ）
  return (await caches.match(key, MATCH)) || new Response(null, { status: status >= 200 ? status : 504 });
}

// 保存分ですぐ答え、裏で更新（Google Fonts の CSS）
function staleWhileRevalidate(e) {
  const req = e.request;
  const net = fetch(req).then(async (res) => {
    if (res.ok || res.type === "opaque") await (await caches.open(CACHE)).put(req, res.clone());
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(caches.match(req, MATCH).then((hit) => hit || net));
}

// ---------------------------------------------------------------- warm: シナリオに出てくる絵と文字を先に保存しておく
// タイトル画面が出たあと index.html から { type: "warm", urls: [絵…], font: 書体のCSS, text: 使う文字 } が届く
// 絵：保存済みのものは ETag で「変わったか」だけ確かめる
// 書体：Google Fonts は文字の範囲ごとにファイルが分かれているので、シナリオの文字を含むファイルだけを保存する
self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.type !== "warm") return;
  e.waitUntil(Promise.all([
    Array.isArray(d.urls) ? warmPictures(d.urls) : null,
    d.font ? warmFont(d.font, String(d.text || "")).catch(() => {}) : null
  ]));
});

// fn を n 本ずつ並べて順に（遊んでいる画面の読み込みを邪魔しない）。失敗したものは次の起動でまた試す
async function pool(items, n, fn) {
  let i = 0;
  const worker = async () => { while (i < items.length) { const it = items[i++]; try { await fn(it); } catch (err) { /* オフラインなど */ } } };
  await Promise.all(Array.from({ length: n }, worker));
}

function warmPictures(urls) {
  return pool([...new Set(urls.map((u) => keyOf(u)).filter((k) => k.startsWith(SCOPE)))], 2, refresh);
}

async function refresh(key) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(key, MATCH);
  if (!hit) return fetchAndStore(key);
  const etag = hit.headers.get("ETag"), modified = hit.headers.get("Last-Modified");
  if (!etag && !modified) return;
  const headers = etag ? { "If-None-Match": etag } : { "If-Modified-Since": modified };
  const res = await fetch(key, { headers, cache: "no-store" });
  if (res.status === 200) await cache.put(key, res);     // 304（変わっていない）なら何もしない
}

async function warmFont(cssUrl, text) {
  const cache = await caches.open(CACHE);
  let res = null;
  try { res = await fetch(cssUrl, { mode: "cors", credentials: "omit" }); } catch (err) { /* CORS 不可・オフライン */ }
  if (!res || !res.ok) {                                   // 中身を読めない：CSS だけ保存（文字は遊んだ分だけ保存される）
    if (!(await cache.match(cssUrl, MATCH))) await fetchAndStore(cssUrl, new Request(cssUrl, { mode: "no-cors" }));
    return;
  }
  const css = await res.clone().text();
  await cache.put(cssUrl, res);
  const codes = [...new Set([...text].map((ch) => ch.codePointAt(0)))];
  const files = [];
  for (const face of css.match(/@font-face\s*{[^}]*}/g) || []) {
    const src = /url\(\s*['"]?([^'")]+)['"]?\s*\)/.exec(face);
    if (!src) continue;
    const range = /unicode-range\s*:\s*([^;}]+)/i.exec(face);
    if (!range || codes.some((c) => inRange(c, range[1]))) files.push(new URL(src[1], cssUrl).href);
  }
  await pool([...new Set(files)], 3, async (url) => {
    if (!(await cache.match(url, MATCH))) await fetchAndStore(url, new Request(url, { mode: "cors", credentials: "omit" }));
  });
}

// unicode-range（"U+3000-303f, U+30a0-30ff, U+4??"）に文字コード c が入るか
function inRange(c, ranges) {
  return ranges.split(",").some((r) => {
    const m = /U\+([0-9a-f?]+)(?:-([0-9a-f]+))?/i.exec(r.trim());
    if (!m) return false;
    const lo = parseInt(m[1].replace(/\?/g, "0"), 16);
    const hi = m[2] ? parseInt(m[2], 16) : parseInt(m[1].replace(/\?/g, "f"), 16);
    return c >= lo && c <= hi;
  });
}
