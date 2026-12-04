/* Theme index, light/dark mode and edition-switch transition.
 * Editions mirror the live site's theme-dial.js so both directions work:
 *  - leaving: columns in the next edition's colours rise, its name sets in, then we navigate;
 *  - arriving from the dial: main.js reads the same "td-in" flag and skips the loader.
 */
(function () {
  'use strict';
  var THEMES = [
    { id: 'editorial', name: 'Editorial', line: 'Paper, ink and print-style motion', href: 'editorial.html', bg: '#F1EDE4', fg: '#141414', ac: '#FF4A1C', here: true },
    { id: 'neon', name: 'Neon Rain', line: 'Red HUD, a rainy city, music and sound', href: 'index.html', bg: '#0E0E17', fg: '#F3EFEF', ac: '#F75049' },
    { id: 'pro', name: 'Professional', line: 'Ivory, ink and a gold-lit opening', href: 'pro.html', bg: '#f6f5f1', fg: '#16181d', ac: '#c9a96e' },
    { id: 'cyber', name: 'Cyberpunk', line: 'Loud yellow, glitch and tape noise', href: 'cyber.html', bg: '#fcee0a', fg: '#000000', ac: '#ff003c' },
    { id: 'omen', name: 'Shadow', line: 'Violet smoke and a hooded phantom', href: 'omen.html', bg: '#0e0a1b', fg: '#eeebf7', ac: '#7b5cff' },
    { id: 'venom', name: 'Symbiote', line: 'Black living goo with a red edge', href: 'venom.html', bg: '#060607', fg: '#f4f2ec', ac: '#ff2740' }
  ];
  var html = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var G = !!window.gsap && !reduce;
  var onSite = /\.github\.io$/i.test(location.hostname);
  var BASE = onSite ? '' : 'https://ankush-manhas840.github.io/';
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  function el(tag, cls, inner) { var e = document.createElement(tag); if (cls) e.className = cls; if (inner != null) e.innerHTML = inner; return e; }
  function lenis(on) { if (window.__lenis) window.__lenis[on ? 'start' : 'stop'](); }

  /* ---------- Light / dark ---------- */
  var meta = document.querySelector('meta[name="theme-color"]');
  function mode() { return html.getAttribute('data-mode') === 'dark' ? 'dark' : 'light'; }
  function syncMode() {
    var m = mode();
    document.querySelectorAll('.mode-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', m === 'dark' ? 'true' : 'false');
      b.setAttribute('aria-label', m === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      var t = b.querySelector('.mode-txt'); if (t) t.textContent = m === 'dark' ? 'Light' : 'Dark';
    });
    document.querySelectorAll('.ts-modes button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.m === m ? 'true' : 'false'); });
    if (meta) meta.setAttribute('content', m === 'dark' ? '#121211' : '#F1EDE4');
  }
  function setMode(m, from) {
    if (m === mode()) return;
    var apply = function () { html.setAttribute('data-mode', m); try { localStorage.setItem('am-mode', m); } catch (e) {} syncMode(); };
    var r = from ? from.getBoundingClientRect() : { left: innerWidth - 60, top: 20, width: 0, height: 0 };
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (reduce || !document.startViewTransition) { apply(); return; }
    var vt = document.startViewTransition(apply);
    vt.ready.then(function () {
      var rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      html.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + rad + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 950, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(function () {});
  }
  document.querySelectorAll('.mode-btn').forEach(function (b) {
    b.addEventListener('click', function () { setMode(mode() === 'dark' ? 'light' : 'dark', b); });
  });
  // Follow the system setting while the visitor hasn't picked one.
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  var follow = function () { var saved = null; try { saved = localStorage.getItem('am-mode'); } catch (e) {} if (!saved) { html.setAttribute('data-mode', mq.matches ? 'dark' : 'light'); syncMode(); } };
  if (mq.addEventListener) mq.addEventListener('change', follow);

  /* ---------- Launcher ---------- */
  var launch = el('button', 'ts-launch', '<i></i><b></b><span>Themes <em>' + pad(THEMES.length) + '</em></span>');
  launch.type = 'button';
  launch.setAttribute('aria-label', 'Change theme');
  launch.setAttribute('aria-haspopup', 'dialog');
  launch.setAttribute('aria-expanded', 'false');
  launch.setAttribute('data-magnetic', '');
  launch.style.setProperty('--ring', 'conic-gradient(' + THEMES.map(function (t, i) {
    return t.ac + ' ' + (i * 360 / THEMES.length) + 'deg ' + ((i + 1) * 360 / THEMES.length) + 'deg';
  }).join(',') + ')');

  /* ---------- Theme index overlay ---------- */
  var ov = el('div', 'ts');
  ov.hidden = true;
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Choose a theme');
  var rows = THEMES.map(function (t, i) {
    var cells = '<span class="ts-num mono">' + pad(i + 1) + '</span>' +
      '<span class="ts-name"><span class="ts-nm">' + esc(t.name) + '</span></span>' +
      '<span class="ts-line mono">' + (t.here ? 'You are here · ' : '') + esc(t.line) + '</span>' +
      '<span class="ts-sw" aria-hidden="true"><i style="background:' + t.bg + '"></i><i style="background:' + t.fg + '"></i><i style="background:' + t.ac + '"></i></span>';
    var style = ' style="--tb:' + t.bg + ';--tf:' + t.fg + ';--ta:' + t.ac + '"';
    if (t.here) {
      return '<li><div class="ts-row is-here"' + style + '>' + cells +
        '<span class="ts-go"><span class="ts-modes" role="group" aria-label="Editorial mode"><button type="button" data-m="light">Light</button><button type="button" data-m="dark">Dark</button></span></span></div></li>';
    }
    return '<li><a class="ts-row" data-i="' + i + '" href="' + BASE + t.href + '"' + (onSite ? '' : ' target="_blank" rel="noopener"') + style + '>' + cells +
      '<span class="ts-go mono">Open <b>↗</b></span></a></li>';
  }).join('');
  ov.innerHTML =
    '<div class="ts-cols" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
    '<div class="ts-inner">' +
    '<div class="ts-head mono"><span>Theme index — ' + pad(THEMES.length) + ' editions of one portfolio</span><button class="ts-close" type="button">Close <kbd>Esc</kbd></button></div>' +
    '<ul class="ts-list">' + rows + '</ul>' +
    '<div class="ts-foot mono"><span>↑ ↓ choose · Enter open · Esc close</span><span>Other editions live on ankush-manhas840.github.io</span></div>' +
    '</div>';

  /* ---------- Edition-switch transition layer ---------- */
  var tx = el('div', 'tx');
  tx.hidden = true;
  tx.setAttribute('aria-hidden', 'true');
  tx.innerHTML = '<div class="tx-cols"><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
    '<div class="tx-ui"><div class="tx-top mono"><span class="tx-lab"></span><span class="tx-to"></span></div>' +
    '<div class="tx-name"></div><div class="tx-bar"><i></i></div></div>';

  document.body.append(launch, ov, tx);
  syncMode();

  var items = Array.prototype.slice.call(ov.querySelectorAll('.ts-row'));
  var cols = ov.querySelectorAll('.ts-cols i'), inner = ov.querySelector('.ts-inner');
  var isOpen = false, lastFocus = null;

  function open() {
    if (isOpen) return; isOpen = true; lastFocus = document.activeElement;
    ov.hidden = false; html.classList.add('ts-open'); launch.setAttribute('aria-expanded', 'true'); lenis(false);
    if (G) {
      gsap.killTweensOf([cols, inner]);
      gsap.set(inner, { opacity: 1 });
      gsap.timeline()
        .fromTo(cols, { yPercent: -101 }, { yPercent: 0, duration: .75, stagger: .05, ease: 'power3.inOut' })
        .fromTo(ov.querySelectorAll('.ts-head, .ts-foot'), { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: .5 }, .35)
        .fromTo(ov.querySelectorAll('.ts-nm'), { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: .055, ease: 'expo.out' }, .4)
        .fromTo(ov.querySelectorAll('.ts-num, .ts-line, .ts-sw, .ts-go'), { opacity: 0 }, { opacity: 1, duration: .6, stagger: .015 }, .55)
        .fromTo(ov.querySelectorAll('.ts-row'), { '--s': 0 }, { '--s': 1, duration: 1, stagger: .05, ease: 'power3.inOut' }, .45);
    }
    var first = items.filter(function (r) { return !r.classList.contains('is-here'); })[0];
    setTimeout(function () { (first || ov.querySelector('.ts-close')).focus({ preventScroll: true }); }, 80);
  }
  function hide() { ov.hidden = true; html.classList.remove('ts-open'); launch.setAttribute('aria-expanded', 'false'); lenis(true); }
  function close(instant) {
    if (!isOpen) return; isOpen = false;
    if (G && !instant) {
      gsap.timeline({ onComplete: hide })
        .to(inner, { opacity: 0, duration: .25 })
        .to(cols, { yPercent: 101, duration: .6, stagger: .04, ease: 'power3.inOut' }, .1);
    } else hide();
    if (!instant && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function go(t, i, e) {
    tx.style.setProperty('--tb', t.bg); tx.style.setProperty('--tf', t.fg); tx.style.setProperty('--ta', t.ac);
    tx.querySelector('.tx-lab').textContent = 'Switching edition — ' + pad(i + 1) + ' / ' + pad(THEMES.length);
    tx.querySelector('.tx-to').textContent = onSite ? 'Loading' : 'Opening in a new tab';
    tx.querySelector('.tx-name').innerHTML = t.name.split('').map(function (c) { return '<span class="c">' + (c === ' ' ? '&nbsp;' : esc(c)) + '</span>'; }).join('');
    if (onSite) {
      e.preventDefault();
      try { sessionStorage.setItem('td-in', '1'); } catch (err) {}
      if (!G) { location.href = BASE + t.href; return; }
    } else if (!G) return; // link opens outside; nothing to animate

    var tcols = tx.querySelectorAll('.tx-cols i'), chars = tx.querySelectorAll('.tx-name .c'), lab = tx.querySelectorAll('.tx-top'), bar = tx.querySelector('.tx-bar i');
    tx.hidden = false;
    var tl = gsap.timeline();
    tl.fromTo(tcols, { yPercent: 101 }, { yPercent: 0, duration: .85, stagger: .06, ease: 'power3.inOut' })
      .add(function () { close(true); }, .9)
      .fromTo(chars, { yPercent: 115 }, { yPercent: 0, duration: 1, stagger: .035, ease: 'expo.out' }, .5)
      .fromTo(lab, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .5 }, .55)
      .fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'power2.inOut' }, .6);
    if (onSite) {
      tl.add(function () { location.href = BASE + t.href; });
    } else {
      // The edition opened outside this page: play the same move in reverse to uncover.
      tl.to(chars, { yPercent: -115, duration: .6, stagger: .02, ease: 'power3.in' }, '+=.45')
        .to(lab, { opacity: 0, duration: .3 }, '<')
        .to(bar, { scaleX: 0, transformOrigin: 'right', duration: .5, ease: 'power2.inOut' }, '<')
        .to(tcols, { yPercent: -101, duration: .85, stagger: .05, ease: 'power3.inOut' }, '-=.15')
        .add(function () { tx.hidden = true; gsap.set(bar, { transformOrigin: 'left' }); });
    }
  }

  launch.addEventListener('click', open);
  ov.querySelector('.ts-close').addEventListener('click', function () { close(); });
  ov.addEventListener('click', function (e) { if (e.target === ov || e.target.classList.contains('ts-inner')) close(); });
  items.forEach(function (row) {
    if (row.classList.contains('is-here')) return;
    var i = +row.dataset.i;
    row.addEventListener('click', function (e) { go(THEMES[i], i, e); });
  });
  ov.querySelectorAll('.ts-modes button').forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.dataset.m, b); });
  });
  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    var dir = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : 0;
    if (dir) {
      e.preventDefault();
      var focusables = items.map(function (r) { return r.classList.contains('is-here') ? r.querySelector('.ts-modes button') : r; });
      var act = document.activeElement, cur = act && act.closest('.is-here') ? 0 : focusables.indexOf(act);
      focusables[(Math.max(0, cur) + dir + focusables.length) % focusables.length].focus({ preventScroll: true });
    }
    if (e.key === 'Tab') { // keep focus inside the dialog
      var f = Array.prototype.slice.call(ov.querySelectorAll('button, a'));
      var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  // Back button restores a page from cache: don't leave it covered.
  window.addEventListener('pageshow', function (e) { if (e.persisted) { tx.hidden = true; close(true); } });
})();
