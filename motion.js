/* Yamti Soul — movimento, luz e som */
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Cartões e fotos */
  document.querySelectorAll('#sessoes [style*="border-radius: 20px"]').forEach(function (el) { el.classList.add('card'); });
  document.querySelectorAll('section img[src*="vivencia"]').forEach(function (img) {
    var w = document.createElement('div'); w.className = 'photo-zoom';
    img.parentNode.insertBefore(w, img); w.appendChild(img);
  });


  /* Fotos alternando na seção Sobre */
  var show = document.querySelector('.slideshow');
  if (show) {
    var imgs = show.querySelectorAll('img'), dots = show.querySelector('.slide-dots'), cur = 0, tm = 0;
    function go(n) {
      imgs[cur].classList.remove('is-active'); dots.children[cur].removeAttribute('aria-current');
      cur = (n + imgs.length) % imgs.length;
      imgs[cur].classList.add('is-active'); dots.children[cur].setAttribute('aria-current', 'true');
    }
    imgs.forEach(function (im, i) {
      var b = document.createElement('button'); b.type = 'button';
      b.setAttribute('aria-label', 'Foto ' + (i + 1) + ' de ' + imgs.length);
      if (i === 0) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', function () { go(i); restart(); });
      dots.appendChild(b);
    });
    function restart() { clearInterval(tm); if (!reduce.matches) tm = setInterval(function () { go(cur + 1); }, 5000); }
    show.addEventListener('mouseenter', function () { clearInterval(tm); });
    show.addEventListener('mouseleave', restart);
    restart();
  }

  /* Equalizador */
  var eq = document.querySelector('.eq');
  if (eq) {
    for (var i = 0; i < 64; i++) {
      var b = document.createElement('i');
      var h = 25 + 75 * Math.abs(Math.sin(i * 0.45) * Math.cos(i * 0.13));
      b.style.height = h.toFixed(0) + '%';
      b.style.animationDelay = (-(i * 0.137) % 2.4).toFixed(2) + 's';
      b.style.animationDuration = (1.6 + (i % 5) * 0.35).toFixed(2) + 's';
      eq.appendChild(b);
    }
  }

  /* Entrada ao rolar */
  var targets = document.querySelectorAll('section h2, section h3, section p, section .card, section .photo-zoom, section .btn, #sobre .slideshow, #sobre li, #musica img, .steps [style*="border-top"]');
  var groups = new Map();
  targets.forEach(function (el) {
    if (el.closest('.hero')) return;
    if (el.closest('.card') && el !== el.closest('.card')) return;
    if (el.closest('.steps [style*="border-top"]') && !el.matches('.steps [style*="border-top"]')) return;
    var p = el.parentElement, n = groups.get(p) || 0; groups.set(p, n + 1);
    el.style.setProperty('--d', Math.min(n * 0.09, 0.6) + 's');
    el.classList.add('reveal');
  });
  if ('IntersectionObserver' in window && !reduce.matches) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { var t = e.target; t.classList.add('in'); io.unobserve(t); setTimeout(function () { t.classList.remove('reveal', 'in'); t.style.removeProperty('--d'); }, 1800); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  /* Luz que segue o cursor */
  var hero = document.querySelector('.hero'), light = document.querySelector('.pointer-light');
  if (hero && light) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      light.style.transform = 'translate(' + (e.clientX - r.left) + 'px,' + (e.clientY - r.top) + 'px)';
    });
  }

  /* Partículas de luz */
  var cv = document.querySelector('.sparkles');
  var running = false, raf = 0, ringBoost = 0;
  if (cv && cv.getContext) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), parts = [];
    var cols = ['255,236,190', '217,184,119', '214,196,240', '186,232,224'];
    function size() {
      var r = cv.getBoundingClientRect(); W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(90, W * H / 14000)); parts = [];
      for (var i = 0; i < n; i++) parts.push(spawn(true));
    }
    function spawn(any) {
      return { x: Math.random() * W, y: any ? Math.random() * H : H + 10, r: 0.6 + Math.random() * 2.2,
        vy: 0.12 + Math.random() * 0.35, ph: Math.random() * 6.28, sp: 0.01 + Math.random() * 0.025,
        c: cols[(Math.random() * cols.length) | 0], sw: 0.3 + Math.random() * 0.8 };
    }
    function frame(t) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      var boost = 1 + ringBoost; ringBoost *= 0.985;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y -= p.vy * boost; p.ph += p.sp; p.x += Math.sin(p.ph) * p.sw * 0.4;
        if (p.y < -10) parts[i] = p = spawn(false);
        var tw = 0.35 + 0.65 * Math.abs(Math.sin(p.ph * 1.7));
        var rad = p.r * (1 + ringBoost * 0.6);
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad * 5);
        g.addColorStop(0, 'rgba(' + p.c + ',' + (0.9 * tw) + ')');
        g.addColorStop(1, 'rgba(' + p.c + ',0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, rad * 5, 0, 6.283); ctx.fill();
        if (p.r > 2.2 && tw > 0.85) { /* estrela */
          ctx.strokeStyle = 'rgba(' + p.c + ',' + (tw * 0.7) + ')'; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(p.x - rad * 4, p.y); ctx.lineTo(p.x + rad * 4, p.y);
          ctx.moveTo(p.x, p.y - rad * 4); ctx.lineTo(p.x, p.y + rad * 4); ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!running && !reduce.matches) { running = true; raf = requestAnimationFrame(frame); } }
    function stop() { running = false; cancelAnimationFrame(raf); ctx.clearRect(0, 0, W, H); }
    size(); window.addEventListener('resize', size);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }).observe(cv);
    } else start();
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    reduce.addEventListener && reduce.addEventListener('change', function () { reduce.matches ? stop() : start(); });
  }

  /* Tigela de cristal (som sintetizado) */
  var btn = document.querySelector('.bowl-btn'), art = document.querySelector('.hero'), ac = null, timer = 0;
  function strike() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = ac || new AC(); if (ac.state === 'suspended') ac.resume();
    var now = ac.currentTime, f = 432, dur = 11;
    var master = ac.createGain(); master.gain.value = 0.0001;
    master.gain.exponentialRampToValueAtTime(0.32, now + 0.04);
    master.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    var verb = ac.createDelay(1); verb.delayTime.value = 0.23;
    var fb = ac.createGain(); fb.gain.value = 0.35; verb.connect(fb); fb.connect(verb);
    master.connect(ac.destination); master.connect(verb); verb.connect(ac.destination);
    [[1, 1, 0], [1.004, 0.55, 0], [2.76, 0.32, 0.6], [2.765, 0.18, 0.4], [5.4, 0.12, 0.8], [8.93, 0.05, 1]].forEach(function (pt) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f * pt[0];
      g.gain.value = pt[1]; g.gain.setTargetAtTime(0, now + 0.05, dur / (3 + pt[2] * 6));
      o.connect(g); g.connect(master); o.start(now); o.stop(now + dur);
    });
  }
  if (btn) {
    btn.addEventListener('click', function () {
      strike(); ringBoost = 2.5;
      if (art) { art.classList.add('ringing'); clearTimeout(timer); timer = setTimeout(function () { art.classList.remove('ringing'); }, 9000); }
      btn.setAttribute('aria-pressed', 'true'); setTimeout(function () { btn.setAttribute('aria-pressed', 'false'); }, 800);
      btn.querySelector('.bowl-label').textContent = 'Tocar de novo';
    });
  }
})();
