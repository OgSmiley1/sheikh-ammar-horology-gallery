---
name: r3f-3d-scene
description: Use when true interactive 3D or WebGL is essential. Not for decorative effects where images/video suffice.
---
# R3F 3D Scene
Choose compatible Three.js/R3F stack if React; avoid new dependencies without need. Lazy-load canvas after content; poster fallback for unsupported WebGL or reduced motion. Use optimized glTF/GLB, compressed textures and geometry where needed, adaptive DPR and shadows, instancing, demand rendering/pause offscreen, resource disposal. Keep text/actions in accessible HTML. Establish target based on device (60fps aspirational, not a guarantee); measure frame time, draw calls and payload. Test fallback and sustained performance on device if available; otherwise state emulator limits.
