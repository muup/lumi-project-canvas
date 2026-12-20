// State management for LumiProject

class AppState {
  constructor() {
    this.currentTool = 'pen'; // pen, brush, highlighter, glow, magic, laser, spotlight, eraser, line, arrow, rect, circle, star, text
    this.strokeColor = '#3b82f6';
    this.strokeWidth = 4;
    this.opacity = 1.0;
    this.fontSize = 24;
    this.fontFamily = 'Outfit, sans-serif';
    
    // Background configuration
    this.backgroundType = 'dark-grid'; // black, dark-grid, whiteboard, chalkboard, blueprint, dot-grid, music, isometric, image, camera
    this.backgroundImage = null;
    this.cameraStreamActive = false;
    
    // Drawing Data
    this.objects = []; // vector shapes & strokes
    this.redoStack = [];
    
    // Projector State & AV Controls
    this.isProjectorOpen = false;
    this.isFrozen = false; // Freeze frame on projector
    this.blackoutMode = 'none'; // 'none', 'black', 'white'
    this.spotlightActive = false;
    this.spotlightPos = { x: 0.5, y: 0.5 };
    this.spotlightRadius = 150;
    
    // Laser Pointer Position
    this.laserActive = false;
    this.laserPos = { x: -100, y: -100 };
    
    // Keystone / 4-Corner Warp (percentages 0-1)
    // TL, TR, BR, BL
    this.keystonePoints = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 }
    ];
    this.keystoneModeActive = false;
    
    // Projector Display Calibration
    this.calibration = {
      brightness: 100, // %
      contrast: 100,   // %
      gamma: 1.0,      // factor
      invert: false,   // bool
      saturation: 100  // %
    };

    this.listeners = [];
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify(event, payload) {
    this.listeners.forEach(listener => listener(event, payload, this));
  }

  setTool(tool) {
    this.currentTool = tool;
    this.notify('TOOL_CHANGE', { tool });
  }

  setColor(color) {
    this.strokeColor = color;
    this.notify('COLOR_CHANGE', { color });
  }

  setWidth(width) {
    this.strokeWidth = parseInt(width, 10);
    this.notify('WIDTH_CHANGE', { width: this.strokeWidth });
  }

  setBackground(type, extraData = null) {
    this.backgroundType = type;
    if (extraData) this.backgroundImage = extraData;
    this.notify('BACKGROUND_CHANGE', { type, extraData });
  }

  addObject(obj) {
    this.objects.push(obj);
    this.redoStack = [];
    this.notify('OBJECT_ADDED', { object: obj });
  }

  clearCanvas() {
    this.objects = [];
    this.redoStack = [];
    this.notify('CANVAS_CLEARED');
  }

  undo() {
    if (this.objects.length > 0) {
      const popped = this.objects.pop();
      this.redoStack.push(popped);
      this.notify('UNDO', { object: popped });
    }
  }

  redo() {
    if (this.redoStack.length > 0) {
      const restored = this.redoStack.pop();
      this.objects.push(restored);
      this.notify('REDO', { object: restored });
    }
  }

  setFrozen(frozen) {
    this.isFrozen = frozen;
    this.notify('FREEZE_TOGGLE', { isFrozen: frozen });
  }

  setBlackout(mode) {
    this.blackoutMode = mode;
    this.notify('BLACKOUT_CHANGE', { mode });
  }

  setKeystonePoint(index, pos) {
    this.keystonePoints[index] = pos;
    this.notify('KEYSTONE_CHANGE', { points: this.keystonePoints });
  }

  resetKeystone() {
    this.keystonePoints = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 }
    ];
    this.notify('KEYSTONE_CHANGE', { points: this.keystonePoints });
  }

  setCalibration(calibObj) {
    this.calibration = { ...this.calibration, ...calibObj };
    this.notify('CALIBRATION_CHANGE', { calibration: this.calibration });
  }
}

export const state = new AppState();
