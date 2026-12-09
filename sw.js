/* sw.js - Data Analyst Trainer service worker.
   Network-first for the app's own files (always gets the newest index.html and scripts when online),
   cache fallback when offline or the network is slow, cache-first for CDN files (SQL and Python engines).
   After any change on GitHub: raise the number in CACHE below. */
var CACHE = "dat-v18";
var SHELL = ["./", "index.html", "style.css", "content.js", "content2.js", "content3.js", "content4.js", "map8.js", "deep8.js", "rev8.js", "lap9.js", "engine.js", "app.js", "round3.js", "round4.js", "round5.js", "round6.js", "round7a.js", "round7b.js", "round7c.js", "round8a.js", "round8b.js", "round9a.js", "round9b.js", "round10.js", "round10b.js", "sqlbank11.js", "round11.js", "manifest.json", "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return fetch(u, { cache: "reload" }).then(function (r) { if (r && r.ok) return c.put(u, r); }).catch(function () {});
    }));
  }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k.indexOf("dat") === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function fromCache(req) {
  return caches.match(req, { ignoreSearch: true }).then(function (r) {
    if (r) return r;
    if (req.mode === "navigate") return caches.match("index.html");
    return null;
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);

  /* CDN files (sql.js, Pyodide): cache-first, so practice works offline */
  if (url.origin !== self.location.origin) {
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res && (res.ok || res.type === "opaque")) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); }
        return res;
      });
    }));
    return;
  }

  /* The app's own files: network-first with a 4-second fallback to the saved copy */
  e.respondWith(new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done && r) { done = true; resolve(r); } }
    var timer = setTimeout(function () { fromCache(req).then(finish); }, 4000);
    fetch(req.url, { cache: "no-cache" }).then(function (res) {
      clearTimeout(timer);
      if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); }
      finish(res);
    }).catch(function () {
      clearTimeout(timer);
      fromCache(req).then(function (r) { finish(r || new Response("Offline and not saved yet", { status: 503, headers: { "Content-Type": "text/plain" } })); });
    });
  }));
});
