/**
 * SnapMagic Effect: Golden Dust
 * Premium cinematic golden stardust particles float, twinkle, and disperse into celestial light.
 */

var _BaseEffect = (typeof BaseMagicEffect !== 'undefined') ? BaseMagicEffect : ((typeof globalThis !== 'undefined' && globalThis.BaseMagicEffect) ? globalThis.BaseMagicEffect : null);
if (!_BaseEffect && typeof require !== 'undefined') { _BaseEffect = require('./base-effect.js').BaseMagicEffect; }
class GoldenDustEffect extends _BaseEffect {
  constructor() {
    super({
      id: 'golden-dust',
      name: 'Golden Dust',
      category: 'Premium',
      description: 'Luxurious cinematic stardust with sparkling champagne halos and gentle celestial dispersion.',
      icon: '✨',
      defaultSettings: {
        duration: 1.3,
        density: 110,
        particleSize: 3.5,
        speed: 0.9,
        glow: 90,
        primaryColor: '#f59e0b', // Imperial Gold
        secondaryColor: '#fef08a', // Champagne Light
        accentColor: '#ffffff' // Diamond White
      }
    });
    this.dustParticles = [];
  }

  playDisappear(rect, options = {}, onComplete) {
    this.cleanup();
    this.active = true;
    rect = this.normalizeRect(rect);
    const dur = (options.duration || this.settings.duration) * 1000;
    const count = Math.floor(Math.max(80, Math.min(380, (rect.width * rect.height * 0.0028) * (this.settings.density / 80))));
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    this.dustParticles = [];

    for (let i = 0; i < count; i++) {
      const originX = rect.left + Math.random() * rect.width;
      const originY = rect.top + Math.random() * rect.height;
      const angle = Math.atan2(originY - cy, originX - cx) + (Math.random() - 0.5) * 0.8;
      const speed = (1.5 + Math.random() * 4.0) * this.settings.speed;

      this.dustParticles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        swirl: (Math.random() - 0.5) * 0.06,
        size: 1.5 + Math.random() * this.settings.particleSize,
        alpha: 1.0,
        decay: (0.01 + Math.random() * 0.015) * (1300 / dur),
        sparkleFreq: 0.1 + Math.random() * 0.2,
        sparklePhase: Math.random() * Math.PI * 2,
        color: Math.random() > 0.4 ? this.settings.primaryColor : this.settings.secondaryColor
      });
    }

    const animate = () => {
      if (!this.active) return;
      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      for (let i = this.dustParticles.length - 1; i >= 0; i--) {
        const p = this.dustParticles[i];
        p.sparklePhase += p.sparkleFreq;
        const vxOld = p.vx;
        p.vx = p.vx * Math.cos(p.swirl) - p.vy * Math.sin(p.swirl);
        p.vy = vxOld * Math.sin(p.swirl) + p.vy * Math.cos(p.swirl);
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.vy -= 0.02; // slow float
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          this.dustParticles.splice(i, 1);
          continue;
        }

        const twinkle = 0.8 + Math.sin(p.sparklePhase) * 0.2;
        const currentAlpha = p.alpha * twinkle;

        // Radiant golden aura
        const grad = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.5);
        grad.addColorStop(0, this.colorWithAlpha(this.settings.accentColor, currentAlpha));
        grad.addColorStop(0.3, this.colorWithAlpha(p.color, currentAlpha * 0.7));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size * 2.5, 0, Math.PI * 2);
        this.ctx.fill();

        // 4-point golden star on larger particles
        if (p.size > 3.0 && Math.sin(p.sparklePhase) > 0.7) {
          this.drawStar(p.x, p.y, p.size * 2, currentAlpha, this.settings.accentColor);
        }
      }

      if (this.dustParticles.length > 0) {
        this.animId = requestAnimationFrame(animate);
      } else {
        this.cleanup();
        if (onComplete) onComplete();
      }
    };

    this.animId = requestAnimationFrame(animate);
  }

  playAppear(rect, options = {}, onComplete) {
    this.cleanup();
    this.active = true;
    rect = this.normalizeRect(rect);
    const dur = (options.duration || this.settings.duration) * 1000;
    const count = Math.floor(Math.max(90, Math.min(420, (rect.width * rect.height * 0.003) * (this.settings.density / 80))));
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const spawnR = Math.max(rect.width, rect.height) * 0.85;

    this.dustParticles = [];

    for (let i = 0; i < count; i++) {
      const targetX = rect.left + Math.random() * rect.width;
      const targetY = rect.top + Math.random() * rect.height;
      const theta = Math.random() * Math.PI * 2;
      const startX = cx + Math.cos(theta) * (spawnR + Math.random() * 90);
      const startY = cy + Math.sin(theta) * (spawnR + Math.random() * 90);

      this.dustParticles.push({
        startX, startY, targetX, targetY,
        progress: 0,
        speed: (0.016 + Math.random() * 0.018) * this.settings.speed * (1300 / dur),
        size: 1.5 + Math.random() * this.settings.particleSize,
        color: Math.random() > 0.4 ? this.settings.primaryColor : this.settings.secondaryColor
      });
    }

    const animate = () => {
      if (!this.active) return;
      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      let allArrived = true;

      for (let i = 0; i < this.dustParticles.length; i++) {
        const p = this.dustParticles[i];
        p.progress += p.speed;
        if (p.progress < 1.0) allArrived = false;

        const ease = this.easeOutCubic(Math.min(1.0, p.progress));
        const x = p.startX + (p.targetX - p.startX) * ease;
        const y = p.startY + (p.targetY - p.startY) * ease;
        const alpha = Math.min(1.0, ease * 2.6);

        const grad = this.ctx.createRadialGradient(x, y, 0, x, y, p.size * 2.5);
        grad.addColorStop(0, this.colorWithAlpha(this.settings.accentColor, alpha));
        grad.addColorStop(0.4, this.colorWithAlpha(p.color, alpha * 0.6));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(x, y, p.size * 2.5, 0, Math.PI * 2);
        this.ctx.fill();
      }

      if (!allArrived) {
        this.animId = requestAnimationFrame(animate);
      } else {
        this.cleanup();
        if (onComplete) onComplete();
      }
    };

    this.animId = requestAnimationFrame(animate);
  }
}

if (typeof window !== "undefined") { window.GoldenDustEffect = GoldenDustEffect; }

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GoldenDustEffect };
}
