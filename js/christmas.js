'use strict';
/* Digi Mode seasonal layer. Loaded only while the admin Christmas setting is active. */
(() => {
  if (document.documentElement.dataset.season !== 'christmas') return;

  const pathname = window.location.pathname.toLowerCase();
  if (pathname !== '/' && !pathname.endsWith('/index.html')) return;
  document.body.classList.add('xmas-home');
  const hero = document.querySelector('.hero-section');


  if (!hero) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce), (max-width: 760px)');
  const sync = () => hero.classList.toggle('motion-paused', document.hidden || !visible || scrolling);
  let visible = !('IntersectionObserver' in window);
  let scrolling = false;
  let resume;
  window.addEventListener('scroll', () => {
    if (!visible) return;
    if (!scrolling) {
      scrolling = true;
      sync();
      stop();
    }
    clearTimeout(resume);
    resume = setTimeout(() => { scrolling = false; sync(); start(); }, 160);
  }, { passive: true });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
      visible ? start() : stop();
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', () => {
    sync();
    document.hidden ? stop() : start();
  });
  sync();

  // Keep one banner-sized surface behind the copy instead of repainting the viewport.
  const canvas = document.createElement('canvas');
  canvas.className = 'xmas-hero-snow';
  canvas.setAttribute('aria-hidden', 'true');
  const glow = document.createElement('span');
  glow.className = 'xmas-lantern-glow';
  glow.setAttribute('aria-hidden', 'true');
  const placeOrnament = (host, className = '') => {
    if (!host || host.querySelector(':scope > .xmas-card-ornament')) return;
    const badge = document.createElement('span');
    badge.className = `xmas-card-ornament ${className}`.trim();
    const image = document.createElement('img');
    image.src = '/assets/images/christmas-hat-3d.svg';
    image.alt = '';
    image.draggable = false;
    image.setAttribute('aria-hidden', 'true');
    badge.append(image);
    host.append(badge);
  };
  const decorateHome = () => {
    document.querySelectorAll('.cat-strip-card, .pillar-item, #featuredProducts .product-card, .shop-update-card, .brand-badge').forEach(card =>
      placeOrnament(card, 'xmas-card-ornament--card'));
  };
  let decorated = false;
  let ctx;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let frame = 0;
  let lastTime = 0;
  let elapsed = 0;

  const random = (min, max) => min + Math.random() * (max - min);
  const makeParticle = (initial = false) => {
    const depth = Math.random();
    const crystalline = Math.random() < .28;
    return {
      x: random(0, width),
      y: initial ? random(0, height) : random(-height * .12, -8),
      depth,
      radius: crystalline ? random(3.1, 5.2) : .65 + depth * 2.45,
      speed: .22 + depth * .9 + (crystalline ? .12 : 0),
      drift: random(5, 29),
      phase: random(0, Math.PI * 2),
      rotation: random(0, Math.PI * 2),
      spin: random(-.28, .28),
      alpha: crystalline ? random(.43, .78) : random(.26, .76),
      crystalline,
    };
  };

  const resize = () => {
    const previousWidth = width;
    width = hero.clientWidth;
    height = hero.clientHeight;
    if (!width || !height) return;
    dpr = Math.min(1, Math.sqrt(1500000 / (width * height)));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(80, Math.max(32, Math.round(width * height / 16000)));
    if (!previousWidth || !particles.length) particles = Array.from({ length: count }, () => makeParticle(true));
    else {
      particles.length = Math.min(particles.length, count);
      while (particles.length < count) particles.push(makeParticle(true));
      particles.forEach(p => { p.x = (p.x / previousWidth) * width; });
    }
    particles.sort((a, b) => a.depth - b.depth);

  };

  const drawCrystal = (target, p) => {
    target.save();
    target.translate(p.x, p.y);
    target.rotate(p.rotation);
    target.strokeStyle = `rgba(225, 239, 248, ${p.alpha * .9})`;
    target.lineWidth = .78;
    target.lineCap = 'round';
    target.beginPath();
    for (let arm = 0; arm < 6; arm++) {
      target.rotate(Math.PI / 3);
      target.moveTo(0, 0);
      target.lineTo(0, p.radius * 2.3);
      target.moveTo(0, p.radius * 1.12);
      target.lineTo(-p.radius * .48, p.radius * 1.62);
      target.moveTo(0, p.radius * 1.12);
      target.lineTo(p.radius * .48, p.radius * 1.62);
    }
    target.stroke();
    target.restore();
  };

  const drawParticle = (target, p) => {
    target.globalAlpha = p.alpha;
    if (p.crystalline) drawCrystal(target, p);
    else {
      target.fillStyle = p.depth > .74 ? '#f5f7fa' : '#dce8ef';
      target.beginPath();
      target.ellipse(p.x, p.y, p.radius, p.radius * .88, p.rotation, 0, Math.PI * 2);
      target.fill();

    }
    target.globalAlpha = 1;
  };

  const render = now => {
    frame = requestAnimationFrame(render);
    if (now - lastTime < 1000 / 30 - 1) return;
    if (!lastTime) lastTime = now;
    const dt = Math.min((now - lastTime) / 16.67, 2.2);
    lastTime = now;
    elapsed += dt * .012;
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      p.y += p.speed * dt;
      p.x += (Math.sin(elapsed + p.phase) * .32 + .18) * dt;
      p.x += Math.sin((p.y / Math.max(height, 1)) * Math.PI * 2 + p.phase) * p.drift * .003 * dt;
      p.rotation += p.spin * .012 * dt;
      if (p.y > height + 10 || p.x > width + 12 || p.x < -12) Object.assign(p, makeParticle());
      drawParticle(ctx, p);
    }
    ctx.globalAlpha = 1;
  };

  function stop() {
    cancelAnimationFrame(frame);
    frame = lastTime = 0;
  }
  function start() {
    if (frame || !visible || scrolling || document.hidden || motion.matches || navigator.connection?.saveData) return;
    if (!ctx) {
      ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) return;
      hero.prepend(canvas);
      hero.append(glow);
      if (!decorated) {
        decorated = true;
        decorateHome();
        const updates = document.getElementById('shopUpdateGrid');
        if (updates) new MutationObserver(decorateHome).observe(updates, { childList: true });
      }
      resize();
      if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
      else window.addEventListener('resize', resize);
    }
    frame = requestAnimationFrame(render);
  }
  motion.addEventListener('change', () => {
    canvas.hidden = glow.hidden = motion.matches;
    motion.matches ? stop() : start();
  });
  start();
})();
