/* Yamti Soul — versão Arco-íris: movimento, luz e cimática */
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var DARK_COLORS = ['227,163,170', '237,181,144', '230,205,133', '154,205,175', '147,190,219', '163,167,218', '199,166,222'];
  var LIGHT_COLORS = ['181,96,106', '198,127,85', '191,160,74', '94,154,120', '79,134,168', '93,99,163', '138,98,168'];
  var COLORS = DARK_COLORS;
  var isLight = function () { return root.dataset.theme === 'light'; };
  var applyTheme = function () {
    COLORS = isLight() ? LIGHT_COLORS : DARK_COLORS;
    var tb = document.querySelector('.theme-toggle');
    if (tb) { tb.setAttribute('aria-pressed', String(isLight())); tb.setAttribute('aria-label', isLight() ? 'Ativar modo escuro' : 'Ativar modo claro'); }
    var mc = document.querySelector('meta[name="theme-color"]'); if (mc) mc.setAttribute('content', isLight() ? '#FBF7F1' : '#14111D');
  };
  applyTheme();
  var tbtn = document.querySelector('.theme-toggle');
  if (tbtn) tbtn.addEventListener('click', function () {
    root.dataset.theme = isLight() ? 'dark' : 'light';
    try { localStorage.setItem('yamti-theme', root.dataset.theme); } catch (e) {}
    applyTheme();
    document.querySelectorAll('canvas.cymatics').forEach(function (c) { var x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); });
  });

  function whenVisible(el, start, stop) {
    if (!('IntersectionObserver' in window)) { start(); return; }
    new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }).observe(el);
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : (isOnScreen(el) && start()); });
  }
  function isOnScreen(el) { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }

  /* Ondas cerebrais: desenha senoides em SVG */
  document.querySelectorAll('.wave path').forEach(function (p) {
    var cyc = +p.getAttribute('data-cycles'), amp = +p.getAttribute('data-amp'), d = 'M0 29', W = 800;
    for (var x = 0; x <= W; x += 2) { d += ' L' + x + ' ' + (29 - Math.sin(x / W * cyc * 2 * Math.PI) * amp).toFixed(2); }
    p.setAttribute('d', d);
    p.style.filter = 'drop-shadow(0 0 4px ' + p.getAttribute('stroke') + ')';
  });

  /* Equalizador */
  var eq = document.querySelector('.eq');
  if (eq) {
    for (var i = 0; i < 70; i++) {
      var b = document.createElement('i');
      b.style.height = (25 + 75 * Math.abs(Math.sin(i * .45) * Math.cos(i * .13))).toFixed(0) + '%';
      b.style.background = 'linear-gradient(to top, rgba(' + COLORS[i % 7] + ',1), rgba(' + COLORS[(i + 3) % 7] + ',.6))';
      b.style.animationDelay = (-(i * .137) % 2.4).toFixed(2) + 's';
      b.style.animationDuration = (1.6 + (i % 5) * .35).toFixed(2) + 's';
      eq.appendChild(b);
    }
  }


  /* Melodia das sete notas: barras de luz, ondas, notinhas e som opcional (afinação 432 Hz) */
  (function () {
    var box = document.querySelector('.melodia');
    var dotsRow = document.querySelectorAll('.notes-row li');
    if (!box) return;
    var cv = box.querySelector('.mel-cv'), cx = cv.getContext('2d');
    var keys = box.querySelectorAll('.mel-key'), sndBtn = box.querySelector('.mel-sound');
    var HZ = [256.87, 288.33, 323.63, 342.88, 384.87, 432, 484.90];
    var W = 0, H = 0, DPR = 1, cols = [], ink = '255,255,255', light = false;
    var env = [], att = [], breath = [], ripples = [], glyphs = [], sparks = [];
    for (var i = 0; i < 7; i++) { env[i] = .12 + Math.random() * .1; att[i] = 0; breath[i] = Math.random() * 6.28; }

    function hexRgb(h) { h = h.trim().replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    function readTheme() {
      var cs = getComputedStyle(document.documentElement);
      light = document.documentElement.getAttribute('data-theme') === 'light';
      cols = []; for (var k = 1; k <= 7; k++) cols.push(hexRgb(cs.getPropertyValue('--p' + k) || '#ffffff'));
      ink = light ? '46,38,56' : '246,240,230';
    }
    function size() {
      DPR = Math.min(2, window.devicePixelRatio || 1);
      W = box.clientWidth; H = box.clientHeight;
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    readTheme(); size();
    new MutationObserver(readTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.ResizeObserver ? new ResizeObserver(size).observe(box) : addEventListener('resize', size);

    /* ---------- som: tigela de cristal sintetizada ---------- */
    var ac = null, master = null, verb = null, soundOn = false, voices = [];
    function impulse(sec, decay) {                                  /* reverberação de sala, gerada na hora */
      var len = Math.round(ac.sampleRate * sec), buf = ac.createBuffer(2, len, ac.sampleRate);
      for (var ch = 0; ch < 2; ch++) { var d = buf.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
      return buf;
    }
    function initAudio() {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ac = new AC();
      var comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 4; comp.attack.value = .01; comp.release.value = .4;
      master = ac.createGain(); master.gain.value = 1.1;
      var dry = ac.createGain(); dry.gain.value = .75;
      verb = ac.createConvolver(); verb.buffer = impulse(5.5, 2.6);
      var wet = ac.createGain(); wet.gain.value = .55;
      master.connect(dry); dry.connect(comp); master.connect(verb); verb.connect(wet); wet.connect(comp); comp.connect(ac.destination);
      return true;
    }
    function tone(k, v) {
      if (!soundOn || !ac) return;
      var t = ac.currentTime + .01, f = HZ[k] * (Math.random() < .25 ? .5 : 1), len = 7 + Math.random() * 3;
      /* limita as vozes para o som não embolar */
      voices = voices.filter(function (x) { return x.end > t; });
      while (voices.length > 14) { var old = voices.shift(); old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, .25); }
      var out = ac.createGain(), pan = ac.createStereoPanner ? ac.createStereoPanner() : null;
      out.gain.value = .16 * v;
      if (pan) { pan.pan.value = (k - 3) / 4.5; out.connect(pan); pan.connect(master); } else out.connect(master);
      /* o "uá-uá" da tigela: pulsação lenta no volume */
      var lfo = ac.createOscillator(), lfoG = ac.createGain(), body = ac.createGain();
      lfo.frequency.value = .9 + Math.random() * 1.6; lfoG.gain.value = .22; body.gain.value = 1;
      lfo.connect(lfoG); lfoG.connect(body.gain); body.connect(out);
      /* parciais: fundamental com par levemente desafinado (batimento) + harmônicos de vidro bem suaves */
      [[1, 1, 1], [1, .55, .9, 1.6 + Math.random()], [2.72, .1, .32], [5.15, .035, .14], [.5, .18, .8]].forEach(function (p) {
        var o = ac.createOscillator(), g = ac.createGain(), d = len * p[2];
        o.type = 'sine'; o.frequency.value = f * p[0] + (p[3] || 0);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p[1], t + .012);
        g.gain.setTargetAtTime(p[1] * .55, t + .02, .35); g.gain.setTargetAtTime(0, t + .6, d / 4.5);
        o.connect(g); g.connect(body); o.start(t); o.stop(t + d + .2);
      });
      /* batida macia da baqueta de camurça */
      var nb = ac.createBuffer(1, Math.round(ac.sampleRate * .05), ac.sampleRate), nd = nb.getChannelData(0);
      for (var i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / nd.length, 3);
      var ns = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain();
      ns.buffer = nb; bp.type = 'bandpass'; bp.frequency.value = f * 3; bp.Q.value = 1.2; ng.gain.value = .25 * v;
      ns.connect(bp); bp.connect(ng); ng.connect(out); ns.start(t);
      lfo.start(t); lfo.stop(t + len + .3);
      voices.push({ g: out, end: t + len });
    }
    if (sndBtn) sndBtn.addEventListener('click', function () {
      if (!ac && !initAudio()) return;
      soundOn = !soundOn; if (soundOn && ac.state === 'suspended') ac.resume(); beat = soundOn ? 820 : 340; queue.length = 0; nextPhrase = now() + 200;
      sndBtn.setAttribute('aria-pressed', soundOn); sndBtn.querySelector('.txt').textContent = soundOn ? 'Pausar o som' : 'Ouvir a melodia';
    });

    /* ---------- tocar uma nota ---------- */
    function hit(k, v, quiet) {
      att[k] = Math.max(att[k], v);
      var x = (k + .5) * W / 7;
      ripples.push({ k: k, x: x, t: 0, v: v });
      if (!quiet || Math.random() < .5) glyphs.push({ k: k, x: x + (Math.random() - .5) * W / 14, y: H * .55, vy: 22 + Math.random() * 18, sway: Math.random() * 6.28, t: 0, life: 2.4 + Math.random(), ch: '♪♫♩♬'[(Math.random() * 4) | 0], s: 13 + Math.random() * 9 });
      for (var j = 0; j < 5 + v * 6; j++) sparks.push({ k: k, x: x + (Math.random() - .5) * W / 9, y: H, vx: (Math.random() - .5) * 14, vy: 30 + Math.random() * 70, t: 0, life: 1 + Math.random() * 1.4, r: .6 + Math.random() * 1.6 });
      if (keys[k]) { keys[k].classList.add('on'); clearTimeout(keys[k]._t); keys[k]._t = setTimeout(function () { keys[k].classList.remove('on'); }, 380 + v * 300); }
      if (dotsRow[k]) { dotsRow[k].classList.add('hit'); setTimeout(function () { dotsRow[k].classList.remove('hit'); }, 300); }
      tone(k, v);
    }
    keys.forEach(function (b) {
      b.addEventListener('pointerdown', function () { hit(+b.dataset.n, 1); idleUntil = now() + 4000; });
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(+b.dataset.n, 1); idleUntil = now() + 4000; } });
    });

    /* ---------- compositor: frases com motivo, variação e cadência ---------- */
    var queue = [], beat = 340, idleUntil = 0, root = 0;
    var RHY = [[1, 1, 2], [.5, .5, 1, 2], [1, .5, .5, 2], [1.5, .5, 1, 1], [.5, .5, .5, .5, 2], [2, 1, 1]];
    function now() { return performance.now(); }
    function walk(from, n) {
      var out = [], c = from;
      for (var i = 0; i < n; i++) {
        var r = Math.random(), m = r < .34 ? 1 : r < .66 ? -1 : r < .8 ? 2 : r < .92 ? -2 : (r < .96 ? 4 : -3);
        c += m; if (c < 0) c = -c; if (c > 6) c = 12 - c; out.push(c);
      }
      return out;
    }
    function compose(t0) {
      var t = t0, rh = RHY[(Math.random() * RHY.length) | 0], motif = walk(root, rh.length);
      function play(notes, rhythm, accent) {
        notes.forEach(function (n, i) { queue.push({ t: t, n: [n], v: (i === 0 ? .95 : .7 + Math.random() * .2) * accent }); t += rhythm[i] * beat * (.94 + Math.random() * .12); });
      }
      if (Math.random() < .16) {                                   /* glissando pelas 7 notas */
        var up = Math.random() < .5;
        for (var g = 0; g < 7; g++) { queue.push({ t: t, n: [up ? g : 6 - g], v: .55 + g * .05 }); t += beat * .32; }
        t += beat * .6;
      }
      play(motif, rh, 1);                                          /* motivo */
      var vary = motif.map(function (n, i) { return i === motif.length - 1 ? Math.max(0, Math.min(6, n + (Math.random() < .5 ? 1 : -2))) : Math.max(0, Math.min(6, n + (Math.random() < .3 ? 1 : 0))); });
      play(vary, rh, .85);                                         /* variação */
      if (Math.random() < .5) play(motif, rh, .9);                 /* volta ao motivo */
      root = Math.random() < .6 ? 0 : [3, 4, 5][(Math.random() * 3) | 0];
      queue.push({ t: t, n: [root, (root + 2) % 7, (root + 4) % 7], v: .9, chord: true });  /* cadência em acorde */
      t += beat * (3 + Math.random() * 2);                         /* respiro */
      return t;
    }
    var nextPhrase = now() + 600;

    /* ---------- desenho ---------- */
    var reduce2 = window.matchMedia('(prefers-reduced-motion: reduce)');
    var running = false, visible = true, last = 0;
    function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
    function frame(ts) {
      if (!running) return;
      var dt = Math.min(.05, (ts - (last || ts)) / 1000); last = ts;
      var tnow = now();
      if (tnow > idleUntil) {
        if (!queue.length && tnow >= nextPhrase) nextPhrase = compose(tnow);
        while (queue.length && queue[0].t <= tnow) { var e = queue.shift(); e.n.forEach(function (n, j) { hit(n, e.v * (j ? .8 : 1), j > 0); }); }
      } else { queue.length = 0; nextPhrase = idleUntil; }
      draw(dt, ts / 1000);
      requestAnimationFrame(frame);
    }
    function draw(dt, T) {
      cx.clearRect(0, 0, W, H);
      var cw = W / 7, top = H * (W < 720 ? .36 : .26), span = H - top - 40;
      /* pauta musical */
      cx.lineWidth = 1;
      for (var s = 0; s < 5; s++) { var sy = top + 6 + s * (span * .62 / 4); cx.strokeStyle = 'rgba(' + ink + ',' + (light ? .07 : .055) + ')'; cx.beginPath(); cx.moveTo(0, sy + .5); cx.lineTo(W, sy + .5); cx.stroke(); }
      /* envelopes */
      var tops = [];
      for (var k = 0; k < 7; k++) {
        if (att[k] > env[k]) env[k] += (att[k] - env[k]) * Math.min(1, dt * 28); else att[k] = 0;
        env[k] = Math.max(.08, env[k] * Math.exp(-dt / .62));
        breath[k] += dt * (.7 + k * .05);
        var lv = env[k] + Math.sin(breath[k]) * .025;
        var bh = 14 + lv * span, x0 = k * cw, bx = x0 + cw * .5, y = H - bh;
        tops.push([bx, y]);
        var c = cols[k];
        /* halo */
        var hg = cx.createRadialGradient(bx, y + 10, 0, bx, y + 10, cw * .9);
        hg.addColorStop(0, rgba(c, (light ? .3 : .34) * lv)); hg.addColorStop(1, rgba(c, 0));
        if (!light) cx.globalCompositeOperation = 'lighter';
        cx.fillStyle = hg; cx.fillRect(x0 - cw * .4, y - cw * .8, cw * 1.8, cw * 1.8);
        cx.globalCompositeOperation = 'source-over';
        /* coluna de luz */
        var bw = cw * (W < 720 ? .62 : .5), r = Math.min(bw / 2, 16);
        var g = cx.createLinearGradient(0, y, 0, H);
        g.addColorStop(0, rgba(c, light ? .95 : .98)); g.addColorStop(.3, rgba(c, light ? .62 : .62)); g.addColorStop(1, rgba(c, light ? .16 : .22));
        cx.fillStyle = g;
        cx.beginPath(); cx.moveTo(bx - bw / 2, H); cx.lineTo(bx - bw / 2, y + r); cx.quadraticCurveTo(bx - bw / 2, y, bx - bw / 2 + r, y);
        cx.lineTo(bx + bw / 2 - r, y); cx.quadraticCurveTo(bx + bw / 2, y, bx + bw / 2, y + r); cx.lineTo(bx + bw / 2, H); cx.closePath(); cx.fill();
        /* brilho no topo */
        cx.fillStyle = 'rgba(255,255,255,' + (light ? .55 : .35) * Math.min(1, lv * 1.4) + ')';
        cx.fillRect(bx - bw / 2 + r * .6, y + 1.5, bw - r * 1.2, 1.5);
      }
      /* onda sonora ligando os topos */
      for (var pass = 0; pass < 2; pass++) {
        cx.beginPath();
        var pts = [[0, tops[0][1] + 8]].concat(tops).concat([[W, tops[6][1] + 8]]);
        cx.moveTo(pts[0][0], pts[0][1] - 10 - pass * 6);
        for (var p = 1; p < pts.length; p++) {
          var a = pts[p - 1], b = pts[p], mx = (a[0] + b[0]) / 2;
          var off = -10 - pass * 6 + Math.sin(T * 1.6 + p * 1.3 + pass) * 3;
          cx.bezierCurveTo(mx, a[1] + off, mx, b[1] + off, b[0], b[1] + off);
        }
        var lg = cx.createLinearGradient(0, 0, W, 0);
        for (var q = 0; q < 7; q++) lg.addColorStop((q + .5) / 7, rgba(cols[q], pass ? .25 : (light ? .9 : .75)));
        cx.strokeStyle = lg; cx.lineWidth = pass ? 1 : 1.6; cx.stroke();
      }
      /* ondas que se abrem a cada nota */
      for (var i = ripples.length - 1; i >= 0; i--) {
        var rp = ripples[i]; rp.t += dt; var life = 1.6, f = rp.t / life;
        if (f >= 1) { ripples.splice(i, 1); continue; }
        var ty = tops[rp.k][1];
        cx.strokeStyle = rgba(cols[rp.k], (1 - f) * .7 * rp.v); cx.lineWidth = 1.4 * (1 - f) + .3;
        cx.beginPath(); cx.ellipse(rp.x, ty, 8 + f * cw * .8, (8 + f * cw * .8) * .32, 0, 0, 6.283); cx.stroke();
        if (f < .5) { cx.beginPath(); cx.ellipse(rp.x, ty, 4 + f * cw * .45, (4 + f * cw * .45) * .32, 0, 0, 6.283); cx.stroke(); }
      }
      /* faíscas subindo */
      for (i = sparks.length - 1; i >= 0; i--) {
        var sp = sparks[i]; sp.t += dt; if (sp.t > sp.life) { sparks.splice(i, 1); continue; }
        sp.x += sp.vx * dt; sp.y -= sp.vy * dt; var fa = 1 - sp.t / sp.life;
        cx.fillStyle = rgba(cols[sp.k], fa * (light ? .9 : .8)); cx.beginPath(); cx.arc(sp.x, sp.y, sp.r, 0, 6.283); cx.fill();
      }
      /* notinhas musicais flutuando */
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      for (i = glyphs.length - 1; i >= 0; i--) {
        var gl = glyphs[i]; gl.t += dt; if (gl.t > gl.life) { glyphs.splice(i, 1); continue; }
        gl.y -= gl.vy * dt; gl.sway += dt * 2.2;
        var fg = gl.t / gl.life, al = fg < .15 ? fg / .15 : 1 - (fg - .15) / .85;
        cx.save(); cx.translate(gl.x + Math.sin(gl.sway) * 7, gl.y); cx.rotate(Math.sin(gl.sway * .7) * .25);
        cx.font = gl.s + 'px Georgia, serif';
        cx.shadowColor = rgba(cols[gl.k], .9); cx.shadowBlur = 10;
        cx.fillStyle = light ? rgba(cols[gl.k].map(function (v) { return Math.round(v * .62); }), al * .9) : rgba(cols[gl.k], al);
        cx.fillText(gl.ch, 0, 0); cx.restore();
      }
    }
    function start() { if (!running && visible && !document.hidden && !reduce2.matches) { running = true; last = 0; requestAnimationFrame(frame); } }
    function stop() { running = false; }
    function still() { for (var k = 0; k < 7; k++) env[k] = .25 + .35 * Math.abs(Math.sin(k * 1.7)); draw(0, 0); }
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? start() : stop(); }).observe(box);
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    reduce2.addEventListener && reduce2.addEventListener('change', function () { reduce2.matches ? (stop(), still()) : start(); });
    if (reduce2.matches) still(); else start();
  })();

  /* Fotos alternando */
  var show = document.querySelector('.slideshow');
  if (show) {
    var imgs = show.querySelectorAll('img'), dots = show.querySelector('.slide-dots'), cur = 0, tm = 0;
    var go = function (n) {
      imgs[cur].classList.remove('is-active'); dots.children[cur].removeAttribute('aria-current');
      cur = (n + imgs.length) % imgs.length;
      imgs[cur].classList.add('is-active'); dots.children[cur].setAttribute('aria-current', 'true');
    };
    var restart = function () { clearInterval(tm); if (!reduce.matches) tm = setInterval(function () { go(cur + 1); }, 5000); };
    imgs.forEach(function (im, k) {
      var bt = document.createElement('button'); bt.type = 'button';
      bt.setAttribute('aria-label', 'Foto ' + (k + 1) + ' de ' + imgs.length);
      if (k === 0) bt.setAttribute('aria-current', 'true');
      bt.addEventListener('click', function () { go(k); restart(); });
      dots.appendChild(bt);
    });
    show.addEventListener('mouseenter', function () { clearInterval(tm); });
    show.addEventListener('mouseleave', restart);
    restart();
  }

  /* Entrada ao rolar */
  var sel = 'main section h2, main section .eyebrow, main section > .wrap p, .sci, .bowl, .journey li, .plan, .viv, .cover, .arch, .chips li, .steps-list li, .box, .others a';
  var groups = new Map();
  document.querySelectorAll(sel).forEach(function (el) {
    if (el.closest('.hero') || el.closest('.reveal')) return;
    var p = el.parentElement, n = groups.get(p) || 0; groups.set(p, n + 1);
    el.style.setProperty('--d', Math.min(n * .08, .56) + 's');
    el.classList.add('reveal');
  });
  if ('IntersectionObserver' in window && !reduce.matches) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target; t.classList.add('in'); io.unobserve(t);
        setTimeout(function () { t.classList.remove('reveal', 'in'); t.style.removeProperty('--d'); }, 1800);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .06 });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.remove('reveal'); });
  }

  /* Partículas de luz em sete cores */
  var cv = document.querySelector('.sparkles');
  if (cv && cv.getContext && !reduce.matches) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 2), parts = [], raf = 0, on = false;
    var spawn = function (any) {
      return { x: Math.random() * W, y: any ? Math.random() * H : H + 10, r: .6 + Math.random() * 2.2, vy: .12 + Math.random() * .35,
        ph: Math.random() * 6.28, sp: .01 + Math.random() * .025, ci: (Math.random() * 7) | 0, sw: .3 + Math.random() * .8 };
    };
    var size = function () {
      var r = cv.getBoundingClientRect(); W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts = []; for (var n = Math.round(Math.min(110, W * H / 12000)); n--;) parts.push(spawn(true));
    };
    var frame = function () {
      ctx.clearRect(0, 0, W, H); var L = isLight(); ctx.globalCompositeOperation = L ? 'source-over' : 'lighter';
      for (var k = 0; k < parts.length; k++) {
        var p = parts[k]; p.y -= p.vy; p.ph += p.sp; p.x += Math.sin(p.ph) * p.sw * .4;
        if (p.y < -10) parts[k] = p = spawn(false);
        var tw = (.35 + .65 * Math.abs(Math.sin(p.ph * 1.7))) * (L ? .45 : 1), rad = p.r * 5, pc = COLORS[p.ci];
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        g.addColorStop(0, 'rgba(' + pc + ',' + (.9 * tw) + ')'); g.addColorStop(1, 'rgba(' + pc + ',0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 6.283); ctx.fill();
        if (p.r > 2.2 && tw > .85) {
          ctx.strokeStyle = 'rgba(' + pc + ',' + (tw * .7) + ')'; ctx.lineWidth = .6; ctx.beginPath();
          ctx.moveTo(p.x - p.r * 4, p.y); ctx.lineTo(p.x + p.r * 4, p.y); ctx.moveTo(p.x, p.y - p.r * 4); ctx.lineTo(p.x, p.y + p.r * 4); ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = 'source-over'; raf = requestAnimationFrame(frame);
    };
    size(); addEventListener('resize', size);
    whenVisible(cv, function () { if (!on) { on = true; raf = requestAnimationFrame(frame); } }, function () { on = false; cancelAnimationFrame(raf); });
  }

  /* Cimática: partículas buscando as linhas nodais de uma placa de Chladni */
  var cy = document.querySelector('.cymatics');
  if (cy && cy.getContext) {
    var c2 = cy.getContext('2d'), CW = 0, CH = 0, dp = Math.min(devicePixelRatio || 1, 2), P = [], craf = 0, con = false;
    var MODES = [[3, 5], [2, 7], [4, 7], [1, 6], [5, 8], [3, 7], [2, 5], [4, 9]];
    var mi = 0, m = 3, n = 5, colA = 0, last = 0, PI = Math.PI;
    var field = function (x, y) { return Math.cos(n * PI * x) * Math.cos(m * PI * y) - Math.cos(m * PI * x) * Math.cos(n * PI * y); };
    var csize = function () {
      var r = cy.getBoundingClientRect(); CW = r.width; CH = r.height;
      cy.width = CW * dp; cy.height = CH * dp; c2.setTransform(dp, 0, 0, dp, 0, 0);
      var N = Math.round(Math.min(4200, CW * CH / 55)); P = [];
      for (var k = 0; k < N; k++) P.push({ x: Math.random(), y: Math.random() });
    };
    var setMode = function () { mi = (mi + 1) % MODES.length; m = MODES[mi][0]; n = MODES[mi][1]; colA = (colA + 1) % 7; };
    var cstep = function (t) {
      if (!last) last = t;
      if (t - last > 6500) { last = t; setMode(); }
      c2.fillStyle = isLight() ? 'rgba(255,255,255,.34)' : 'rgba(35,30,49,.32)'; c2.fillRect(0, 0, CW, CH);
      var e = .004;
      for (var k = 0; k < P.length; k++) {
        var p = P[k], f = field(p.x, p.y), a = Math.abs(f);
        var gx = (Math.abs(field(p.x + e, p.y)) - a) / e, gy = (Math.abs(field(p.x, p.y + e)) - a) / e;
        var j = .004 * a + .0011;
        p.x += -gx * .0016 * a + (Math.random() - .5) * j;
        p.y += -gy * .0016 * a + (Math.random() - .5) * j;
        if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) { p.x = Math.random(); p.y = Math.random(); }
        var ci = (colA + ((p.x + p.y) * 3.5 | 0)) % 7;
        c2.fillStyle = 'rgba(' + COLORS[ci] + ',' + (.95 - Math.min(a, 1) * .7) + ')';
        c2.fillRect(p.x * CW, p.y * CH, 1.8, 1.8);
      }
      craf = requestAnimationFrame(cstep);
    };
    var still = function () {
      c2.fillStyle = isLight() ? '#FFFFFF' : '#231E31'; c2.fillRect(0, 0, CW, CH);
      for (var it = 0; it < 220; it++) { for (var k = 0; k < P.length; k++) { var p = P[k], a = Math.abs(field(p.x, p.y)), e = .004;
        p.x -= (Math.abs(field(p.x + e, p.y)) - a) / e * .0011 * a; p.y -= (Math.abs(field(p.x, p.y + e)) - a) / e * .0011 * a; } }
      P.forEach(function (p) { c2.fillStyle = 'rgba(' + COLORS[((p.x + p.y) * 3.5 | 0) % 7] + ',.85)'; c2.fillRect(p.x * CW, p.y * CH, 1.8, 1.8); });
    };
    csize(); addEventListener('resize', function () { csize(); if (reduce.matches) still(); });
    if (reduce.matches) still();
    else whenVisible(cy, function () { if (!con) { con = true; craf = requestAnimationFrame(cstep); } }, function () { con = false; cancelAnimationFrame(craf); });
  }
})();
