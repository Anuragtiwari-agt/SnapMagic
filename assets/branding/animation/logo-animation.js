/**
 * SnapMagic - Logo Particle Assembly Animation Engine
 * Animates glowing particles converging inward to materialize the SnapMagic symbol,
 * culminating in a brilliant red sparkle burst.
 */

class SnapMagicLogoAnimation {
  constructor(container, options = {}) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    this.size = options.size || 120;
    this.onComplete = options.onComplete || (() => {});
    this.canvas = null;
    this.ctx = null;
    this.particles = [];
    this.animId = null;
    this.assembled = false;

    if (this.container) {
      this.init();
      if (options.autoPlay !== false) {
        this.play();
      }
    }
  }

  init() {
    this.container.innerHTML = '';
    this.container.classList.add('sm-animated-logo-wrap');
    this.container.style.width = `${this.size}px`;
    this.container.style.height = `${this.size}px`;

    // Canvas overlay for particle assembly
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.size * (window.devicePixelRatio || 1);
    this.canvas.height = this.size * (window.devicePixelRatio || 1);
    this.canvas.style.width = `${this.size}px`;
    this.canvas.style.height = `${this.size}px`;
    this.canvas.style.position = 'absolute';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.ctx = this.canvas.getContext('2d');
    this.ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);

    // Final Logo Image Element (hidden initially)
    this.logoImg = document.createElement('img');
    this.logoImg.src = chrome.runtime ? chrome.runtime.getURL('assets/branding/logo/snapmagic-symbol.svg') : '../assets/branding/logo/snapmagic-symbol.svg';
    this.logoImg.className = 'sm-logo-base';
    this.logoImg.style.opacity = '0';
    this.logoImg.style.transform = 'scale(0.7)';
    this.logoImg.style.transition = 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1)';

    // Flare burst element
    this.flare = document.createElement('div');
    this.flare.className = 'sm-logo-sparkle-burst';

    this.container.appendChild(this.logoImg);
    this.container.appendChild(this.canvas);
    this.container.appendChild(this.flare);
  }

  play() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.particles = [];
    this.assembled = false;
    this.logoImg.style.opacity = '0';
    this.logoImg.style.transform = 'scale(0.7)';
    this.logoImg.classList.remove('settled');

    const count = 55;
    const cx = this.size / 2;
    const cy = this.size / 2;
    const spawnR = this.size * 0.75;

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const r = spawnR + Math.random() * (this.size * 0.3);
      const startX = cx + Math.cos(theta) * r;
      const startY = cy + Math.sin(theta) * r;

      // Target near symbol perimeter
      const targetTheta = Math.random() * Math.PI * 2;
      const targetR = Math.random() * (this.size * 0.36);
      const targetX = cx + Math.cos(targetTheta) * targetR;
      const targetY = cy + Math.sin(targetTheta) * targetR;

      this.particles.push({
        startX, startY, targetX, targetY,
        progress: 0,
        speed: 0.022 + Math.random() * 0.024,
        size: 1.5 + Math.random() * 2.8,
        color: Math.random() > 0.35 ? '#E50925' : '#FFFFFF'
      });
    }

    const animate = () => {
      this.ctx.clearRect(0, 0, this.size, this.size);
      this.ctx.globalCompositeOperation = 'lighter';

      let allArrived = true;

      for (const p of this.particles) {
        p.progress += p.speed;
        if (p.progress < 1.0) allArrived = false;

        const t = Math.min(1.0, p.progress);
        const ease = 1 - Math.pow(1 - t, 3);
        const x = p.startX + (p.targetX - p.startX) * ease;
        const y = p.startY + (p.targetY - p.startY) * ease;
        const alpha = Math.min(1.0, ease * 2.8);

        this.ctx.fillStyle = p.color;
        this.ctx.globalAlpha = alpha;
        this.ctx.beginPath();
        this.ctx.arc(x, y, p.size, 0, Math.PI * 2);
        this.ctx.fill();
      }

      if (!allArrived) {
        this.animId = requestAnimationFrame(animate);
      } else {
        // Particles assembled! Trigger flare burst and reveal logo
        this.ctx.clearRect(0, 0, this.size, this.size);
        this.flare.classList.add('flare');
        this.logoImg.style.opacity = '1';
        this.logoImg.style.transform = 'scale(1.0)';
        this.logoImg.classList.add('settled');
        this.assembled = true;
        this.onComplete();
      }
    };

    this.animId = requestAnimationFrame(animate);
  }
}

// Make accessible globally
window.SnapMagicLogoAnimation = SnapMagicLogoAnimation;
