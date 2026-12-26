/*! © 2026 Ahmed Karachi (قراشي أحمد). All rights reserved. https://berguemzina-eng.github.io/Midhana-App/rights.html */
/* The screen goes on working when the internet goes. What is new is seen the next time it is opened. */
var KEEP = "midhana-tv-3", FILES = ["m.html", "m.js", "tv.html", "tv.js", "tv-core.js", "tv-data.js", "tv-fajr.mp3", "fonts/fonts.css", "fonts/plex400.woff", "fonts/plex600.woff"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(KEEP).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url), name = u.pathname.split("/").pop();
  if (u.origin !== location.origin || e.request.method !== "GET" || !/^(m|m\.html|m\.js|tv|tv\.html|tv\.js|tv-core\.js|tv-data\.js|fonts\.css|.*\.woff)$/.test(name)) return;
  var key = name === "tv" ? "tv.html" : name === "m" ? "m.html" : e.request;
  e.respondWith(fetch(e.request).then(function (r) { if (r.ok) { var k = r.clone(); caches.open(KEEP).then(function (c) { c.put(key, k); }); } return r; }).catch(function () { return caches.match(key, { ignoreSearch: true }); }));
});
