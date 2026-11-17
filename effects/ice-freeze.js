/**
 * SnapMagic Effect: Ice Freeze
 * The video freezes into a sheet of frost and shatters into crystalline ice shards.
 */

var _BaseEffect = (typeof BaseMagicEffect !== 'undefined') ? BaseMagicEffect : ((typeof globalThis !== 'undefined' && globalThis.BaseMagicEffect) ? globalThis.BaseMagicEffect : null);
if (!_BaseEffect && typeof require !== 'undefined') { _BaseEffect = require('./base-effect.js').BaseMagicEffect; }
class IceFreezeEffect extends _BaseEffect {
  constructor() {
    super({
      id: 'ice-freeze',
      name: 'Ice Freeze',
      category: 'Fire & Ice',
      description: 'Glacial frost spreads across the video before shattering into sparkling ice crystals.',
      icon: '❄️',
      defaultSettings: {
        duration: 1.3,
        density: 90,
        particleSize: 6.0,
        speed: 1.0,
        glow: 85,
        primaryColor: '#38bdf8', // Ice Blue
        secondaryColor: '#0284c7', // Deep Frost
        accentColor: '#f0f9ff' // Crystal White
      }
    });
    this.shards = [];
    this.frostMist = [];
  }

  playDisappear(rect, options = {}, onComplete) {
    this.cleanup();
    this.active = true;
    rect = this.normalizeRect(rect);
    const dur = (options.duration || this.settings.duration) * 1000;
    const shardCount = Math.floor(Math.max(40, Math.min(180, (rect.width * rect.height * 0.0015) * (this.settings.density / 80))));
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    this.shards = [];
    this.frostMist = [];

    // Create crystalline polygonal shards
    for (let i = 0; i < shardCount; i++) {
      const originX = rect.left + Math.random() * rect.width;
      const originY = rect.top + Math.random() * rect.height;
      const angle = Math.atan2(originY - cy, originX - cx) + (Math.random() - 0.5) * 0.6;
      const speed = (2.0 + Math.random() * 5.0) * this.settings.speed;

      // 3 or 4-point polygonal shard vertices
      const vertices = [];
      const numPoints = 3 + Math.floor(Math.random() * 2);
      const rad = 4 + Math.random() * this.settings.particleSize * 2.5;
      for (let p = 0; p < numPoints; p++) {
        const theta = (p / numPoints) * Math.PI * 2 + Math.random() * 0.4;
        vertices.push({ x: Math.cos(theta) * rad, y: Math.sin(theta) * rad });
      }

      this.shards.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + 0.8, // gravity fall
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.12,
        vertices,
        alpha: 1.0,
        decay: (0.012 + Math.random() * 0.018) * (1300 / dur),
        color: Math.random() > 0.4 ? this.settings.primaryColor : this.settings.accentColor
      });
    }

    // Frozen mist particles
    for (let i = 0; i < 50; i++) {
      this.frostMist.push({
        x: rect.left + Math.random() * rect.width,
        y: rect.top + Math.random() * rect.height,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5 - 0.4,
        size: 3 + Math.random() * 6,
        alpha: 0.7,
        decay: 0.016 * (1300 / dur)
      });
    }

    const animate = () => {
      if (!this.active) return;
      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      // Render frost mist
      for (let i = this.frostMist.length - 1; i >= 0; i--) {
        const m = this.frostMist[i];
        m.x += m.vx;
        m.y += m.vy;
        m.alpha -= m.decay;
        if (m.alpha <= 0) {
          this.frostMist.splice(i, 1);
          continue;
        }
        const grad = this.ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.size * 2);
        grad.addColorStop(0, this.colorWithAlpha(this.settings.primaryColor, m.alpha * 0.5));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(m.x, m.y, m.size * 2, 0, Math.PI * 2);
        this.ctx.fill();
      }

      // Render crystalline shards
      for (let i = this.shards.length - 1; i >= 0; i--) {
        const s = this.shards[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.08; // slight gravity
        s.rotation += s.rotSpeed;
        s.alpha -= s.decay;

        if (s.alpha <= 0) {
          this.shards.splice(i, 1);
          continue;
        }

        this.ctx.save();
        this.ctx.translate(s.x, s.y);
        this.ctx.rotate(s.rotation);
        this.ctx.fillStyle = this.colorWithAlpha(s.color, s.alpha * 0.75);
        this.ctx.strokeStyle = this.colorWithAlpha(this.settings.accentColor, s.alpha * 0.9);
        this.ctx.lineWidth = 1.2;

        this.ctx.beginPath();
        this.ctx.moveTo(s.vertices[0].x, s.vertices[0].y);
        for (let v = 1; v < s.vertices.length; v++) {
          this.ctx.lineTo(s.vertices[v].x, s.vertices[v].y);
        }
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();
        this.ctx.restore();
      }

      if (this.shards.length > 0 || this.frostMist.length > 0) {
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
    const shardCount = Math.floor(Math.max(50, Math.min(200, (rect.width * rect.height * 0.0018) * (this.settings.density / 80))));
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const spawnR = Math.max(rect.width, rect.height) * 0.85;

    this.shards = [];

    for (let i = 0; i < shardCount; i++) {
      const targetX = rect.left + Math.random() * rect.width;
      const targetY = rect.top + Math.random() * rect.height;
      const theta = Math.random() * Math.PI * 2;
      const startX = cx + Math.cos(theta) * (spawnR + Math.random() * 80);
      const startY = cy + Math.sin(theta) * (spawnR + Math.random() * 80);

      const rad = 4 + Math.random() * this.settings.particleSize * 2.0;
      const vertices = [
        { x: -rad, y: -rad * 0.6 },
        { x: rad * 0.8, y: -rad * 0.4 },
        { x: rad, y: rad * 0.8 },
        { x: -rad * 0.4, y: rad }
      ];

      this.shards.push({
        startX, startY, targetX, targetY,
        progress: 0,
        speed: (0.018 + Math.random() * 0.018) * this.settings.speed * (1300 / dur),
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.08,
        vertices,
        color: Math.random() > 0.4 ? this.settings.primaryColor : this.settings.accentColor
      });
    }

    const animate = () => {
      if (!this.active) return;
      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      let allArrived = true;

      for (let i = 0; i < this.shards.length; i++) {
        const s = this.shards[i];
        s.progress += s.speed;
        if (s.progress < 1.0) allArrived = false;

        const ease = this.easeOutCubic(Math.min(1.0, s.progress));
        const x = s.startX + (s.targetX - s.startX) * ease;
        const y = s.startY + (s.targetY - s.startY) * ease;
        const alpha = Math.min(1.0, ease * 2.5);

        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate(s.rotation + ease * 2);
        this.ctx.fillStyle = this.colorWithAlpha(s.color, alpha * 0.7);
        this.ctx.strokeStyle = this.colorWithAlpha(this.settings.accentColor, alpha * 0.9);
        this.ctx.lineWidth = 1.2;

        this.ctx.beginPath();
        this.ctx.moveTo(s.vertices[0].x, s.vertices[0].y);
        for (let v = 1; v < s.vertices.length; v++) {
          this.ctx.lineTo(s.vertices[v].x, s.vertices[v].y);
        }
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();
        this.ctx.restore();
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

if (typeof window !== "undefined") { window.IceFreezeEffect = IceFreezeEffect; }

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { IceFreezeEffect };
}
