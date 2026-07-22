/* Lean Bridge Solutions — main.js
   Scroll reveals · count-ups · hero parallax · timeline draw · nav state · FAQ accordion
   No dependencies. Everything respects prefers-reduced-motion. */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, min, max) { return Math.max(min, Math.min(max, v)); };

  /* ── Scroll reveals with sibling stagger (~80ms) ─────────────── */
  var reveals = document.querySelectorAll('.reveal');
  document.querySelectorAll('[data-stagger]').forEach(function (group) {
    var i = 0;
    group.querySelectorAll('.reveal').forEach(function (el) {
      if (el.closest('[data-stagger]') !== group) return; // nested groups stagger themselves
      el.style.transitionDelay = Math.min(i * 80, 480) + 'ms';
      i++;
    });
  });
  if (!reduced && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -4% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ── Count-up numbers ────────────────────────────────────────── */
  var counters = document.querySelectorAll('[data-count]');
  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var dur = 900, t0 = null;
    function tick(t) {
      if (t0 === null) t0 = t;
      var p = clamp((t - t0) / dur, 0, 1);
      var eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
      el.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if (!reduced && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ── Shared scroll loop: nav progress · parallax · timeline ─── */
  var nav = document.getElementById('nav');
  var crm = document.querySelector('.crm');
  var tl = document.getElementById('timeline');
  var tlSvg = tl ? tl.querySelector('.tl-line') : null;
  var tlLine = document.getElementById('tlLine');
  var tlItems = tl ? tl.querySelectorAll('.tl-item') : [];
  var tlLen = 0;

  function measureTimeline() {
    if (!tlSvg || !tlLine) return;
    tlLen = tlSvg.clientHeight;
    tlLine.style.strokeDasharray = tlLen;
    if (reduced) {
      tlLine.style.strokeDashoffset = 0;
      tlItems.forEach(function (it) { it.classList.add('lit'); });
    }
  }

  function update() {
    var sy = window.scrollY;

    // Nav: border + shadow fade in over the first 64px of scroll
    nav.style.setProperty('--nav-p', clamp(sy / 64, 0, 1).toFixed(3));

    if (reduced) return;

    // Hero parallax: mockup trails the scroll by up to ~14px (desktop only)
    if (crm && window.innerWidth > 1024) {
      crm.style.transform = 'translate3d(0,' + Math.min(sy * 0.1, 14).toFixed(1) + 'px,0)';
    } else if (crm) {
      crm.style.transform = '';
    }

    // Timeline: line draws toward a focus point at 72% of the viewport
    if (tlLine && tlLen > 0) {
      var top = tl.getBoundingClientRect().top + 8; // svg starts 8px into .tl
      var drawn = clamp(window.innerHeight * 0.72 - top, 0, tlLen);
      tlLine.style.strokeDashoffset = tlLen - drawn;
      tlItems.forEach(function (it) {
        var dot = it.querySelector('.tl-dot');
        // offset of the dot's center within the timeline (dot is absolute inside the item)
        var mid = it.offsetTop + dot.offsetTop + dot.offsetHeight / 2 - 8;
        it.classList.toggle('lit', drawn >= mid);
      });
    }
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { update(); ticking = false; });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measureTimeline(); onScroll(); }, { passive: true });
  measureTimeline();
  update();

  /* ── Booking form (contact.html): pre-filled mailto, no backend ── */
  var bookForm = document.getElementById('bookForm');
  if (bookForm) {
    bookForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!bookForm.reportValidity()) return;
      var v = function (id) { return bookForm.querySelector('#' + id).value.trim(); };
      var body = "Nom de l'entreprise : " + v('f-entreprise') +
        "\nSecteur d'activité : " + v('f-secteur') +
        "\nZone d'intervention principale : " + v('f-zone') +
        "\nVolume de chantiers par mois : " + (v('f-volume') || '—');
      window.location.href = 'mailto:info@leanbridge-solutions.com' +
        '?subject=' + encodeURIComponent("Préparation d'appel — " + v('f-entreprise')) +
        '&body=' + encodeURIComponent(body);
    });
  }

  /* ── FAQ accordion: animated open/close ──────────────────────── */
  document.querySelectorAll('.faq details').forEach(function (d) {
    var summary = d.querySelector('summary');
    var body = d.querySelector('.faq-body');
    if (!summary || !body) return;
    summary.addEventListener('click', function (e) {
      if (reduced || !body.animate) return; // native toggle
      e.preventDefault();
      body.getAnimations().forEach(function (a) { a.cancel(); });
      if (d.open) {
        var h = body.offsetHeight;
        var closing = body.animate(
          [{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
          { duration: 220, easing: 'cubic-bezier(.4,0,.2,1)' }
        );
        closing.onfinish = function () { d.open = false; };
      } else {
        d.open = true;
        var h2 = body.offsetHeight;
        body.animate(
          [{ height: '0px', opacity: 0 }, { height: h2 + 'px', opacity: 1 }],
          { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)' }
        );
      }
    });
  });
})();
