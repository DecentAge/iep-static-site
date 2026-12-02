// Statistikwerk - Webstatistik ohne Cookies. https://statistikwerk.ch
// Lesbare Quelle des Zählskripts; ausgeliefert wird public/s.js, verkleinert mit «npm run build:tracker» (seit 0.92.0).
// Die Startseite verspricht «Script unter 2 KB» (geprüft in OwnVisitsTest).
(function (w, d) {
  'use strict';
  // ?site= für Script-Tags (ePages)
  var sc = d.currentScript, U = sc && sc.src && new URL(sc.src), site = U && (sc.dataset.site || U.searchParams.get('site'));
  if (!site) return;
  var o = U.origin, api = sc.dataset.api || o + '/e.php', nav = w.navigator, L = w.location, H = w.history, last;

  // #statistikwerk-ignore=Schlüssel: nicht zählen
  var K = 'statistikwerk_ignore', m = L.hash.match(/^#statistikwerk-ignore=(\w+)/);
  try {
    if (m || w[K]) {
      if (!w[K]) {
        w[K] = 1;
        H.replaceState(null, '', L.href.split('#')[0]);
        var x = d.createElement('script');
        x.src = o + '/api/i.js?k=' + m[1];
        d.head.appendChild(x);
      }
      return;
    }
    if (w.localStorage[K] === '1') return;
  } catch (e) {}

  function post(o) {
    var b = JSON.stringify(o);
    try { if (!(nav.sendBeacon && nav.sendBeacon(api, b))) w.fetch(api, { method: 'POST', body: b, keepalive: true, mode: 'no-cors' }); } catch (e) {}
  }

  // Weniger senden (Audit P1, DS-B26): von der Adresse nur Pfad und utm_*-Parameter (weitere wie ?email=…
  // wertet der Server ohnehin nicht aus), von der Herkunft nur Schema und Domain (siehe send). Das Format der Meldung
  // bleibt gleich, ältere s.js aus dem Zwischenspeicher der Browser zählen weiter.
  // IEP: Konto-, Transaktions- und Block-IDs im Pfad nicht übermitteln
  function page(h) {
    h = h.split('#')[0].split('?');
    return h.shift().replace(/\/(account|transaction|block)\/[^\/]+/g, '/$1/*') + ('&' + h.join('?')).replace(/&(?!utm_)[^&]*/g, '').replace('&', '?');
  }

  // Sichtbare Zeit
  function vis() { return d.visibilityState === 'visible' ? Date.now() : 0; }
  var since = vis(), ms = 0;
  function engaged() {
    if (since) { ms += Date.now() - since; since = 0; }
    var s = Math.round(ms / 1000);
    ms = 0;
    if (s > 0 && last) post({ s: site, u: page(last), e: s });
  }
  d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') engaged(); else if (!since) since = Date.now(); });
  w.addEventListener('pagehide', engaged);

  // Neuer Aufruf, sobald sich die Adresse samt Parametern ändert (wie bisher); gesendet wird die gekürzte. Herkunft:
  // «https://www.google.com/search?q=…» → «https://www.google.com» (Browser liefern sie immer mit Pfad)
  function send() {
    var u = L.href.split('#')[0];
    if (u === last) return;
    if (last) { engaged(); since = vis(); }
    post({ s: site, u: page(u), r: (last || d.referrer).split('/').slice(0, 3).join('/'), w: w.innerWidth });
    last = u;
  }

  // Klicks auf Telefon, E-Mail, Dateien und andere Webseiten (seit 0.92.0): nur das Ziel des Links, was zählt,
  // entscheidet der Server (Domains der Webseite, Dateiendungen). Mittlere Maustaste (neues Register) zählt auch.
  function click(e) {
    var a = e.target.closest && e.target.closest('a[href]'), h = a && a.href;
    if (h && (e.type === 'click' || e.button === 1) && (/^(tel|mailto):/i.test(h)
      || /^http/.test(h) && (a.hostname !== L.hostname || /\.(pdf|zip|rar|7z|gz|docx?|xlsx?|pptx?|od[tsp]|csv|txt|rtf|epub|mp[34]|mov|dmg|exe|msi|apk)$/i.test(a.pathname)))) {
      // Ziel ohne Parameter (z.B. ohne Betreff eines mailto-Links); der Server kürzt ältere Fassungen gleich
      post({ s: site, u: page(L.href), c: h.split(/[?#]/)[0] });
    }
  }
  d.addEventListener('click', click, true);
  d.addEventListener('auxclick', click, true);

  var push = H.pushState;
  if (push) {
    H.pushState = function () { push.apply(this, arguments); send(); };
    w.addEventListener('popstate', send);
  }
  send();
})(window, document);
