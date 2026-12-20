import { SyncManager } from './broadcast.js';
import { DrawingEngine } from './canvas.js';
import { PresentationOverlay } from './spotlight.js';
import { applyKeystoneTransform } from './keystone.js';

document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('projectorContainer');
  const projCanvas = document.getElementById('projectorCanvas');
  const projOverlayCanvas = document.getElementById('projectorOverlayCanvas');
  const avMuteLayer = document.getElementById('avMuteLayer');
  const freezeBadge = document.getElementById('freezeBadge');
  const projVideo = document.getElementById('projectorVideo');

  // Initialize Canvas Drawing Engine & Presentation Overlay
  const engine = new DrawingEngine(projCanvas, false);
  const overlay = new PresentationOverlay(projOverlayCanvas);
  overlay.resize(engine.width, engine.height);

  let isFrozen = false;
  let keystonePoints = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 }
  ];
  let keystoneHandlesActive = false;

  // Initialize Sync Manager as Receiver
  const sync = new SyncManager(false);

  // Announce projector ready to fetch snapshot
  sync.send('PROJECTOR_READY');

  // Keystone Handles Setup
  const handleElements = [];
  const handleNames = ['TL', 'TR', 'BR', 'BL'];

  function createKeystoneHandles() {
    for (let i = 0; i < 4; i++) {
      const el = document.createElement('div');
      el.className = 'keystone-handle';
      el.innerText = handleNames[i];
      el.style.display = 'none';
      document.body.appendChild(el);

      let isDragging = false;

      el.addEventListener('mousedown', (e) => {
        isDragging = true;
        e.preventDefault();
      });

      window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const x = Math.max(0, Math.min(1, e.clientX / window.innerWidth));
        const y = Math.max(0, Math.min(1, e.clientY / window.innerHeight));
        keystonePoints[i] = { x, y };
        updateKeystone();
        sync.send('KEYSTONE_DRAGGED', { index: i, pos: { x, y } });
      });

      window.addEventListener('mouseup', () => {
        isDragging = false;
      });

      handleElements.push(el);
    }
    updateHandlePositions();
  }

  function updateHandlePositions() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    handleElements.forEach((el, idx) => {
      const p = keystonePoints[idx];
      el.style.left = `${p.x * w}px`;
      el.style.top = `${p.y * h}px`;
      el.style.display = keystoneHandlesActive ? 'flex' : 'none';
    });
  }

  function updateKeystone() {
    applyKeystoneTransform(container, keystonePoints, window.innerWidth, window.innerHeight);
    updateHandlePositions();
  }

  createKeystoneHandles();
  window.addEventListener('resize', () => {
    engine.initCanvasSize();
    overlay.resize(engine.width, engine.height);
    updateKeystone();
  });

  // Handle incoming commands from Operator
  sync.onMessage((msg) => {
    const { type, payload } = msg;

    if (type === 'FULL_SNAPSHOT') {
      engine.setObjects(payload.objects);
      engine.setBackground(payload.backgroundType);
      if (payload.keystonePoints) {
        keystonePoints = payload.keystonePoints;
        updateKeystone();
      }
      if (payload.calibration) {
        applyCalibration(payload.calibration);
      }
    } else if (type === 'ADD_OBJECT') {
      if (!isFrozen) {
        engine.objects.push(payload.object);
        engine.renderAll();
      }
    } else if (type === 'SYNC_OBJECTS') {
      if (!isFrozen) {
        engine.setObjects(payload.objects);
      }
    } else if (type === 'CLEAR_CANVAS') {
      if (!isFrozen) {
        engine.setObjects([]);
      }
    } else if (type === 'BACKGROUND_CHANGE') {
      if (!isFrozen) {
        if (payload.type === 'camera') {
          projVideo.style.display = 'block';
          startProjectorCamera();
        } else {
          projVideo.style.display = 'none';
        }
        engine.setBackground(payload.type);
      }
    } else if (type === 'BACKGROUND_IMAGE') {
      if (!isFrozen) {
        const img = new Image();
        img.onload = () => {
          engine.setBackground('image', img);
        };
        img.src = payload.dataUrl;
      }
    } else if (type === 'SET_FREEZE') {
      isFrozen = payload.isFrozen;
      if (isFrozen) {
        freezeBadge.classList.add('visible');
      } else {
        freezeBadge.classList.remove('visible');
      }
    } else if (type === 'SET_BLACKOUT') {
      if (payload.mode === 'black') {
        avMuteLayer.className = 'blackout';
      } else if (payload.mode === 'white') {
        avMuteLayer.className = 'whiteout';
      } else {
        avMuteLayer.className = '';
      }
    } else if (type === 'UPDATE_LASER') {
      if (!isFrozen) {
        const w = engine.width;
        const h = engine.height;
        overlay.renderLaser(payload.x * w, payload.y * h, payload.color);
      }
    } else if (type === 'UPDATE_SPOTLIGHT') {
      if (!isFrozen) {
        const w = engine.width;
        const h = engine.height;
        overlay.renderSpotlight(payload.x * w, payload.y * h, payload.radius, true);
      }
    } else if (type === 'SPOTLIGHT_TOGGLE') {
      if (!payload.active) {
        overlay.clear();
      }
    } else if (type === 'UPDATE_KEYSTONE') {
      keystonePoints = payload.points;
      updateKeystone();
    } else if (type === 'TOGGLE_KEYSTONE_HANDLES') {
      keystoneHandlesActive = payload.active;
      updateHandlePositions();
    } else if (type === 'UPDATE_CALIBRATION') {
      applyCalibration(payload.calibration);
    }
  });

  function applyCalibration(c) {
    if (!c) return;
    const filterStr = `brightness(${c.brightness}%) contrast(${c.contrast}%) saturate(${c.saturation || 100}%) ${c.invert ? 'invert(100%)' : ''}`;
    container.style.filter = filterStr;
  }

  async function startProjectorCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      projVideo.srcObject = stream;
      await projVideo.play();
    } catch (e) {
      console.warn('Could not mirror camera to projector window', e);
    }
  }
});
