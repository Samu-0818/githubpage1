(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ============ Año automático ============ */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ============ Header: sombra + shrink al hacer scroll ============ */
  const header = document.getElementById("siteHeader");
  const scanline = document.getElementById("scanline");

  function onScroll() {
    if (window.scrollY > 40) header.classList.add("is-scrolled");
    else header.classList.remove("is-scrolled");

    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? window.scrollY / docHeight : 0;
    scanline.style.transform = `scaleX(${progress})`;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ============ Menú móvil ============ */
  const navToggle = document.getElementById("navToggle");
  const navClose = document.getElementById("navClose");
  const mobileNav = document.getElementById("mobileNav");

  function openNav() {
    mobileNav.classList.add("is-open");
    navToggle.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
  }
  function closeNav() {
    mobileNav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }
  navToggle?.addEventListener("click", openNav);
  navClose?.addEventListener("click", closeNav);
  mobileNav?.querySelectorAll("a").forEach(a => a.addEventListener("click", closeNav));

  /* ============ Reveal on scroll ============ */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add("is-visible"));
  }

  /* =========================================================
     HERO — animación en canvas a modo de fondo ambiental
     (chispas + barrido de luz sobre piso de taller).
     ========================================================= */
  const canvas = document.getElementById("hero-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  let w, h, dpr;

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const heroSection = document.querySelector(".hero");
  function syncCanvasSize() {
    canvas.style.width = heroSection.clientWidth + "px";
    canvas.style.height = heroSection.clientHeight + "px";
    resizeCanvas();
  }
  window.addEventListener("resize", syncCanvasSize);

  // Partículas tipo chispa de soldadura
  const particles = [];
  const PARTICLE_COUNT = 50;

  function rand(min, max) { return Math.random() * (max - min) + min; }

  function spawnParticle() {
    return {
      x: rand(w * 0.15, w * 0.85),
      y: h + rand(0, 40),
      vy: rand(0.5, 1.5),
      vx: rand(-0.3, 0.5),
      size: rand(1, 2.4),
      life: rand(0.4, 1),
      decay: rand(0.002, 0.006),
      hue: Math.random() > 0.3 ? "74,134,196" : "106,163,221"
    };
  }

  function initParticles() {
    particles.length = 0;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = spawnParticle();
      p.y = rand(0, h);
      particles.push(p);
    }
  }

  let sweepPos = 0;

  function drawFrame() {
    ctx.clearRect(0, 0, w, h);

    // fondo tipo piso de taller con perspectiva sutil
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, "#101216");
    bgGrad.addColorStop(0.55, "#191b20");
    bgGrad.addColorStop(1, "#0a0b0d");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // líneas de piso (perspectiva)
    ctx.strokeStyle = "rgba(238,240,242,0.045)";
    ctx.lineWidth = 1;
    const horizon = h * 0.42;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + i * 46, h);
      ctx.lineTo(w / 2 + i * 6, horizon);
      ctx.stroke();
    }
    for (let j = 0; j < 5; j++) {
      const ly = horizon + (h - horizon) * (j / 5) * (j / 5);
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(w, ly);
      ctx.strokeStyle = "rgba(238,240,242,0.03)";
      ctx.stroke();
    }

    // barrido de luz suave
    sweepPos += 0.0016;
    const sweepX = w * (0.5 + 0.42 * Math.sin(sweepPos));
    const sweepGrad = ctx.createRadialGradient(sweepX, h * 0.3, 0, sweepX, h * 0.3, w * 0.5);
    sweepGrad.addColorStop(0, "rgba(74,134,196,0.09)");
    sweepGrad.addColorStop(1, "rgba(74,134,196,0)");
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(0, 0, w, h);

    // chispas
    particles.forEach(p => {
      p.x += p.vx;
      p.y -= p.vy;
      p.life -= p.decay;
      if (p.life <= 0 || p.y < h * 0.05) {
        Object.assign(p, spawnParticle());
        return;
      }
      ctx.beginPath();
      ctx.fillStyle = `rgba(${p.hue}, ${Math.max(p.life, 0)})`;
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.strokeStyle = `rgba(${p.hue}, ${Math.max(p.life * 0.4, 0)})`;
      ctx.lineWidth = 1;
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 4, p.y + p.vy * 4);
      ctx.stroke();
    });
  }

  let rafId;
  function loop() {
    drawFrame();
    rafId = requestAnimationFrame(loop);
  }

  function startCanvas() {
    syncCanvasSize();
    initParticles();
    if (reduceMotion) {
      drawFrame();
      return;
    }
    cancelAnimationFrame(rafId);
    loop();
  }

  if (canvas && ctx) startCanvas();

})();
