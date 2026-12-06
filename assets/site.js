// Kenan İtik · Proje Kitapları — sayfa davranışları (metinler HTML'de durur, burada dil yok)
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Üst şerit: fotoğrafın üstünde saydam, aşağı inince koyu
  const top = $('#top');
  const onScroll = () => top.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Telefon menüsü
  const menuBtn = $('.menu-btn');
  const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('.nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // Menüde bulunulan bölüm: üst şeridin altındaki ilk üçte birde başlayan son bölüm
  const links = $$('.nav a[href^="#"]:not(.btn)');
  const targets = links.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  const mark = (id) => links.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + id));
  let lock = 0;
  const spy = () => {
    if (Date.now() < lock) return;
    const line = innerHeight * 0.35;
    let id = '';
    targets.forEach((el) => { if (el.getBoundingClientRect().top <= line) id = el.id; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) id = targets[targets.length - 1].id;
    mark(id);
  };
  addEventListener('scroll', () => requestAnimationFrame(spy), { passive: true });
  links.forEach((a) => a.addEventListener('click', () => { mark(a.getAttribute('href').slice(1)); lock = Date.now() + 1200; }));
  spy();

  // Galeri: her çalışmanın kendi kaydırılabilir sayfaları, okları, küçük resimleri
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const pad = (n) => String(n).padStart(2, '0');
  $$('.stage').forEach((stage) => {
    const track = $('.track', stage);
    if (!track) return;
    const slides = $$('.slide', track);
    const thumbs = $$('.thumbs button', stage);
    const cur = $('.cur', stage), capText = $('.cap-text', stage), bar = $('.bar', stage);
    const prev = $('.prev', stage), next = $('.next-btn', stage);
    let index = 0;

    const go = (i) => {
      index = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: slides[index].offsetLeft - track.offsetLeft, behavior: reduce.matches ? 'auto' : 'smooth' });
    };
    const update = () => {
      index = Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
      cur.textContent = pad(index + 1);
      capText.textContent = slides[index].dataset.cap;
      bar.style.setProperty('--p', ((index + 1) / slides.length * 100) + '%');
      prev.disabled = index === 0;
      next.disabled = index === slides.length - 1;
      thumbs.forEach((t, k) => t.toggleAttribute('aria-current', k === index));
      const t = thumbs[index];
      if (t) t.parentElement.scrollTo({ left: t.offsetLeft - t.parentElement.clientWidth / 2 + t.clientWidth / 2, behavior: 'smooth' });
    };
    let raf;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    prev.addEventListener('click', () => go(index - 1));
    next.addEventListener('click', () => go(index + 1));
    thumbs.forEach((t, k) => t.addEventListener('click', () => go(k)));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
    });
    addEventListener('resize', () => go(index));
    update();
  });

  // Büyük görüntü
  const box = $('#lightbox');
  if (box && typeof box.showModal === 'function') {
    const img = $('img', box);
    $$('[data-full]').forEach((btn) => btn.addEventListener('click', () => {
      img.src = btn.dataset.full;
      img.alt = ($('img', btn) || {}).alt || '';
      box.showModal();
      $('.pan', box).scrollLeft = 0;
    }));
    box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('[data-close]')) box.close(); });
  }

  // Projeye oranla: proje değeri seçilince paketin bu değere oranı
  const calcBox = $('.calc-box');
  if (calcBox) {
    const tr = calcBox.dataset.lang === 'tr';
    const price = Number(calcBox.dataset.price);
    const range = $('#pv', calcBox), out = $('#pvOut', calcBox), ratio = $('#ratio', calcBox), note = $('#ratioNote', calcBox);
    const loc = tr ? 'tr-TR' : 'en-GB';
    const money = (n) => tr ? n.toLocaleString(loc) + ' £' : '£' + n.toLocaleString(loc);
    const show = () => {
      const v = Number(range.value);
      const r = price / v;
      out.textContent = money(v);
      const pct = (r * 100).toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 3 });
      ratio.textContent = tr ? '%' + pct : pct + '%';
      const perMille = r * 1000;
      if (tr) note.textContent = perMille < 1 ? 'Proje değerinin binde birinden az.' : 'Proje değerinin binde ' + perMille.toLocaleString(loc, { maximumFractionDigits: 1 }) + "'i.";
      else note.textContent = perMille < 1 ? 'Less than £1 for every £1,000 of project value.' : '£' + perMille.toLocaleString(loc, { maximumFractionDigits: 1 }) + ' for every £1,000 of project value.';
      range.style.setProperty('--fill', ((v - range.min) / (range.max - range.min) * 100) + '%');
    };
    range.addEventListener('input', show);
    show();
  }

  // Bölümler görünür olunca yumuşakça belirir
  const rv = $$('.rv');
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); seen.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach((el, i) => { el.style.transitionDelay = (i % 3) * 80 + 'ms'; seen.observe(el); });
  } else {
    rv.forEach((el) => el.classList.add('in'));
  }
  window.__siteReady = true;
}
