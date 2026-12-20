// Presentation Spotlight & Laser Pointer Effects

export class PresentationOverlay {
  constructor(overlayCanvas) {
    this.canvas = overlayCanvas;
    this.ctx = overlayCanvas ? overlayCanvas.getContext('2d') : null;
    this.laserTrail = [];
  }

  resize(w, h) {
    if (!this.canvas) return;
    this.canvas.width = w;
    this.canvas.height = h;
  }

  renderSpotlight(x, y, radius, isSpotlightActive) {
    if (!this.ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    
    this.ctx.clearRect(0, 0, w, h);

    if (isSpotlightActive) {
      this.ctx.save();
      // Draw dark semi-transparent overlay
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
      this.ctx.fillRect(0, 0, w, h);

      // Cut out illuminated circle with soft feathering gradient
      this.ctx.globalCompositeOperation = 'destination-out';
      
      const grad = this.ctx.createRadialGradient(x, y, radius * 0.7, x, y, radius);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      this.ctx.fillStyle = grad;
      this.ctx.beginPath();
      this.ctx.arc(x, y, radius, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.restore();
    }
  }

  addLaserPoint(x, y) {
    this.laserTrail.push({
      x, y,
      time: Date.now(),
      size: 8
    });
    // Keep trail short (~500ms)
    const now = Date.now();
    this.laserTrail = this.laserTrail.filter(p => now - p.time < 500);
  }

  renderLaser(x, y, color = '#ff0055') {
    if (!this.ctx) return;
    
    // Add point
    if (x >= 0 && y >= 0) {
      this.addLaserPoint(x, y);
    }

    const now = Date.now();
    this.ctx.save();
    this.ctx.globalCompositeOperation = 'lighter';

    // Draw trail
    for (let i = 0; i < this.laserTrail.length; i++) {
      const pt = this.laserTrail[i];
      const age = (now - pt.time) / 500; // 0 to 1
      const alpha = Math.max(0, 1 - age);
      const r = pt.size * (1 - age * 0.5);

      this.ctx.fillStyle = color;
      this.ctx.globalAlpha = alpha * 0.7;
      this.ctx.beginPath();
      this.ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Draw main laser point
    if (x >= 0 && y >= 0) {
      // Glow ring
      const grad = this.ctx.createRadialGradient(x, y, 2, x, y, 20);
      grad.addColorStop(0, color);
      grad.addColorStop(0.4, color);
      grad.addColorStop(1, 'rgba(255, 0, 85, 0)');

      this.ctx.fillStyle = grad;
      this.ctx.globalAlpha = 0.9;
      this.ctx.beginPath();
      this.ctx.arc(x, y, 20, 0, Math.PI * 2);
      this.ctx.fill();

      // White core
      this.ctx.fillStyle = '#ffffff';
      this.ctx.globalAlpha = 1.0;
      this.ctx.beginPath();
      this.ctx.arc(x, y, 3, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.restore();
  }

  clear() {
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}
