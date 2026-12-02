
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = window.matchMedia('(hover: none)').matches;

// Scroll effects: header state, hide-on-scroll-down, progress line, parallax
const header = document.querySelector('.site-header');
const progress = document.querySelector('.progress');
const heroBg = document.querySelector('.hero-bg');
const parallaxImgs = [...document.querySelectorAll('.parallax img')];
let lastY = window.scrollY;
let ticking = false;

const onScroll = () => {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  header.classList.toggle('scrolled', y > 24);
  if (!document.body.classList.contains('nav-open')) {
    if (y > lastY + 4 && y > 320) header.classList.add('hide');
    else if (y < lastY - 4 || y < 320) header.classList.remove('hide');
  }
  lastY = y;
  progress.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);

  if (!reduceMotion && !isTouch) {
    if (y < window.innerHeight * 1.2) heroBg.style.setProperty('--hy', `${(y * 0.28).toFixed(1)}px`);
    parallaxImgs.forEach((img) => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const offset = (r.top + r.height / 2 - window.innerHeight / 2) * -0.07;
      img.style.setProperty('--py', `${offset.toFixed(1)}px`);
    });
  }
  ticking = false;
};
window.addEventListener('scroll', () => {
  if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
}, { passive: true });
onScroll();

// Split headlines into words so they can rise in one by one
document.querySelectorAll('h2, .footer-big').forEach((el) => {
  let i = 0;
  const wrap = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(document.createTextNode(part)); return; }
          const w = document.createElement('span');
          w.className = 'w';
          const inner = document.createElement('span');
          inner.textContent = part;
          inner.style.setProperty('--wi', i++);
          w.append(inner);
          frag.append(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        wrap(child);
      }
    });
  };
  wrap(el);
  el.classList.add('split-ready');
});

// Stagger sibling reveals (cards, pillars, steps…)
document.querySelectorAll('.reveal').forEach((el) => {
  const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
  const idx = sibs.indexOf(el);
  if (sibs.length > 1 && idx > 0) el.style.setProperty('--sd', `${Math.min(idx, 5) * 110}ms`);
});

// Mobile nav
const toggle = document.getElementById('navToggle');
const setNav = (open) => {
  document.body.classList.toggle('nav-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
toggle.addEventListener('click', () => setNav(!document.body.classList.contains('nav-open')));
document.querySelectorAll('.nav a').forEach((a) => a.addEventListener('click', () => setNav(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setNav(false); });

// Reveal on scroll
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
}

// Plant Guide: search and filter
const plantSearch = document.getElementById('plantSearch');
if (plantSearch) {
  const plants = [...document.querySelectorAll('#plantList .plant')];
  const chips = [...document.querySelectorAll('.finder-chips .chip')];
  const count = document.getElementById('plantCount');
  const empty = document.getElementById('plantEmpty');
  let filter = 'all';
  const apply = () => {
    const q = plantSearch.value.trim().toLowerCase();
    let shown = 0;
    plants.forEach((li) => {
      const ok = (filter === 'all' || li.dataset.cat === filter) && (!q || li.dataset.name.includes(q) || li.dataset.cat.includes(q));
      li.hidden = !ok;
      if (ok) shown += 1;
    });
    count.textContent = `${shown} plant${shown === 1 ? '' : 's'}`;
    empty.hidden = shown !== 0;
  };
  plantSearch.addEventListener('input', apply);
  chips.forEach((c) => c.addEventListener('click', () => {
    filter = c.dataset.filter;
    chips.forEach((x) => { const on = x === c; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
    apply();
  }));
}

// Copy-email buttons
document.querySelectorAll('.copy-btn').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const text = btn.dataset.copy;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = 'Copied';
    } catch {
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(btn.closest('.supplier-contact, .contact-card').querySelector('.supplier-email, .copy-text'));
      sel.removeAllRanges(); sel.addRange(range);
      btn.textContent = 'Selected, press copy';
    }
    setTimeout(() => { btn.textContent = 'Copy email'; }, 2200);
  });
});

// Menu: highlight the section on screen
const navLinks = [...document.querySelectorAll('.nav a[href^="#"]')];
if ('IntersectionObserver' in window) {
  const byId = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.remove('active'));
      byId.get(e.target.id)?.classList.add('active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  byId.forEach((_, id) => { const el = document.getElementById(id); if (el) spy.observe(el); });
}

// Footer wordmark rises into place
const wordmark = document.querySelector('.wordmark');
if (wordmark && 'IntersectionObserver' in window) {
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { wordmark.classList.add('in'); o.disconnect(); } }, { threshold: 0.2 }).observe(wordmark);
} else if (wordmark) wordmark.classList.add('in');

// Magnetic buttons (mouse only)
if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.magnetic').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.18;
      const y = (e.clientY - r.top - r.height / 2) * 0.3;
      btn.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
  });
}

// Sticky Plant Guide button (phones): shows after the hero, hides at the guide and footer
const sticky = document.getElementById('stickyCta');
if (sticky && 'IntersectionObserver' in window) {
  const watched = new Map();
  const update = () => {
    const show = !watched.get('hero') && !watched.get('guide') && !watched.get('footer');
    sticky.classList.toggle('show', show);
    sticky.setAttribute('aria-hidden', String(!show));
    sticky.tabIndex = show ? 0 : -1;
  };
  const io2 = new IntersectionObserver((entries) => {
    entries.forEach((e) => watched.set(e.target.dataset.watch, e.isIntersecting));
    update();
  });
  [['hero', '.hero'], ['guide', '#guide'], ['footer', '.site-footer']].forEach(([k, sel]) => {
    const el = document.querySelector(sel);
    if (el) { el.dataset.watch = k; watched.set(k, k === 'hero'); io2.observe(el); }
  });
}

document.getElementById('year').textContent = new Date().getFullYear();
