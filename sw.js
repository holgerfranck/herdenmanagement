// SPDX-License-Identifier: GPL-3.0-or-later
// Urheber: Holger Franck
// Offline-Cache: erst Netz, bei Fehler Cache (so kommen Updates sofort an).
const C = 'herde-v1', DATEIEN = ['./', 'index.html', 'style.css', 'logic.js', 'app.js', 'manifest.webmanifest', 'icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(DATEIEN))));
self.addEventListener('fetch', e => e.respondWith(
  fetch(e.request).then(r => { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request))
));
