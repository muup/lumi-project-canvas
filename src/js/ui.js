import { state } from './state.js';
import { sounds } from './audio.js';
import { CameraManager } from './camera.js';

export class UIController {
  constructor(drawingEngine, syncManager, presentationOverlay) {
    this.engine = drawingEngine;
    this.sync = syncManager;
    this.overlay = presentationOverlay;
    this.cameraManager = new CameraManager(document.getElementById('bgVideo'));
    this.projectorWindow = null;

    this.initUI();
    this.bindEvents();
    this.bindKeyboardShortcuts();
  }

  initUI() {
    // Populate color swatches
    const swatches = document.querySelectorAll('.color-swatch');
    swatches.forEach(swatch => {
      const color = swatch.getAttribute('data-color');
      swatch.style.backgroundColor = color;
      if (color === state.strokeColor) swatch.classList.add('active');
    });

    // Update status badge
    this.updateStatusBadge();
  }

  bindEvents() {
    // 1. Tool Selection Buttons
    const toolBtns = document.querySelectorAll('.btn-tool[data-tool]');
    toolBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        sounds.playClick();
        const tool = btn.getAttribute('data-tool');
        toolBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        if (tool === 'spotlight') {
          state.spotlightActive = !state.spotlightActive;
          state.setTool(state.spotlightActive ? 'spotlight' : 'pen');
          this.sync.send('SPOTLIGHT_TOGGLE', { active: state.spotlightActive });
        } else {
          state.spotlightActive = false;
          state.setTool(tool);
        }
      });
    });

    // 2. Color Swatches
    const swatches = document.querySelectorAll('.color-swatch');
    swatches.forEach(swatch => {
      swatch.addEventListener('click', () => {
        sounds.playClick();
        const color = swatch.getAttribute('data-color');
        swatches.forEach(s => s.classList.remove('active'));
        swatch.classList.add('active');
        state.setColor(color);
        this.sync.send('COLOR_CHANGE', { color });
      });
    });

    // Custom Color Input
    const colorPicker = document.getElementById('customColorPicker');
    if (colorPicker) {
      colorPicker.addEventListener('input', (e) => {
        state.setColor(e.target.value);
        this.sync.send('COLOR_CHANGE', { color: e.target.value });
      });
    }

    // 3. Stroke Width Slider
    const widthSlider = document.getElementById('strokeWidthSlider');
    if (widthSlider) {
      widthSlider.addEventListener('input', (e) => {
        state.setWidth(e.target.value);
      });
    }

    // 4. Background Selector
    const bgSelect = document.getElementById('bgSelect');
    if (bgSelect) {
      bgSelect.addEventListener('change', async (e) => {
        sounds.playClick();
        const bgType = e.target.value;
        const bgVideo = document.getElementById('bgVideo');

        if (bgType === 'camera') {
          const success = await this.cameraManager.startCamera();
          if (success) {
            bgVideo.style.display = 'block';
            state.setBackground('camera');
            this.sync.send('BACKGROUND_CHANGE', { type: 'camera' });
          } else {
            alert('Could not access camera. Please check browser permissions.');
            bgSelect.value = 'dark-grid';
            state.setBackground('dark-grid');
          }
        } else {
          this.cameraManager.stopCamera();
          bgVideo.style.display = 'none';
          state.setBackground(bgType);
          this.sync.send('BACKGROUND_CHANGE', { type: bgType });
        }
      });
    }

    // 5. Image Background Upload
    const imageUploadInput = document.getElementById('imageUploadInput');
    if (imageUploadInput) {
      imageUploadInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (evt) => {
            const img = new Image();
            img.onload = () => {
              state.setBackground('image', img);
              this.sync.send('BACKGROUND_IMAGE', { dataUrl: evt.target.result });
            };
            img.src = evt.target.result;
          };
          reader.readAsDataURL(file);
        }
      });
    }

    // 6. Action Buttons (Undo, Redo, Clear)
    document.getElementById('btnUndo')?.addEventListener('click', () => {
      sounds.playClick();
      state.undo();
      this.sync.send('SYNC_OBJECTS', { objects: state.objects });
    });

    document.getElementById('btnRedo')?.addEventListener('click', () => {
      sounds.playClick();
      state.redo();
      this.sync.send('SYNC_OBJECTS', { objects: state.objects });
    });

    document.getElementById('btnClear')?.addEventListener('click', () => {
      if (confirm('Clear all drawing strokes?')) {
        sounds.playClear();
        state.clearCanvas();
        this.engine.setObjects([]);
        this.sync.send('CLEAR_CANVAS');
      }
    });

    // 7. AV Controls (Projector Window Launch, Freeze, Blackout)
    document.getElementById('btnLaunchProjector')?.addEventListener('click', () => {
      this.launchProjectorWindow();
    });

    document.getElementById('btnFreeze')?.addEventListener('click', () => {
      sounds.playFreeze();
      const newFreeze = !state.isFrozen;
      state.setFrozen(newFreeze);
      const btn = document.getElementById('btnFreeze');
      if (newFreeze) {
        btn.classList.add('btn-danger');
        btn.innerHTML = `🧊 Frozen`;
      } else {
        btn.classList.remove('btn-danger');
        btn.innerHTML = `🧊 Freeze`;
      }
      this.updateStatusBadge();
      this.sync.send('SET_FREEZE', { isFrozen: newFreeze });
    });

    document.getElementById('btnBlackout')?.addEventListener('click', () => {
      sounds.playBlackout();
      const newMode = state.blackoutMode === 'black' ? 'none' : 'black';
      state.setBlackout(newMode);
      this.sync.send('SET_BLACKOUT', { mode: newMode });
    });

    document.getElementById('btnWhiteout')?.addEventListener('click', () => {
      sounds.playBlackout();
      const newMode = state.blackoutMode === 'white' ? 'none' : 'white';
      state.setBlackout(newMode);
      this.sync.send('SET_BLACKOUT', { mode: newMode });
    });

    // 8. Keystone Calibration Modal
    document.getElementById('btnKeystoneModal')?.addEventListener('click', () => {
      document.getElementById('keystoneModal').classList.add('open');
    });

    document.getElementById('closeKeystoneModal')?.addEventListener('click', () => {
      document.getElementById('keystoneModal').classList.remove('open');
    });

    document.getElementById('btnResetKeystone')?.addEventListener('click', () => {
      state.resetKeystone();
      this.sync.send('UPDATE_KEYSTONE', { points: state.keystonePoints });
    });

    document.getElementById('btnToggleKeystoneHandles')?.addEventListener('click', () => {
      state.keystoneModeActive = !state.keystoneModeActive;
      this.sync.send('TOGGLE_KEYSTONE_HANDLES', { active: state.keystoneModeActive });
    });

    // 9. Display Calibration Sliders
    const bindCalibrationSlider = (id, key) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', (e) => {
          const val = parseFloat(e.target.value);
          state.setCalibration({ [key]: val });
          this.sync.send('UPDATE_CALIBRATION', { calibration: state.calibration });
        });
      }
    };

    bindCalibrationSlider('sliderBrightness', 'brightness');
    bindCalibrationSlider('sliderContrast', 'contrast');
    bindCalibrationSlider('sliderGamma', 'gamma');

    document.getElementById('chkInvertColors')?.addEventListener('change', (e) => {
      state.setCalibration({ invert: e.target.checked });
      this.sync.send('UPDATE_CALIBRATION', { calibration: state.calibration });
    });

    // 10. Help Modal
    document.getElementById('btnHelpModal')?.addEventListener('click', () => {
      document.getElementById('helpModal').classList.add('open');
    });
    document.getElementById('closeHelpModal')?.addEventListener('click', () => {
      document.getElementById('helpModal').classList.remove('open');
    });

    // Handle Window Resize
    window.addEventListener('resize', () => {
      this.engine.initCanvasSize();
      this.overlay.resize(this.engine.width, this.engine.height);
    });

    // Mouse Tracking for Spotlight & Laser
    window.addEventListener('mousemove', (e) => {
      const rect = this.engine.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (state.currentTool === 'laser') {
        this.overlay.renderLaser(x, y, state.strokeColor);
        this.sync.send('UPDATE_LASER', { x: x / rect.width, y: y / rect.height, color: state.strokeColor });
      } else if (state.spotlightActive) {
        this.overlay.renderSpotlight(x, y, state.spotlightRadius, true);
        this.sync.send('UPDATE_SPOTLIGHT', { x: x / rect.width, y: y / rect.height, radius: state.spotlightRadius });
      } else {
        this.overlay.clear();
      }
    });
  }

  bindKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      const key = e.key.toUpperCase();

      if (e.ctrlKey && key === 'Z') {
        e.preventDefault();
        state.undo();
        this.sync.send('SYNC_OBJECTS', { objects: state.objects });
      } else if (e.ctrlKey && key === 'Y') {
        e.preventDefault();
        state.redo();
        this.sync.send('SYNC_OBJECTS', { objects: state.objects });
      } else if (key === 'P') {
        this.launchProjectorWindow();
      } else if (key === 'F') {
        document.getElementById('btnFreeze')?.click();
      } else if (key === 'B') {
        document.getElementById('btnBlackout')?.click();
      } else if (key === 'W') {
        document.getElementById('btnWhiteout')?.click();
      } else if (key === 'L') {
        state.setTool('laser');
        this.activateToolButton('laser');
      } else if (key === 'S') {
        document.querySelector('.btn-tool[data-tool="spotlight"]')?.click();
      } else if (key === 'E') {
        state.setTool('eraser');
        this.activateToolButton('eraser');
      } else if (key === 'M') {
        state.setTool('magic');
        this.activateToolButton('magic');
      } else if (key === '?') {
        document.getElementById('helpModal')?.classList.toggle('open');
      }
    });
  }

  activateToolButton(toolName) {
    const btns = document.querySelectorAll('.btn-tool[data-tool]');
    btns.forEach(b => {
      if (b.getAttribute('data-tool') === toolName) b.classList.add('active');
      else b.classList.remove('active');
    });
  }

  launchProjectorWindow() {
    sounds.playClick();
    if (this.projectorWindow && !this.projectorWindow.closed) {
      this.projectorWindow.focus();
    } else {
      this.projectorWindow = window.open('/projector.html', 'LumiProjectorOutput', 'width=1280,height=720,menubar=no,toolbar=no,location=no');
    }
    state.isProjectorOpen = true;
    this.updateStatusBadge();
  }

  updateStatusBadge() {
    const dot = document.getElementById('statusDot');
    const text = document.getElementById('statusText');
    if (!dot || !text) return;

    if (state.isFrozen) {
      dot.className = 'status-dot frozen';
      text.innerText = 'Projector Frozen 🧊';
    } else if (state.isProjectorOpen) {
      dot.className = 'status-dot';
      text.innerText = 'Projector Synced 🟢';
    } else {
      dot.className = 'status-dot disconnected';
      text.innerText = 'Projector Window Standby';
    }
  }
}
