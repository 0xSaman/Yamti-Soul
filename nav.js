/* Yamti Soul — música de fundo contínua + troca de páginas sem recarregar
   Este arquivo roda uma única vez por visita: o <audio> e o botão flutuante sobrevivem à navegação. */
(function () {
  if (window.YamtiAudio) return;

  var TRACKS = [
    { id: 'walking', title: 'Walking Through the Stars', src: 'assets/musica/walking-through-the-stars.mp3' },
    { id: 'warriors', title: 'Warriors', src: 'assets/musica/warriors.mp3' },
    { id: 'imensidao', title: 'Imensidão', src: 'assets/musica/imensidao.mp3' },
    { id: 'magic', title: 'Magic', src: 'assets/musica/magic.mp3' },
    { id: 'respirar', title: 'Respirar', src: 'assets/musica/respirar.mp3' },
    { id: 'dancarina', title: 'Dançarina', src: 'assets/musica/dancarina.mp3' }
  ];
  var START = 2;                    /* Imensidão abre o site */
  var VOL = 0.7;
  var base = new URL('.', document.currentScript ? document.currentScript.src : location.href).href;
  var ss = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
             set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };

  var audio = new Audio(); audio.preload = 'auto';
  var idx = START, subs = [], fadeT = 0;

  function emit() { subs.forEach(function (f) { try { f(); } catch (e) {} }); }
  function load(i) { idx = (i + TRACKS.length) % TRACKS.length; audio.src = base + TRACKS[idx].src; ss.set('yamti-track', idx); }
  function fadeTo(v, ms, done) {
    cancelAnimationFrame(fadeT);
    var from = audio.volume, t0 = performance.now();
    (function step(t) {
      var k = Math.max(0, Math.min(1, (t - t0) / ms)); audio.volume = Math.max(0, Math.min(1, from + (v - from) * k));
      if (k < 1) fadeT = requestAnimationFrame(step); else if (done) done();
    })(t0);
  }
  function play(fade) {
    ss.set('yamti-music', 'on');
    if (fade) audio.volume = 0;
    var p = audio.play();
    if (fade) fadeTo(VOL, 2200); else audio.volume = VOL;
    return p && p.catch ? p : Promise.resolve();
  }
  function pause(byUser) { if (byUser) ss.set('yamti-music', 'off'); audio.pause(); }

  var api = window.YamtiAudio = {
    tracks: TRACKS, audio: audio,
    get index() { return idx; },
    get playing() { return !audio.paused; },
    play: function (i) { if (i != null && i !== idx) load(i); return play(false); },
    pause: function () { pause(true); },
    toggle: function () { audio.paused ? play(false) : pause(true); },
    next: function () { load(idx + 1); play(false); },
    prev: function () { if (audio.currentTime > 4) { audio.currentTime = 0; return; } load(idx - 1); play(false); },
    seek: function (f) { if (audio.duration) audio.currentTime = f * audio.duration; },
    on: function (f) { subs.push(f); f(); return function () { subs = subs.filter(function (g) { return g !== f; }); }; }
  };
  ['play', 'pause', 'loadedmetadata', 'timeupdate', 'ended'].forEach(function (ev) { audio.addEventListener(ev, emit); });
  audio.addEventListener('ended', function () { load(idx + 1); play(false); });

  /* continua de onde parou ao recarregar a página */
  var savedT = +ss.get('yamti-time') || 0, savedI = ss.get('yamti-track');
  load(savedI != null ? +savedI : START);
  if (savedT && savedI != null) audio.addEventListener('loadedmetadata', function once() { audio.removeEventListener('loadedmetadata', once); if (savedT < audio.duration - 2) audio.currentTime = savedT; });
  addEventListener('pagehide', function () { ss.set('yamti-time', audio.currentTime || 0); });

  /* ---------- botão flutuante ---------- */
  var dock = document.createElement('div');
  dock.className = 'music-dock'; dock.id = 'yamti-dock';
  dock.innerHTML = '<button type="button" class="md-btn" aria-label="Tocar música">' +
    '<span class="md-ico" aria-hidden="true"><svg class="i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>' +
    '<svg class="i-pause" viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg></span>' +
    '<span class="md-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
    '<span class="md-txt"><small>Yamti Soul · música</small><strong class="md-title"></strong></span></button>';
  function mountDock() { if (!document.getElementById('yamti-dock')) document.body.appendChild(dock); }
  var mdBtn = dock.querySelector('.md-btn'), mdTitle = dock.querySelector('.md-title');
  mdBtn.addEventListener('click', function () { api.toggle(); });
  api.on(function () {
    dock.classList.toggle('playing', !audio.paused);
    mdTitle.textContent = TRACKS[idx].title;
    mdBtn.setAttribute('aria-label', (audio.paused ? 'Tocar música: ' : 'Pausar música: ') + TRACKS[idx].title);
  });

  /* ---------- início automático ----------
     Navegadores só liberam som depois de um toque ou clique; tentamos já ao abrir
     e, se bloqueado, a música começa na primeira interação com a página. */
  function armFirstTouch() {
    var evs = ['pointerdown', 'keydown', 'touchstart'];
    function go(e) {
      evs.forEach(function (t) { removeEventListener(t, go, true); });
      if (e && e.target && e.target.closest && (e.target.closest('#yamti-dock') || e.target.closest('.yt-player') || e.target.closest('.yt-screen'))) return;
      if (audio.paused && ss.get('yamti-music') !== 'off') play(true);
    }
    evs.forEach(function (t) { addEventListener(t, go, true); });
  }
  function boot() {
    mountDock();
    dock.classList.add('show');
    if (ss.get('yamti-music') === 'off') return;
    play(true).catch(function () { dock.classList.add('waiting'); armFirstTouch(); });
  }
  audio.addEventListener('play', function () { dock.classList.remove('waiting'); });
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();

  /* tigelas ligadas: a música dá espaço */
  document.addEventListener('yamti:tigelas', function () { if (!audio.paused) fadeTo(0, 600, function () { audio.pause(); audio.volume = VOL; emit(); }); });

  /* ---------- troca de páginas sem recarregar (a música não corta) ---------- */
  if (!window.fetch || !window.DOMParser || !history.pushState) return;
  var busy = false;
  function norm(p) { return p.replace(/index\.html$/, ''); }
  var curPath = norm(location.pathname);
  function sameSite(u) { return u.origin === location.origin && /(\/|\.html)$/.test(u.pathname) && u.pathname.indexOf('/old/') === -1; }
  function swap(url, push) {
    if (busy) return; busy = true;
    document.documentElement.classList.add('page-leaving');
    fetch(url, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error(r.status); return r.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      document.dispatchEvent(new CustomEvent('yamti:leave'));
      document.title = doc.title;
      ['meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[property="og:url"]', 'link[rel="canonical"]'].forEach(function (sel) {
        var a = document.head.querySelector(sel), b = doc.head.querySelector(sel);
        if (a && b) a.replaceWith(b.cloneNode(true));
      });
      [].slice.call(document.body.children).forEach(function (n) { if (n !== dock) n.remove(); });
      document.body.className = doc.body.className;
      [].slice.call(doc.body.childNodes).forEach(function (n) {
        if (n.nodeName === 'SCRIPT') return;
        document.body.insertBefore(document.importNode(n, true), dock);
      });
      if (push) history.pushState({ yamti: 1 }, '', url);
      curPath = norm(new URL(url, location.href).pathname);
      var u = new URL(url, location.href), target = u.hash && document.getElementById(decodeURIComponent(u.hash.slice(1)));
      window.scrollTo(0, 0);
      var s = document.createElement('script'); s.src = base + 'app.js'; s.onload = function () {
        if (target) requestAnimationFrame(function () { target.scrollIntoView(); });
      };
      document.body.appendChild(s);
      document.documentElement.classList.remove('page-leaving');
      busy = false;
    }).catch(function () { busy = false; location.href = url; });
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    var u = new URL(a.getAttribute('href'), location.href);
    if (!sameSite(u)) return;
    if (norm(u.pathname) === norm(location.pathname) && u.search === location.search) return;   /* âncora na mesma página: rola normalmente */
    e.preventDefault();
    swap(u.href, true);
  });
  history.replaceState({ yamti: 1 }, '', location.href);
  addEventListener('popstate', function () { if (norm(location.pathname) !== curPath) swap(location.href, false); });
})();
