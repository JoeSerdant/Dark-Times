// Service worker hry (1.0): hra i verze lite fungují po prvním načtení i bez internetu a dají se nainstalovat jako aplikace.
// Šablona – build (plugin v `vite.config.js`) doplní verzi a seznam souborů k předem uložení a vydá ji jako `dist/sw.js`.
// Stránky (HTML, manifesty) jdou ze sítě napřed, aby se po nasazení hned načetla nová verze; bez sítě se vezmou z mezipaměti.
// Soubory s otiskem v názvu (skripty, styly, písma, ikony) se nemění, proto mezipaměť napřed. Stará mezipaměť (stejné hry) se po aktivaci smaže.
/* eslint-env serviceworker */
const VERSION = '__VERSION__';
const PRECACHE = '__PRECACHE__';
/** Lite se registruje zvlášť s rozsahem `lite.html`: uloží si jen svoje soubory (telefon nestahuje ~6 MB plné hry) a má vlastní mezipaměť. */
const LITE = typeof self !== 'undefined' && !!self.registration && /lite\.html$/.test(self.registration.scope || '');
const PREFIX = LITE ? 'darktimes-lite-' : 'darktimes-full-';
const CACHE = PREFIX + VERSION;

/** Soubory k předem uložení: plná hra vše, lite jen `lite.html`, svůj manifest a ikony. */
export function precacheFor(list, lite) {
  return lite ? list.filter((u) => /^\.\/lite[.-]/.test(u)) : list;
}

/** Je požadavek stránka (síť napřed)? */
export function isPage(req, url) {
  return req.mode === 'navigate' || /\.(html|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');
}

/** Uloží úspěšnou odpověď do mezipaměti (chyba zápisu hru nezastaví). */
function keep(req, res) {
  if (res && res.ok && res.type !== 'opaque') {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
  }
  return res;
}

/** Odpověď na požadavek: stránky ze sítě napřed, ostatní z mezipaměti napřed. */
export function respond(req) {
  const url = new URL(req.url);
  if (isPage(req, url)) {
    return fetch(req).then((res) => keep(req, res)).catch(() => caches.match(req, { ignoreSearch: true, ignoreVary: true })
      .then((hit) => hit || caches.match(url.pathname.endsWith('lite.html') ? './lite.html' : './', { ignoreVary: true })));
  }
  return caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => keep(req, res)));
}

if (typeof self !== 'undefined' && typeof self.addEventListener === 'function' && typeof caches !== 'undefined') {
  self.addEventListener('install', (e) => {
    const list = precacheFor(Array.isArray(PRECACHE) ? PRECACHE : [], LITE);
    e.waitUntil(caches.open(CACHE)
      .then((c) => Promise.all(list.map((u) => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting()));
  });
  self.addEventListener('activate', (e) => {
    e.waitUntil(caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()));
  });
  self.addEventListener('fetch', (e) => {
    const req = e.request;
    if (req.method !== 'GET') return;
    if (new URL(req.url).origin !== self.location.origin) return;
    e.respondWith(respond(req));
  });
}
