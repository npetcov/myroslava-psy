(() => {
  // reveal on scroll
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('active');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reval').forEach(el => observer.observe(el));

  // mobile menu
  const header = document.getElementById('header');
  const burger = document.getElementById('burger');
  const setMenu = open => {
    header.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
  document.querySelectorAll('.nav__link').forEach(a => a.addEventListener('click', () => setMenu(false)));

  // certificate lightbox
  const box = document.getElementById('lightbox');
  const boxImg = box.querySelector('img');
  document.querySelectorAll('.cert').forEach(btn => btn.addEventListener('click', () => {
    boxImg.src = btn.dataset.src;
    boxImg.alt = btn.querySelector('img').alt;
    box.showModal();
  }));
  box.addEventListener('click', e => { if (e.target !== boxImg) box.close(); });


  document.getElementById('year').textContent = new Date().getFullYear();
})();

// certificates: coverflow slider (centre card in focus, others behind)
(() => {
  const track = document.getElementById('certs');
  if (!track) return;
  const prev = document.getElementById('certsPrev');
  const next = document.getElementById('certsNext');
  const count = document.getElementById('certsCount');
  const cards = [...track.children];
  const pad = n => String(n).padStart(2, '0');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const dots = document.createElement('div');
  dots.className = 'certs-dots';
  cards.forEach((_, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', `Сертифікат ${i + 1}`);
    b.addEventListener('click', () => go(i));
    dots.appendChild(b);
  });
  track.after(dots);

  let active = 0;
  const centreOf = el => el.offsetLeft + el.offsetWidth / 2;
  const go = i => {
    i = Math.max(0, Math.min(cards.length - 1, i));
    active = i;
    track.scrollTo({ left: centreOf(cards[i]) - track.clientWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
  };

  const render = () => {
    const mid = track.scrollLeft + track.clientWidth / 2;
    let best = 0, bestD = Infinity;
    cards.forEach((c, i) => {
      const d = (centreOf(c) - mid) / c.offsetWidth;       // distance in card widths
      const a = Math.min(Math.abs(d), 2);
      if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
      const rot = Math.max(-1.5, Math.min(1.5, d)) * -10;
      c.style.transform = `perspective(1400px) rotateY(${rot}deg) scale(${1 - a * 0.22})`;
      c.style.opacity = String(1 - a * 0.32);
      c.style.filter = `blur(${a * 1.6}px) grayscale(${Math.min(a, 1) * 0.6})`;
      c.style.zIndex = String(100 - Math.round(a * 20));
    });
    if (best !== active || !cards[best].classList.contains('is-active')) {
      cards.forEach((c, i) => c.classList.toggle('is-active', i === best));
      [...dots.children].forEach((d, i) => d.classList.toggle('is-active', i === best));
      active = best;
      // preload neighbours so the next card is sharp the moment it arrives
      for (let k = best - 2; k <= best + 2; k++) { const img = cards[k] && cards[k].querySelector('img'); if (img) img.loading = 'eager'; }
    }
    count.textContent = `${pad(active + 1)} / ${pad(cards.length)}`;
    prev.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  };

  // clicking a side card brings it to the centre instead of opening it
  track.addEventListener('click', e => {
    const card = e.target.closest('.cert');
    if (card && !card.classList.contains('is-active')) {
      e.stopPropagation();
      go(cards.indexOf(card));
    }
  }, true);

  prev.addEventListener('click', () => go(active - 1));
  next.addEventListener('click', () => go(active + 1));
  track.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1); }
  });
  let raf = null;
  track.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = null; render(); }); }, { passive: true });
  window.addEventListener('resize', render);
  // start from the middle certificate (instantly, without the scroll animation)
  const mid = Math.floor(cards.length / 2);
  const centre = () => {
    track.style.scrollBehavior = 'auto';
    track.scrollLeft = centreOf(cards[mid]) - track.clientWidth / 2;
    track.style.scrollBehavior = '';
    render();
  };
  centre();
  window.addEventListener('load', () => { if (Math.abs(track.scrollLeft - (centreOf(cards[mid]) - track.clientWidth / 2)) > 2 && active <= 1) centre(); else render(); });
  [mid - 2, mid - 1, mid + 1, mid + 2].forEach(k => { const img = cards[k] && cards[k].querySelector('img'); if (img) img.loading = 'eager'; });
})();

// FAQ: smooth height animation for <details>
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.faq__list details').forEach(d => {
    const summary = d.querySelector('summary');
    const body = d.querySelector('.faq__answer');
    if (!summary || !body) return;
    let anim = null;
    summary.addEventListener('click', e => {
      if (reduce) return;
      e.preventDefault();
      if (anim && d.classList.contains('is-closing')) { anim.cancel(); anim = null; return; } // re-open mid-close
      if (anim) anim.cancel();
      if (!d.open) {
        d.open = true;
        const h = body.scrollHeight;
        anim = body.animate([{ height: '0px' }, { height: h + 'px' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
        anim.onfinish = () => { anim = null; };
      } else {
        d.classList.add('is-closing');
        const h = body.offsetHeight;
        anim = body.animate([{ height: h + 'px' }, { height: '0px' }], { duration: 320, easing: 'ease-in' });
        anim.onfinish = () => { d.open = false; d.classList.remove('is-closing'); anim = null; };
        anim.oncancel = () => d.classList.remove('is-closing');
      }
    });
  });
})();

// music: calm playlist chosen by Myroslava (Pixabay tracks). Browsers only allow sound after a user
// gesture, so it starts on the visitor's first tap / click / key press anywhere on the page.
(() => {
  const btn = document.getElementById('musicBtn');
  if (!btn) return;
  const base = btn.closest('html').lang === 'en' ? '../' : '';
  const tracks = ['atlasaudio-calm-meditation-630762', 'atlasaudio-relaxing-631943', 'nastelbom-emotional-piano-606704', 'atlasaudio-romantic-631947', 'leberch-differently-slowed-reverb-615167']
    .map(n => `${base}assets/music/${n}.m4a`);
  const VOL = 0.35;
  const audio = new Audio();
  audio.preload = 'none';
  let i = 0, playing = false, fadeTimer = null;
  const store = { get: () => { try { return sessionStorage.getItem('music-off'); } catch (e) { return null; } },
                  set: v => { try { v ? sessionStorage.setItem('music-off', '1') : sessionStorage.removeItem('music-off'); } catch (e) {} } };

  const fadeTo = (target, ms, done) => {
    clearInterval(fadeTimer);
    const steps = Math.max(1, Math.round(ms / 50)), start = audio.volume, d = (target - start) / steps;
    let n = 0;
    fadeTimer = setInterval(() => { n++; audio.volume = Math.min(1, Math.max(0, start + d * n)); if (n >= steps) { clearInterval(fadeTimer); done && done(); } }, 50);
  };
  const setUi = on => { btn.classList.toggle('is-playing', on); btn.setAttribute('aria-pressed', String(on)); };

  const play = () => {
    if (!audio.src) audio.src = tracks[i];
    audio.volume = 0;
    audio.play().then(() => { playing = true; setUi(true); fadeTo(VOL, 2500); }).catch(() => {});
  };
  const pause = () => {
    playing = false; setUi(false);
    fadeTo(0, 900, () => audio.pause());
  };
  audio.addEventListener('ended', () => { i = (i + 1) % tracks.length; audio.src = tracks[i]; audio.play().catch(() => {}); });

  btn.addEventListener('click', e => {
    e.stopPropagation();
    if (playing) { pause(); store.set(true); } else { store.set(false); play(); }
  });

  // first interaction anywhere starts the music (unless the visitor switched it off this session)
  const firstTouch = e => {
    if (btn.contains(e.target)) return;
    ['pointerdown', 'keydown'].forEach(t => document.removeEventListener(t, firstTouch, true));
    if (!playing && !store.get()) play();
  };
  ['pointerdown', 'keydown'].forEach(t => document.addEventListener(t, firstTouch, true));

  // pause in background tabs, resume on return
  let resume = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) { resume = true; audio.pause(); }
    else if (!document.hidden && resume) { resume = false; audio.play().catch(() => {}); }
  });
})();
