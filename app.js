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

// music: original soft ambient generated with the Web Audio API (no audio files, no copyright issues)
(() => {
  const btn = document.getElementById('musicBtn');
  if (!btn || !(window.AudioContext || window.webkitAudioContext)) { if (btn) btn.hidden = true; return; }
  let ctx, master, timer, playing = false;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // gentle progression: Fmaj7 – Am7 – Cmaj7 – G6 (midi notes)
  const chords = [[53, 57, 60, 64], [57, 60, 64, 67], [48, 55, 59, 64], [55, 59, 62, 64]];
  const sparkle = [72, 74, 76, 79, 81, 84];
  const CHORD_SEC = 9;

  const build = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = .3;
    // soft reverb from a generated impulse
    const verb = ctx.createConvolver(); const len = ctx.sampleRate * 4.5;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    verb.buffer = ir;
    const dry = ctx.createGain(); dry.gain.value = .55; const wet = ctx.createGain(); wet.gain.value = .75;
    lp.connect(dry).connect(master); lp.connect(verb).connect(wet).connect(master);
    master.connect(ctx.destination);
    master.bus = lp;
  };

  const pad = (notes, t) => {
    notes.forEach((n, k) => {
      [0, 7].forEach(det => {
        const o = ctx.createOscillator(); o.type = det ? 'triangle' : 'sine';
        o.frequency.value = hz(n); o.detune.value = det * (k % 2 ? 1 : -1);
        const g = ctx.createGain(); const peak = (det ? .018 : .045) / (1 + k * .15);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 3.5);
        g.gain.setValueAtTime(peak, t + CHORD_SEC - 1); g.gain.linearRampToValueAtTime(0, t + CHORD_SEC + 3);
        o.connect(g).connect(master.bus); o.start(t); o.stop(t + CHORD_SEC + 3.2);
      });
    });
    // two quiet, slow "bell" notes per chord
    [1.5, 5.2].forEach(off => {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.value = hz(sparkle[Math.floor(Math.random() * sparkle.length)]);
      const g = ctx.createGain(); const s = t + off + Math.random();
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.022, s + .04); g.gain.exponentialRampToValueAtTime(.0001, s + 4);
      o.connect(g).connect(master.bus); o.start(s); o.stop(s + 4.2);
    });
  };

  let step = 0, next = 0;
  const schedule = () => {
    while (next < ctx.currentTime + 2) { pad(chords[step % chords.length], next); next += CHORD_SEC; step++; }
  };

  const start = async () => {
    if (!ctx) build();
    await ctx.resume();
    next = Math.max(next, ctx.currentTime + .05);
    schedule(); timer = setInterval(schedule, 500);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(.9, ctx.currentTime + 3);
    playing = true; btn.classList.add('is-playing'); btn.setAttribute('aria-pressed', 'true');
  };
  const stop = () => {
    playing = false; btn.classList.remove('is-playing'); btn.setAttribute('aria-pressed', 'false');
    clearInterval(timer);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.8);
    setTimeout(() => { if (!playing) { ctx.suspend(); next = 0; } }, 2000);
  };
  btn.addEventListener('click', () => (playing ? stop() : start()));
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stop(); });
})();
