/* NachtSCHICHT - sw.js: offline. The app files are stored at installation; a new version replaces them.
   VERSION, STAND and the list are written by tools\Update-Dateilisten.ps1 - do not edit by hand. */
var VERSION = '1.0.3';
var STAND = 'cbcb8c40fb';
var KERN = 'nachtschicht-' + VERSION + '-' + STAND;
var LISTE = [
    /* LISTE-ANFANG */
    './',
    'css/app.css',
    'img/app-120.png',
    'img/app-152.png',
    'img/app-167.png',
    'img/app-180.png',
    'img/app-192.png',
    'img/app-512.png',
    'img/app-maske-512.png',
    'js/automat.js',
    'js/bau.js',
    'js/buehne.js',
    'js/eingabe.js',
    'js/ergebnis.js',
    'js/figuren.js',
    'js/frisch.js',
    'js/gebaeude.js',
    'js/haupt.js',
    'js/haus.js',
    'js/ikonen.js',
    'js/kern.js',
    'js/licht.js',
    'js/meer.js',
    'js/modelle.js',
    'js/nachbild.js',
    'js/naechte.js',
    'js/nutzung-app.js',
    'js/nutzung.js',
    'js/physik.js',
    'js/regeln.js',
    'js/teilchen.js',
    'js/texte.js',
    'js/tilda.js',
    'js/ton.js',
    'js/ui.js',
    'kukifex.json',
    'lib/rapier-LICENSE.txt',
    'lib/rapier.js',
    'lib/three-LICENSE.txt',
    'lib/three.core.js',
    'lib/three.module.js',
    'manifest.webmanifest'
    /* LISTE-ENDE */
];

self.addEventListener('install', function (ev) {
    ev.waitUntil(caches.open(KERN).then(function (c) { return c.addAll(LISTE.map(function (u) { return new Request(u, { cache: 'reload' }); }));   // past the browser cache: never mix files of two versions
    }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (ev) {
    ev.waitUntil(caches.keys().then(function (namen) {
        return Promise.all(namen.map(function (n) { return n !== KERN && n.indexOf('nachtschicht-') === 0 ? caches.delete(n) : null; }));
    }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (ev) {
    var anfrage = ev.request;
    if (anfrage.method !== 'GET') { return; }
    var url = new URL(anfrage.url);
    if (url.origin !== self.location.origin || /\/sw\.js$/.test(url.pathname)) { return; }      // sw.js = the question for a new version
    ev.respondWith(caches.open(KERN).then(function (c) { return c.match(anfrage, { ignoreSearch: true }).then(function (treffer) {
        if (treffer) { return treffer; }
        return fetch(anfrage).then(function (antwort) {
            if (antwort && antwort.status === 200 && antwort.type === 'basic' && url.pathname.indexOf('/tests/') < 0) { c.put(anfrage, antwort.clone()); }
            return antwort;
        });
    }); }));
});
