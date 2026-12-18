// Arsip Arsenal — interaksi & animasi.
// Dirancang agar scroll tetap 60 fps: tanpa listener scroll bila browser mendukung,
// tanpa forced reflow (baca layout dulu, baru tulis), animasi hanya memakai transform/opacity,
// dan animasi yang tidak terlihat otomatis dijeda.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const root = document.documentElement;
  const hasIO = 'IntersectionObserver' in window;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Menu HP: panel & ikon beranimasi halus lewat CSS (data-open).
  const menuBtn = $('#menuBtn');
  const panel = $('#mobileMenu');
  const scrim = $('#menuScrim');
  if (menuBtn && panel) {
    $$('a, .eyebrow', panel).forEach((el, i) => el.style.setProperty('--i', i));
    const setOpen = (open) => {
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
      panel.dataset.open = String(open);
      panel.inert = !open;
      scrim && scrim.classList.toggle('on', open);
      root.style.overflow = open ? 'hidden' : '';
    };
    menuBtn.addEventListener('click', () => setOpen(menuBtn.getAttribute('aria-expanded') !== 'true'));
    scrim && scrim.addEventListener('click', () => setOpen(false));
    $$('a', panel).forEach((a) => a.addEventListener('click', () => setOpen(false)));
    window.addEventListener('keydown', (e) => e.key === 'Escape' && setOpen(false));
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (q) => q.matches && setOpen(false));
  }

  // ---- Dropdown era (desktop)
  const eraBtn = $('#eraBtn');
  const eraMenu = $('#eraMenu');
  if (eraBtn && eraMenu) {
    $$('a', eraMenu).forEach((el, i) => el.style.setProperty('--i', i));
    const isOpen = () => eraMenu.dataset.open === 'true';
    const setEra = (open) => { eraBtn.setAttribute('aria-expanded', String(open)); eraMenu.dataset.open = String(open); eraMenu.inert = !open; };
    eraBtn.addEventListener('click', (e) => { e.stopPropagation(); setEra(!isOpen()); });
    document.addEventListener('click', (e) => { if (isOpen() && !eraMenu.contains(e.target)) setEra(false); });
    window.addEventListener('keydown', (e) => e.key === 'Escape' && setEra(false));
  }

  // ---- Header "scrolled": pakai sentinel + IntersectionObserver (nol listener scroll).
  const header = $('.header');
  const bar = $('.progress');
  const setScrolled = (v) => header && header.classList.toggle('scrolled', v);
  let scrollFallback = !hasIO;
  if (header && hasIO) {
    const sentinel = document.createElement('div');
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none;visibility:hidden';
    document.body.appendChild(sentinel);
    new IntersectionObserver((es) => setScrolled(!es[0].isIntersecting)).observe(sentinel);
  }

  // ---- Progress bar: CSS scroll-timeline bila didukung (jalan di compositor, tanpa JS).
  const cssProgress = !reduceMotion && window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()');
  if (bar && !cssProgress) scrollFallback = true;

  // Fallback (browser lama / reduced motion): satu listener, dibatasi 1x per frame,
  // dan tinggi dokumen di-cache lewat ResizeObserver supaya tidak membaca layout tiap scroll.
  if (scrollFallback) {
    let maxScroll = 0, ticking = false, lastScrolled = null, lastP = -1;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      if (!hasIO && header) {
        const s = y > 8;
        if (s !== lastScrolled) { lastScrolled = s; setScrolled(s); }
      }
      if (bar && !cssProgress) {
        const p = maxScroll > 0 ? Math.min(1, y / maxScroll) : 0;
        if (Math.abs(p - lastP) > 0.001) { lastP = p; bar.style.transform = `scaleX(${p})`; }
      }
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    const measure = () => { maxScroll = Math.max(0, root.scrollHeight - window.innerHeight); onScroll(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
    else window.addEventListener('load', measure);
    onScroll();
  }

  // ---- Animasi muncul (reveal)
  const reveals = $$('.reveal');
  if (hasIO) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  // ---- Penanda musim aktif di rel jersey.
  // Urutan: BACA geometri dulu, baru TULIS class/scroll (menghindari forced reflow).
  // Ada dua .season-rail di halaman era (pindah era & daftar musim); pakai yang berisi tautan #musim-*.
  const rail = $$('.season-rail').find((r) => $('a[href^="#"]', r)) || null;
  if (rail && hasIO) {
    const links = $$('a', rail);
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    let current = links.find((l) => l.classList.contains('active')) || null;
    const sio = new IntersectionObserver((entries) => {
      let hit = null;
      entries.forEach((en) => { if (en.isIntersecting) hit = en.target; });
      const a = hit && map.get(hit.id);
      if (!a || a === current) return;
      const left = a.offsetLeft - rail.clientWidth / 2 + a.clientWidth / 2; // baca
      links.forEach((l) => l !== a && l.classList.remove('active'));         // tulis
      a.classList.add('active');
      current = a;
      rail.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('[data-season]').forEach((s) => sio.observe(s));
  }
})();

// ---- Animasi teks: hero & marquee murni CSS (jalan di compositor), GSAP hanya untuk efek scramble.
(function () {
  const root = document.documentElement;
  const hasIO = 'IntersectionObserver' in window;
  const g = window.gsap;
  const canSplit = !!(g && window.SplitText);
  if (!canSplit) root.classList.remove('gsap-on');

  // Tunggu CSS font (dimuat async) + font judul; maksimal 1,2 detik agar tidak menahan halaman.
  const fontsReady = () => {
    const link = document.getElementById('fontsCss');
    const cssReady = new Promise((res) => {
      if (!link || link.sheet) return res();
      link.addEventListener('load', res, { once: true });
      link.addEventListener('error', res, { once: true });
    });
    const fonts = cssReady.then(() => (document.fonts && document.fonts.load
      ? Promise.all([document.fonts.load('600 1em Gambetta'), document.fonts.load('500 1em Switzer')])
      : null));
    return Promise.race([fonts, new Promise((r) => setTimeout(r, 1200))]).catch(() => {});
  };

  // Mulai setelah frame pertama tergambar, supaya tidak memaksa layout lebih awal saat memuat.
  const afterFirstPaint = (fn) => requestAnimationFrame(() => setTimeout(fn, 0));

  const mqNoMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  if (!mqNoMotion.matches) { root.classList.remove('gsap-on'); return; }

  afterFirstPaint(() => {
    // 1) Judul hero: huruf demi huruf naik dari bawah. Animasi = CSS (.split-run), tanpa tween per huruf.
    if (canSplit) {
      g.registerPlugin(SplitText);
      const heads = Array.from(document.querySelectorAll('[data-split]'));
      fontsReady().then(() => {
        heads.forEach((h) => {
          // "words,chars" menjaga kata tetap utuh saat baris membungkus di HP.
          const st = SplitText.create(h, { type: 'words,chars', aria: 'auto', charsClass: 'char' });
          st.chars.forEach((c, i) => c.style.setProperty('--i', i));   // hanya menulis, tidak membaca layout
          h.style.visibility = 'visible';
          h.classList.add('split-run');
          const last = st.chars[st.chars.length - 1];
          let done = false;
          const finish = () => { if (done) return; done = true; st.revert(); h.classList.remove('split-run'); };
          last && last.addEventListener('animationend', finish, { once: true });
          setTimeout(finish, 2600 + st.chars.length * 20);              // jaring pengaman
        });
      });
    }

    // 2) Marquee: animasi CSS; hanya dijalankan saat terlihat (hemat GPU & baterai).
    const marquees = Array.from(document.querySelectorAll('.marquee'));
    if (hasIO && marquees.length) {
      const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('run', e.isIntersecting)));
      marquees.forEach((m) => io.observe(m));
    } else {
      marquees.forEach((m) => m.classList.add('run'));
    }

    // 3) Scramble: saat judul section terlihat, acak sebentar lalu susun jadi teks asli.
    if (canSplit && window.ScrambleTextPlugin && hasIO) {
      g.registerPlugin(ScrambleTextPlugin);
      const scramble = (el) => {
        const original = el.textContent.trim();
        el.setAttribute('aria-label', original);
        const st = SplitText.create(el, { type: 'words', aria: 'none' });
        // Baca semua lebar sekaligus (1 reflow), baru tulis — bukan baca-tulis-baca per kata.
        const widths = st.words.map((w) => w.offsetWidth);
        st.words.forEach((w, i) => { w.style.display = 'inline-block'; w.style.minWidth = widths[i] + 'px'; });
        st.words.forEach((w) => {
          g.to(w, {
            duration: 1.1, ease: 'power1.out',
            scrambleText: { text: w.textContent, chars: 'abcdefghijklmnoprstuvwxyz', speed: 0.35, revealDelay: 0.3 },
          });
        });
        g.delayedCall(1.25, () => { g.killTweensOf(st.words); st.revert(); el.removeAttribute('aria-label'); });
      };
      const sio = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          sio.unobserve(en.target);
          scramble(en.target);
        });
      }, { rootMargin: '0px 0px -12% 0px' });
      document.querySelectorAll('[data-scramble]').forEach((el) => sio.observe(el));
    }
  });
})();
