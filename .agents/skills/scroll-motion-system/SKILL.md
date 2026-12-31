---
name: scroll-motion-system
description: Use for scroll-driven animations, pinning, parallax or UI motion. Not for static interfaces or 3D setup.
---
# Scroll Motion System
Start with CSS transform/opacity and native scroll. Use GSAP/ScrollTrigger for complex timelines only if already installed or justified; Motion for UI transitions if present. If Lenis is used, coordinate one animation clock and cleanup. Avoid competing scroll systems, motion-induced layout shifts, expensive filters, and scroll hijacking. Refresh measurements on layout changes; remove listeners and animations on unmount. Reduced-motion shows final states without pin/scrub. Verify normal scrolling at mobile size, keyboard, no jumps; measure frame performance if tooling exists.
