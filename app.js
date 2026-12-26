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


  /* Notas tocando em sequência aleatória, como uma melodia */
  var noteBars = document.querySelectorAll('.spectrum div'), noteDots = document.querySelectorAll('.notes-row li');
  if ((noteBars.length || noteDots.length) && !reduce.matches) {
    var noteLevel = [], noteCur = 3, noteTmr = 0, notePlaying = false;
    for (var q = 0; q < 7; q++) noteLevel[q] = .35 + Math.random() * .2;
    var noteHit = function (k, strength) {
      noteLevel[k] = Math.max(noteLevel[k], strength);
      if (noteBars[k]) { noteBars[k].classList.add('hit'); setTimeout(function () { noteBars[k].classList.remove('hit'); }, 130); }
      if (noteDots[k]) { noteDots[k].classList.add('hit'); setTimeout(function () { noteDots[k].classList.remove('hit'); }, 260 + Math.random() * 120); }
    };
    var noteStep = function () {
      if (!notePlaying) return;
      var r = Math.random();
      var noteMove = r < .38 ? 1 : r < .72 ? -1 : r < .84 ? 2 : r < .94 ? -2 : (Math.random() < .5 ? 4 : -3);
      noteCur = Math.min(6, Math.max(0, noteCur + noteMove));
      noteHit(noteCur, .75 + Math.random() * .25);
      if (Math.random() < .22) noteHit((noteCur + 2) % 7, .55 + Math.random() * .25);          /* acorde: terça */
      if (Math.random() < .12) noteHit((noteCur + 4) % 7, .5 + Math.random() * .2);           /* quinta */
      for (var k = 0; k < 7; k++) {
        noteLevel[k] = Math.max(.28, noteLevel[k] * .78 + (Math.random() - .5) * .04);
        if (noteBars[k]) noteBars[k].style.setProperty('--s', noteLevel[k].toFixed(3));
      }
      var noteBeats = [180, 240, 240, 320, 360, 480, 640];                                 /* ritmo variado */
      noteTmr = setTimeout(noteStep, noteBeats[(Math.random() * noteBeats.length) | 0] + Math.random() * 60);
    };
    var noteStart = function () { if (!notePlaying) { notePlaying = true; noteStep(); } };
    var noteStop = function () { notePlaying = false; clearTimeout(noteTmr); };
    noteStart();
    document.addEventListener('visibilitychange', function () { document.hidden ? noteStop() : noteStart(); });
    reduce.addEventListener && reduce.addEventListener('change', function () { reduce.matches ? noteStop() : noteStart(); });
  }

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
