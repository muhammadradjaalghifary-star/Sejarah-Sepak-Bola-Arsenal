// Interaksi ringan: menu HP, dropdown era, header, animasi muncul, penanda musim aktif.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  // Menu HP: panel & ikon beranimasi halus lewat CSS (data-open).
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
      document.documentElement.style.overflow = open ? 'hidden' : '';
    };
    menuBtn.addEventListener('click', () => setOpen(menuBtn.getAttribute('aria-expanded') !== 'true'));
    scrim && scrim.addEventListener('click', () => setOpen(false));
    $$('a', panel).forEach((a) => a.addEventListener('click', () => setOpen(false)));
    window.addEventListener('keydown', (e) => e.key === 'Escape' && setOpen(false));
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (q) => q.matches && setOpen(false));
  }

  // Dropdown era (desktop)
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

  // Header & progress bar
  const header = $('.header');
  const bar = $('.progress');
  const onScroll = () => {
    const y = window.scrollY;
    header && header.classList.toggle('scrolled', y > 8);
    if (bar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Animasi muncul
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  // Penanda musim aktif di rel jersey
  const rail = $('.season-rail');
  if (rail && 'IntersectionObserver' in window) {
    const links = $$('a', rail);
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const sio = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((l) => l.classList.remove('active'));
        const a = map.get(en.target.id);
        if (a) {
          a.classList.add('active');
          const left = a.offsetLeft - rail.clientWidth / 2 + a.clientWidth / 2;
          rail.scrollTo({ left, behavior: 'smooth' });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('[data-season]').forEach((s) => sio.observe(s));
  }
})();

// Animasi teks dengan GSAP: split text (hero), marquee, scramble (judul section).
(function () {
  const root = document.documentElement;
  const g = window.gsap;
  if (!g || !window.SplitText || !window.ScrambleTextPlugin || !window.ScrollTrigger) {
    root.classList.remove('gsap-on');
    return;
  }
  g.registerPlugin(SplitText, ScrambleTextPlugin, ScrollTrigger);

  const mm = g.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // 1) Judul hero: huruf demi huruf naik dari bawah, sekali saat halaman dibuka.
    const heads = Array.from(document.querySelectorAll('[data-split]'));
    let splits = [];
    const runSplit = () => {
      heads.forEach((h) => {
        // "words,chars" menjaga kata tetap utuh saat baris membungkus di HP.
        const st = SplitText.create(h, { type: 'words,chars', aria: 'auto' });
        splits.push(st);
        g.set(h, { visibility: 'visible' });
        g.from(st.chars, {
          yPercent: 90, autoAlpha: 0, duration: 1.1, ease: 'expo.out',
          stagger: 0.022, delay: 0.15,
          onComplete: () => st.revert(),
        });
      });
    };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(runSplit);

    // 2) Marquee: satu baris besar berjalan pelan tanpa putus.
    const tweens = Array.from(document.querySelectorAll('.marquee-track')).map((t) =>
      g.to(t, { xPercent: -50, duration: 70, ease: 'none', repeat: -1, force3D: true }));

    // 3) Scramble: saat judul section terlihat, acak sebentar lalu susun jadi teks asli.
    const triggers = Array.from(document.querySelectorAll('[data-scramble]')).map((el) => {
      const original = el.textContent.trim();
      return ScrollTrigger.create({
        trigger: el, start: 'top 88%', once: true,
        onEnter: () => {
          // Acak per kata agar spasi dan lebar baris tetap sama (rapi di HP).
          el.setAttribute('aria-label', original);
          const st = SplitText.create(el, { type: 'words', aria: 'none' });
          st.words.forEach((w) => {
            const txt = w.textContent;
            g.set(w, { display: 'inline-block', minWidth: w.offsetWidth });
            g.to(w, {
              duration: 1.1, ease: 'power1.out',
              scrambleText: { text: txt, chars: 'abcdefghijklmnoprstuvwxyz', speed: 0.35, revealDelay: 0.3 },
            });
          });
          g.delayedCall(1.25, () => { st.revert(); el.removeAttribute('aria-label'); });
        },
      });
    });

    return () => {
      splits.forEach((s) => s.revert());
      tweens.forEach((t) => t.kill());
      triggers.forEach((t) => t.kill());
    };
  });

  // Reduced motion: tampilkan semua teks langsung tanpa animasi.
  mm.add('(prefers-reduced-motion: reduce)', () => {
    root.classList.remove('gsap-on');
  });
})();
