(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Elementos del DOM
  const sealedView = document.getElementById('sealed-view');
  const letterView = document.getElementById('letter-view');
  const openBtn = document.getElementById('open-scroll-btn');
  const closeBtn = document.getElementById('close-scroll-btn');
  const hugBtn = document.getElementById('love-burst-btn');
  const hugToast = document.getElementById('hug-toast');
  const themeToggle = document.getElementById('theme-toggle');
  const musicToggle = document.getElementById('music-toggle');
  const canvas = document.getElementById('pixel-sky');
  const ctx = canvas.getContext('2d');

  // Mensajes cariñosos al presionar "Enviar un abrazo"
  const hugMessages = [
    '¡Abrazo recibido con todo mi corazón! ♥',
    'Siempre contigo, en cada aventura ✨',
    'Te amo más de lo que caben en mil píxeles ♥',
    'Feliz Navidad, mi vida ★'
  ];
  let hugIndex = 0;
  let toastTimer = null;

  /* ==========================================================
     1. Abrir y cerrar el pergamino
     ========================================================== */
  function openLetter() {
    sealedView.hidden = true;
    letterView.hidden = false;
    // Reiniciar animación de revelado
    letterView.classList.remove('is-open');
    void letterView.offsetWidth;
    letterView.classList.add('is-open');

    // Pequeña lluvia festiva de corazones al abrir
    spawnHeartBurst(window.innerWidth / 2, window.innerHeight * 0.35, 16);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  function closeLetter() {
    letterView.hidden = true;
    letterView.classList.remove('is-open');
    sealedView.hidden = false;
    hugToast.classList.remove('is-visible');
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  openBtn.addEventListener('click', openLetter);
  closeBtn.addEventListener('click', closeLetter);

  hugBtn.addEventListener('click', (event) => {
    const rect = hugBtn.getBoundingClientRect();
    const originX = event.clientX || rect.left + rect.width / 2;
    const originY = event.clientY || rect.top;
    spawnHeartBurst(originX, originY, 22);

    hugToast.textContent = hugMessages[hugIndex % hugMessages.length];
    hugIndex += 1;
    hugToast.classList.add('is-visible');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      hugToast.classList.remove('is-visible');
    }, 3600);
  });

  /* ==========================================================
     2. Cambio de tema: Día cálido / Noche navideña
     ========================================================== */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const isNight = theme === 'night';
    themeToggle.setAttribute('aria-pressed', String(isNight));
    themeToggle.querySelector('.chip-icon').textContent = isNight ? '☀' : '☾';
    themeToggle.querySelector('.chip-label').textContent = isNight ? 'Día' : 'Noche';
  }

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'night' ? 'day' : 'night');
  });

  /* ==========================================================
     3. Cajita musical 8-bit (Web Audio API, sin archivos externos)
     ========================================================== */
  let audioCtx = null;
  let musicTimer = null;
  let isMusicPlaying = false;
  let noteStep = 0;

  // Melodía suave navideña/romántica en frecuencias (Hz)
  const melody = [
    329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63, 293.66,
    329.63, 392.0, 523.25, 493.88, 440.0, 392.0, 329.63, 0,
    440.0, 493.88, 523.25, 440.0, 392.0, 329.63, 293.66, 329.63,
    392.0, 329.63, 293.66, 261.63, 261.63, 0, 0, 0
  ];

  function playMusicNote(freq) {
    if (!audioCtx || freq <= 0) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  function toggleMusic() {
    if (isMusicPlaying) {
      clearInterval(musicTimer);
      musicTimer = null;
      isMusicPlaying = false;
      musicToggle.setAttribute('aria-pressed', 'false');
      musicToggle.querySelector('.chip-label').textContent = 'Música: OFF';
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    isMusicPlaying = true;
    musicToggle.setAttribute('aria-pressed', 'true');
    musicToggle.querySelector('.chip-label').textContent = 'Música: ON';

    playMusicNote(melody[noteStep % melody.length]);
    noteStep += 1;

    musicTimer = setInterval(() => {
      playMusicNote(melody[noteStep % melody.length]);
      noteStep += 1;
    }, 440);
  }

  musicToggle.addEventListener('click', toggleMusic);

  /* ==========================================================
     4. Lienzo pixel art: nieve suave, estrellas y corazones
     ========================================================== */
  const PIXEL = 3; // Tamaño del bloque pixel en CSS px
  let width = 0;
  let height = 0;
  const ambientParticles = [];
  const burstHearts = [];

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
    ctx.imageSmoothingEnabled = false;
  }

  function initAmbientParticles() {
    ambientParticles.length = 0;
    const count = Math.min(46, Math.max(20, Math.floor(width / 28)));
    for (let i = 0; i < count; i += 1) {
      ambientParticles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() > 0.65 ? PIXEL * 2 : PIXEL,
        speedY: 0.25 + Math.random() * 0.55,
        drift: (Math.random() - 0.5) * 0.25,
        phase: Math.random() * Math.PI * 2,
        isStar: Math.random() > 0.55
      });
    }
  }

  // Matriz 5x5 de un corazón pixelado
  const HEART_PIXELS = [
    [0, 1, 0, 1, 0],
    [1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1],
    [0, 1, 1, 1, 0],
    [0, 0, 1, 0, 0]
  ];

  function spawnHeartBurst(originX, originY, count) {
    if (prefersReducedMotion) return;
    const palette = ['#D94452', '#F0A382', '#FF8A93', '#FFD1B8', '#E84855'];
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 2.2 + Math.random() * 4.2;
      burstHearts.push({
        x: originX + (Math.random() - 0.5) * 24,
        y: originY + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        gravity: 0.11,
        life: 1,
        decay: 0.013 + Math.random() * 0.01,
        scale: Math.random() > 0.5 ? 3 : 2,
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }
  }

  function drawPixelHeart(x, y, scale, color, alpha) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = color;
    const baseX = Math.round(x / scale) * scale;
    const baseY = Math.round(y / scale) * scale;
    for (let row = 0; row < HEART_PIXELS.length; row += 1) {
      for (let col = 0; col < HEART_PIXELS[row].length; col += 1) {
        if (HEART_PIXELS[row][col]) {
          ctx.fillRect(baseX + col * scale, baseY + row * scale, scale, scale);
        }
      }
    }
    ctx.restore();
  }

  function renderFrame(time) {
    ctx.clearRect(0, 0, width, height);
    const isNight = document.documentElement.getAttribute('data-theme') === 'night';

    // Partículas ambientales (copos / estrellitas)
    for (const p of ambientParticles) {
      if (!prefersReducedMotion) {
        p.y += p.speedY;
        p.x += p.drift + Math.sin(time * 0.001 + p.phase) * 0.18;
        if (p.y > height + 10) {
          p.y = -10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
      }

      const px = Math.round(p.x / PIXEL) * PIXEL;
      const py = Math.round(p.y / PIXEL) * PIXEL;
      const twinkle = 0.45 + 0.45 * Math.sin(time * 0.003 + p.phase);

      if (p.isStar) {
        ctx.fillStyle = isNight
          ? `rgba(255, 226, 173, ${twinkle.toFixed(2)})`
          : `rgba(217, 118, 92, ${(twinkle * 0.45).toFixed(2)})`;
        ctx.fillRect(px, py, PIXEL, PIXEL);
        ctx.fillRect(px - PIXEL, py, PIXEL, PIXEL);
        ctx.fillRect(px + PIXEL, py, PIXEL, PIXEL);
        ctx.fillRect(px, py - PIXEL, PIXEL, PIXEL);
        ctx.fillRect(px, py + PIXEL, PIXEL, PIXEL);
      } else {
        ctx.fillStyle = isNight
          ? 'rgba(255, 245, 240, 0.58)'
          : 'rgba(240, 163, 130, 0.42)';
        ctx.fillRect(px, py, p.size, p.size);
      }
    }

    // Corazones pixelados de explosión al abrir o enviar abrazo
    for (let i = burstHearts.length - 1; i >= 0; i -= 1) {
      const h = burstHearts[i];
      h.x += h.vx;
      h.y += h.vy;
      h.vy += h.gravity;
      h.life -= h.decay;

      if (h.life <= 0) {
        burstHearts.splice(i, 1);
      } else {
        drawPixelHeart(h.x, h.y, h.scale, h.color, h.life);
      }
    }

    if (!prefersReducedMotion) {
      requestAnimationFrame(renderFrame);
    }
  }

  resizeCanvas();
  initAmbientParticles();
  if (prefersReducedMotion) {
    renderFrame(0);
  } else {
    requestAnimationFrame(renderFrame);
  }

  window.addEventListener('resize', () => {
    resizeCanvas();
    initAmbientParticles();
    if (prefersReducedMotion) renderFrame(0);
  });
})();
