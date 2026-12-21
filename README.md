<div align="center">

# 💡 LumiProject Canvas

**Interactive dual-window projection canvas & live presenter suite — right in the browser.**

![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)
![HTML5 Canvas](https://img.shields.io/badge/HTML5-Canvas-E34F26?style=flat-square&logo=html5&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black)

</div>

LumiProject Canvas turns any browser + projector setup into a responsive live drawing and presentation studio. Control strokes, camera backgrounds, audio reactivity, spotlight overlays, and keystone calibration from the **Operator View** while mirroring smoothly to a dedicated **Projector View**.

---

## ✨ Features

- **Dual-Window Sync** — Launch a separate projector window (`P`) synchronized via the Broadcast Channel API.
- **Creative Drawing Tools** — Smooth pen, calligraphy brush, neon highlighter, and layered overlay canvas.
- **Keystone & Display Calibration** — Align projected output to physical surfaces with built-in keystone and color controls.
- **Live Media & Presenter Tools** — Integrated webcam background feed (`camera.js`), spotlight focus (`spotlight.js`), and audio support (`audio.js`).
- **Zero-Framework Footprint** — Lightweight vanilla ES modules bundled with Vite.

## 📁 Project Structure

```text
lumi-project-canvas/
├── index.html          # Operator control canvas
├── projector.html      # Dedicated projector output window
├── vite.config.js      # Vite build & multi-page config
└── src/
    ├── js/
    │   ├── audio.js        # Audio input / reactivity
    │   ├── broadcast.js    # Operator ↔ Projector state sync
    │   ├── camera.js       # Background webcam feed
    │   ├── canvas.js       # Drawing engine (pen, brush, highlighter)
    │   ├── keystone.js     # Keystone & display calibration
    │   ├── operator.js     # Operator view controller
    │   ├── projector.js    # Projector view renderer
    │   ├── spotlight.js    # Presenter spotlight tool
    │   ├── state.js        # Shared app state
    │   └── ui.js           # Floating toolbar & modals
    └── styles/
        ├── main.css
        └── projector.css
```

## 🚀 Getting Started

```bash
npm install
npm run dev
```

Open the local URL shown by Vite, press **`P`** (or click **Open Projector View**) to launch the second window, and drag it onto your projector display.
