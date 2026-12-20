// Main Vector & Smooth Path Canvas Drawing Engine

export class DrawingEngine {
  constructor(canvasElement, isInteractive = true) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d');
    this.isInteractive = isInteractive;

    this.dpr = window.devicePixelRatio || 1;
    this.width = canvasElement.clientWidth || 1920;
    this.height = canvasElement.clientHeight || 1080;

    this.currentStroke = null;
    this.objects = []; // vector store
    this.vanishingStrokes = []; // strokes fading over time

    this.backgroundType = 'dark-grid';
    this.backgroundImage = null;
    this.bgPattern = null;

    this.onObjectAdded = null;
    this.onStrokeComplete = null;

    this.isDrawing = false;
    this.lastPoint = null;

    this.initCanvasSize();
    if (this.isInteractive) {
      this.bindEvents();
    }

    // Animation loop for vanishing ink & glow
    this.animateLoop = this.animateLoop.bind(this);
    requestAnimationFrame(this.animateLoop);
  }

  initCanvasSize() {
    const rect = this.canvas.parentElement 
      ? this.canvas.parentElement.getBoundingClientRect() 
      : { width: window.innerWidth, height: window.innerHeight };

    this.width = rect.width || window.innerWidth;
    this.height = rect.height || window.innerHeight;

    this.canvas.width = this.width * this.dpr;
    this.canvas.height = this.height * this.dpr;
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    this.ctx.scale(this.dpr, this.dpr);
    this.renderAll();
  }

  resize(w, h) {
    this.width = w;
    this.height = h;
    this.canvas.width = w * this.dpr;
    this.canvas.height = h * this.dpr;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.scale(this.dpr, this.dpr);
    this.renderAll();
  }

  bindEvents() {
    const getPos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: (clientX - rect.left),
        y: (clientY - rect.top)
      };
    };

    const handleStart = (e) => {
      if (e.target !== this.canvas) return;
      this.isDrawing = true;
      const pos = getPos(e);
      this.lastPoint = pos;
      
      this.currentStroke = {
        id: 'stroke_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        tool: window.lumiState ? window.lumiState.currentTool : 'pen',
        color: window.lumiState ? window.lumiState.strokeColor : '#3b82f6',
        width: window.lumiState ? window.lumiState.strokeWidth : 4,
        opacity: window.lumiState ? window.lumiState.opacity : 1.0,
        fontFamily: window.lumiState ? window.lumiState.fontFamily : 'Outfit, sans-serif',
        fontSize: window.lumiState ? window.lumiState.fontSize : 24,
        points: [pos],
        timestamp: Date.now()
      };
    };

    const handleMove = (e) => {
      if (!this.isDrawing || !this.currentStroke) return;
      const pos = getPos(e);
      this.currentStroke.points.push(pos);
      this.lastPoint = pos;
      this.renderAll();
      this.drawObject(this.ctx, this.currentStroke);
    };

    const handleEnd = () => {
      if (!this.isDrawing || !this.currentStroke) return;
      this.isDrawing = false;
      
      const finishedStroke = this.currentStroke;
      this.currentStroke = null;

      if (finishedStroke.tool === 'magic') {
        // Vanishing ink
        this.vanishingStrokes.push({
          ...finishedStroke,
          startTime: Date.now()
        });
      } else if (finishedStroke.tool === 'eraser') {
        // Erase overlapping objects
        this.eraseObjectsNear(finishedStroke.points);
      } else {
        if (this.onStrokeComplete) {
          this.onStrokeComplete(finishedStroke);
        }
      }
      this.renderAll();
    };

    this.canvas.addEventListener('mousedown', handleStart);
    this.canvas.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleEnd);

    this.canvas.addEventListener('touchstart', handleStart, { passive: true });
    this.canvas.addEventListener('touchmove', handleMove, { passive: true });
    window.addEventListener('touchend', handleEnd);
  }

  eraseObjectsNear(eraserPoints) {
    const threshold = (window.lumiState ? window.lumiState.strokeWidth : 10) * 2;
    this.objects = this.objects.filter(obj => {
      if (!obj.points || obj.points.length === 0) return true;
      for (const ep of eraserPoints) {
        for (const op of obj.points) {
          const dx = ep.x - op.x;
          const dy = ep.y - op.y;
          if (Math.sqrt(dx * dx + dy * dy) < threshold) {
            return false; // Erase object
          }
        }
      }
      return true;
    });
  }

  setObjects(objects) {
    this.objects = [...objects];
    this.renderAll();
  }

  setBackground(type, img = null) {
    this.backgroundType = type;
    this.backgroundImage = img;
    this.renderAll();
  }

  renderAll() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    // 1. Draw Background
    this.renderBackground();

    // 2. Draw Permanent Vector Objects
    for (const obj of this.objects) {
      this.drawObject(this.ctx, obj);
    }

    // 3. Draw Vanishing Magic Ink Strokes
    const now = Date.now();
    this.vanishingStrokes = this.vanishingStrokes.filter(s => now - s.startTime < 3500);
    for (const s of this.vanishingStrokes) {
      const elapsed = now - s.startTime;
      const alpha = Math.max(0, 1 - (elapsed / 3500));
      this.ctx.save();
      this.ctx.globalAlpha = alpha;
      this.drawObject(this.ctx, s);
      this.ctx.restore();
    }

    // 4. Draw Current Active Stroke
    if (this.currentStroke) {
      this.drawObject(this.ctx, this.currentStroke);
    }
  }

  renderBackground() {
    const w = this.width;
    const h = this.height;

    switch (this.backgroundType) {
      case 'black':
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, w, h);
        break;

      case 'dark-grid':
        this.ctx.fillStyle = '#0b0f19';
        this.ctx.fillRect(0, 0, w, h);
        this.drawGrid('#1e293b', 40);
        break;

      case 'whiteboard':
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(0, 0, w, h);
        this.drawGrid('#e2e8f0', 40);
        break;

      case 'chalkboard':
        this.ctx.fillStyle = '#182b22';
        this.ctx.fillRect(0, 0, w, h);
        this.drawGrid('#2a473a', 40);
        break;

      case 'blueprint':
        this.ctx.fillStyle = '#0a2342';
        this.ctx.fillRect(0, 0, w, h);
        this.drawGrid('#1d4ed8', 30);
        break;

      case 'dot-grid':
        this.ctx.fillStyle = '#0d1117';
        this.ctx.fillRect(0, 0, w, h);
        this.drawDotGrid('#30363d', 30);
        break;

      case 'isometric':
        this.ctx.fillStyle = '#0f172a';
        this.ctx.fillRect(0, 0, w, h);
        this.drawIsometricGrid('#334155', 35);
        break;

      case 'image':
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, w, h);
        if (this.backgroundImage && this.backgroundImage.complete) {
          const img = this.backgroundImage;
          const scale = Math.min(w / img.width, h / img.height);
          const nw = img.width * scale;
          const nh = img.height * scale;
          const nx = (w - nw) / 2;
          const ny = (h - nh) / 2;
          this.ctx.drawImage(img, nx, ny, nw, nh);
        }
        break;

      case 'camera':
        // Transparent so video element behind canvas shows through
        this.ctx.clearRect(0, 0, w, h);
        break;

      default:
        this.ctx.fillStyle = '#0b0f19';
        this.ctx.fillRect(0, 0, w, h);
        break;
    }
  }

  drawGrid(color, size) {
    this.ctx.save();
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();

    for (let x = 0; x <= this.width; x += size) {
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.height);
    }
    for (let y = 0; y <= this.height; y += size) {
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.width, y);
    }
    this.ctx.stroke();
    this.ctx.restore();
  }

  drawDotGrid(color, size) {
    this.ctx.save();
    this.ctx.fillStyle = color;
    for (let x = size / 2; x < this.width; x += size) {
      for (let y = size / 2; y < this.height; y += size) {
        this.ctx.beginPath();
        this.ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
    this.ctx.restore();
  }

  drawIsometricGrid(color, size) {
    this.ctx.save();
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 0.8;
    this.ctx.beginPath();
    const h = size * Math.sin(Math.PI / 3);

    for (let y = 0; y < this.height + size * 2; y += h) {
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.width, y);
    }
    for (let x = -this.height; x < this.width + this.height; x += size * 1.5) {
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x + this.height * Math.tan(Math.PI / 6), this.height);

      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x - this.height * Math.tan(Math.PI / 6), this.height);
    }
    this.ctx.stroke();
    this.ctx.restore();
  }

  drawObject(ctx, obj) {
    if (!obj || !obj.points || obj.points.length === 0) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = obj.color || '#3b82f6';
    ctx.fillStyle = obj.color || '#3b82f6';
    ctx.lineWidth = obj.width || 4;
    ctx.globalAlpha = obj.opacity !== undefined ? obj.opacity : 1.0;

    const tool = obj.tool;

    if (tool === 'highlighter') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = (obj.width || 4) * 3.5;
      ctx.lineCap = 'square';
    } else if (tool === 'glow') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = obj.color;
      ctx.shadowBlur = 16;
    } else if (tool === 'brush') {
      ctx.lineWidth = (obj.width || 4) * 1.5;
    }

    const pts = obj.points;

    // Shapes rendering
    if (['line', 'arrow', 'rect', 'circle', 'star'].includes(tool)) {
      const p1 = pts[0];
      const p2 = pts[pts.length - 1];

      if (tool === 'line') {
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      } else if (tool === 'arrow') {
        this.drawArrow(ctx, p1.x, p1.y, p2.x, p2.y, obj.width);
      } else if (tool === 'rect') {
        ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      } else if (tool === 'circle') {
        const rx = (p2.x - p1.x) / 2;
        const ry = (p2.y - p1.y) / 2;
        const cx = p1.x + rx;
        const cy = p1.y + ry;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (tool === 'star') {
        const cx = (p1.x + p2.x) / 2;
        const cy = (p1.y + p2.y) / 2;
        const r = Math.hypot(p2.x - p1.x, p2.y - p1.y) / 2;
        this.drawStar(ctx, cx, cy, 5, r, r / 2);
      }
    } else if (tool === 'text') {
      const p = pts[0];
      ctx.font = `${obj.fontSize || 24}px ${obj.fontFamily || 'Outfit, sans-serif'}`;
      ctx.fillText(obj.text || 'Text', p.x, p.y);
    } else {
      // Smooth Freehand Bézier Curve Drawing
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, (obj.width || 4) / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);

        for (let i = 1; i < pts.length - 1; i++) {
          const xc = (pts[i].x + pts[i + 1].x) / 2;
          const yc = (pts[i].y + pts[i + 1].y) / 2;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
        }
        ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawArrow(ctx, fromX, fromY, toX, toY, width = 4) {
    const headlen = Math.max(16, width * 3);
    const angle = Math.atan2(toY - fromY, toX - fromX);

    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
  }

  drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius) {
    let rot = Math.PI / 2 * 3;
    let x = cx;
    let y = cy;
    const step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);

    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerRadius;
      y = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.stroke();
  }

  animateLoop() {
    if (this.vanishingStrokes.length > 0) {
      this.renderAll();
    }
    requestAnimationFrame(this.animateLoop);
  }
}
