/**
 * Web7 Tech Solutions — UI behaviour
 * Navigation, reveal-on-scroll, counters, estimator, portfolio filter,
 * WhatsApp brief form, demo modals and toast. Three.js scenes live in scene.js.
 */
(function () {
  'use strict';
  document.documentElement.classList.remove('no-js');

  var WHATSAPP = '918921399907';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('DOMContentLoaded', function () {
    initNav();
    initReveal();
    initCounters();
    initRotator();
    initEstimator();
    initFilter();
    initForm();
    initModal();
    initCopy();
    var year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
  });

  function waLink(text) {
    return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text);
  }

  /* ---------- Navigation ---------- */
  function initNav() {
    var header = document.getElementById('siteHeader');
    var toggle = document.getElementById('menuToggle');
    var nav = document.getElementById('primaryNav');
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
    var lastY = window.scrollY;
    var ticking = false;

    function setOpen(open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.classList.toggle('no-scroll', open);
      if (open) header.classList.remove('is-hidden');
    }

    toggle.addEventListener('click', function () {
      setOpen(!nav.classList.contains('is-open'));
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 980 && nav.classList.contains('is-open')) setOpen(false);
    });

    function onScroll() {
      var y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 20);
      if (!nav.classList.contains('is-open')) {
        header.classList.toggle('is-hidden', y > lastY && y > 400);
      }
      lastY = y;
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        window.requestAnimationFrame(onScroll);
        ticking = true;
      }
    }, { passive: true });
    onScroll();

    // Active section highlighting
    if ('IntersectionObserver' in window) {
      var map = {};
      links.forEach(function (l) {
        var id = l.getAttribute('href').slice(1);
        var sec = document.getElementById(id);
        if (sec) map[id] = l;
      });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && map[en.target.id]) {
            links.forEach(function (l) { l.classList.remove('is-active'); });
            map[en.target.id].classList.add('is-active');
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
    }
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    var items = document.querySelectorAll('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    // Stagger siblings
    items.forEach(function (el) {
      var parent = el.parentElement;
      var sibs = Array.prototype.filter.call(parent.children, function (c) { return c.classList.contains('reveal'); });
      var i = sibs.indexOf(el);
      if (i > 0) el.style.setProperty('--d', Math.min(i * 0.08, 0.5) + 's');
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) { io.observe(el); });

    // Fallback: rect check on scroll/load in case IntersectionObserver is throttled
    var pending = Array.prototype.slice.call(items);
    function check() {
      var vh = window.innerHeight;
      pending = pending.filter(function (el) {
        if (el.classList.contains('is-in')) return false;
        var r = el.getBoundingClientRect();
        if (r.top < vh - 40 && r.bottom > 0) { el.classList.add('is-in'); return false; }
        return true;
      });
      if (!pending.length) window.removeEventListener('scroll', onScroll);
    }
    var queued = false;
    function onScroll() {
      if (queued) return;
      queued = true;
      setTimeout(function () { queued = false; check(); }, 150);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('load', check);
    setTimeout(check, 300);
  }

  /* ---------- Count-up numbers ---------- */
  function initCounters() {
    var nums = document.querySelectorAll('.count');
    function run(el) {
      var to = parseInt(el.getAttribute('data-to'), 10) || 0;
      if (reduceMotion) { el.textContent = to.toLocaleString('en-IN'); return; }
      var start = null;
      var dur = 1600;
      function step(t) {
        if (!start) start = t;
        var p = Math.min((t - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(to * eased).toLocaleString('en-IN');
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    if (!('IntersectionObserver' in window)) { nums.forEach(run); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { run(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    nums.forEach(function (n) { io.observe(n); });
  }

  /* ---------- Hero word rotator ---------- */
  function initRotator() {
    var el = document.getElementById('heroRotator');
    if (!el || reduceMotion) return;
    var words = ['grow brands.', 'convert visitors.', 'scale startups.', 'delight users.'];
    var i = 0;
    setInterval(function () {
      el.classList.add('is-out');
      setTimeout(function () {
        i = (i + 1) % words.length;
        el.textContent = words[i];
        el.classList.remove('is-out');
      }, 400);
    }, 3200);
  }

  /* ---------- Estimator ---------- */
  function initEstimator() {
    var types = document.querySelectorAll('.calc-type');
    var addons = document.querySelectorAll('.calc-addon');
    var timeline = document.getElementById('calcTimeline');
    var priceEl = document.getElementById('calcPrice');
    var sumType = document.getElementById('sumType');
    var sumAddons = document.getElementById('sumAddons');
    var sumTimeline = document.getElementById('sumTimeline');
    var send = document.getElementById('calcSend');
    if (!priceEl) return;

    var tiers = {
      invitation: { name: 'Digital invitation', price: 999 },
      business: { name: 'Business website', price: 4999 },
      ecommerce: { name: 'E-commerce store', price: 7999 },
      hospital: { name: 'Hospital & billing system', price: 9999 },
      custom: { name: 'Custom full-stack web app', price: 13999 }
    };
    var timelines = {
      standard: { label: 'Standard (3–5 days)', extra: 0 },
      rush: { label: 'Express (48 hours)', extra: 1200 },
      flexible: { label: 'Flexible', extra: 0 }
    };
    var current = 'invitation';

    types.forEach(function (btn) {
      btn.addEventListener('click', function () {
        types.forEach(function (b) {
          b.classList.remove('is-selected');
          b.setAttribute('aria-checked', 'false');
        });
        btn.classList.add('is-selected');
        btn.setAttribute('aria-checked', 'true');
        current = btn.getAttribute('data-type');
        update();
      });
    });
    addons.forEach(function (a) { a.addEventListener('change', update); });
    timeline.addEventListener('change', update);

    function update() {
      var tier = tiers[current] || tiers.invitation;
      var tl = timelines[timeline.value] || timelines.standard;
      var total = tier.price + tl.extra;
      var names = [];
      addons.forEach(function (a) {
        if (a.checked) {
          total += parseInt(a.value, 10) || 0;
          names.push(a.getAttribute('data-name'));
        }
      });
      var formatted = '₹' + total.toLocaleString('en-IN');
      if (priceEl.textContent !== formatted) {
        priceEl.textContent = formatted;
        priceEl.classList.remove('bump');
        void priceEl.offsetWidth;
        priceEl.classList.add('bump');
      }
      sumType.textContent = tier.name;
      sumAddons.textContent = names.length ? names.join(', ') : 'None';
      sumTimeline.textContent = tl.label;

      send.href = waLink([
        'Hi Web7 Tech Solutions! I used the project estimator on your website.',
        '',
        'Category: ' + tier.name,
        'Add-ons: ' + (names.length ? names.join(', ') : 'None'),
        'Timeline: ' + tl.label,
        'Estimated budget: ' + formatted,
        '',
        'Please share the next steps.'
      ].join('\n'));
    }
    update();
  }

  /* ---------- Portfolio filter ---------- */
  function initFilter() {
    var btns = document.querySelectorAll('.filter');
    var cases = document.querySelectorAll('.case');
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter');
        btns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        cases.forEach(function (c) {
          var cats = (c.getAttribute('data-category') || '').split(/\s+/);
          var show = f === 'all' || cats.indexOf(f) !== -1;
          c.classList.toggle('is-hidden', !show);
          if (show && !reduceMotion && c.animate) {
            c.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }],
              { duration: 450, easing: 'cubic-bezier(0.22,1,0.36,1)' });
          }
        });
      });
    });
  }

  /* ---------- Brief form → WhatsApp ---------- */
  function initForm() {
    var form = document.getElementById('briefForm');
    if (!form) return;

    function setError(input, msg) {
      var field = input.closest('.field');
      var err = field.querySelector('.err');
      field.classList.toggle('has-error', !!msg);
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (err) err.textContent = msg || '';
    }

    function validate(input) {
      var v = input.value.trim();
      if (input.required && !v) return 'This field is required.';
      if (input.type === 'tel' && v && !/^\+?[0-9\s\-]{10,15}$/.test(v)) return 'Enter a valid phone number (10–15 digits).';
      if (input.minLength > 0 && v.length < input.minLength) return 'Please add a little more detail.';
      return '';
    }

    form.querySelectorAll('[required]').forEach(function (inp) {
      inp.addEventListener('blur', function () { setError(inp, validate(inp)); });
      inp.addEventListener('input', function () {
        if (inp.closest('.field').classList.contains('has-error')) setError(inp, validate(inp));
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      form.querySelectorAll('[required]').forEach(function (inp) {
        var msg = validate(inp);
        setError(inp, msg);
        if (msg && !firstBad) firstBad = inp;
      });
      if (firstBad) { firstBad.focus(); return; }

      var d = new FormData(form);
      var text = [
        'Hi Web7 Tech Solutions! New project brief:',
        '',
        'Name: ' + d.get('name').trim(),
        'Phone: ' + d.get('phone').trim(),
        'Business / event: ' + (d.get('business').trim() || '—'),
        'Service: ' + d.get('service'),
        'Budget: ' + d.get('budget'),
        'Timeline: ' + d.get('timeline'),
        '',
        'Details:',
        d.get('message').trim()
      ].join('\n');

      var win = window.open(waLink(text), '_blank');
      if (win) win.opener = null;
      else window.location.href = waLink(text);
      toast('Opening WhatsApp with your brief…');
      form.reset();
    });
  }

  /* ---------- Demo modal ---------- */
  function initModal() {
    var modal = document.getElementById('demoModal');
    var box = modal.querySelector('.modal-box');
    var content = document.getElementById('modalContent');
    var closeBtn = document.getElementById('modalClose');
    var lastFocus = null;
    var timer = null;

    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('.btn-open-demo');
      if (!trigger) return;
      e.preventDefault();
      open(trigger.getAttribute('data-demo'), trigger);
    });

    closeBtn.addEventListener('click', close);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') trapFocus(e);
    });

    function trapFocus(e) {
      var f = box.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    function open(type, trigger) {
      lastFocus = trigger;
      content.innerHTML = type === 'hospital-billing' ? hospitalDemo() : weddingDemo();
      modal.hidden = false;
      document.body.classList.add('no-scroll');
      requestAnimationFrame(function () { modal.classList.add('is-open'); });
      box.focus();
      if (type !== 'hospital-billing') startCountdown();
    }

    function close() {
      modal.classList.remove('is-open');
      document.body.classList.remove('no-scroll');
      clearInterval(timer);
      setTimeout(function () { modal.hidden = true; content.innerHTML = ''; }, 300);
      if (lastFocus) lastFocus.focus();
    }

    function startCountdown() {
      // Demo event: always ~124 days from today at 10:30
      var target = new Date();
      target.setDate(target.getDate() + 124);
      target.setHours(10, 30, 0, 0);
      var el = {
        d: content.querySelector('[data-cd="d"]'),
        h: content.querySelector('[data-cd="h"]'),
        m: content.querySelector('[data-cd="m"]'),
        s: content.querySelector('[data-cd="s"]')
      };
      function pad(n) { return String(n).padStart(2, '0'); }
      function tick() {
        var diff = Math.max(0, target - new Date());
        el.d.textContent = Math.floor(diff / 864e5);
        el.h.textContent = pad(Math.floor(diff / 36e5) % 24);
        el.m.textContent = pad(Math.floor(diff / 6e4) % 60);
        el.s.textContent = pad(Math.floor(diff / 1e3) % 60);
      }
      tick();
      clearInterval(timer);
      timer = setInterval(tick, 1000);
    }

    function weddingDemo() {
      return '' +
        '<p class="demo-tag"><i class="fas fa-heart"></i> Live invitation demo</p>' +
        '<h3 class="demo-title" id="modalTitle">Alexander &amp; Julianna</h3>' +
        '<p class="demo-sub">Save the date &mdash; join us to celebrate our wedding.</p>' +
        '<div class="countdown" aria-label="Countdown to the ceremony">' +
          '<div><b data-cd="d">0</b><small>DAYS</small></div>' +
          '<div><b data-cd="h">00</b><small>HOURS</small></div>' +
          '<div><b data-cd="m">00</b><small>MINS</small></div>' +
          '<div><b data-cd="s">00</b><small>SECS</small></div>' +
        '</div>' +
        '<div class="demo-cards">' +
          '<div><h4><i class="fas fa-church"></i>Holy Matrimony</h4><p>St. Mary\'s Cathedral &middot; 10:30 AM</p></div>' +
          '<div><h4><i class="fas fa-champagne-glasses"></i>Reception</h4><p>Royal Orchid Palace &middot; 6:00 PM</p></div>' +
        '</div>' +
        '<p class="demo-sub">Includes WhatsApp RSVP, Google Maps directions, background music and a photo gallery.</p>' +
        '<div class="demo-actions">' +
          '<a class="btn btn-whatsapp" target="_blank" rel="noopener" href="' +
            waLink('Hi Sanju, I loved the digital invitation demo. I\'d like an invitation website for my event.') +
          '"><i class="fab fa-whatsapp"></i> Get your invitation (from ₹999)</a>' +
        '</div>';
    }

    function hospitalDemo() {
      return '' +
        '<p class="demo-tag"><i class="fas fa-hospital"></i> Healthcare system demo</p>' +
        '<h3 class="demo-title" id="modalTitle">Clinic &amp; hospital management</h3>' +
        '<p class="demo-sub">Slot scheduling, patient records and GST-compliant billing for clinics and hospitals.</p>' +
        '<div class="invoice">' +
          '<div class="invoice-row head"><span>Procedure</span><span>Qty</span><span>Amount</span></div>' +
          '<div class="invoice-row"><span>Consultation &amp; scaling</span><span>1</span><span>₹1,200.00</span></div>' +
          '<div class="invoice-row"><span>Digital X-ray (OPG)</span><span>1</span><span>₹650.00</span></div>' +
          '<div class="invoice-total"><span>Total (GST incl.)</span><span class="grad-text">₹1,850.00</span></div>' +
        '</div>' +
        '<div class="demo-cards">' +
          '<div><h4><i class="fas fa-calendar-check"></i>Online appointments</h4><p>Patients pick a doctor and slot, then get an instant WhatsApp / SMS confirmation.</p></div>' +
          '<div><h4><i class="fas fa-lock"></i>Secure records</h4><p>Protected patient data, prescription downloads and billing history.</p></div>' +
        '</div>' +
        '<div class="demo-actions">' +
          '<a class="btn btn-ghost" target="_blank" rel="noopener" href="https://manjalydentalclinic.vercel.app/"><i class="fas fa-arrow-up-right-from-square"></i> Live clinic site</a>' +
          '<a class="btn btn-whatsapp" target="_blank" rel="noopener" href="' +
            waLink('Hi Sanju, I\'m interested in a hospital / clinic appointment and billing system.') +
          '"><i class="fab fa-whatsapp"></i> Discuss your system</a>' +
        '</div>';
    }
  }

  /* ---------- Copy phone ---------- */
  function initCopy() {
    var btn = document.getElementById('copyPhone');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var num = '+91 8921399907';
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(num).then(function () { toast('Number copied: ' + num); },
          function () { toast('WhatsApp: ' + num); });
      } else {
        toast('WhatsApp: ' + num);
      }
    });
  }

  /* ---------- Toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-visible'); }, 3200);
  }
})();
