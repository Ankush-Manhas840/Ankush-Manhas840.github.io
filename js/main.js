/* Motion system for Ankush Manhas — Portfolio 2026
 * Principles (after Apple HIG "Motion"): purposeful, brief, precise, cancellable, optional.
 * - One orchestrated moment (the intro); everything else is quiet, scroll-tied reveals.
 * - Soft deceleration curves, no bounce/elastic. Transforms + opacity only.
 * - Intro is skippable (click / key / wheel / touch) and shorter on repeat visits.
 * - prefers-reduced-motion: no loader, no smooth scroll, no reveals — content is simply there.
 */
(function () {
  'use strict';
  var html = document.documentElement;
  var loader = document.getElementById('loader');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasLibs = window.gsap && window.ScrollTrigger && window.SplitText;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(t, a) { var n = document.createElementNS(NS, t); for (var k in a) n.setAttribute(k, a[k]); return n; }
  var seed = 7; function rand() { return (seed = (seed * 16807) % 2147483647) / 2147483647; }

  /* ---------- Static builds (run with or without motion) ---------- */
  function buildCrop() {
    var svg = $('#cropViz'); if (!svg) return;
    for (var row = 0; row < 9; row++) {
      var y = 80 + row * 50;
      svg.appendChild(svgEl('line', { x1: 60, x2: 740, y1: y + 14, y2: y + 14, stroke: '#141414', 'stroke-opacity': .2, 'class': 'furrow' }));
      for (var c = 0; c < 17; c++) {
        var h = 10 + rand() * 34 + row * 1.5;
        svg.appendChild(svgEl('rect', { x: 70 + c * 40, y: y + 14 - h, width: 6, height: h, fill: (row === 4 && c > 8) ? '#FF4A1C' : '#141414', 'class': (row === 4 && c > 8) ? 'hot' : '' }));
      }
    }
    var t = svgEl('text', { x: 740, y: 530, 'text-anchor': 'end', 'font-family': 'Anton', 'font-size': 40, fill: '#141414', 'class': 'yield' });
    t.textContent = 'YIELD ↗'; svg.appendChild(t);
  }

  // Fraud stream: a smooth conveyor of transactions, flagged ones in accent.
  var stream = { amp: 1, running: false };
  function buildStream() {
    var svg = $('#streamViz'); if (!svg) return;
    var N = 60, W = 800 / N, g = svgEl('g', {}), bars = [], data = [], flagged = 0;
    var flagEl = document.getElementById('flagCount');
    svg.appendChild(g);
    for (var i = 0; i <= N; i++) { var b = svgEl('rect', { x: i * W + 2, width: W - 4, fill: '#F1EDE4' }); g.appendChild(b); bars.push(b); data.push(rand()); }
    svg.appendChild(svgEl('line', { x1: 0, x2: 800, y1: 150, y2: 150, stroke: '#FF4A1C', 'stroke-dasharray': '6 6', style: 'stroke:var(--accent)' }));
    var lbl = svgEl('text', { x: 790, y: 140, 'text-anchor': 'end', 'font-family': 'JetBrains Mono', 'font-size': 13, fill: '#FF4A1C' });
    lbl.textContent = 'THRESHOLD'; svg.appendChild(lbl);
    function draw() {
      for (var i = 0; i <= N; i++) {
        var v = data[i], fl = v > .9, h = (fl ? 300 + v * 120 : 40 + v * 230) * stream.amp;
        bars[i].setAttribute('y', 500 - h); bars[i].setAttribute('height', Math.max(0, h));
        bars[i].style.fill = fl ? 'var(--accent)' : 'var(--paper)'; bars[i].setAttribute('opacity', fl ? 1 : .85);
      }
    }
    var offset = 0, speed = 46; // px per second — calm, readable
    stream.tick = function (dt) {
      offset += speed * dt;
      while (offset >= W) {
        offset -= W; data.shift(); var v = Math.random(); data.push(v);
        if (v > .9 && flagEl) { flagged++; flagEl.textContent = String(flagged).padStart(4, '0'); }
      }
      g.setAttribute('transform', 'translate(' + (-offset) + ',0)');
      draw();
    };
    stream.draw = draw;
    draw();
  }

  buildCrop();
  buildStream();

  /* ---------- No-motion path ---------- */
  if (!hasLibs || reduce) {
    if (loader) loader.remove();
    html.classList.remove('is-loading');
    window.__motionStarted = true;
    // Gentle, non-essential live stream only if motion is allowed but libs failed.
    if (!reduce && stream.tick) { var last = performance.now(); (function loop(t) { stream.tick((t - last) / 1000); last = t; requestAnimationFrame(loop); })(last); }
    return;
  }

  window.__motionStarted = true;
  var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 2000); })]).then(init);

  function init() {
  /* ---------- Setup ---------- */
  gsap.registerPlugin(ScrollTrigger, SplitText, window.ScrambleTextPlugin, window.MotionPathPlugin, window.CustomEase);
  // Soft, physical deceleration — no overshoot.
  CustomEase.create('out', '0.16,1,0.3,1');        // long, gentle settle (reveals)
  CustomEase.create('inOut', '0.65,0,0.35,1');     // symmetric (wipes, curtains)
  CustomEase.create('quick', '0.25,0.1,0.25,1');   // brief feedback
  gsap.defaults({ ease: 'out', duration: 1.1 });
  ScrollTrigger.config({ ignoreMobileResize: true });

  // Smooth scroll
  var lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
  window.__lenis = lenis;

  // Anchor links glide
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); var target = id === '#top' ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      lenis.scrollTo(target, { duration: 1.6, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    });
  });

  /* ---------- Helpers ---------- */
  function splitChars(el) { return new SplitText(el, { type: 'words,chars', wordsClass: 'sw', charsClass: 'sc' }); }
  function splitWords(el) { return new SplitText(el, { type: 'words', wordsClass: 'sword' }); }
  function drawLine(el, opts) { return gsap.fromTo(el, { '--s': 0 }, Object.assign({ '--s': 1, duration: 1.4, ease: 'inOut' }, opts || {})); }
  function onEnter(el, fn, start) {
    ScrollTrigger.create({ trigger: el, start: start || 'top 85%', once: true, onEnter: fn });
  }
  function scramble(el, delay) {
    var txt = el.textContent;
    gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: .2, delay: delay || 0 });
    gsap.to(el, { duration: .9, delay: delay || 0, ease: 'none', scrambleText: { text: txt, chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/—·', speed: .6, revealDelay: .2 } });
  }
  // Rolling digits: "03" becomes columns that roll into place.
  function rollDigits(el) {
    var str = el.textContent.trim(); el.textContent = ''; el.setAttribute('aria-label', str);
    var wrap = document.createElement('span'); wrap.className = 'digits'; el.appendChild(wrap);
    var cols = [];
    str.split('').forEach(function (ch) {
      var n = parseInt(ch, 10), col = document.createElement('span'); col.className = 'col';
      var seq = []; for (var i = 0; i <= 9; i++) seq.push(i); for (var j = 0; j <= n; j++) seq.push(j);
      seq.forEach(function (d) { var s = document.createElement('span'); s.textContent = d; col.appendChild(s); });
      wrap.appendChild(col); cols.push({ col: col, steps: seq.length - 1, total: seq.length });
    });
    return function play(delay) {
      cols.forEach(function (c, i) {
        gsap.fromTo(c.col, { yPercent: 0 }, { yPercent: -100 * c.steps / c.total, duration: 1.6 + i * .25, delay: (delay || 0) + i * .05, ease: 'inOut' });
      });
    };
  }

  /* ---------- Cursor (desktop only) ---------- */
  if (finePointer) {
    html.classList.add('has-cursor');
    var dot = $('.cursor'), ring = $('.cursor-ring'), ringLabel = $('.cursor-ring span');
    gsap.set([dot, ring], { xPercent: 0, yPercent: 0, x: -100, y: -100 });
    var dx = gsap.quickTo(dot, 'x', { duration: .12, ease: 'quick' }), dy = gsap.quickTo(dot, 'y', { duration: .12, ease: 'quick' });
    var rx = gsap.quickTo(ring, 'x', { duration: .55, ease: 'out' }), ry = gsap.quickTo(ring, 'y', { duration: .55, ease: 'out' });
    window.addEventListener('mousemove', function (e) { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
    document.addEventListener('mouseleave', function () { gsap.to([dot, ring], { opacity: 0, duration: .3 }); });
    document.addEventListener('mouseenter', function () { gsap.to([dot, ring], { opacity: 1, duration: .3 }); });
    $$('a, button, .chip, .domain, .toc a').forEach(function (el) {
      el.addEventListener('mouseenter', function () { if (!ring.classList.contains('is-label')) gsap.to(ring, { scale: 1.6, duration: .35, ease: 'quick' }); gsap.to(dot, { scale: 0, duration: .25 }); });
      el.addEventListener('mouseleave', function () { if (!ring.classList.contains('is-label')) gsap.to(ring, { scale: 1, duration: .35, ease: 'quick' }); gsap.to(dot, { scale: 1, duration: .25 }); });
    });
    $$('[data-cursor]').forEach(function (el) {
      el.addEventListener('mouseenter', function () { ringLabel.textContent = el.getAttribute('data-cursor'); ring.classList.add('is-label'); gsap.to(ring, { scale: 2, duration: .45, ease: 'out' }); gsap.to(dot, { scale: 0, duration: .2 }); });
      el.addEventListener('mouseleave', function () { ring.classList.remove('is-label'); gsap.to(ring, { scale: 1, duration: .45, ease: 'out' }); gsap.to(dot, { scale: 1, duration: .2 }); });
    });

    // Magnetic elements — small, damped pull.
    $$('[data-magnetic], .clinks a').forEach(function (el) {
      var mx = gsap.quickTo(el, 'x', { duration: .6, ease: 'out' }), my = gsap.quickTo(el, 'y', { duration: .6, ease: 'out' });
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * .25); my((e.clientY - (r.top + r.height / 2)) * .3);
      });
      el.addEventListener('mouseleave', function () { mx(0); my(0); });
    });

    // Frames: subtle 3D tilt + glare follow (max ~4°).
    $$('.frame').forEach(function (fr) {
      var tX = gsap.quickTo(fr, 'rotationY', { duration: .8, ease: 'out' }), tY = gsap.quickTo(fr, 'rotationX', { duration: .8, ease: 'out' });
      fr.addEventListener('mousemove', function (e) {
        var r = fr.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        tX((px - .5) * 7); tY((.5 - py) * 5);
        fr.style.setProperty('--gx', px * 100 + '%'); fr.style.setProperty('--gy', py * 100 + '%');
      });
      fr.addEventListener('mouseleave', function () { tX(0); tY(0); });
    });

    // Experience cards: fill grows from where the pointer entered.
    $$('.domain').forEach(function (d) {
      d.addEventListener('mouseenter', function (e) { var r = d.getBoundingClientRect(); d.style.setProperty('--mx', (e.clientX - r.left) + 'px'); d.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    });
  }

  /* ---------- Global: progress bar, nav, marquee ---------- */
  gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });

  var nav = $('nav'), navHidden = false;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: function (self) {
      var hide = self.direction === 1 && self.scroll() > window.innerHeight * .6;
      if (hide !== navHidden) { navHidden = hide; gsap.to(nav, { yPercent: hide ? -130 : 0, duration: .5, ease: hide ? 'inOut' : 'out', overwrite: true }); }
    }
  });

  // Marquee: seamless loop, scroll velocity speeds it up and reverses with direction.
  var track = $('.marquee .track'), first = track.firstElementChild;
  track.appendChild(first.cloneNode(true));
  var loop = gsap.to(track, { xPercent: -50, duration: 30, ease: 'none', repeat: -1 });
  var stars = $$('.marquee .star');
  var skewTo = gsap.quickTo(track, 'skewX', { duration: .6, ease: 'out' });
  var badgeSpin;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: function (self) {
      var v = self.getVelocity(), dir = self.direction;
      gsap.to(loop, { timeScale: dir * (1 + Math.min(Math.abs(v) / 350, 5)), duration: .25, overwrite: true });
      gsap.to(loop, { timeScale: dir, duration: 1.2, delay: .25, ease: 'out' });
      skewTo(gsap.utils.clamp(-8, 8, -v / 250));
      if (badgeSpin) { gsap.to(badgeSpin, { timeScale: 1 + Math.min(Math.abs(v) / 250, 6), duration: .25, overwrite: true }); gsap.to(badgeSpin, { timeScale: 1, duration: 1.4, delay: .25 }); }
    }
  });
  ScrollTrigger.addEventListener('scrollEnd', function () { skewTo(0); });
  gsap.to(stars, { rotation: 360, duration: 8, ease: 'none', repeat: -1 });

  /* ---------- Hero (prepared now, played after loader) ---------- */
  var h1Split = splitChars($('.cover-title h1'));
  var heroP = new SplitText('.hero-p', { type: 'words', wordsClass: 'pl', mask: 'words' });
  gsap.set(h1Split.chars, { yPercent: 115 });
  gsap.set('.cover-top', { '--s': 0 });
  gsap.set('.cover-bottom', { '--s': 0 });
  gsap.set('[data-scramble]', { opacity: 0 });
  gsap.set(heroP.words, { yPercent: 100 });
  gsap.set('.yr', { opacity: 0, x: 30 });
  gsap.set('.badge-wrap', { scale: .6, opacity: 0, rotation: -90 });
  gsap.set('.cover .scroll', { opacity: 0, y: 12 });
  gsap.set('nav', { yPercent: -130 });
  gsap.set('.marquee', { yPercent: 100, opacity: 0 });

  function playHero() {
    var tl = gsap.timeline();
    tl.to(h1Split.chars, { yPercent: 0, duration: 1.4, stagger: { each: .035, from: 'start' }, ease: 'out' }, 0)
      .to('.cover-top', { '--s': 1, duration: 1.4, ease: 'inOut' }, .1)
      .to('.cover-bottom', { '--s': 1, duration: 1.4, ease: 'inOut' }, .3)
      .add(function () { $$('.cover-top [data-scramble]').forEach(function (el, i) { scramble(el, i * .08); }); }, .35)
      .to(heroP.words, { yPercent: 0, duration: 1.2, stagger: .015 }, .55)
      .to('.yr', { opacity: 1, x: 0, duration: 1.2 }, .7)
      .to('.badge-wrap', { scale: 1, opacity: 1, rotation: 0, duration: 1.5 }, .75)
      .to('nav', { yPercent: 0, duration: 1 }, .8)
      .to('.cover .scroll', { opacity: 1, y: 0, duration: .9 }, 1)
      .to('.marquee', { yPercent: 0, opacity: 1, duration: 1.2 }, .9);
    badgeSpin = gsap.to('.badge-ring', { rotation: 360, svgOrigin: '100 100', duration: 20, ease: 'none', repeat: -1 });
    return tl;
  }

  // Hero scroll-out: lines drift apart, title lifts, badge parallax.
  gsap.timeline({ scrollTrigger: { trigger: '.cover', start: 'top top', end: 'bottom top', scrub: .6 } })
    .to('.cover-title .l1', { xPercent: -7, ease: 'none' }, 0)
    .to('.cover-title .l2', { xPercent: 5, ease: 'none' }, 0)
    .to('.cover-title', { yPercent: -18, ease: 'none' }, 0)
    .to('.badge-wrap', { yPercent: -60, ease: 'none' }, 0)
    .to('.yr', { yPercent: -120, ease: 'none' }, 0);

  /* ---------- Section headers ---------- */
  $$('.sh').forEach(function (sh) {
    var num = $('.num', sh), h2 = $('h2', sh), lab = $('[data-scramble]', sh);
    var roll = rollDigits(num);
    var sp = splitChars(h2);
    gsap.set(sp.chars, { yPercent: 115 });
    gsap.set(sh, { '--s': 0 });
    onEnter(sh, function () {
      roll(0);
      gsap.to(sp.chars, { yPercent: 0, duration: 1.2, stagger: .028 });
      drawLine(sh, { delay: .1 });
      if (lab) scramble(lab, .3);
    });
  });

  /* ---------- Contents ---------- */
  $$('.toc a').forEach(function (a, i) {
    gsap.set(a, { '--s': 0 });
    var kids = a.children;
    gsap.set(kids, { yPercent: 60, opacity: 0 });
    onEnter(a, function () {
      drawLine(a, { duration: 1.2, delay: i * .06 });
      gsap.to(kids, { yPercent: 0, opacity: 1, duration: 1, stagger: .05, delay: i * .06 + .1 });
    }, 'top 92%');
  });

  /* ---------- About ---------- */
  var portrait = $('.portrait');
  gsap.set(portrait, { clipPath: 'inset(100% 0% 0% 0%)' });
  gsap.set('.portrait .mono-big', { scale: 1.35 });
  gsap.set('.portrait .scan', { opacity: 0 });
  onEnter(portrait, function () {
    gsap.timeline()
      .to(portrait, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'inOut' })
      .to('.portrait .mono-big', { scale: 1, duration: 1.8 }, .2)
      .fromTo('.portrait .scan', { top: '0%', opacity: .9 }, { top: '100%', duration: 1.6, ease: 'inOut' }, .5)
      .to('.portrait .scan', { opacity: 0, duration: .3 }, 2);
  }, 'top 80%');
  gsap.to('.portrait .mono-big', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: portrait, start: 'top bottom', end: 'bottom top', scrub: .6 } });

  // Lead paragraph: words brighten as you read (scrubbed).
  var lead = splitWords($('.about-text .lead'));
  gsap.fromTo(lead.words, { opacity: .14 }, { opacity: 1, ease: 'none', stagger: .1, scrollTrigger: { trigger: '.about-text .lead', start: 'top 80%', end: 'bottom 45%', scrub: .5 } });

  $$('.body-p').forEach(function (p) {
    var s = new SplitText(p, { type: 'words', wordsClass: 'pl', mask: 'words' });
    gsap.set(s.words, { yPercent: 100 });
    onEnter(p, function () { gsap.to(s.words, { yPercent: 0, duration: 1.1, stagger: .008 }); });
  });

  gsap.set('.facts > div', { opacity: 0, y: 24 });
  onEnter('.facts', function () { gsap.to('.facts > div', { opacity: 1, y: 0, duration: 1, stagger: .07 }); });

  /* ---------- Experience ---------- */
  var xpH = splitChars($('.xp h3 .split'));
  gsap.set(xpH.chars, { yPercent: 115 });
  gsap.set('.xp h3 small', { opacity: 0, y: 12 });
  gsap.set('.xp .when > *', { opacity: 0, y: 16 });
  onEnter('.xp', function () {
    gsap.to(xpH.chars, { yPercent: 0, duration: 1.2, stagger: .022 });
    gsap.to('.xp h3 small', { opacity: 1, y: 0, duration: 1, delay: .4 });
    gsap.to('.xp .when > *', { opacity: 1, y: 0, duration: 1, stagger: .08 });
  });
  gsap.set('.domain', { opacity: 0, y: 60, rotationX: -12, transformOrigin: '50% 100%' });
  onEnter('.domains', function () { gsap.to('.domain', { opacity: 1, y: 0, rotationX: 0, duration: 1.3, stagger: .1 }); });
  gsap.set('.chip', { opacity: 0, y: 14 });
  onEnter('.chips', function () { gsap.to('.chip', { opacity: 1, y: 0, duration: .8, stagger: .04 }); }, 'top 92%');

  /* ---------- Works ---------- */
  $$('.work').forEach(function (w) {
    var idx = $('.idx', w), h3 = $('h3', w), sub = $('.sub', w), rows = $$('.spec > div', w), desc = $('.desc', w), btns = $$('.btn', w), frame = $('.frame', w), svg = $('svg', frame), tag = $('[data-scramble]', frame);
    var roll = rollDigits(idx);
    var sp = splitChars(h3);
    var ds = new SplitText(desc, { type: 'words', wordsClass: 'pl', mask: 'words' });
    if (w.classList.contains('draw')) gsap.set(w, { '--s': 0 });
    gsap.set(sp.chars, { yPercent: 115 });
    gsap.set([sub].concat(rows, btns), { opacity: 0, y: 18 });
    gsap.set(ds.words, { yPercent: 100 });
    gsap.set(frame, { clipPath: 'inset(0% 0% 100% 0%)' });
    gsap.set(svg, { scale: 1.18, transformOrigin: '50% 50%' });

    onEnter(w, function () {
      roll(0);
      gsap.to(sp.chars, { yPercent: 0, duration: 1.2, stagger: .025, delay: .1 });
      gsap.to(sub, { opacity: 1, y: 0, duration: 1, delay: .35 });
      gsap.to(rows, { opacity: 1, y: 0, duration: .9, stagger: .07, delay: .45 });
      gsap.to(ds.words, { yPercent: 0, duration: 1.1, stagger: .008, delay: .6 });
      gsap.to(btns, { opacity: 1, y: 0, duration: .9, stagger: .08, delay: .8 });
    }, 'top 75%');

    onEnter(frame, function () {
      gsap.to(frame, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'inOut' });
      gsap.to(svg, { scale: 1, duration: 2, ease: 'out', delay: .1 });
      if (tag) scramble(tag, .5);
      if (frame.__play) frame.__play();
    }, 'top 80%');

    if (w.classList.contains('draw')) onEnter(w, function () { drawLine(w, { duration: 1.6 }); }, 'bottom 95%');

    // Depth: index number and visual drift at different speeds.
    gsap.fromTo(idx, { y: 50 }, { y: -50, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: .6 } });
    gsap.fromTo($('.frame-wrap', w), { y: 40 }, { y: -40, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: .6 } });
  });

  // 01 — Fraud stream: bars rise in, conveyor runs only while visible.
  (function () {
    var frame = $('#streamViz').closest('.frame');
    stream.amp = 0; stream.draw();
    frame.__play = function () {
      gsap.to(stream, { amp: 1, duration: 1.8, delay: .4, ease: 'out', onUpdate: stream.draw });
    };
    var tickFn = function (t, dt) { stream.tick(Math.min(dt, 50) / 1000); };
    ScrollTrigger.create({
      trigger: frame, start: 'top bottom', end: 'bottom top',
      onToggle: function (self) { if (self.isActive && !stream.running) { gsap.ticker.add(tickFn); stream.running = true; } else if (!self.isActive && stream.running) { gsap.ticker.remove(tickFn); stream.running = false; } }
    });
    var cnt = $('[data-count]');
    onEnter(cnt, function () {
      var o = { v: 0 }, target = parseFloat(cnt.dataset.count), dec = +cnt.dataset.dec || 0;
      gsap.to(o, { v: target, duration: 2, ease: 'out', onUpdate: function () { cnt.textContent = o.v.toFixed(dec); } });
    }, 'top 90%');
    gsap.set('.minis .mini', { opacity: 0, y: 24 });
    onEnter('.minis', function () { gsap.to('.minis .mini', { opacity: 1, y: 0, duration: 1, stagger: .08 }); }, 'top 92%');
  })();

  // 02 — RAG graph: edges draw, nodes settle in order, signals travel to the answer.
  (function () {
    var svg = $('#ragViz'), frame = svg.closest('.frame');
    var edges = $$('.edges path', svg), nodes = $$('.node', svg), dash = $('.dash', svg), ripple = $('.ripple', svg), answer = $('.answer', svg);
    edges.forEach(function (p) { var L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L, strokeDashoffset: L }); });
    gsap.set(nodes, { scale: 0, opacity: 0 });
    gsap.set([dash, '.pulse'], { opacity: 0 });
    gsap.set('.bigword', { opacity: 0, x: -40 });
    frame.__play = function () {
      var tl = gsap.timeline({ delay: .5 });
      tl.to('.bigword', { opacity: 1, x: 0, duration: 1.6 }, 0)
        .to(nodes[0], { scale: 1, opacity: 1, duration: .8 }, 0)
        .to(edges.slice(0, 2), { strokeDashoffset: 0, duration: 1, ease: 'inOut' }, .2)
        .to(nodes[1], { scale: 1, opacity: 1, duration: .8 }, .9)
        .to(edges.slice(2, 4), { strokeDashoffset: 0, duration: .8, ease: 'inOut' }, 1.1)
        .to([nodes[2], nodes[3]], { scale: 1, opacity: 1, duration: .8, stagger: .1 }, 1.6)
        .to(edges.slice(4), { strokeDashoffset: 0, duration: .8, ease: 'inOut' }, 1.8)
        .to(nodes[4], { scale: 1, opacity: 1, duration: .9 }, 2.4)
        .to(dash, { opacity: 1, duration: .6 }, 2.6)
        .add(startSignals, 2.8);
    };
    function startSignals() {
      gsap.to(dash, { strokeDashoffset: -28, duration: 1.2, ease: 'none', repeat: -1 });
      [['.p1', '#route1', 0], ['.p2', '#route2', 1.3]].forEach(function (cfg) {
        gsap.set(cfg[0], { opacity: 1 });
        gsap.to(cfg[0], {
          motionPath: { path: cfg[1], align: cfg[1], alignOrigin: [.5, .5] },
          duration: 2.6, ease: 'inOut', repeat: -1, repeatDelay: .3, delay: cfg[2],
          onRepeat: arrive
        });
      });
    }
    function arrive() {
      gsap.fromTo(ripple, { attr: { r: 46 }, opacity: .9 }, { attr: { r: 90 }, opacity: 0, duration: 1.1, ease: 'out' });
      gsap.fromTo(answer, { scale: 1.06 }, { scale: 1, duration: .6, ease: 'out' });
    }
  })();

  // 03 — Crop: rows grow up from the soil, then breathe gently.
  (function () {
    var svg = $('#cropViz'), frame = svg.closest('.frame'), rects = $$('rect', svg);
    gsap.set(rects, { scaleY: 0 });
    gsap.set($$('.furrow', svg), { scaleX: 0, transformOrigin: '0% 50%' });
    gsap.set('.yield', { opacity: 0, y: 20 });
    frame.__play = function () {
      gsap.to($$('.furrow', svg), { scaleX: 1, duration: 1.2, stagger: .05, ease: 'inOut', delay: .3 });
      gsap.to(rects, {
        scaleY: 1, duration: 1.1, ease: 'out', delay: .6,
        stagger: { each: .006, from: 'start' },
        onComplete: breathe
      });
      gsap.to('.yield', { opacity: 1, y: 0, duration: 1, delay: 1.6 });
    };
    function breathe() {
      rects.forEach(function (r, i) {
        if (i % 3) return;
        gsap.to(r, { scaleY: gsap.utils.random(.75, 1.15), duration: gsap.utils.random(1.6, 2.8), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: gsap.utils.random(0, 1.5) });
      });
    }
  })();

  // 04 — Car: grid and curve draw, data points settle, a price marker glides along the curve.
  (function () {
    var svg = $('#carViz'), frame = svg.closest('.frame'), curve = $('#carCurve'), L = curve.getTotalLength();
    gsap.set(curve, { strokeDasharray: L, strokeDashoffset: L });
    gsap.set($$('.grid line', svg), { scaleX: 0, transformOrigin: '0% 50%' });
    gsap.set($$('.pt', svg), { scale: 0 });
    gsap.set('.marker', { opacity: 0 });
    frame.__play = function () {
      gsap.to($$('.grid line', svg), { scaleX: 1, duration: 1.2, stagger: .08, ease: 'inOut', delay: .3 });
      gsap.to(curve, { strokeDashoffset: 0, duration: 1.8, ease: 'inOut', delay: .6 });
      gsap.to($$('.pt', svg), { scale: 1, duration: .7, stagger: .08, delay: 1, ease: 'out' });
      gsap.to('.marker', { opacity: 1, duration: .4, delay: 2.2 });
      gsap.to('.marker', { motionPath: { path: curve, align: curve, alignOrigin: [.5, .5] }, duration: 5, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: 2.2 });
    };
  })();

  /* ---------- Skills ---------- */
  $$('.skill').forEach(function (s, i) {
    var h4 = splitChars($('h4', s)), lis = $$('li', s);
    gsap.set(s, { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set(h4.chars, { yPercent: 115 });
    gsap.set(lis, { opacity: 0, x: -14 });
    onEnter('.skills', function () {
      gsap.to(s, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'inOut', delay: i * .1 });
      gsap.to(h4.chars, { yPercent: 0, duration: 1.1, stagger: .03, delay: .5 + i * .1 });
      gsap.to(lis, { opacity: 1, x: 0, duration: .9, stagger: .05, delay: .7 + i * .1 });
    }, 'top 80%');
  });

  /* ---------- Contact: dark surface opens up from below ---------- */
  var contact = $('.contact');
  gsap.fromTo(contact, { clipPath: 'inset(12% 6% 0% 6% round 28px)' }, {
    clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
    scrollTrigger: { trigger: contact, start: 'top bottom', end: 'top 30%', scrub: .6 }
  });
  var cH = splitChars($('.contact h2'));
  gsap.set(cH.chars, { yPercent: 115 });
  gsap.set('.mail', { '--s': 0, opacity: 0, y: 20 });
  gsap.set('.clinks a', { opacity: 0, y: 24 });
  gsap.set('.contact footer', { opacity: 0 });
  onEnter(contact, function () {
    scramble($('[data-scramble]', contact), 0);
    gsap.to(cH.chars, { yPercent: 0, duration: 1.4, stagger: .035, delay: .1 });
    gsap.to('.mail', { opacity: 1, y: 0, duration: 1, delay: .6 });
    gsap.to('.mail', { '--s': 1, duration: 1.4, ease: 'inOut', delay: .9 });
    gsap.to('.clinks a', { opacity: 1, y: 0, duration: 1, stagger: .08, delay: .9 });
    gsap.to('.contact footer', { opacity: 1, duration: 1, delay: 1.4 });
  }, 'top 60%');

  /* ---------- Intro: the one orchestrated moment ---------- */
  function runIntro() {
    var repeat = false;
    try { repeat = sessionStorage.getItem('am-intro') === '1'; sessionStorage.setItem('am-intro', '1'); } catch (e) {}
    var COUNT = repeat ? .9 : 2.2;
    // Arriving from another edition (live site's theme dial or our index): skip straight to the reveal.
    var came = false;
    try { came = sessionStorage.getItem('td-in') === '1'; sessionStorage.removeItem('td-in'); } catch (e) {}

    var num = $('#ldNum'), status = $('#ldStatus'), bar = $('#ldBar');
    var msgs = ['Loading models', 'Warming Kafka', 'Indexing reports', 'Calibrating tolerances', 'Ready'];
    var nameSplit = new SplitText('.ld-name > div', { type: 'chars', charsClass: 'sc', mask: 'chars' });
    var tl = gsap.timeline({ paused: true });
    var counter = { v: 0 };

    gsap.set(nameSplit.chars, { yPercent: 110 });
    tl.set('.ld-ui', { opacity: 1 })
      .to(nameSplit.chars, { yPercent: 0, duration: 1.1, stagger: .03 }, 0)
      .fromTo('.ld-top, .ld-meta', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .8 }, .1)
      .to(counter, {
        v: 100, duration: COUNT, ease: 'inOut',
        onUpdate: function () {
          var v = Math.round(counter.v);
          num.textContent = String(v).padStart(3, '0');
          gsap.set(bar, { scaleX: counter.v / 100 });
          var m = msgs[Math.min(msgs.length - 1, Math.floor(v / 21))];
          if (status.textContent !== m) status.textContent = m;
        }
      }, .2)
      .addLabel('exit')
      .to(nameSplit.chars, { yPercent: -110, duration: .8, stagger: .015, ease: 'inOut' }, 'exit')
      .to('.ld-count, .ld-top, .ld-meta', { yPercent: -40, opacity: 0, duration: .7, ease: 'inOut' }, 'exit')
      .to(bar, { scaleX: 0, transformOrigin: 'right', duration: .7, ease: 'inOut' }, 'exit')
      .to('.ld-cols i', { yPercent: -100, duration: 1.1, stagger: .06, ease: 'inOut' }, 'exit+=.35')
      .add(function () { lenis.start(); html.classList.remove('is-loading'); playHero(); }, 'exit+=.75')
      .add(function () { loader.remove(); ScrollTrigger.refresh(); });

    // Let people skip — click, key, wheel or touch jumps straight to the exit.
    var skipped = false;
    function skip() {
      if (skipped) return; skipped = true;
      ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) { window.removeEventListener(ev, skip); });
      if (tl.time() < tl.labels.exit) {
        counter.v = 100; num.textContent = '100'; gsap.set(bar, { scaleX: 1 });
        tl.seek('exit');
      }
    }
    ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, skip, { passive: true }); });
    tl.play();
    if (came) skip();
  }

  if (loader) runIntro(); else { lenis.start(); html.classList.remove('is-loading'); playHero(); }
  } // init
})();
