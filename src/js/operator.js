import { state } from './state.js';
import { SyncManager } from './broadcast.js';
import { DrawingEngine } from './canvas.js';
import { PresentationOverlay } from './spotlight.js';
import { UIController } from './ui.js';

window.lumiState = state;

document.addEventListener('DOMContentLoaded', () => {
  const mainCanvas = document.getElementById('mainCanvas');
  const overlayCanvas = document.getElementById('overlayCanvas');

  // Initialize Canvas Drawing Engine & Presentation Overlay
  const engine = new DrawingEngine(mainCanvas, true);
  const overlay = new PresentationOverlay(overlayCanvas);
  overlay.resize(engine.width, engine.height);

  // Initialize Real-time Inter-Window Synchronization
  const sync = new SyncManager(true);

  // Initialize UI Controller
  const ui = new UIController(engine, sync, overlay);

  // Stroke completion callback
  engine.onStrokeComplete = (stroke) => {
    state.addObject(stroke);
    sync.send('ADD_OBJECT', { object: stroke });
  };

  // Subscribe to state updates
  state.subscribe((event, payload) => {
    if (event === 'CANVAS_CLEARED') {
      engine.setObjects([]);
    } else if (event === 'UNDO' || event === 'REDO') {
      engine.setObjects(state.objects);
    } else if (event === 'BACKGROUND_CHANGE') {
      engine.setBackground(payload.type, state.backgroundImage);
    }
  });

  // Handle incoming messages from Projector window (e.g. initial connection request or keystone handle drags)
  sync.onMessage((msg) => {
    if (msg.type === 'PROJECTOR_READY') {
      state.isProjectorOpen = true;
      ui.updateStatusBadge();

      // Send full snapshot to new projector window
      sync.send('FULL_SNAPSHOT', {
        objects: state.objects,
        backgroundType: state.backgroundType,
        isFrozen: state.isFrozen,
        blackoutMode: state.blackoutMode,
        keystonePoints: state.keystonePoints,
        calibration: state.calibration
      });
    } else if (msg.type === 'KEYSTONE_DRAGGED') {
      state.setKeystonePoint(msg.payload.index, msg.payload.pos);
    }
  });
});
