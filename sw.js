/* sw.js - makes the app work offline */
var CACHE = "dat-v17";
var SHELL = ["./", "index.html", "style.css", "content.js", "content2.js", "content3.js", "content4.js", "map8.js", "deep8.js", "rev8.js", "lap9.js", "engine.js", "app.js", "round3.js", "round4.js", "round5.js", "round6.js", "round7a.js", "round7b.js", "round7c.js", "round8a.js", "round8b.js", "round9a.js", "round9b.js", "round10.js", "round10b.js", "sqlbank11.js", "round11.js", "manifest.json", "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== "dat-cdn"; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var url = e.request.url;
  if (e.request.method !== "GET") return;
  if (url.indexOf("cdn.jsdelivr.net") >= 0 || url.indexOf("cdnjs.cloudflare.com") >= 0) {
    /* SQL and Python engines: download once, then use the saved copy */
    e.respondWith(caches.open("dat-cdn").then(function (c) {
      return c.match(e.request).then(function (hit) {
        return hit || fetch(e.request).then(function (r) { if (r.ok) c.put(e.request, r.clone()); return r; });
      });
    }));
    return;
  }
  /* App files: try the network first (so updates arrive), fall back to the saved copy offline */
  /* App files: try the network first (so updates arrive), fall back to the saved copy offline */
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
    return r;
  }).catch(function () { return caches.match(e.request).then(function (hit) { return hit || caches.match("index.html"); }); }));
});
