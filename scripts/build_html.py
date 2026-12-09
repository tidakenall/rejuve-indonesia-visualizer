#!/usr/bin/env python3
"""
Build script for Re.juve Indonesia Interactive Menu & Benefits Explorer.
Styled strictly with Design System Satu NG (ui-satung, The Side galaxy) + self-hosted ALLO font.
Reads data/rejuve_menu_verified_en.json and generates:
  - index.html (100% offline-capable, zero external CDN dependencies)
  - favicon.svg (The Side immutable mark in #5c49a0)
"""

from pathlib import Path
import json
import re


ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT_DIR / "data" / "rejuve_menu_verified_en.json"
OUTPUT_PATH = ROOT_DIR / "index.html"
FAVICON_PATH = ROOT_DIR / "favicon.svg"


FAVICON_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <linearGradient id="fav-m0" gradientUnits="userSpaceOnUse" x1="66" y1="12" x2="58" y2="90">
      <stop offset="0" stop-color="#5c49a0"/>
      <stop offset="1" stop-color="#9e90d2"/>
    </linearGradient>
    <linearGradient id="fav-m1" gradientUnits="userSpaceOnUse" x1="58" y1="90" x2="54" y2="30">
      <stop offset="0" stop-color="#5c49a0"/>
      <stop offset="1" stop-color="#9e90d2"/>
    </linearGradient>
  </defs>
  <g style="isolation:isolate">
    <path d="M66,12 Q-10,40 58,90" fill="none" stroke="url(#fav-m0)" stroke-width="12" stroke-linecap="round" style="mix-blend-mode:darken"/>
    <path d="M58,90 Q28,56 54,30" fill="none" stroke="url(#fav-m1)" stroke-width="12" stroke-linecap="round" style="mix-blend-mode:darken"/>
    <circle cx="82" cy="46" r="6" fill="#9e90d2"/>
    <circle cx="76" cy="70" r="4.2" fill="#9e90d2"/>
  </g>
</svg>
"""


HTML_TEMPLATE = r"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="Interactive explorer of 76 Re.juve Indonesia menus, natural ingredients, verified claims, and eight health benefit pillars.">
<link rel="icon" type="image/svg+xml" href="./favicon.svg">
<title>Re.juve Indonesia: Menu &amp; benefits</title>
<script>
(function(){document.documentElement.classList.add('js');try{var t=localStorage.getItem('satung-theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;}}catch(e){}})();
</script>
<style>
/* ==========================================================================
   SELF-HOSTED ALLO VARIABLE TYPEFACE
   ========================================================================== */
@font-face {
  font-family: "Allo";
  src: url("./fonts/AlloVariable.woff2") format("woff2");
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Allo";
  src: url("./fonts/Allo-Oblique.woff2") format("woff2");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}

/* ==========================================================================
   DESIGN SYSTEM SATU NG (ui-satung) — OBSERVATORY + CORONA + THE SIDE
   All colour and font-family literals live exclusively inside this block.
   ========================================================================== */
:root {
  /* Observatory neutrals (static ramps) */
  --gray-0: #ffffff;
  --gray-50: #f5f5f7;
  --gray-100: #e8e8ed;
  --gray-200: #d2d2d7;
  --gray-300: #aeaeb4;
  --gray-400: #a1a1aa;
  --gray-500: #86868b;
  --gray-600: #6e6e73;
  --gray-700: #48484e;
  --gray-800: #27272a;
  --gray-850: #1d1d1f;
  --gray-900: #101012;
  --gray-950: #09090b;

  /* Apple white & Apple black base */
  --ink: #1d1d1f;
  --navy: #1d1d1f;
  --slate: #6e6e73;
  --steel: #86868b;
  --mist: #d2d2d7;
  --line: #e8e8ed;
  --white: #ffffff;
  --apple: #f5f5f7;
  --teal: #28686c;

  /* Semantic roles */
  --primary: var(--ink);
  --primary-hover: #323236;
  --on-primary: #ffffff;
  --text: var(--ink);
  --text-muted: var(--slate);
  --surface: var(--white);
  --surface-sunken: var(--apple);
  --surface-hover: #efeff2;
  --border: var(--line);
  --border-hover: var(--mist);
  --control-edge: #86868b;
  --focus: #af541c;
  --accent: #af541c;
  --on-accent: #ffffff;
  --scrim: rgba(0, 0, 0, .42);

  /* Mark & Galaxy (The Side) */
  --mark: var(--primary);
  --mark-soft: color-mix(in oklab, var(--mark) 10%, var(--surface));
  --galaxy-side: #5c49a0;
  --mark-veil: 1;
  --mark-deep: black 0%;
  --mark-pale: white 50%;
  --mark-deep-dl: 0;
  --mark-pale-dl: .17;
  --mark-blend: darken;
  --swatch-ring: color-mix(in oklab, var(--ink) 12%, transparent);

  /* Tooltip surface */
  --tooltip-bg: #1d1d1f;
  --tooltip-text: #f5f5f7;
  --tooltip-muted: #a1a1aa;
  --tooltip-border: #3f3f46;

  /* Validated dataviz palette (6 core + graphite + teal for 7th & 8th slots) */
  --chart-1: #2a78d6;
  --chart-2: #eb6834;
  --chart-3: #1baf7a;
  --chart-4: #eda100;
  --chart-5: #e87ba4;
  --chart-6: #6250d6;
  --chart-7: #606a74;
  --chart-8: #28686c;
  --chart-grid: #e8e8ed;
  --chart-axis: #d2d2d7;

  /* Single-hue --chart-1 blue monochrome magnitude ramp (all steps >= 4.5:1) */
  --heat-0: #f5f5f7;
  --heat-1: #ebf3fc;
  --heat-2: #d1e3f8;
  --heat-3: #a8ccf2;
  --heat-4: #2468bc;
  --heat-5: #17498a;
  --heat-ink-low: #1d1d1f;
  --heat-ink-muted: #6e6e73;
  --heat-ink-high: #ffffff;

  /* Status (system state only, always paired with words) */
  --success: #397247;
  --warning: #845a0f;
  --error: #a73447;
  --info: #39688e;
  --success-soft: color-mix(in oklab, var(--success) 10%, var(--surface));
  --warning-soft: color-mix(in oklab, var(--warning) 11%, var(--surface));
  --error-soft: color-mix(in oklab, var(--error) 10%, var(--surface));
  --info-soft: color-mix(in oklab, var(--info) 10%, var(--surface));

  /* Elevation (paper-edge contact shadows, zero cloud glow) */
  --elev-1: 0 0 0 1px rgba(0, 0, 0, .025), 0 1px 2px -1px rgba(0, 0, 0, .08), 0 3px 8px -4px rgba(0, 0, 0, .07);
  --elev-3: 0 0 0 1px rgba(0, 0, 0, .04), 0 2px 4px -1px rgba(0, 0, 0, .08), 0 14px 28px -14px rgba(0, 0, 0, .3);

  /* Typography */
  --font-sans: "Allo", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;

  /* Whole-pixel type scale (minimum 12px) */
  --text-xs: 12px;
  --text-sm: 13px;
  --text-base: 14px;
  --text-md: 16px;
  --text-num: 18px;
  --text-lg: 20px;
  --text-xl: 24px;

  /* 4px spacing scale */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;

  /* Five strict radii */
  --radius-sm: 6px;
  --radius-field: 12px;
  --radius-card: 16px;
  --radius-floating: 20px;
  --radius-pill: 999px;

  /* Exact control heights */
  --h-control: 40px;
  --h-control-sm: 32px;
  --h-row: 36px;
  --h-chip: 24px;

  /* Motion */
  --dur-press: 160ms;
  --dur-micro: 180ms;
  --dur-anchored: 140ms;
  --dur-overlay: 200ms;
  --dur-swap: 160ms;
  --dur-layout: 360ms;
  --ease-out: cubic-bezier(.23, 1, .32, 1);
  --ease-layout: cubic-bezier(.4, 0, .2, 1);

  color-scheme: light;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --ink: #f5f5f7;
    --navy: #f5f5f7;
    --slate: #a1a1aa;
    --steel: #8e8e93;
    --mist: #3f3f46;
    --line: #27272a;
    --white: #101012;
    --apple: #09090b;
    --teal: #5caeb3;
    --primary-hover: #dcdce2;
    --on-primary: #09090b;
    --surface-hover: #1a1a1e;
    --control-edge: #71717a;
    --focus: #d0733e;
    --accent: #d0733e;
    --on-accent: #09090b;
    --scrim: rgba(0, 0, 0, .72);
    --galaxy-side: #7867c1;
    --mark-deep: black 20%;
    --mark-pale: white 35%;
    --mark-deep-dl: -.04;
    --mark-pale-dl: .17;
    --tooltip-bg: #18181b;
    --tooltip-text: #f5f5f7;
    --tooltip-muted: #a1a1aa;
    --tooltip-border: #3f3f46;
    --chart-1: #3987e5;
    --chart-2: #d95926;
    --chart-3: #199e70;
    --chart-4: #c98500;
    --chart-5: #d55181;
    --chart-6: #9085e9;
    --chart-7: #9ca3af;
    --chart-8: #5caeb3;
    --chart-grid: #232326;
    --chart-axis: #3f3f46;
    --heat-0: #18181b;
    --heat-1: #131d2c;
    --heat-2: #182b45;
    --heat-3: #1e3b63;
    --heat-4: #4b94eb;
    --heat-5: #7cb3f4;
    --heat-ink-low: #f5f5f7;
    --heat-ink-muted: #a1a1aa;
    --heat-ink-high: #09090b;
    --success: #86ba90;
    --warning: #cca369;
    --error: #e9818b;
    --info: #85b0d6;
    --elev-1: none;
    --elev-3: 0 0 0 1px rgba(0, 0, 0, .6), inset 0 1px 0 rgba(255, 255, 255, .05), 0 18px 32px -16px rgba(0, 0, 0, .75);
    color-scheme: dark;
  }
}

:root[data-theme="dark"] {
  --ink: #f5f5f7;
  --navy: #f5f5f7;
  --slate: #a1a1aa;
  --steel: #8e8e93;
  --mist: #3f3f46;
  --line: #27272a;
  --white: #101012;
  --apple: #09090b;
  --teal: #5caeb3;
  --primary-hover: #dcdce2;
  --on-primary: #09090b;
  --surface-hover: #1a1a1e;
  --control-edge: #71717a;
  --focus: #d0733e;
  --accent: #d0733e;
  --on-accent: #09090b;
  --scrim: rgba(0, 0, 0, .72);
  --galaxy-side: #7867c1;
  --mark-deep: black 20%;
  --mark-pale: white 35%;
  --mark-deep-dl: -.04;
  --mark-pale-dl: .17;
  --tooltip-bg: #18181b;
  --tooltip-text: #f5f5f7;
  --tooltip-muted: #a1a1aa;
  --tooltip-border: #3f3f46;
  --chart-1: #3987e5;
  --chart-2: #d95926;
  --chart-3: #199e70;
  --chart-4: #c98500;
  --chart-5: #d55181;
  --chart-6: #9085e9;
  --chart-7: #9ca3af;
  --chart-8: #5caeb3;
  --chart-grid: #232326;
  --chart-axis: #3f3f46;
  --heat-0: #18181b;
  --heat-1: #131d2c;
  --heat-2: #182b45;
  --heat-3: #1e3b63;
  --heat-4: #4b94eb;
  --heat-5: #7cb3f4;
  --heat-ink-low: #f5f5f7;
  --heat-ink-muted: #a1a1aa;
  --heat-ink-high: #09090b;
  --success: #86ba90;
  --warning: #cca369;
  --error: #e9818b;
  --info: #85b0d6;
  --elev-1: none;
  --elev-3: 0 0 0 1px rgba(0, 0, 0, .6), inset 0 1px 0 rgba(255, 255, 255, .05), 0 18px 32px -16px rgba(0, 0, 0, .75);
  color-scheme: dark;
}

/* Mark tones (theme.css lines 262-271) */
.mark-ink {
  --mark-deep-c: color-mix(in oklch, currentColor, var(--mark-deep));
  --mark-pale-c: color-mix(in oklch, currentColor, var(--mark-pale));
}
@supports (color: oklch(from red l c h)) {
  .mark-ink {
    --mark-deep-c: oklch(from currentColor calc(l + var(--mark-deep-dl, 0)) calc(c * 1.05) h);
    --mark-pale-c: oklch(from currentColor min(calc(l + var(--mark-pale-dl, .17)), .93) calc(c * .9) h);
  }
}

/* ==========================================================================
   BASE & HARD FLOOR
   ========================================================================== */
*, *::before, *::after { box-sizing: border-box; }

html {
  overflow-x: clip;
  scrollbar-color: var(--border-hover) transparent;
}

body {
  min-height: 100%;
  margin: 0;
  overflow-x: clip;
  background-color: var(--surface-sunken);
  color: var(--text);
  font-family: var(--font-sans);
  font-variation-settings: "ROND" 0;
  font-size: var(--text-base);
  line-height: 20px;
  font-variant-numeric: tabular-nums;
  caret-color: var(--text);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

body.modal-open { overflow: hidden; }

h1, h2, h3, h4, p { margin: 0; }
button, input, select { font-family: inherit; font-variation-settings: "ROND" 0; color: inherit; }
button { cursor: pointer; }
svg { flex-shrink: 0; }

:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}

::selection {
  background: color-mix(in oklab, var(--primary) 22%, transparent);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.skip-link {
  position: fixed;
  top: -80px;
  left: var(--space-4);
  z-index: 250;
  height: var(--h-control);
  padding: 0 var(--space-5);
  display: inline-flex;
  align-items: center;
  border-radius: var(--radius-pill);
  background: var(--primary);
  color: var(--on-primary);
  font-size: var(--text-base);
  font-weight: 600;
  text-decoration: none;
}
.skip-link:focus { top: var(--space-4); }

.mono-num {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

/* ==========================================================================
   FLAT BAR SWATCHES (ZERO DOTS ACROSS THE ENTIRE UI)
   ========================================================================== */
.swatch-bar {
  width: 12px;
  height: 3px;
  border-radius: 2px;
  display: inline-block;
  flex-shrink: 0;
}

.drink-bar {
  width: 3px;
  height: 20px;
  border-radius: 2px;
  border: 1px solid var(--swatch-ring);
  display: inline-block;
  flex-shrink: 0;
  margin-top: 2px;
}

.drink-bar-sm {
  width: 3px;
  height: 16px;
  margin-top: 0;
}

.drink-bar-lg {
  width: 4px;
  height: 24px;
  margin-top: 2px;
}

/* ==========================================================================
   TOP BAR (SINGLE STICKY BAR ON PAGE)
   ========================================================================== */
.top-bar {
  position: sticky;
  top: 0;
  z-index: 30;
  background: var(--surface);
  color: var(--text);
  border-bottom: 1px solid var(--border);
}

.top-bar-inner {
  max-width: 1360px;
  margin: 0 auto;
  padding: var(--space-3) var(--space-6);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.brand-lockup {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
}

.brand-wordmark {
  font-variation-settings: "ROND" 100;
  font-size: var(--text-lg);
  line-height: 28px;
  font-weight: 800;
  letter-spacing: -0.032em;
  word-spacing: 0.04em;
  color: var(--text);
  white-space: nowrap;
}

/* Galaxy tag: Tag tone="side" (Display.tsx line 44) */
.galaxy-tag {
  display: inline-flex;
  align-items: center;
  height: var(--h-chip);
  padding: 0 var(--space-3);
  border-radius: var(--radius-pill);
  background: color-mix(in oklab, var(--galaxy-side) 13%, var(--surface));
  color: color-mix(in oklab, var(--galaxy-side) 72%, var(--text));
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 500;
  white-space: nowrap;
}

.tabs-nav {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1);
  height: var(--h-control);
  border-radius: var(--radius-pill);
  background: var(--surface-sunken);
  border: 1px solid var(--border);
  overflow-x: auto;
  max-width: 100%;
  scrollbar-width: none;
}
.tabs-nav::-webkit-scrollbar { display: none; }

.tab-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: var(--h-control-sm);
  padding: 0 var(--space-4);
  border-radius: var(--radius-pill);
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  font-size: var(--text-base);
  line-height: 20px;
  font-weight: 600;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out), transform var(--dur-press) var(--ease-out);
}
.tab-btn:active { transform: scale(0.97); }
.tab-btn.active {
  background: var(--primary);
  color: var(--on-primary);
}
@media (hover: hover) and (pointer: fine) {
  .tab-btn:not(.active):hover {
    background: var(--surface-hover);
    color: var(--text);
  }
}

.top-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
  position: relative;
}

/* ==========================================================================
   BUTTONS & CONTROLS (EXACT 40px / 32px HEIGHTS, PILL SHAPE)
   ========================================================================== */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  height: var(--h-control);
  padding: 0 var(--space-5);
  border-radius: var(--radius-pill);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: var(--text-base);
  line-height: 20px;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out), transform var(--dur-press) var(--ease-out);
}
.btn:active:not(:disabled) { transform: scale(0.97); }
.btn:disabled {
  background: var(--surface-sunken);
  color: var(--text-muted);
  border-color: var(--border);
  cursor: not-allowed;
  opacity: 0.55;
}

@media (hover: hover) and (pointer: fine) {
  .btn:not(.btn-primary):not(.btn-mark-on):not(:disabled):hover {
    border-color: var(--border-hover);
    background: var(--surface-hover);
  }
  .btn-primary:not(:disabled):hover {
    background: var(--primary-hover);
    border-color: var(--primary-hover);
  }
}

.btn-primary {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--on-primary);
}

/* MarkToggle active state (--mark & --mark-soft + filled icon + words) */
.btn-mark-on {
  background: var(--mark-soft);
  border-color: var(--mark);
  color: var(--mark);
}

.btn-sm {
  height: var(--h-control-sm);
  padding: 0 var(--space-4);
  font-size: var(--text-sm);
  line-height: 18px;
}

.btn-icon {
  width: var(--h-control);
  height: var(--h-control);
  padding: 0;
  border-color: var(--control-edge);
}

.btn-icon-sm {
  width: var(--h-control-sm);
  height: var(--h-control-sm);
  padding: 0;
  border-color: var(--control-edge);
}

/* Theme Popover Menu */
.theme-popover {
  position: absolute;
  top: calc(100% + var(--space-2));
  right: 0;
  z-index: 60;
  min-width: 176px;
  padding: var(--space-2);
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius-floating);
  box-shadow: var(--elev-3);
  display: none;
  flex-direction: column;
  gap: 2px;
  transform-origin: top right;
}
.theme-popover.open {
  display: flex;
  animation: anchored-in var(--dur-anchored) var(--ease-out);
}

.menu-item-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  height: var(--h-row);
  padding: 0 var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-field);
  background: transparent;
  color: var(--text);
  font-size: var(--text-base);
  line-height: 20px;
  font-weight: 500;
  white-space: nowrap;
  transition: background-color var(--dur-micro) var(--ease-out), transform var(--dur-press) var(--ease-out);
}
.menu-item-btn:active { transform: scale(0.97); }
.menu-item-left { display: inline-flex; align-items: center; gap: var(--space-2); }
.menu-item-btn.selected { font-weight: 600; background: var(--surface-sunken); }
@media (hover: hover) and (pointer: fine) {
  .menu-item-btn:hover { background: var(--surface-hover); }
}

/* ==========================================================================
   MAIN SHELL, PAGE HEADER & UNBOXED FACTS STRIP
   ========================================================================== */
.app-shell {
  max-width: 1360px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-6) var(--space-10);
}

body.has-compare-tray .app-shell {
  padding-bottom: 112px;
}

.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

.page-title {
  font-size: var(--text-xl);
  line-height: 32px;
  font-weight: 800;
  letter-spacing: -0.032em;
  word-spacing: 0.04em;
  color: var(--text);
  overflow-wrap: break-word;
  text-wrap: balance;
  min-width: 0;
}

/* Unboxed Facts strip */
.facts-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--space-6);
  padding: var(--space-3) 0 var(--space-5);
}

.fact-item {
  border-left: 1px solid var(--border-hover);
  padding-left: var(--space-4);
  min-width: 140px;
}

.fact-label {
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 500;
  color: var(--text-muted);
  margin-bottom: var(--space-1);
}

.fact-value-row {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.fact-value {
  font-family: var(--font-mono);
  font-size: var(--text-num);
  line-height: 24px;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--text);
}

.fact-note {
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text-muted);
  margin-top: 2px;
}

/* Methodology disclosure panel (single flat layer) */
.method-panel {
  display: none;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  padding: var(--space-5);
  margin-bottom: var(--space-5);
  box-shadow: var(--elev-1);
}
.method-panel.open { display: block; }

.method-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-5);
}

.method-col {
  min-width: 0;
  border-left: 1px solid var(--border);
  padding-left: var(--space-4);
}
.method-col:first-child { border-left: none; padding-left: 0; }
.method-col h2 {
  font-size: var(--text-base);
  line-height: 20px;
  font-weight: 700;
  color: var(--text);
  margin-bottom: var(--space-1);
}
.method-col p {
  font-size: var(--text-sm);
  line-height: 20px;
  color: var(--text-muted);
  max-width: 65ch;
}

/* ==========================================================================
   GLOBAL FILTER BAR (SINGLE CARD LAYER, MATCHED 40px HEIGHTS)
   ========================================================================== */
.filter-card {
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  padding: var(--space-4) var(--space-5);
  margin-bottom: var(--space-6);
  box-shadow: var(--elev-1);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.filter-row-cats {
  padding-top: var(--space-3);
  border-top: 1px solid var(--border);
  justify-content: space-between;
}

.search-field {
  position: relative;
  flex: 1 1 280px;
  min-width: 220px;
}

.search-field-icon {
  position: absolute;
  left: var(--space-3);
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}

.field-input {
  width: 100%;
  height: var(--h-control);
  padding: 0 var(--space-10) 0 var(--space-10);
  border-radius: var(--radius-field);
  border: 1px solid var(--control-edge);
  background: var(--surface);
  color: var(--text);
  font-size: var(--text-base);
  line-height: 20px;
  transition: border-color var(--dur-micro) var(--ease-out);
}
.field-input::placeholder { color: var(--text-muted); }
@media (hover: hover) and (pointer: fine) {
  .field-input:hover { border-color: var(--text); }
}

.field-clear-btn {
  position: absolute;
  right: var(--space-2);
  top: 50%;
  transform: translateY(-50%);
  width: 24px;
  height: 24px;
  border-radius: var(--radius-pill);
  border: none;
  background: var(--surface-sunken);
  color: var(--text-muted);
  display: none;
  align-items: center;
  justify-content: center;
}
.field-clear-btn.visible { display: inline-flex; }
@media (hover: hover) and (pointer: fine) {
  .field-clear-btn:hover { background: var(--surface-hover); color: var(--text); }
}

.segmented {
  display: inline-flex;
  align-items: center;
  height: var(--h-control);
  padding: var(--space-1);
  gap: 2px;
  border-radius: var(--radius-pill);
  background: var(--surface-sunken);
  border: 1px solid var(--border);
}

.segmented-sm {
  height: var(--h-control-sm);
  padding: 2px;
}

.seg-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: var(--h-control-sm);
  padding: 0 var(--space-3);
  border-radius: var(--radius-pill);
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  font-size: var(--text-sm);
  line-height: 18px;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out), transform var(--dur-press) var(--ease-out);
}
.segmented-sm .seg-btn {
  height: 26px;
  padding: 0 var(--space-3);
  font-size: var(--text-xs);
  line-height: 16px;
}
.seg-btn:active { transform: scale(0.97); }
.seg-btn.active {
  background: var(--surface);
  color: var(--text);
  border-color: var(--border);
  box-shadow: var(--elev-1);
}
@media (hover: hover) and (pointer: fine) {
  .seg-btn:not(.active):hover { color: var(--text); }
}

.toggle-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.toggle-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  height: var(--h-control);
  padding: 0 var(--space-4);
  border-radius: var(--radius-pill);
  border: 1px solid var(--control-edge);
  background: var(--surface);
  color: var(--text);
  font-size: var(--text-sm);
  line-height: 18px;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out), transform var(--dur-press) var(--ease-out);
}
.toggle-pill:active { transform: scale(0.97); }
.toggle-pill.active {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--on-primary);
}
@media (hover: hover) and (pointer: fine) {
  .toggle-pill:not(.active):hover {
    border-color: var(--text);
    background: var(--surface-hover);
  }
}

.cat-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.cat-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: var(--h-control-sm);
  padding: 0 var(--space-3);
  border-radius: var(--radius-pill);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 600;
  white-space: nowrap;
  max-width: 100%;
  transition: background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out), transform var(--dur-press) var(--ease-out);
}
.cat-pill:active { transform: scale(0.97); }
.cat-pill.active {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--on-primary);
}
.cat-pill:disabled {
  background: var(--surface-sunken);
  color: var(--text-muted);
  border-color: var(--border);
  cursor: not-allowed;
  opacity: 0.55;
}
@media (hover: hover) and (pointer: fine) {
  .cat-pill:not(.active):not(:disabled):hover {
    border-color: var(--border-hover);
    background: var(--surface-hover);
  }
}

.cat-count {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text-muted);
}
.cat-pill.active .cat-count { color: var(--on-primary); opacity: 0.85; }

.filter-meta {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
  margin-left: auto;
  font-size: var(--text-sm);
  line-height: 18px;
  color: var(--text-muted);
}

.active-filter-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  height: var(--h-chip);
  padding: 0 var(--space-2) 0 var(--space-3);
  border-radius: var(--radius-pill);
  background: var(--primary);
  color: var(--on-primary);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 600;
  max-width: 100%;
}
.active-filter-chip span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.active-filter-chip button {
  border: none;
  background: transparent;
  color: var(--on-primary);
  width: 20px;
  height: 20px;
  padding: 0;
  border-radius: var(--radius-pill);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

/* Custom select with single Lucide chevron (no native arrow double-draw) */
.select-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.select-input {
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
  background-image: none;
  height: var(--h-control);
  padding: 0 var(--space-10) 0 var(--space-3);
  border-radius: var(--radius-field);
  border: 1px solid var(--control-edge);
  background-color: var(--surface);
  color: var(--text);
  font-size: var(--text-base);
  line-height: 20px;
  font-weight: 500;
  min-width: 200px;
  max-width: 100%;
  cursor: pointer;
  transition: border-color var(--dur-micro) var(--ease-out);
}
.select-input::-ms-expand { display: none; }
@media (hover: hover) and (pointer: fine) {
  .select-input:hover { border-color: var(--text); }
}

.select-chevron {
  position: absolute;
  right: var(--space-3);
  pointer-events: none;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
}

/* ==========================================================================
   TAB PANELS & SHARED CHART CARD CONTAINERS
   ========================================================================== */
.tab-panel { display: none; }
.tab-panel.active { display: block; animation: fade-in var(--dur-swap) var(--ease-out); }

.panel-card {
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  padding: var(--space-5);
  box-shadow: var(--elev-1);
  min-width: 0;
}

.chart-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.section-title {
  font-size: var(--text-md);
  line-height: 24px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--text);
  overflow-wrap: break-word;
  text-wrap: balance;
  min-width: 0;
}

.chart-readout {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  margin-top: var(--space-1);
}

.chart-readout-val {
  font-family: var(--font-mono);
  font-size: var(--text-num);
  line-height: 24px;
  font-weight: 800;
  color: var(--text);
}

.chart-readout-sub {
  font-size: var(--text-sm);
  line-height: 18px;
  color: var(--text-muted);
}

.overview-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.25fr);
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

/* Plain DonutChart (200px ring + full-width non-truncating legend) */
.donut-layout {
  display: grid;
  grid-template-columns: 200px minmax(240px, 1fr);
  align-items: center;
  gap: var(--space-6);
}

.donut-arc {
  cursor: pointer;
  transition: opacity var(--dur-micro) var(--ease-out), stroke-width var(--dur-micro) var(--ease-out);
}

.legend-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 240px;
}

.legend-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  min-height: var(--h-row);
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-field);
  border: 1px solid transparent;
  background: transparent;
  text-align: left;
  font-size: var(--text-sm);
  line-height: 18px;
  color: var(--text);
  transition: background-color var(--dur-micro) var(--ease-out), opacity var(--dur-micro) var(--ease-out), transform var(--dur-press) var(--ease-out);
}
.legend-row:active { transform: scale(0.97); }
.legend-row.selected { background: var(--surface-sunken); border-color: var(--border); font-weight: 600; }
.legend-row.dimmed { opacity: 0.45; }
@media (hover: hover) and (pointer: fine) {
  .legend-row:hover { background: var(--surface-hover); }
}

.legend-left {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  white-space: nowrap;
}

.legend-vals {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  font-size: var(--text-xs);
  line-height: 16px;
  flex-shrink: 0;
}

/* Horizontal Capsule Bars (Tab 1, --chart-1 single hue) */
.bars-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.bar-row-btn {
  display: grid;
  grid-template-columns: 148px minmax(0, 1fr) 128px;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: var(--h-row);
  padding: var(--space-1) var(--space-2);
  border: 1px solid transparent;
  border-radius: var(--radius-field);
  background: transparent;
  text-align: left;
  transition: background-color var(--dur-micro) var(--ease-out), transform var(--dur-press) var(--ease-out);
}
.bar-row-btn:active { transform: scale(0.985); }
@media (hover: hover) and (pointer: fine) {
  .bar-row-btn:hover { background: var(--surface-hover); }
}

.bar-row-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 600;
  color: var(--text);
  min-width: 0;
}
.bar-row-label span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.capsule-track {
  position: relative;
  height: 6px;
  width: 100%;
  border-radius: var(--radius-pill);
  background: var(--surface-sunken);
  overflow: hidden;
}

.capsule-fill-soft {
  position: absolute;
  inset: 0 auto 0 0;
  height: 100%;
  border-radius: var(--radius-pill);
  opacity: 0.32;
}

.capsule-fill-solid {
  position: absolute;
  inset: 0 auto 0 0;
  height: 100%;
  border-radius: var(--radius-pill);
}

.bar-row-figures {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  gap: var(--space-2);
  font-size: var(--text-xs);
  line-height: 16px;
  white-space: nowrap;
}

.bar-inline-key {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
  margin-bottom: var(--space-3);
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text-muted);
}

.key-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

/* Heatmap 7 x 8 */
.scroll-x {
  width: 100%;
  overflow-x: auto;
  min-width: 0;
}

.svg-fluid {
  width: 100%;
  height: auto;
  display: block;
}

.heat-readout-strip {
  margin-top: var(--space-3);
  padding-top: var(--space-3);
  border-top: 1px solid var(--border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: 28px;
  font-size: var(--text-sm);
  line-height: 18px;
  color: var(--text-muted);
}

.heat-tile {
  cursor: pointer;
  transition: opacity var(--dur-micro) var(--ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .heat-tile:hover { opacity: 0.85; }
}

/* ==========================================================================
   TAB 2: INDIVIDUAL MENU CARDS (76 CARDS, ONE CONTAINMENT LAYER)
   ========================================================================== */
.sort-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.sort-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.sort-label {
  font-size: var(--text-sm);
  line-height: 18px;
  font-weight: 500;
  color: var(--text-muted);
}

.btn-sort-dir {
  min-width: 156px;
  justify-content: space-between;
  border-color: var(--control-edge);
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(312px, 1fr));
  gap: var(--space-4);
}

.menu-card {
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  padding: var(--space-5);
  box-shadow: var(--elev-1);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
  transition: border-color var(--dur-micro) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .menu-card:hover { border-color: var(--border-hover); }
  .menu-card .card-compare-btn { opacity: 0.72; }
  .menu-card:hover .card-compare-btn,
  .menu-card:focus-within .card-compare-btn,
  .menu-card .card-compare-btn.btn-mark-on { opacity: 1; }
}

.menu-card.is-compared { border-color: var(--mark); }

.card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.card-title-btn {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: 0;
  border: none;
  background: transparent;
  text-align: left;
  min-width: 0;
  flex: 1;
}

.card-title-text {
  font-size: var(--text-md);
  line-height: 24px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--text);
  overflow-wrap: break-word;
  min-width: 0;
}

.card-meta-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  line-height: 18px;
  color: var(--text-muted);
}

.status-tag {
  display: inline-flex;
  align-items: center;
  height: var(--h-chip);
  padding: 0 var(--space-2);
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 600;
  white-space: nowrap;
}

.status-seasonal {
  background: var(--warning-soft);
  color: var(--warning);
}

.status-archive {
  background: var(--surface-sunken);
  color: var(--text-muted);
  border: 1px solid var(--border);
}

.status-active {
  background: var(--success-soft);
  color: var(--success);
}

.spec-mono {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text);
}

.card-summary {
  font-size: var(--text-base);
  line-height: 20px;
  color: var(--text-muted);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  max-width: 65ch;
}

.card-meters {
  padding-top: var(--space-3);
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.meter-row {
  display: grid;
  grid-template-columns: 124px minmax(0, 1fr) 32px;
  align-items: center;
  gap: var(--space-2);
}

.meter-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text-muted);
  min-width: 0;
}
.meter-label span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.meter-label.highlight {
  color: var(--text);
  font-weight: 600;
}

.meter-val {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 600;
  color: var(--text);
  text-align: right;
}

.chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
  margin-top: auto;
  padding-top: var(--space-2);
}

.chip-btn {
  display: inline-flex;
  align-items: center;
  height: var(--h-chip);
  padding: 0 var(--space-3);
  border-radius: var(--radius-pill);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-muted);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 500;
  max-width: 100%;
  transition: background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out), transform var(--dur-press) var(--ease-out);
}
.chip-btn span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.chip-btn:active { transform: scale(0.97); }
.chip-btn.active {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--on-primary);
}
@media (hover: hover) and (pointer: fine) {
  .chip-btn:not(.active):hover {
    border-color: var(--border-hover);
    color: var(--text);
    background: var(--surface-hover);
  }
}

.chip-static {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: var(--h-chip);
  padding: 0 var(--space-3);
  border-radius: var(--radius-pill);
  background: var(--surface-sunken);
  color: var(--text-muted);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 500;
  max-width: 100%;
}
.chip-static span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-foot {
  padding-top: var(--space-3);
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.card-total {
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text-muted);
}

.empty-panel {
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  padding: var(--space-8) var(--space-6);
  text-align: center;
}
.empty-panel h2 {
  font-size: var(--text-md);
  line-height: 24px;
  font-weight: 700;
  margin-bottom: var(--space-2);
}
.empty-panel p {
  font-size: var(--text-base);
  line-height: 20px;
  color: var(--text-muted);
  margin: 0 auto var(--space-4);
  max-width: 56ch;
}
.empty-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-2);
}

/* ==========================================================================
   TAB 3: 76 x 8 MATRIX TABLE (~994px TOTAL, ZERO RIGHT CLIPPING AT 1440px)
   ========================================================================== */
.matrix-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text-muted);
}

.legend-scale {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

.scale-tile {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 22px;
  border-radius: 3px;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 600;
}

.matrix-frame {
  width: 100%;
  min-width: 0;
  overflow-x: auto;
  max-height: 72dvh;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius-field);
  background: var(--surface);
}

.matrix-table {
  width: 100%;
  min-width: 980px;
  border-collapse: separate;
  border-spacing: 0;
  font-size: var(--text-sm);
  line-height: 18px;
  table-layout: fixed;
}

.matrix-table thead th {
  position: sticky;
  top: 0;
  z-index: 4;
  background: var(--surface-sunken);
  border-bottom: 1px solid var(--border);
  padding: var(--space-2) var(--space-1);
  text-align: center;
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 600;
  color: var(--text);
  white-space: nowrap;
}

.col-menu { width: 184px; }
.col-cat { width: 124px; }
.col-pillar { width: 78px; }
.col-total { width: 62px; }

.th-sort-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  border: none;
  background: transparent;
  padding: 2px;
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 600;
  color: var(--text);
  white-space: nowrap;
}

.th-pillar-stack {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
}

.matrix-table thead th.sticky-col {
  left: 0;
  z-index: 6;
  text-align: left;
  padding-left: var(--space-3);
  border-right: 1px solid var(--border);
}

.matrix-table tbody td {
  border-bottom: 1px solid var(--border);
  padding: var(--space-1) var(--space-1);
  text-align: center;
  vertical-align: middle;
}

.matrix-table tbody tr {
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .matrix-table tbody tr:hover td { background: var(--surface-hover); }
  .matrix-table tbody tr:hover td.sticky-col { background: var(--surface-hover); }
}

.matrix-table tbody td.sticky-col {
  position: sticky;
  left: 0;
  z-index: 2;
  background: var(--surface);
  color: var(--text);
  text-align: left;
  padding: var(--space-2) var(--space-2) var(--space-2) var(--space-3);
  border-right: 1px solid var(--border);
}

.mx-menu {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.mx-name {
  font-size: var(--text-sm);
  line-height: 18px;
  font-weight: 600;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.mx-cat {
  text-align: left;
  padding-left: var(--space-2);
  padding-right: var(--space-2);
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mx-tile {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 26px;
  border-radius: 3px;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 600;
}

.mx-total {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 700;
  color: var(--text);
  padding-right: var(--space-3);
}

/* ==========================================================================
   TAB 4: SANKEY & 48 INGREDIENT EXPLORER
   ========================================================================== */
.sankey-panel { margin-bottom: var(--space-4); }

.sankey-ribbon {
  cursor: pointer;
  transition: opacity var(--dur-micro) var(--ease-out);
}
.sankey-node {
  cursor: pointer;
  transition: opacity var(--dur-micro) var(--ease-out);
}
.sankey-svg.has-hover .sankey-ribbon { opacity: 0.08 !important; }
.sankey-svg.has-hover .sankey-ribbon.is-hl { opacity: 0.85 !important; }
.sankey-svg.has-hover .sankey-node { opacity: 0.35; }
.sankey-svg.has-hover .sankey-node.is-hl { opacity: 1; }

.ing-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: var(--space-4);
  align-items: start;
}

.ing-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

.ing-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2);
  max-height: 580px;
  overflow-y: auto;
  padding-right: var(--space-1);
}

.ing-row-btn {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--radius-field);
  border: 1px solid var(--border);
  background: var(--surface);
  text-align: left;
  min-width: 0;
  transition: background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out), transform var(--dur-press) var(--ease-out);
}
.ing-row-btn:active { transform: scale(0.98); }
.ing-row-btn.selected {
  border-color: var(--primary);
  background: var(--surface-sunken);
}
@media (hover: hover) and (pointer: fine) {
  .ing-row-btn:hover { border-color: var(--border-hover); background: var(--surface-hover); }
}

.ing-row-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.ing-name {
  font-size: var(--text-sm);
  line-height: 18px;
  font-weight: 600;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ing-count {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.ing-sub-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text-muted);
}

.ing-detail-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 400px;
  overflow-y: auto;
  margin-top: var(--space-2);
}

.ing-menu-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  min-height: var(--h-row);
  padding: var(--space-2) var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-field);
  background: transparent;
  text-align: left;
  transition: background-color var(--dur-micro) var(--ease-out), transform var(--dur-press) var(--ease-out);
}
.ing-menu-btn:active { transform: scale(0.985); }
@media (hover: hover) and (pointer: fine) {
  .ing-menu-btn:hover { background: var(--surface-hover); }
}

/* ==========================================================================
   TAB 5: COMPARATOR & SMART GOAL FINDER
   ========================================================================== */
.compare-section { margin-bottom: var(--space-6); }

.slots-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
  margin-bottom: var(--space-5);
}

.slot-col {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
  padding-top: var(--space-3);
  border-top: 2px solid var(--border);
}

.slot-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: var(--text-sm);
  line-height: 18px;
  font-weight: 600;
  color: var(--text);
}

.compare-body-grid {
  display: grid;
  grid-template-columns: minmax(0, 440px) minmax(0, 1fr);
  gap: var(--space-6);
  align-items: start;
}

.radar-wrap { min-width: 0; }

.radar-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-4);
  margin-top: var(--space-2);
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text);
}

.compare-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-sm);
  line-height: 18px;
  min-width: 480px;
}

.compare-table th, .compare-table td {
  padding: var(--space-3) var(--space-3);
  border-bottom: 1px solid var(--border);
  text-align: left;
  vertical-align: top;
}

.compare-table th {
  width: 148px;
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 600;
  color: var(--text-muted);
}

.chip-shared {
  background: var(--primary);
  color: var(--on-primary);
}

.presets-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
  margin-bottom: var(--space-5);
}

.preset-btn {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-4);
  border-radius: var(--radius-field);
  border: 1px solid var(--border);
  background: var(--surface);
  text-align: left;
  min-width: 0;
  transition: background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out), transform var(--dur-press) var(--ease-out);
}
.preset-btn:active { transform: scale(0.98); }
.preset-btn.active {
  border-color: var(--primary);
  background: var(--surface-sunken);
}
@media (hover: hover) and (pointer: fine) {
  .preset-btn:hover { border-color: var(--border-hover); background: var(--surface-hover); }
}

.preset-title {
  font-size: var(--text-base);
  line-height: 20px;
  font-weight: 700;
  color: var(--text);
}
.preset-desc {
  font-size: var(--text-sm);
  line-height: 18px;
  color: var(--text-muted);
}

.goal-filters-block {
  padding: var(--space-4) 0;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  margin-bottom: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.check-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.check-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: var(--h-control-sm);
  padding: 0 var(--space-3);
  border-radius: var(--radius-pill);
  border: 1px solid var(--control-edge);
  background: var(--surface);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 600;
  color: var(--text);
  cursor: pointer;
  user-select: none;
  transition: background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out);
}
.check-pill.checked {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--on-primary);
}
.check-pill input {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
}

.check-box {
  width: 16px;
  height: 16px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--control-edge);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--surface);
  color: var(--text);
  flex-shrink: 0;
}
.check-pill.checked .check-box {
  border-color: var(--on-primary);
  background: var(--primary);
  color: var(--on-primary);
}

.reco-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

.reco-card {
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  padding: var(--space-4);
  background: var(--surface);
  color: var(--text);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
}

.reco-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

/* ==========================================================================
   FLOATING COMPARISON TRAY (20px RADIUS, NEVER OBSCURES FOOTER)
   ========================================================================== */
.compare-tray {
  position: fixed;
  bottom: var(--space-5);
  left: 50%;
  transform: translateX(-50%);
  z-index: 40;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius-floating);
  padding: var(--space-2) var(--space-3) var(--space-2) var(--space-4);
  box-shadow: var(--elev-3);
  display: none;
  align-items: center;
  gap: var(--space-3);
  max-width: calc(100% - 32px);
}
.compare-tray.visible {
  display: flex;
  animation: anchored-in var(--dur-overlay) var(--ease-out);
}

.tray-chips {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.tray-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: var(--h-control-sm);
  padding: 0 var(--space-2) 0 var(--space-3);
  border-radius: var(--radius-pill);
  background: var(--surface-sunken);
  border: 1px solid var(--border);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: 600;
  color: var(--text);
}
.tray-chip button {
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
@media (hover: hover) and (pointer: fine) {
  .tray-chip button:hover { background: var(--surface-hover); color: var(--text); }
}

/* ==========================================================================
   OPAQUE DETAIL MODAL (20px FLOATING DIALOG, SOLID SURFACE, FOCUS-MANAGED)
   ========================================================================== */
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: var(--scrim);
  display: none;
  align-items: center;
  justify-content: center;
  padding: var(--space-5);
}
.modal-backdrop.open {
  display: flex;
  animation: fade-in var(--dur-overlay) var(--ease-out);
}

.modal-dialog {
  width: 100%;
  max-width: 960px;
  max-height: 90dvh;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius-floating);
  box-shadow: var(--elev-3);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: overlay-in var(--dur-overlay) var(--ease-out);
}

.modal-header {
  padding: var(--space-5);
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.modal-title-wrap {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  min-width: 0;
}

.modal-title {
  font-size: var(--text-lg);
  line-height: 28px;
  font-weight: 800;
  letter-spacing: -0.032em;
  word-spacing: 0.04em;
  color: var(--text);
  overflow-wrap: break-word;
  text-wrap: balance;
  min-width: 0;
}
.modal-title:focus { outline: none; }

.modal-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
}

.modal-body {
  padding: var(--space-5);
  overflow-y: auto;
  background: var(--surface);
  display: grid;
  grid-template-columns: minmax(0, 390px) minmax(0, 1fr);
  gap: var(--space-6);
}

.modal-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.modal-block {
  padding-top: var(--space-4);
  border-top: 1px solid var(--border);
}
.modal-block:first-child { padding-top: 0; border-top: none; }

.block-heading {
  font-size: var(--text-sm);
  line-height: 18px;
  font-weight: 700;
  color: var(--text);
  margin-bottom: var(--space-2);
}

.block-prose {
  font-size: var(--text-base);
  line-height: 22px;
  color: var(--text);
  max-width: 65ch;
}

.block-muted {
  font-size: var(--text-sm);
  line-height: 20px;
  color: var(--text-muted);
  max-width: 65ch;
}

.score-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2);
  padding-top: var(--space-3);
  border-top: 1px solid var(--border);
}

.score-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text-muted);
}

/* ==========================================================================
   TOOLTIP & QUIET TOAST
   ========================================================================== */
.viz-tooltip {
  position: fixed;
  z-index: 200;
  pointer-events: none;
  display: none;
  max-width: 300px;
  background: var(--tooltip-bg);
  color: var(--tooltip-text);
  border: 1px solid var(--tooltip-border);
  border-radius: var(--radius-field);
  padding: var(--space-3);
  box-shadow: var(--elev-3);
  font-size: var(--text-sm);
  line-height: 18px;
}
.viz-tooltip.visible { display: block; }
.tt-head { font-weight: 700; color: var(--tooltip-text); margin-bottom: var(--space-1); }
.tt-sub { font-size: var(--text-xs); line-height: 16px; color: var(--tooltip-muted); margin-bottom: var(--space-2); }
.tt-row { display: flex; justify-content: space-between; align-items: center; gap: var(--space-3); font-size: var(--text-xs); line-height: 18px; }
.tt-rule { height: 1px; background: var(--tooltip-border); margin: var(--space-2) 0; }

.toast {
  position: fixed;
  bottom: var(--space-5);
  right: var(--space-5);
  z-index: 220;
  display: none;
  background: var(--primary);
  color: var(--on-primary);
  border-radius: var(--radius-floating);
  padding: var(--space-3) var(--space-4);
  box-shadow: var(--elev-3);
  font-size: var(--text-sm);
  line-height: 18px;
  font-weight: 600;
  pointer-events: none;
}
.toast.visible {
  display: block;
  animation: anchored-in var(--dur-overlay) var(--ease-out);
}

/* ==========================================================================
   FOOTER
   ========================================================================== */
.site-footer {
  margin-top: var(--space-8);
  padding-top: var(--space-5);
  border-top: 1px solid var(--border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text-muted);
}

/* ==========================================================================
   KEYFRAMES & REDUCED MOTION
   ========================================================================== */
@keyframes fade-in { from { opacity: 0; } }
@keyframes anchored-in { from { opacity: 0; transform: translateY(-4px) scale(0.97); } }
@keyframes overlay-in { from { opacity: 0; transform: scale(0.98); } }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    transition-property: opacity, color, background-color, border-color !important;
  }
}

/* ==========================================================================
   RESPONSIVE BREAKPOINTS (320px TO 1920px, ZERO HORIZONTAL OVERFLOW)
   ========================================================================== */
@media (max-width: 1180px) {
  .overview-grid { grid-template-columns: minmax(0, 1fr); }
  .ing-grid { grid-template-columns: minmax(0, 1fr); }
  .compare-body-grid { grid-template-columns: minmax(0, 1fr); }
  .method-grid { grid-template-columns: minmax(0, 1fr); gap: var(--space-4); }
  .method-col { border-left: none; padding-left: 0; border-top: 1px solid var(--border); padding-top: var(--space-3); }
  .method-col:first-child { border-top: none; padding-top: 0; }
}

@media (max-width: 900px) {
  .top-bar-inner { flex-wrap: wrap; padding: var(--space-3) var(--space-4); }
  .tabs-nav { order: 3; width: 100%; justify-content: space-between; }
  .presets-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .slots-grid { grid-template-columns: minmax(0, 1fr); }
  .reco-grid { grid-template-columns: minmax(0, 1fr); }
  .modal-body { grid-template-columns: minmax(0, 1fr); }
}

@media (max-width: 640px) {
  .app-shell { padding: var(--space-4) var(--space-4) var(--space-10); }
  .donut-layout { grid-template-columns: minmax(0, 1fr); justify-items: center; }
  .legend-list { width: 100%; min-width: 0; }
  .cards-grid { grid-template-columns: minmax(0, 1fr); }
  .ing-list { grid-template-columns: minmax(0, 1fr); }
  .presets-grid { grid-template-columns: minmax(0, 1fr); }
  .bar-row-btn { grid-template-columns: 116px minmax(0, 1fr) 96px; }
  .modal-backdrop { padding: var(--space-3); }
  .modal-header { flex-direction: column; }
  .modal-actions { width: 100%; justify-content: flex-end; }
  .compare-tray { flex-wrap: wrap; justify-content: center; }
  .btn-download-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
  #btn-download-json { width: var(--h-control); padding: 0; border-color: var(--control-edge); }
}
</style>
</head>
<body>
<a href="#main-content" class="skip-link">Skip to main content</a>

<!-- TOP BAR WITH IMMUTABLE THE SIDE MARK -->
<header class="top-bar">
  <div class="top-bar-inner">
    <div class="brand-lockup">
      <svg viewBox="0 0 100 100" width="28" height="28" aria-hidden="true" class="mark-ink" style="isolation:isolate; color:var(--galaxy-side); flex-shrink:0;">
        <defs>
          <linearGradient id="side-m0" gradientUnits="userSpaceOnUse" x1="66" y1="12" x2="58" y2="90">
            <stop offset="0" style="stop-color:var(--mark-deep-c)"/>
            <stop offset="1" style="stop-color:var(--mark-pale-c)"/>
          </linearGradient>
          <linearGradient id="side-m1" gradientUnits="userSpaceOnUse" x1="58" y1="90" x2="54" y2="30">
            <stop offset="0" style="stop-color:var(--mark-deep-c)"/>
            <stop offset="1" style="stop-color:var(--mark-pale-c)"/>
          </linearGradient>
        </defs>
        <path d="M66,12 Q-10,40 58,90" fill="none" stroke="url(#side-m0)" stroke-width="12" stroke-linecap="round" style="opacity:var(--mark-veil,1);mix-blend-mode:var(--mark-blend,darken)"/>
        <path d="M58,90 Q28,56 54,30" fill="none" stroke="url(#side-m1)" stroke-width="12" stroke-linecap="round" style="opacity:var(--mark-veil,1);mix-blend-mode:var(--mark-blend,darken)"/>
        <circle cx="82" cy="46" r="6" style="fill:var(--mark-pale-c)"/>
        <circle cx="76" cy="70" r="4.2" style="fill:var(--mark-pale-c)"/>
      </svg>
      <span class="brand-wordmark">Re.juve</span>
      <span class="galaxy-tag">The Side</span>
    </div>

    <nav class="tabs-nav" role="tablist" aria-label="Explorer views">
      <button type="button" class="tab-btn active" role="tab" aria-selected="true" data-tab="overview">Overview</button>
      <button type="button" class="tab-btn" role="tab" aria-selected="false" data-tab="cards">Menus</button>
      <button type="button" class="tab-btn" role="tab" aria-selected="false" data-tab="matrix">Matrix</button>
      <button type="button" class="tab-btn" role="tab" aria-selected="false" data-tab="ingredients">Ingredients</button>
      <button type="button" class="tab-btn" role="tab" aria-selected="false" data-tab="compare">Compare</button>
    </nav>

    <div class="top-actions">
      <button type="button" class="btn" id="btn-download-json" aria-label="Download verified JSON dataset">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        <span class="btn-download-label">Download JSON</span>
      </button>

      <button type="button" class="btn btn-icon" id="btn-theme-menu" aria-label="Choose appearance theme" aria-haspopup="menu" aria-expanded="false">
        <span id="theme-trigger-icon" aria-hidden="true"></span>
      </button>

      <div class="theme-popover" id="theme-popover" role="menu" aria-label="Theme options">
        <button type="button" class="menu-item-btn" role="menuitemradio" data-theme-choice="light" aria-checked="false">
          <span class="menu-item-left">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
            <span>Light</span>
          </span>
          <span class="theme-check" aria-hidden="true"></span>
        </button>
        <button type="button" class="menu-item-btn" role="menuitemradio" data-theme-choice="dark" aria-checked="false">
          <span class="menu-item-left">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
            <span>Dark</span>
          </span>
          <span class="theme-check" aria-hidden="true"></span>
        </button>
        <button type="button" class="menu-item-btn" role="menuitemradio" data-theme-choice="system" aria-checked="true">
          <span class="menu-item-left">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>
            <span>Match system</span>
          </span>
          <span class="theme-check" aria-hidden="true"></span>
        </button>
      </div>
    </div>
  </div>
</header>

<div class="app-shell" id="app-shell">
  <main id="main-content">
    <div class="page-head">
      <h1 class="page-title">Re.juve Indonesia menu and benefits</h1>
      <button type="button" class="btn btn-sm" id="btn-toggle-method" aria-expanded="false" aria-controls="method-panel">
        <span>Methodology</span>
        <svg id="method-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      </button>
    </div>

    <!-- UNBOXED FACTS STRIP -->
    <section class="facts-strip" aria-label="Dataset summary">
      <div class="fact-item">
        <div class="fact-label">Total menus</div>
        <div class="fact-value-row">
          <span class="fact-value" id="fact-total-menus">76</span>
          <span class="status-tag status-active" id="fact-filtered-tag" style="display:none;"></span>
        </div>
        <div class="fact-note" id="fact-availability-note">56 active, 15 seasonal, 5 archive</div>
      </div>
      <div class="fact-item">
        <div class="fact-label">Categories</div>
        <div class="fact-value-row"><span class="fact-value" id="fact-categories">7</span></div>
        <div class="fact-note">Juice, elixirs, shots, smoothies, milk, coffee, snacks</div>
      </div>
      <div class="fact-item">
        <div class="fact-label">Benefit pillars</div>
        <div class="fact-value-row"><span class="fact-value" id="fact-pillars">8</span></div>
        <div class="fact-note">Analytical score 0 to 5</div>
      </div>
      <div class="fact-item">
        <div class="fact-label">Natural ingredients</div>
        <div class="fact-value-row"><span class="fact-value" id="fact-ingredients">48</span></div>
        <div class="fact-note">Organic greens, fruits, Indonesian roots, protein</div>
      </div>
    </section>

    <!-- METHODOLOGY DISCLOSURE -->
    <section class="method-panel" id="method-panel" aria-label="Methodology and information status">
      <div class="method-grid">
        <div class="method-col">
          <h2>Verified Re.juve claims</h2>
          <p>Compiled directly from rejuve.co.id, official delivery partner catalogs, and launch records covering DV percentages, bottle sizes, and official product positioning.</p>
        </div>
        <div class="method-col">
          <h2>Ingredient nutrition notes</h2>
          <p>Contextual nutrition summary of active compounds naturally found in each ingredient, such as vitamin C, soluble pectin, curcumin, beetroot nitrates, and plant or whey protein.</p>
        </div>
        <div class="method-col">
          <h2>Analytical benefit scores (0 to 5)</h2>
          <p>Comparative visual ratings derived from official positioning and ingredient composition. This information is for nutrition reference only and is not medical advice.</p>
        </div>
      </div>
    </section>

    <!-- GLOBAL CROSS-FILTER BAR -->
    <section class="filter-card" aria-label="Filter menus">
      <h2 class="sr-only">Filter menus</h2>
      <div class="filter-row">
        <div class="search-field">
          <svg class="search-field-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input type="search" id="global-search" class="field-input" placeholder="Search menu, ingredient, or nutrient…" autocomplete="off" aria-label="Search menu, ingredient, or nutrient">
          <button type="button" class="field-clear-btn" id="btn-clear-search" aria-label="Clear search">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>

        <div class="segmented" id="status-filter-group" role="group" aria-label="Availability status">
          <button type="button" class="seg-btn active" data-status="ALL">All</button>
          <button type="button" class="seg-btn" data-status="Active">Active</button>
          <button type="button" class="seg-btn" data-status="Seasonal / limited">Seasonal</button>
          <button type="button" class="seg-btn" data-status="Archive / legacy">Archive</button>
        </div>

        <div class="toggle-group" role="group" aria-label="Dietary traits">
          <button type="button" class="toggle-pill" id="chip-plant" aria-pressed="false">Plant-based</button>
          <button type="button" class="toggle-pill" id="chip-spices" aria-pressed="false">Spiced &amp; herbal</button>
          <button type="button" class="toggle-pill" id="chip-protein" aria-pressed="false">High protein</button>
        </div>
      </div>

      <div class="filter-row filter-row-cats">
        <div class="cat-pills" id="category-pills" role="group" aria-label="Product categories"></div>
        <div class="filter-meta">
          <span id="active-ingredient-slot"></span>
          <span id="filter-count-label">Showing <span class="mono-num">76</span> of <span class="mono-num">76</span> menus</span>
          <button type="button" class="btn btn-sm" id="btn-reset-filters" style="display:none;">Reset filters</button>
        </div>
      </div>
    </section>

    <!-- ====================================================================
         TAB 1: OVERVIEW
         ==================================================================== -->
    <section class="tab-panel active" id="tab-overview" role="tabpanel" aria-label="Overview and distributions">
      <div class="overview-grid">
        <div class="panel-card">
          <div class="chart-header">
            <div>
              <h2 class="section-title">Menus by category</h2>
              <div class="chart-readout" id="donut-header-readout">
                <span class="chart-readout-val">76</span>
                <span class="chart-readout-sub">all categories</span>
              </div>
            </div>
          </div>
          <div class="donut-layout" id="overview-donut-wrap"></div>
        </div>

        <div class="panel-card">
          <div class="chart-header">
            <div>
              <h2 class="section-title">Strength across eight benefit pillars</h2>
              <div class="chart-readout" id="bars-header-readout"></div>
            </div>
            <div class="segmented segmented-sm" id="overview-bar-mode" role="group" aria-label="Bar chart metric">
              <button type="button" class="seg-btn active" data-barmode="strong">Scores 4 &amp; 5</button>
              <button type="button" class="seg-btn" data-barmode="avg">Average</button>
            </div>
          </div>
          <div class="bar-inline-key" id="overview-bar-legend">
            <span class="key-item"><span class="swatch-bar" style="background:var(--chart-1)"></span>Primary score (5)</span>
            <span class="key-item"><span class="swatch-bar" style="background:var(--chart-1);opacity:0.32"></span>Strong score (4)</span>
          </div>
          <div id="overview-bars-wrap"></div>
        </div>
      </div>

      <div class="panel-card">
        <div class="chart-header">
          <div>
            <h2 class="section-title">Average benefit score by category</h2>
          </div>
          <div class="legend-scale" aria-label="Score scale from 0 to 5">
            <span style="font-size:var(--text-xs);color:var(--text-muted);margin-right:4px;">Score 0 to 5</span>
            <span class="scale-tile" style="background:var(--heat-0);color:var(--heat-ink-muted)">0</span>
            <span class="scale-tile" style="background:var(--heat-1);color:var(--heat-ink-low)">1</span>
            <span class="scale-tile" style="background:var(--heat-2);color:var(--heat-ink-low)">2</span>
            <span class="scale-tile" style="background:var(--heat-3);color:var(--heat-ink-low)">3</span>
            <span class="scale-tile" style="background:var(--heat-4);color:var(--heat-ink-high)">4</span>
            <span class="scale-tile" style="background:var(--heat-5);color:var(--heat-ink-high)">5</span>
          </div>
        </div>
        <div class="scroll-x" id="overview-heatmap-wrap"></div>
        <div class="heat-readout-strip" id="overview-heat-readout">
          <span>Hover a cell to inspect its top three menus, or click to filter by that category and benefit.</span>
        </div>
      </div>
    </section>

    <!-- ====================================================================
         TAB 2: MENUS (76 CARDS)
         ==================================================================== -->
    <section class="tab-panel" id="tab-cards" role="tabpanel" aria-label="Menu cards">
      <div class="sort-bar">
        <div class="sort-controls">
          <label for="card-sort-field" class="sort-label">Sort by</label>
          <div class="select-wrap">
            <select id="card-sort-field" class="select-input"></select>
            <span class="select-chevron" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>
          </div>
          <button type="button" class="btn btn-sort-dir" id="btn-sort-dir" aria-label="Change sort direction">
            <span id="sort-dir-label">A to Z</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/></svg>
          </button>
        </div>
        <span class="sort-label" id="cards-count-note"></span>
      </div>
      <div id="cards-grid-container"></div>
    </section>

    <!-- ====================================================================
         TAB 3: MATRIX (76 x 8)
         ==================================================================== -->
    <section class="tab-panel" id="tab-matrix" role="tabpanel" aria-label="Menu by benefit matrix">
      <div class="panel-card">
        <div class="chart-header">
          <div>
            <h2 class="section-title">Full menu and benefit matrix</h2>
          </div>
          <div class="legend-scale">
            <span style="font-size:var(--text-xs);color:var(--text-muted);margin-right:4px;">Score scale</span>
            <span class="scale-tile" style="background:var(--heat-0);color:var(--heat-ink-muted)">0</span>
            <span class="scale-tile" style="background:var(--heat-1);color:var(--heat-ink-low)">1</span>
            <span class="scale-tile" style="background:var(--heat-2);color:var(--heat-ink-low)">2</span>
            <span class="scale-tile" style="background:var(--heat-3);color:var(--heat-ink-low)">3</span>
            <span class="scale-tile" style="background:var(--heat-4);color:var(--heat-ink-high)">4</span>
            <span class="scale-tile" style="background:var(--heat-5);color:var(--heat-ink-high)">5</span>
          </div>
        </div>
        <div class="matrix-legend">
          <span>Click any column heading to sort. Click a row to open full details and radar chart.</span>
          <span id="matrix-row-count"></span>
        </div>
        <div class="matrix-frame" id="matrix-table-wrap"></div>
      </div>
    </section>

    <!-- ====================================================================
         TAB 4: INGREDIENTS
         ==================================================================== -->
    <section class="tab-panel" id="tab-ingredients" role="tabpanel" aria-label="Ingredient to benefit map">
      <div class="panel-card sankey-panel">
        <div class="chart-header">
          <div>
            <h2 class="section-title">Ingredient flow to eight benefit pillars</h2>
          </div>
          <div class="segmented segmented-sm" id="sankey-mode-group" role="group" aria-label="Ingredient group">
            <button type="button" class="seg-btn active" data-sankey="top16">Top 16 most used</button>
            <button type="button" class="seg-btn" data-sankey="functional16">16 functional highlights</button>
          </div>
        </div>
        <div class="scroll-x" id="sankey-wrap"></div>
      </div>

      <div class="ing-grid">
        <div class="panel-card">
          <div class="chart-header">
            <h2 class="section-title">48 tracked natural ingredients</h2>
          </div>
          <div class="ing-toolbar">
            <div class="search-field" style="min-width:180px;">
              <svg class="search-field-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input type="search" id="ing-search-input" class="field-input" placeholder="Filter ingredients…" autocomplete="off" aria-label="Filter ingredients">
            </div>
            <div class="segmented" id="ing-sort-group" role="group" aria-label="Ingredient list order">
              <button type="button" class="seg-btn active" data-ingsort="count">Most used</button>
              <button type="button" class="seg-btn" data-ingsort="name">Name</button>
            </div>
          </div>
          <div class="ing-list" id="ing-bars-grid"></div>
        </div>

        <div class="panel-card" id="ing-detail-panel"></div>
      </div>
    </section>

    <!-- ====================================================================
         TAB 5: COMPARE & GOAL FINDER
         ==================================================================== -->
    <section class="tab-panel" id="tab-compare" role="tabpanel" aria-label="Compare menus and goal recommendations">
      <div class="panel-card compare-section">
        <div class="chart-header">
          <h2 class="section-title">Side-by-side comparison and radar</h2>
          <button type="button" class="btn btn-sm" id="btn-reset-compare-default">Reset to 3 defaults</button>
        </div>
        <div class="slots-grid" id="compare-slots-grid"></div>
        <div class="compare-body-grid">
          <div class="radar-wrap">
            <div id="compare-radar-wrap"></div>
            <div class="radar-legend" id="compare-radar-legend"></div>
          </div>
          <div class="scroll-x" id="compare-table-wrap"></div>
        </div>
      </div>

      <div class="panel-card">
        <div class="chart-header">
          <h2 class="section-title">Recommendations by health goal</h2>
          <span class="sort-label" id="goal-match-summary"></span>
        </div>

        <div class="presets-grid" id="goal-presets-grid"></div>

        <div class="goal-filters-block">
          <div>
            <div class="block-heading">Target benefit pillars</div>
            <div class="check-row" id="goal-pillar-checks"></div>
          </div>
          <div>
            <div class="block-heading">Dietary preferences</div>
            <div class="toggle-group" id="goal-diet-filters">
              <button type="button" class="toggle-pill active" data-goaldiet="activeOnly" aria-pressed="true">Active menus only</button>
              <button type="button" class="toggle-pill" data-goaldiet="plantOnly" aria-pressed="false">Plant-based</button>
              <button type="button" class="toggle-pill" data-goaldiet="spicesOnly" aria-pressed="false">Spiced &amp; herbal</button>
              <button type="button" class="toggle-pill" data-goaldiet="proteinOnly" aria-pressed="false">High protein</button>
            </div>
          </div>
        </div>

        <div class="reco-grid" id="goal-reco-grid"></div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <span>Data compiled from rejuve.co.id and verified delivery partner catalogs.</span>
    <span>Nutrition context for educational reference only, not medical advice.</span>
  </footer>
</div>

<!-- FLOATING COMPARISON TRAY -->
<div class="compare-tray" id="compare-tray" role="region" aria-label="Selected menus to compare">
  <div class="tray-chips" id="tray-chips"></div>
  <button type="button" class="btn btn-primary btn-sm" id="btn-go-compare">Compare</button>
  <button type="button" class="btn btn-sm" id="btn-clear-compare">Clear</button>
</div>

<!-- OPAQUE DETAIL MODAL -->
<div class="modal-backdrop" id="menu-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title-text">
  <div class="modal-dialog" id="modal-dialog-inner"></div>
</div>

<!-- FLOATING TOOLTIP -->
<div class="viz-tooltip" id="viz-tooltip" role="tooltip" aria-hidden="true"></div>

<!-- QUIET TOAST (OFF-SCREEN OR CONSTRAINT EVENTS ONLY) -->
<div class="toast" id="toast-msg" role="status" aria-live="polite"></div>

<!-- EMBEDDED VERIFIED ENGLISH DATASET -->
<script>
window.REJUVE_DATA = %%REJUVE_DATA_JSON%%;
</script>

<!-- DASHBOARD RUNTIME (VANILLA JS + SVG) -->
<script>
(function () {
  'use strict';

  const DATA = window.REJUVE_DATA;
  const MENUS = DATA.menus;
  const MENU_BY_ID = Object.create(null);
  MENUS.forEach(m => { MENU_BY_ID[m.id] = m; });

  const PILLARS = DATA.benefit_pillars;
  const PILLAR_BY_KEY = Object.create(null);
  const PILLAR_TOKEN = Object.create(null);
  PILLARS.forEach((p, idx) => {
    PILLAR_BY_KEY[p.key] = p;
    PILLAR_TOKEN[p.key] = 'var(--chart-' + (idx + 1) + ')';
  });

  const MATRIX_SHORT = {
    'Immunity & antioxidants': 'Immunity',
    'Digestion & detox': 'Digestion',
    'Skin & eye health': 'Skin & eyes',
    'Energy & muscle recovery': 'Energy',
    'Heart & blood circulation': 'Heart',
    'Hydration & electrolytes': 'Hydration',
    'Anti-inflammatory & respiratory': 'Anti-infl.',
    'Metabolism & weight balance': 'Metabolism'
  };

  const CATEGORIES = DATA.categories;
  const CATEGORY_TOKEN = Object.create(null);
  CATEGORIES.forEach((c, idx) => {
    CATEGORY_TOKEN[c] = 'var(--chart-' + (idx + 1) + ')';
  });

  const COMPARE_TOKENS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)'];
  const DEFAULT_COMPARE_IDS = ['asian-green', 'u-glw', 'chocolate-high-almond'];

  const FUNCTIONAL_16_INGREDIENTS = [
    'Pineapple', 'Fresh ginger', 'Fresh turmeric',
    'Fresh temulawak (Javanese turmeric)', 'Fresh kencur (aromatic ginger)',
    'Organic beetroot', 'Organic carrot', 'Organic spinach', 'Organic kale',
    'Organic celery stalk', 'Coconut water', 'Chia seeds',
    'Almonds', 'Whole oats', 'Whey protein', 'Cold-pressed Sumatra coffee'
  ];

  const GOAL_PRESETS = [
    {
      id: 'immunity',
      title: 'Daily immunity & recovery',
      desc: 'High vitamin C, antioxidants, and warming Indonesian roots.',
      pillars: ['Immunity & antioxidants', 'Anti-inflammatory & respiratory'],
      weights: { 'Immunity & antioxidants': 5, 'Anti-inflammatory & respiratory': 4 },
      diet: { activeOnly: true, plantOnly: false, spicesOnly: false, proteinOnly: false }
    },
    {
      id: 'skin',
      title: 'Skin glow from within',
      desc: 'Beta-carotene, vitamin C, vitamin E, and natural hydration.',
      pillars: ['Skin & eye health', 'Immunity & antioxidants', 'Hydration & electrolytes'],
      weights: { 'Skin & eye health': 5, 'Immunity & antioxidants': 3, 'Hydration & electrolytes': 2 },
      diet: { activeOnly: true, plantOnly: false, spicesOnly: false, proteinOnly: false }
    },
    {
      id: 'protein',
      title: 'Post-workout protein',
      desc: 'Whey or plant protein paired with complex carbohydrates.',
      pillars: ['Energy & muscle recovery', 'Heart & blood circulation'],
      weights: { 'Energy & muscle recovery': 5, 'Heart & blood circulation': 2 },
      diet: { activeOnly: true, plantOnly: false, spicesOnly: false, proteinOnly: true }
    },
    {
      id: 'digestion',
      title: 'Morning digestion & detox',
      desc: 'Dietary fiber, chlorophyll, and natural digestive enzymes.',
      pillars: ['Digestion & detox', 'Metabolism & weight balance'],
      weights: { 'Digestion & detox': 5, 'Metabolism & weight balance': 3 },
      diet: { activeOnly: true, plantOnly: false, spicesOnly: false, proteinOnly: false }
    },
    {
      id: 'hydration',
      title: 'Hot-weather hydration',
      desc: 'High water content and natural electrolytes from coconut water or melon.',
      pillars: ['Hydration & electrolytes', 'Immunity & antioxidants'],
      weights: { 'Hydration & electrolytes': 5, 'Immunity & antioxidants': 2 },
      diet: { activeOnly: true, plantOnly: true, spicesOnly: false, proteinOnly: false }
    },
    {
      id: 'heart',
      title: 'Plant-based heart health',
      desc: '100% plant-based nitrates from beetroot, oat beta-glucan, and almonds.',
      pillars: ['Heart & blood circulation', 'Digestion & detox'],
      weights: { 'Heart & blood circulation': 5, 'Digestion & detox': 3 },
      diet: { activeOnly: true, plantOnly: true, spicesOnly: false, proteinOnly: false }
    }
  ];

  // Crisp Lucide line icons (bookmark filled for active MarkToggle state)
  const ICON = {
    sun: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
    moon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    checkSm: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    bookmark: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>',
    bookmarkFilled: '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    closeSm: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    arrowUp: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>',
    arrowDown: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>',
    chevronDown: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
  };

  const state = {
    activeTab: 'overview',
    search: '',
    category: 'ALL',
    status: 'ALL',
    plantBased: false,
    hasSpices: false,
    highProtein: false,
    ingredientFilter: null,
    cardSortField: 'name',
    cardSortDir: 'asc',
    overviewBarMode: 'strong',
    matrixSortKey: 'total',
    matrixSortDir: 'desc',
    sankeyMode: 'top16',
    selectedIngredient: DATA.top_ingredients[0] ? DATA.top_ingredients[0].name : 'Pineapple',
    ingSearch: '',
    ingSort: 'count',
    compareIds: DEFAULT_COMPARE_IDS.filter(id => MENU_BY_ID[id]),
    goalPreset: 'immunity',
    goalPillars: ['Immunity & antioxidants', 'Anti-inflammatory & respiratory'],
    goalWeights: { 'Immunity & antioxidants': 5, 'Anti-inflammatory & respiratory': 4 },
    goalDiet: { activeOnly: true, plantOnly: false, spicesOnly: false, proteinOnly: false },
    modalMenuId: null,
    themeChoice: 'system'
  };

  let lastFocusedBeforeModal = null;

  // ==========================================================================
  // HELPERS
  // ==========================================================================
  function esc(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtInt(n) {
    return Number(n).toLocaleString('en-US');
  }

  function fmtDec(n, digits) {
    const d = digits === undefined ? 2 : digits;
    return Number(n).toLocaleString('en-US', {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    });
  }

  function formatSizes(sizes) {
    if (!Array.isArray(sizes) || sizes.length === 0) return null;
    return sizes.map(s => fmtInt(s) + ' ml').join(', ');
  }

  function truncate(str, max) {
    if (!str) return '';
    return str.length > max ? str.slice(0, max - 1).trim() + '\u2026' : str;
  }

  function getResolvedTheme() {
    if (state.themeChoice === 'light' || state.themeChoice === 'dark') return state.themeChoice;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function heatTokensForScore(val) {
    if (val === null || val === undefined) {
      return { bg: 'var(--heat-0)', fg: 'var(--heat-ink-muted)' };
    }
    const step = Math.max(0, Math.min(5, Math.round(val)));
    return {
      bg: 'var(--heat-' + step + ')',
      fg: step >= 4 ? 'var(--heat-ink-high)' : (step === 0 ? 'var(--heat-ink-muted)' : 'var(--heat-ink-low)')
    };
  }

  // ==========================================================================
  // THEME SWITCHER (satung-theme: light | dark | system)
  // ==========================================================================
  function applyThemeChoice(choice, rerender) {
    state.themeChoice = choice;
    try {
      if (choice === 'system') localStorage.removeItem('satung-theme');
      else localStorage.setItem('satung-theme', choice);
    } catch (e) {}

    if (choice === 'light' || choice === 'dark') {
      document.documentElement.dataset.theme = choice;
    } else {
      delete document.documentElement.dataset.theme;
    }

    const resolved = getResolvedTheme();
    document.getElementById('theme-trigger-icon').innerHTML = resolved === 'dark' ? ICON.moon : ICON.sun;

    document.querySelectorAll('#theme-popover [data-theme-choice]').forEach(btn => {
      const c = btn.getAttribute('data-theme-choice');
      const active = c === choice;
      btn.classList.toggle('selected', active);
      btn.setAttribute('aria-checked', String(active));
      btn.querySelector('.theme-check').innerHTML = active ? ICON.check : '';
    });

    if (rerender) {
      renderActiveTab();
      if (state.modalMenuId) renderDetailModal(state.modalMenuId);
    }
  }

  // ==========================================================================
  // FILTERING ENGINE
  // ==========================================================================
  function matchesFilters(menu, overrides) {
    const ov = overrides || {};
    const cat = ov.category !== undefined ? ov.category : state.category;
    const status = ov.status !== undefined ? ov.status : state.status;
    const plant = ov.plantBased !== undefined ? ov.plantBased : state.plantBased;
    const spices = ov.hasSpices !== undefined ? ov.hasSpices : state.hasSpices;
    const protein = ov.highProtein !== undefined ? ov.highProtein : state.highProtein;
    const ing = ov.ingredientFilter !== undefined ? ov.ingredientFilter : state.ingredientFilter;
    const search = ov.search !== undefined ? ov.search : state.search;

    if (cat !== 'ALL' && menu.category !== cat) return false;
    if (status !== 'ALL' && menu.availability_status !== status) return false;
    if (plant && !menu.is_plant_based) return false;
    if (spices && !menu.has_spices) return false;
    if (protein && !menu.is_high_protein) return false;
    if (ing && !menu.canonical_ingredients.includes(ing)) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = [
        menu.name, menu.subline, menu.category,
        menu.benefit_summary || '', menu.official_claim || '', menu.ingredient_notes || '',
        menu.taste_profile || '', menu.ingredients.join(' '),
        menu.canonical_ingredients.join(' '), menu.key_nutrients.join(' ')
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function getFilteredMenus() {
    return MENUS.filter(m => matchesFilters(m));
  }

  function hasAnyActiveFilter() {
    return Boolean(
      state.search.trim() || state.category !== 'ALL' || state.status !== 'ALL' ||
      state.plantBased || state.hasSpices || state.highProtein || state.ingredientFilter
    );
  }

  // ==========================================================================
  // TOOLTIP & QUIET TOAST
  // ==========================================================================
  const tooltipEl = document.getElementById('viz-tooltip');
  let toastTimer = null;

  function showTooltip(html, evt) {
    tooltipEl.innerHTML = html;
    tooltipEl.classList.add('visible');
    tooltipEl.setAttribute('aria-hidden', 'false');
    positionTooltip(evt);
  }

  function positionTooltip(evt) {
    if (!evt) return;
    const pad = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = tooltipEl.getBoundingClientRect();
    let x = evt.clientX + 16;
    let y = evt.clientY + 14;
    if (x + rect.width + pad > vw) x = Math.max(pad, evt.clientX - rect.width - 16);
    if (y + rect.height + pad > vh) y = Math.max(pad, evt.clientY - rect.height - 14);
    tooltipEl.style.left = x + 'px';
    tooltipEl.style.top = y + 'px';
  }

  function hideTooltip() {
    tooltipEl.classList.remove('visible');
    tooltipEl.setAttribute('aria-hidden', 'true');
  }

  function showToast(text) {
    const el = document.getElementById('toast-msg');
    el.textContent = text;
    el.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('visible'), 2600);
  }

  // ==========================================================================
  // REUSABLE 8-AXIS SVG RADAR CHART (SOLID HAIRLINE WEB, ZERO DOTS)
  // ==========================================================================
  function renderRadarSVG(seriesList, opts) {
    const o = opts || {};
    const width = o.width || 520;
    const height = o.height || 380;
    const cx = width / 2;
    const cy = height / 2 + 2;
    const radius = o.radius || 110;
    const levels = 5;
    const n = PILLARS.length;

    function pt(index, value) {
      const angle = -Math.PI / 2 + (index * 2 * Math.PI) / n;
      const r = (value / levels) * radius;
      return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle), angle };
    }

    let svg = `<svg class="svg-fluid" viewBox="0 0 ${width} ${height}" role="img" aria-label="Eight-axis radar chart of benefit pillars">`;

    // Solid hairline octagonal web (zero dotted lines)
    for (let lv = 1; lv <= levels; lv++) {
      const pts = [];
      for (let i = 0; i < n; i++) {
        const p = pt(i, lv);
        pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      }
      svg += `<polygon points="${pts.join(' ')}" fill="none" stroke="${lv === levels ? 'var(--chart-axis)' : 'var(--chart-grid)'}" stroke-width="${lv === levels ? 1.2 : 1}" />`;
      if (lv === 1 || lv === 3 || lv === 5) {
        const sp = pt(0, lv);
        svg += `<text x="${(sp.x + 6).toFixed(1)}" y="${(sp.y + 4).toFixed(1)}" font-size="12" font-family="var(--font-mono)" fill="var(--text-muted)">${lv}</text>`;
      }
    }

    // Solid spokes & 12px Allo axis labels with flat bar swatches (zero dots)
    for (let i = 0; i < n; i++) {
      const outer = pt(i, levels);
      const pill = PILLARS[i];
      svg += `<line x1="${cx}" y1="${cy}" x2="${outer.x.toFixed(1)}" y2="${outer.y.toFixed(1)}" stroke="var(--chart-grid)" stroke-width="1" />`;

      const lblDist = radius + 22;
      const lx = cx + lblDist * Math.cos(outer.angle);
      const ly = cy + lblDist * Math.sin(outer.angle);
      const cosA = Math.cos(outer.angle);
      let anchor = 'middle';
      if (cosA > 0.25) anchor = 'start';
      else if (cosA < -0.25) anchor = 'end';
      const dyAdj = Math.sin(outer.angle) > 0.7 ? 12 : (Math.sin(outer.angle) < -0.7 ? -6 : 4);

      const barX = anchor === 'start' ? lx : (anchor === 'end' ? lx - 10 : lx - 5);
      const barY = ly + dyAdj + 5;
      svg += `<text x="${lx.toFixed(1)}" y="${(ly + dyAdj).toFixed(1)}" text-anchor="${anchor}" font-size="12" font-weight="600" fill="var(--text)">${esc(pill.short)}</text>`;
      svg += `<rect x="${barX.toFixed(1)}" y="${barY.toFixed(1)}" width="10" height="2.5" rx="1.25" fill="${PILLAR_TOKEN[pill.key]}" />`;
    }

    // Series polygons + invisible square hover hit zones (zero visible vertex dots)
    seriesList.forEach((s, sIdx) => {
      const pts = PILLARS.map((p, i) => {
        const sc = s.menu.benefit_scores[p.key] || 0;
        const c = pt(i, sc);
        return `${c.x.toFixed(1)},${c.y.toFixed(1)}`;
      }).join(' ');
      const fillOp = seriesList.length === 1 ? 0.2 : 0.14;
      svg += `<polygon points="${pts}" fill="${s.color}" fill-opacity="${fillOp}" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" />`;

      PILLARS.forEach((p, i) => {
        const sc = s.menu.benefit_scores[p.key] || 0;
        const c = pt(i, sc);
        svg += `<rect class="radar-hit" x="${(c.x - 8).toFixed(1)}" y="${(c.y - 8).toFixed(1)}" width="16" height="16" fill="transparent" data-pillar="${esc(p.key)}" data-sidx="${sIdx}" style="cursor:pointer;" />`;
      });
    });

    svg += '</svg>';
    return svg;
  }

  function bindRadarTooltips(container, seriesList) {
    container.querySelectorAll('.radar-hit').forEach(hit => {
      hit.addEventListener('mouseenter', evt => {
        const pKey = hit.getAttribute('data-pillar');
        const pillar = PILLAR_BY_KEY[pKey];
        const rows = seriesList.map(s => {
          const sc = s.menu.benefit_scores[pKey] || 0;
          return `<div class="tt-row"><span style="display:inline-flex;align-items:center;gap:6px;"><span class="swatch-bar" style="background:${s.color}"></span>${esc(s.menu.name)}</span><strong class="mono-num">${sc}/5</strong></div>`;
        }).join('');
        showTooltip(`<div class="tt-head">${esc(pillar.key)}</div><div class="tt-sub">${esc(pillar.description)}</div>${rows}`, evt);
      });
      hit.addEventListener('mousemove', positionTooltip);
      hit.addEventListener('mouseleave', hideTooltip);
    });
  }

  // ==========================================================================
  // RENDER FILTER CONTROLS & FACTS STRIP
  // ==========================================================================
  function renderFilterControls() {
    const filtered = getFilteredMenus();
    const baseWithoutCat = MENUS.filter(m => matchesFilters(m, { category: 'ALL' }));

    const tagEl = document.getElementById('fact-filtered-tag');
    if (hasAnyActiveFilter()) {
      tagEl.style.display = 'inline-flex';
      tagEl.textContent = `${filtered.length} matching`;
    } else {
      tagEl.style.display = 'none';
    }

    const catCounts = Object.create(null);
    CATEGORIES.forEach(c => { catCounts[c] = 0; });
    baseWithoutCat.forEach(m => { catCounts[m.category] = (catCounts[m.category] || 0) + 1; });

    const pillsWrap = document.getElementById('category-pills');
    let html = `<button type="button" class="cat-pill ${state.category === 'ALL' ? 'active' : ''}" data-cat="ALL">
      <span>All</span><span class="cat-count">${baseWithoutCat.length}</span>
    </button>`;

    CATEGORIES.forEach(cat => {
      const cnt = catCounts[cat] || 0;
      const active = state.category === cat ? 'active' : '';
      const disabled = cnt === 0 && state.category !== cat ? 'disabled' : '';
      html += `<button type="button" class="cat-pill ${active}" data-cat="${esc(cat)}" ${disabled}>
        <span class="swatch-bar" style="background:${CATEGORY_TOKEN[cat]}"></span>
        <span>${esc(cat)}</span>
        <span class="cat-count">${cnt}</span>
      </button>`;
    });
    pillsWrap.innerHTML = html;

    document.querySelectorAll('#status-filter-group .seg-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-status') === state.status);
    });

    const syncToggle = (id, on) => {
      const el = document.getElementById(id);
      el.classList.toggle('active', on);
      el.setAttribute('aria-pressed', String(on));
    };
    syncToggle('chip-plant', state.plantBased);
    syncToggle('chip-spices', state.hasSpices);
    syncToggle('chip-protein', state.highProtein);

    document.getElementById('btn-clear-search').classList.toggle('visible', state.search.length > 0);

    const ingSlot = document.getElementById('active-ingredient-slot');
    if (state.ingredientFilter) {
      ingSlot.innerHTML = `<span class="active-filter-chip" title="${esc(state.ingredientFilter)}">
        <span>Ingredient: ${esc(state.ingredientFilter)}</span>
        <button type="button" id="btn-clear-ing" aria-label="Remove ingredient filter">${ICON.closeSm}</button>
      </span>`;
      document.getElementById('btn-clear-ing').addEventListener('click', () => {
        state.ingredientFilter = null;
        renderAll();
      });
    } else {
      ingSlot.innerHTML = '';
    }

    document.getElementById('filter-count-label').innerHTML =
      `Showing <span class="mono-num">${filtered.length}</span> of <span class="mono-num">${MENUS.length}</span> menus`;
    document.getElementById('btn-reset-filters').style.display = hasAnyActiveFilter() ? 'inline-flex' : 'none';
  }

  // ==========================================================================
  // TAB 1: PLAIN DONUT + --chart-1 CAPSULE BARS + BLUE MONOCHROME HEATMAP
  // ==========================================================================
  function renderOverviewTab(filtered) {
    const baseWithoutCat = MENUS.filter(m => matchesFilters(m, { category: 'ALL' }));
    renderPlainDonut(baseWithoutCat);
    renderOverviewBars(filtered);
    renderOverviewHeatmap(baseWithoutCat);
  }

  function renderPlainDonut(baseMenus) {
    const wrap = document.getElementById('overview-donut-wrap');
    const readout = document.getElementById('donut-header-readout');
    const counts = Object.create(null);
    CATEGORIES.forEach(c => { counts[c] = 0; });
    baseMenus.forEach(m => { counts[m.category] = (counts[m.category] || 0) + 1; });

    const total = baseMenus.length;
    const slices = CATEGORIES
      .map(cat => ({ cat, count: counts[cat], token: CATEGORY_TOKEN[cat] }))
      .filter(s => s.count > 0);

    const cx = 110, cy = 110, rArc = 82;

    function polar(r, deg) {
      const rad = (deg - 90) * Math.PI / 180;
      return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
    }

    function arcPathD(r, startDeg, endDeg) {
      const p1 = polar(r, startDeg);
      const p2 = polar(r, endDeg);
      const large = (endDeg - startDeg) > 180 ? 1 : 0;
      return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    }

    let arcsSvg = '';
    if (total === 0) {
      arcsSvg = `<circle cx="${cx}" cy="${cy}" r="${rArc}" fill="none" stroke="var(--chart-grid)" stroke-width="14" />`;
    } else if (slices.length === 1) {
      const s = slices[0];
      arcsSvg = `<circle class="donut-arc" data-cat="${esc(s.cat)}" cx="${cx}" cy="${cy}" r="${rArc}" fill="none" stroke="${s.token}" stroke-width="14" />`;
    } else {
      let cur = 0;
      const gapDeg = 12;
      slices.forEach(s => {
        const sweep = (s.count / total) * 360;
        const inset = Math.min(gapDeg / 2, sweep * 0.36);
        const a0 = cur + inset;
        const a1 = cur + sweep - inset;
        const d = arcPathD(rArc, a0, Math.max(a0 + 0.5, a1));
        const dimmed = state.category !== 'ALL' && state.category !== s.cat;
        const sw = state.category === s.cat ? 16 : 14;
        arcsSvg += `<path class="donut-arc" data-cat="${esc(s.cat)}" d="${d}" fill="none" stroke="${s.token}" stroke-width="${sw}" stroke-linecap="round" opacity="${dimmed ? 0.35 : 1}" />`;
        cur += sweep;
      });
    }

    const defCount = state.category !== 'ALL' ? (counts[state.category] || 0) : total;
    const defLabel = state.category !== 'ALL' ? state.category : 'All categories';
    const defPct = total > 0 ? fmtDec((defCount / total) * 100, 1) + '%' : '0%';

    readout.innerHTML = `<span class="chart-readout-val">${defCount}</span><span class="chart-readout-sub">${esc(defLabel)} (<span class="mono-num">${defPct}</span>)</span>`;

    const legendHtml = CATEGORIES.map(cat => {
      const cnt = counts[cat];
      const pct = total > 0 ? fmtDec((cnt / total) * 100, 1) + '%' : '0%';
      const sel = state.category === cat ? 'selected' : '';
      const dim = (state.category !== 'ALL' && state.category !== cat) || cnt === 0 ? 'dimmed' : '';
      return `<button type="button" class="legend-row ${sel} ${dim}" data-cat="${esc(cat)}">
        <span class="legend-left">
          <span class="swatch-bar" style="background:${CATEGORY_TOKEN[cat]}"></span>
          <span>${esc(cat)}</span>
        </span>
        <span class="legend-vals">
          <strong class="mono-num" style="color:var(--text)">${cnt}</strong>
          <span class="mono-num" style="color:var(--text-muted)">${pct}</span>
        </span>
      </button>`;
    }).join('');

    wrap.innerHTML = `
      <svg style="width:200px;height:200px;display:block;" viewBox="0 0 220 220" role="img" aria-label="Donut chart of menus by category">
        ${arcsSvg}
        <text id="donut-c-val" x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="22" font-weight="800" font-family="var(--font-mono)" fill="var(--text)">${defCount}</text>
        <text id="donut-c-lbl" x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text-muted)">${esc(truncate(defLabel, 18))}</text>
        <text id="donut-c-pct" x="${cx}" y="${cy + 32}" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-muted)">${defPct}</text>
      </svg>
      <div class="legend-list">${legendHtml}</div>
    `;

    const cVal = wrap.querySelector('#donut-c-val');
    const cLbl = wrap.querySelector('#donut-c-lbl');
    const cPct = wrap.querySelector('#donut-c-pct');
    const arcEls = wrap.querySelectorAll('.donut-arc');

    function focusSlice(cat) {
      if (!cat) {
        cVal.textContent = defCount;
        cLbl.textContent = truncate(defLabel, 18);
        cPct.textContent = defPct;
        readout.innerHTML = `<span class="chart-readout-val">${defCount}</span><span class="chart-readout-sub">${esc(defLabel)} (<span class="mono-num">${defPct}</span>)</span>`;
        arcEls.forEach(a => {
          const ac = a.getAttribute('data-cat');
          const dimmed = state.category !== 'ALL' && state.category !== ac;
          a.setAttribute('opacity', dimmed ? '0.35' : '1');
          a.setAttribute('stroke-width', state.category === ac ? '16' : '14');
        });
        return;
      }

      const cnt = counts[cat] || 0;
      const pct = total > 0 ? fmtDec((cnt / total) * 100, 1) + '%' : '0%';
      cVal.textContent = cnt;
      cLbl.textContent = truncate(cat, 18);
      cPct.textContent = pct;
      readout.innerHTML = `<span class="chart-readout-val">${cnt}</span><span class="chart-readout-sub">${esc(cat)} (<span class="mono-num">${pct}</span>)</span>`;
      arcEls.forEach(a => {
        const match = a.getAttribute('data-cat') === cat;
        a.setAttribute('opacity', match ? '1' : '0.35');
        a.setAttribute('stroke-width', match ? '16' : '14');
      });
    }

    wrap.querySelectorAll('.donut-arc, .legend-row').forEach(el => {
      const cat = el.getAttribute('data-cat');
      el.addEventListener('mouseenter', () => focusSlice(cat));
      el.addEventListener('mouseleave', () => focusSlice(null));
      el.addEventListener('click', () => {
        if ((counts[cat] || 0) === 0 && state.category !== cat) return;
        state.category = (state.category === cat) ? 'ALL' : cat;
        renderAll();
      });
    });
  }

  function renderOverviewBars(filtered) {
    const wrap = document.getElementById('overview-bars-wrap');
    const readout = document.getElementById('bars-header-readout');
    const legendEl = document.getElementById('overview-bar-legend');
    const total = filtered.length;
    const mode = state.overviewBarMode;

    legendEl.style.display = mode === 'strong' ? 'flex' : 'none';

    const stats = PILLARS.map(p => {
      let primary = 0, strongOnly = 0, sum = 0;
      const topList = [];
      filtered.forEach(m => {
        const sc = m.benefit_scores[p.key] || 0;
        sum += sc;
        if (sc === 5) primary++;
        else if (sc === 4) strongOnly++;
        topList.push({ name: m.name, score: sc });
      });
      topList.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'en'));
      return {
        pillar: p,
        primary,
        strongOnly,
        strongTotal: primary + strongOnly,
        avg: total > 0 ? sum / total : 0,
        top3: topList.slice(0, 3)
      };
    });

    if (mode === 'strong') {
      stats.sort((a, b) => b.strongTotal - a.strongTotal || b.primary - a.primary || b.avg - a.avg);
    } else {
      stats.sort((a, b) => b.avg - a.avg || b.primary - a.primary);
    }

    const lead = stats[0];
    if (lead && total > 0) {
      readout.innerHTML = mode === 'strong'
        ? `<span class="chart-readout-val">${lead.strongTotal}</span><span class="chart-readout-sub">menus lead in ${esc(lead.pillar.short)}</span>`
        : `<span class="chart-readout-val">${fmtDec(lead.avg, 2)}</span><span class="chart-readout-sub">highest average (${esc(lead.pillar.short)})</span>`;
    } else {
      readout.innerHTML = `<span class="chart-readout-val">0</span><span class="chart-readout-sub">no matching menus</span>`;
    }

    const maxVal = mode === 'strong' ? Math.max(1, ...stats.map(s => s.strongTotal)) : 5;

    // Horizontal capsule bars in --chart-1 (per Chart.tsx line 335)
    wrap.innerHTML = `<div class="bars-list">${stats.map((s, idx) => {
      const pctSolid = mode === 'strong' ? (s.primary / maxVal) * 100 : (s.avg / 5) * 100;
      const pctSoft = mode === 'strong' ? (s.strongTotal / maxVal) * 100 : 0;
      const rightFig = mode === 'strong'
        ? `<strong class="mono-num" style="color:var(--text)">${s.strongTotal}</strong><span class="mono-num" style="color:var(--text-muted)">(${s.primary} top)</span>`
        : `<strong class="mono-num" style="color:var(--text)">${fmtDec(s.avg, 2)}</strong><span class="mono-num" style="color:var(--text-muted)">/ 5.00</span>`;
      return `<button type="button" class="bar-row-btn" data-bidx="${idx}">
        <span class="bar-row-label">
          <span class="swatch-bar" style="background:${PILLAR_TOKEN[s.pillar.key]}"></span>
          <span>${esc(s.pillar.short)}</span>
        </span>
        <span class="capsule-track">
          ${pctSoft > 0 ? `<span class="capsule-fill-soft" style="width:${pctSoft.toFixed(1)}%;background:var(--chart-1);"></span>` : ''}
          ${pctSolid > 0 ? `<span class="capsule-fill-solid" style="width:${pctSolid.toFixed(1)}%;background:var(--chart-1);"></span>` : ''}
        </span>
        <span class="bar-row-figures">${rightFig}</span>
      </button>`;
    }).join('')}</div>`;

    wrap.querySelectorAll('.bar-row-btn').forEach(btn => {
      const s = stats[Number(btn.getAttribute('data-bidx'))];
      btn.addEventListener('mouseenter', evt => {
        const tops = s.top3.map(t => `<div class="tt-row"><span>${esc(t.name)}</span><strong class="mono-num">${t.score}/5</strong></div>`).join('');
        showTooltip(`<div class="tt-head">${esc(s.pillar.key)}</div>
          <div class="tt-sub">${esc(s.pillar.description)}</div>
          <div class="tt-row"><span>Primary score (5)</span><strong class="mono-num">${s.primary} menus</strong></div>
          <div class="tt-row"><span>Strong score (4)</span><strong class="mono-num">${s.strongOnly} menus</strong></div>
          <div class="tt-row"><span>Average</span><strong class="mono-num">${fmtDec(s.avg, 2)} / 5.00</strong></div>
          ${tops ? `<div class="tt-rule"></div>${tops}` : ''}`, evt);
      });
      btn.addEventListener('mousemove', positionTooltip);
      btn.addEventListener('mouseleave', hideTooltip);
      btn.addEventListener('click', () => {
        hideTooltip();
        state.cardSortField = 'pillar:' + s.pillar.key;
        state.cardSortDir = 'desc';
        switchTab('cards');
      });
    });
  }

  function renderOverviewHeatmap(baseMenus) {
    const wrap = document.getElementById('overview-heatmap-wrap');
    const readout = document.getElementById('overview-heat-readout');
    const byCat = Object.create(null);
    CATEGORIES.forEach(c => { byCat[c] = []; });
    baseMenus.forEach(m => { if (byCat[m.category]) byCat[m.category].push(m); });

    const leftW = 206;
    const cellW = 114;
    const cellH = 40;
    const gap = 3;
    const headH = 38;
    const svgW = leftW + PILLARS.length * (cellW + gap) + 8;
    const svgH = headH + CATEGORIES.length * (cellH + gap) + 6;

    let svg = `<svg style="min-width:920px;width:100%;height:auto;display:block;" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="Average benefit score heatmap by category">`;

    // Column headers with flat bar swatches (zero dots)
    PILLARS.forEach((p, ci) => {
      const x = leftW + ci * (cellW + gap);
      const shortLbl = MATRIX_SHORT[p.key] || p.short;
      svg += `<rect x="${x + 6}" y="16" width="10" height="3" rx="1.5" fill="${PILLAR_TOKEN[p.key]}" />`;
      svg += `<text x="${x + 21}" y="22" font-size="12" font-weight="600" fill="var(--text)">${esc(shortLbl)}</text>`;
    });

    const cellData = [];
    CATEGORIES.forEach((cat, ri) => {
      const y = headH + ri * (cellH + gap);
      const list = byCat[cat];
      const rowDim = (state.category !== 'ALL' && state.category !== cat) ? 0.42 : 1;
      svg += `<g opacity="${rowDim}">`;
      svg += `<rect x="4" y="${y + cellH / 2 - 1.5}" width="10" height="3" rx="1.5" fill="${CATEGORY_TOKEN[cat]}" />`;
      svg += `<text x="20" y="${y + cellH / 2 + 4}" font-size="12" font-weight="600" fill="var(--text)">${esc(cat)}</text>`;
      svg += `<text x="${leftW - 10}" y="${y + cellH / 2 + 4}" text-anchor="end" font-size="12" font-family="var(--font-mono)" fill="var(--text-muted)">${list.length}</text>`;

      PILLARS.forEach((p, ci) => {
        const x = leftW + ci * (cellW + gap);
        const avg = list.length > 0 ? list.reduce((a, m) => a + (m.benefit_scores[p.key] || 0), 0) / list.length : null;
        const tok = heatTokensForScore(avg);
        const top3 = [...list]
          .sort((a, b) => (b.benefit_scores[p.key] || 0) - (a.benefit_scores[p.key] || 0) || b.total_benefit_score - a.total_benefit_score)
          .slice(0, 3);
        const idx = cellData.length;
        cellData.push({ cat, pillar: p, avg, count: list.length, top3 });

        svg += `<g class="heat-tile" data-hidx="${idx}" tabindex="${list.length ? 0 : -1}">
          <rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" rx="3" fill="${tok.bg}" />
          <text x="${x + cellW / 2}" y="${y + cellH / 2 + 4}" text-anchor="middle" font-size="12" font-weight="700" font-family="var(--font-mono)" fill="${tok.fg}" style="pointer-events:none;">${avg !== null ? fmtDec(avg, 2) : '-'}</text>
        </g>`;
      });
      svg += '</g>';
    });
    svg += '</svg>';
    wrap.innerHTML = svg;

    const defaultHint = '<span>Hover a cell to inspect its top three menus, or click to filter by that category and benefit.</span>';
    readout.innerHTML = defaultHint;

    wrap.querySelectorAll('.heat-tile').forEach(g => {
      const d = cellData[Number(g.getAttribute('data-hidx'))];
      const showInfo = evt => {
        if (d.count === 0) return;
        const inlineTops = d.top3.map(t => `${esc(t.name)} (<span class="mono-num">${t.benefit_scores[d.pillar.key]}/5</span>)`).join(', ');
        readout.innerHTML = `<span><strong style="color:var(--text)">${esc(d.cat)}</strong> in ${esc(d.pillar.short)}: average <strong class="mono-num" style="color:var(--text)">${fmtDec(d.avg, 2)}</strong></span><span>Top menus: ${inlineTops}</span>`;
        if (evt && evt.clientX) {
          const rows = d.top3.map(t => `<div class="tt-row"><span>${esc(t.name)}</span><strong class="mono-num">${t.benefit_scores[d.pillar.key]}/5</strong></div>`).join('');
          showTooltip(`<div class="tt-head">${esc(d.cat)}</div><div class="tt-sub">${esc(d.pillar.key)} (<span class="mono-num">${fmtDec(d.avg, 2)}/5</span>)</div>${rows}`, evt);
        }
      };
      g.addEventListener('mouseenter', showInfo);
      g.addEventListener('focus', () => showInfo(null));
      g.addEventListener('mousemove', positionTooltip);
      g.addEventListener('mouseleave', () => { hideTooltip(); readout.innerHTML = defaultHint; });
      g.addEventListener('click', () => {
        if (d.count === 0) return;
        hideTooltip();
        state.category = d.cat;
        state.cardSortField = 'pillar:' + d.pillar.key;
        state.cardSortDir = 'desc';
        switchTab('cards');
      });
    });
  }

  // ==========================================================================
  // TAB 2: MENU CARDS (TWO-CONTROL SORT + VERTICAL DRINK BAR + 4 METERS)
  // ==========================================================================
  function populateSortFields() {
    const sel = document.getElementById('card-sort-field');
    let html = `
      <option value="name">Menu name</option>
      <option value="total">Total benefit score</option>
      <option value="calories">Verified calories</option>
      <optgroup label="Benefit pillar">
    `;
    PILLARS.forEach(p => {
      html += `<option value="pillar:${esc(p.key)}">${esc(p.key)}</option>`;
    });
    html += '</optgroup>';
    sel.innerHTML = html;
    sel.value = state.cardSortField;
  }

  function updateSortDirButton() {
    const lbl = document.getElementById('sort-dir-label');
    if (state.cardSortField === 'name') {
      lbl.textContent = state.cardSortDir === 'asc' ? 'A to Z' : 'Z to A';
    } else {
      lbl.textContent = state.cardSortDir === 'desc' ? 'High to low' : 'Low to high';
    }
  }

  function sortCards(list) {
    const arr = [...list];
    const f = state.cardSortField;
    const mul = state.cardSortDir === 'asc' ? 1 : -1;

    arr.sort((a, b) => {
      if (f === 'name') {
        return mul * a.name.localeCompare(b.name, 'en');
      }
      if (f === 'total') {
        const diff = a.total_benefit_score - b.total_benefit_score;
        return diff !== 0 ? mul * diff : a.name.localeCompare(b.name, 'en');
      }
      if (f === 'calories') {
        const aNull = a.calories_250ml === null;
        const bNull = b.calories_250ml === null;
        if (aNull && bNull) return a.name.localeCompare(b.name, 'en');
        if (aNull) return 1;
        if (bNull) return -1;
        const diff = a.calories_250ml - b.calories_250ml;
        return diff !== 0 ? mul * diff : a.name.localeCompare(b.name, 'en');
      }
      if (f.startsWith('pillar:')) {
        const pKey = f.slice(7);
        const diff = (a.benefit_scores[pKey] || 0) - (b.benefit_scores[pKey] || 0);
        if (diff !== 0) return mul * diff;
        return b.total_benefit_score - a.total_benefit_score || a.name.localeCompare(b.name, 'en');
      }
      return 0;
    });
    return arr;
  }

  function buildRecoveryFilters() {
    const drops = [];
    if (state.search.trim()) {
      const c = MENUS.filter(m => matchesFilters(m, { search: '' })).length;
      drops.push({ label: `Clear search (${c} menus)`, fn: () => { state.search = ''; document.getElementById('global-search').value = ''; } });
    }
    if (state.category !== 'ALL') {
      const c = MENUS.filter(m => matchesFilters(m, { category: 'ALL' })).length;
      drops.push({ label: `All categories (${c} menus)`, fn: () => { state.category = 'ALL'; } });
    }
    if (state.status !== 'ALL') {
      const c = MENUS.filter(m => matchesFilters(m, { status: 'ALL' })).length;
      drops.push({ label: `All statuses (${c} menus)`, fn: () => { state.status = 'ALL'; } });
    }
    if (state.ingredientFilter) {
      const c = MENUS.filter(m => matchesFilters(m, { ingredientFilter: null })).length;
      drops.push({ label: `Drop ${state.ingredientFilter} (${c} menus)`, fn: () => { state.ingredientFilter = null; } });
    }
    if (state.plantBased) {
      const c = MENUS.filter(m => matchesFilters(m, { plantBased: false })).length;
      drops.push({ label: `Turn off plant-based (${c} menus)`, fn: () => { state.plantBased = false; } });
    }
    if (state.hasSpices) {
      const c = MENUS.filter(m => matchesFilters(m, { hasSpices: false })).length;
      drops.push({ label: `Turn off spiced (${c} menus)`, fn: () => { state.hasSpices = false; } });
    }
    if (state.highProtein) {
      const c = MENUS.filter(m => matchesFilters(m, { highProtein: false })).length;
      drops.push({ label: `Turn off high protein (${c} menus)`, fn: () => { state.highProtein = false; } });
    }
    return drops;
  }

  function renderCardsTab(filtered) {
    document.getElementById('card-sort-field').value = state.cardSortField;
    updateSortDirButton();
    document.getElementById('cards-count-note').innerHTML = `<span class="mono-num">${filtered.length}</span> menus shown`;

    const container = document.getElementById('cards-grid-container');
    if (filtered.length === 0) {
      const drops = buildRecoveryFilters();
      container.innerHTML = `<div class="empty-panel">
        <h2>No matching menus</h2>
        <p>Your active filters leave no results. Drop one filter below to bring menus back, or reset everything.</p>
        <div class="empty-actions" id="empty-drop-actions">
          ${drops.map((d, i) => `<button type="button" class="btn btn-sm" data-drop-idx="${i}">${esc(d.label)}</button>`).join('')}
          <button type="button" class="btn btn-primary btn-sm" id="btn-empty-reset">Reset all filters</button>
        </div>
      </div>`;
      container.querySelectorAll('[data-drop-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          drops[Number(btn.getAttribute('data-drop-idx'))].fn();
          renderAll();
        });
      });
      const rBtn = document.getElementById('btn-empty-reset');
      if (rBtn) rBtn.addEventListener('click', resetAllFilters);
      return;
    }

    const sorted = sortCards(filtered);
    const hlPillar = state.cardSortField.startsWith('pillar:') ? state.cardSortField.slice(7) : null;

    container.innerHTML = `<div class="cards-grid">${sorted.map(m => {
      const isComp = state.compareIds.includes(m.id);
      const sizesStr = formatSizes(m.sizes_ml);
      const statusBadge = m.availability_status === 'Seasonal / limited'
        ? '<span class="status-tag status-seasonal">Seasonal</span>'
        : (m.availability_status === 'Archive / legacy' ? '<span class="status-tag status-archive">Archive</span>' : '');

      const kcalHtml = m.calories_250ml !== null
        ? `<span class="spec-mono">${fmtInt(m.calories_250ml)} kcal</span>`
        : '';

      const entries = PILLARS.map(p => ({ p, score: m.benefit_scores[p.key] || 0 }));
      entries.sort((a, b) => {
        if (hlPillar && a.p.key === hlPillar) return -1;
        if (hlPillar && b.p.key === hlPillar) return 1;
        return b.score - a.score;
      });
      const top4 = entries.slice(0, 4);

      const metersHtml = top4.map(item => {
        const wPct = (item.score / 5) * 100;
        const isHl = hlPillar === item.p.key;
        return `<div class="meter-row">
          <span class="meter-label ${isHl ? 'highlight' : ''}">
            <span class="swatch-bar" style="background:${PILLAR_TOKEN[item.p.key]}"></span>
            <span>${esc(item.p.short)}</span>
          </span>
          <span class="capsule-track">
            ${wPct > 0 ? `<span class="capsule-fill-solid" style="width:${wPct}%;background:${PILLAR_TOKEN[item.p.key]};"></span>` : ''}
          </span>
          <span class="meter-val">${item.score}/5</span>
        </div>`;
      }).join('');

      const shownIngs = m.canonical_ingredients.slice(0, 4);
      const extraIng = m.canonical_ingredients.length - shownIngs.length;
      const chipsHtml = shownIngs.map(ci => {
        const act = state.ingredientFilter === ci ? 'active' : '';
        return `<button type="button" class="chip-btn ${act}" data-ing-filter="${esc(ci)}" title="${esc(ci)}"><span>${esc(ci)}</span></button>`;
      }).join('') + (extraIng > 0 ? `<span class="chip-static"><span>+${extraIng} more</span></span>` : '');

      return `<article class="menu-card ${isComp ? 'is-compared' : ''}">
        <div class="card-head">
          <button type="button" class="card-title-btn" data-open-modal="${esc(m.id)}">
            <span class="drink-bar" style="background:${esc(m.drink_color)}" aria-hidden="true"></span>
            <span class="card-title-text">${esc(m.name)}</span>
          </button>
          <button type="button" class="btn btn-sm card-compare-btn ${isComp ? 'btn-mark-on' : ''}" data-toggle-compare="${esc(m.id)}" aria-pressed="${isComp}">
            ${isComp ? ICON.bookmarkFilled : ICON.bookmark}
            <span>${isComp ? 'Compared' : 'Compare'}</span>
          </button>
        </div>

        <div class="card-meta-line">
          <span>${esc(m.category)}, ${esc(m.subline)}</span>
          ${statusBadge}
        </div>

        ${(sizesStr || kcalHtml) ? `<div class="card-meta-line">
          ${sizesStr ? `<span class="spec-mono">${esc(sizesStr)}</span>` : ''}
          ${kcalHtml}
        </div>` : ''}

        <p class="card-summary">${esc(m.benefit_summary)}</p>

        <div class="card-meters">${metersHtml}</div>

        <div class="chip-list">${chipsHtml}</div>

        <div class="card-foot">
          <span class="card-total">Total score <strong class="mono-num" style="color:var(--text)">${m.total_benefit_score}/40</strong></span>
          <button type="button" class="btn btn-sm" data-open-modal="${esc(m.id)}">Details</button>
        </div>
      </article>`;
    }).join('')}</div>`;
  }

  // ==========================================================================
  // TAB 3: 76 x 8 MATRIX TABLE (~994px TOTAL, FITS CLEANLY INSIDE 1144px)
  // ==========================================================================
  function renderMatrixTab(filtered) {
    const wrap = document.getElementById('matrix-table-wrap');
    document.getElementById('matrix-row-count').innerHTML = `<span class="mono-num">${filtered.length}</span> rows`;

    if (filtered.length === 0) {
      wrap.innerHTML = `<div class="empty-panel" style="border:none;"><h2>No matching rows</h2><p>Reset filters to view the complete 76-menu matrix.</p></div>`;
      return;
    }

    const sorted = [...filtered].sort((a, b) => {
      const k = state.matrixSortKey;
      const dir = state.matrixSortDir === 'asc' ? 1 : -1;
      if (k === 'name') return dir * a.name.localeCompare(b.name, 'en');
      if (k === 'category') return dir * (a.category.localeCompare(b.category, 'en') || a.name.localeCompare(b.name, 'en'));
      if (k === 'total') return dir * (a.total_benefit_score - b.total_benefit_score) || a.name.localeCompare(b.name, 'en');
      return dir * ((a.benefit_scores[k] || 0) - (b.benefit_scores[k] || 0)) || (b.total_benefit_score - a.total_benefit_score);
    });

    function sortIcon(key) {
      if (state.matrixSortKey !== key) return '';
      return state.matrixSortDir === 'asc' ? ICON.arrowUp : ICON.arrowDown;
    }

    const colgroup = `<colgroup>
      <col class="col-menu">
      <col class="col-cat">
      ${PILLARS.map(() => '<col class="col-pillar">').join('')}
      <col class="col-total">
    </colgroup>`;

    let thead = `<thead><tr>
      <th class="sticky-col"><button type="button" class="th-sort-btn" data-sort-col="name">Menu ${sortIcon('name')}</button></th>
      <th style="text-align:left;padding-left:8px;"><button type="button" class="th-sort-btn" data-sort-col="category">Category ${sortIcon('category')}</button></th>`;
    PILLARS.forEach(p => {
      const compact = MATRIX_SHORT[p.key] || p.short;
      thead += `<th title="${esc(p.key)}"><button type="button" class="th-sort-btn" data-sort-col="${esc(p.key)}" aria-label="Sort by ${esc(p.key)}">
        <span class="th-pillar-stack">
          <span class="swatch-bar" style="background:${PILLAR_TOKEN[p.key]}"></span>
          <span style="display:inline-flex;align-items:center;gap:2px;">${esc(compact)}${sortIcon(p.key)}</span>
        </span>
      </button></th>`;
    });
    thead += `<th><button type="button" class="th-sort-btn" data-sort-col="total">Total ${sortIcon('total')}</button></th></tr></thead>`;

    let tbody = '<tbody>';
    sorted.forEach(m => {
      tbody += `<tr data-open-modal="${esc(m.id)}">
        <td class="sticky-col">
          <div class="mx-menu">
            <span class="drink-bar drink-bar-sm" style="background:${esc(m.drink_color)}" aria-hidden="true"></span>
            <span class="mx-name" title="${esc(m.name)}">${esc(m.name)}</span>
          </div>
        </td>
        <td class="mx-cat" title="${esc(m.category)}">${esc(m.category)}</td>`;
      PILLARS.forEach(p => {
        const sc = m.benefit_scores[p.key] || 0;
        const tok = heatTokensForScore(sc);
        tbody += `<td class="mx-score-td" data-mid="${esc(m.id)}" data-pkey="${esc(p.key)}">
          <span class="mx-tile" style="background:${tok.bg};color:${tok.fg};">${sc === 0 ? '-' : sc}</span>
        </td>`;
      });
      tbody += `<td class="mx-total">${m.total_benefit_score}</td></tr>`;
    });
    tbody += '</tbody>';

    wrap.innerHTML = `<table class="matrix-table">${colgroup}${thead}${tbody}</table>`;

    wrap.querySelectorAll('[data-sort-col]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-sort-col');
        if (state.matrixSortKey === key) {
          state.matrixSortDir = state.matrixSortDir === 'desc' ? 'asc' : 'desc';
        } else {
          state.matrixSortKey = key;
          state.matrixSortDir = (key === 'name' || key === 'category') ? 'asc' : 'desc';
        }
        renderMatrixTab(getFilteredMenus());
      });
    });

    wrap.querySelectorAll('.mx-score-td').forEach(td => {
      td.addEventListener('mouseenter', evt => {
        const m = MENU_BY_ID[td.getAttribute('data-mid')];
        const pKey = td.getAttribute('data-pkey');
        const sc = m.benefit_scores[pKey] || 0;
        const nuts = m.key_nutrients.slice(0, 4).join(', ');
        const claim = truncate(m.official_claim || m.benefit_summary, 150);
        showTooltip(`<div class="tt-head">${esc(m.name)}</div>
          <div class="tt-row"><span>${esc(pKey)}</span><strong class="mono-num">${sc}/5</strong></div>
          <div class="tt-rule"></div>
          <div class="tt-sub">Key nutrients: ${esc(nuts)}</div>
          <div class="tt-sub" style="margin-bottom:0;">Official claim: ${esc(claim)}</div>`, evt);
      });
      td.addEventListener('mousemove', positionTooltip);
      td.addEventListener('mouseleave', hideTooltip);
    });
  }

  // ==========================================================================
  // TAB 4: SANKEY FLOW (GENEROUS SIDE PADDING) + 48 INGREDIENT EXPLORER
  // ==========================================================================
  function renderIngredientsTab() {
    renderSankeySVG();
    renderIngredientList();
    renderIngredientDetail();
  }

  function renderSankeySVG() {
    const wrap = document.getElementById('sankey-wrap');
    const ingMap = Object.create(null);
    DATA.top_ingredients.forEach(x => { ingMap[x.name] = x; });

    const leftNames = state.sankeyMode === 'top16'
      ? DATA.top_ingredients.slice(0, 16).map(x => x.name)
      : FUNCTIONAL_16_INGREDIENTS.filter(n => ingMap[n]);

    const linkMatrix = Object.create(null);
    const linkMenus = Object.create(null);

    MENUS.forEach(m => {
      m.canonical_ingredients.forEach(ci => {
        if (!leftNames.includes(ci)) return;
        PILLARS.forEach(p => {
          const sc = m.benefit_scores[p.key] || 0;
          if (sc >= 4) {
            const k = ci + '||' + p.key;
            linkMatrix[k] = (linkMatrix[k] || 0) + sc;
            if (!linkMenus[k]) linkMenus[k] = [];
            linkMenus[k].push(m.name);
          }
        });
      });
    });

    const chosenKeys = new Set();
    leftNames.forEach(ci => {
      const cands = PILLARS
        .map(p => ({ k: ci + '||' + p.key, w: linkMatrix[ci + '||' + p.key] || 0 }))
        .filter(x => x.w >= 8)
        .sort((a, b) => b.w - a.w);
      cands.slice(0, 4).forEach(x => chosenKeys.add(x.k));
      if (cands.length === 0) {
        PILLARS.map(p => ({ k: ci + '||' + p.key, w: linkMatrix[ci + '||' + p.key] || 0 }))
          .filter(x => x.w > 0)
          .sort((a, b) => b.w - a.w)
          .slice(0, 2)
          .forEach(x => chosenKeys.add(x.k));
      }
    });

    PILLARS.forEach(p => {
      leftNames
        .map(ci => ({ k: ci + '||' + p.key, w: linkMatrix[ci + '||' + p.key] || 0 }))
        .filter(x => x.w >= 8)
        .sort((a, b) => b.w - a.w)
        .slice(0, 4)
        .forEach(x => chosenKeys.add(x.k));
    });

    const links = [];
    leftNames.forEach((ci, li) => {
      PILLARS.forEach((p, ri) => {
        const k = ci + '||' + p.key;
        if (chosenKeys.has(k)) {
          links.push({
            leftIdx: li, rightIdx: ri, ing: ci, pillar: p,
            token: PILLAR_TOKEN[p.key], weight: linkMatrix[k], menus: linkMenus[k] || []
          });
        }
      });
    });

    const leftTotals = leftNames.map((_, i) => links.filter(l => l.leftIdx === i).reduce((a, l) => a + l.weight, 0));
    const rightTotals = PILLARS.map((_, i) => links.filter(l => l.rightIdx === i).reduce((a, l) => a + l.weight, 0));

    const svgW = 1160;
    const svgH = 640;
    const padTop = 36;
    const padBot = 20;
    const usableH = svgH - padTop - padBot;
    const leftX = 290;
    const rightX = 890;
    const nodeW = 12;
    const leftGap = 8;
    const rightGap = 14;

    const totalLeftW = Math.max(1, leftTotals.reduce((a, b) => a + b, 0));
    const totalRightW = Math.max(1, rightTotals.reduce((a, b) => a + b, 0));
    const leftScale = (usableH - leftGap * (leftNames.length - 1)) / totalLeftW;
    const rightScale = (usableH - rightGap * (PILLARS.length - 1)) / totalRightW;

    let curY = padTop;
    const leftNodes = leftNames.map((name, i) => {
      const h = Math.max(18, leftTotals[i] * leftScale);
      const nd = { idx: i, name, menuCount: ingMap[name].menu_count, weight: leftTotals[i], y: curY, h, offset: 0 };
      curY += h + leftGap;
      return nd;
    });
    if (curY - leftGap > svgH - padBot) {
      const ratio = usableH / (curY - leftGap - padTop);
      let ny = padTop;
      leftNodes.forEach(nd => { nd.y = ny; nd.h *= ratio; ny += nd.h + leftGap * ratio; });
    }

    curY = padTop;
    const rightNodes = PILLARS.map((p, i) => {
      const h = Math.max(20, rightTotals[i] * rightScale);
      const nd = { idx: i, pillar: p, token: PILLAR_TOKEN[p.key], weight: rightTotals[i], y: curY, h, offset: 0 };
      curY += h + rightGap;
      return nd;
    });
    if (curY - rightGap > svgH - padBot) {
      const ratio = usableH / (curY - rightGap - padTop);
      let ny = padTop;
      rightNodes.forEach(nd => { nd.y = ny; nd.h *= ratio; ny += nd.h + rightGap * ratio; });
    }

    const linksByLeft = [...links].sort((a, b) => a.leftIdx - b.leftIdx || a.rightIdx - b.rightIdx);
    linksByLeft.forEach(l => {
      const ln = leftNodes[l.leftIdx];
      const lh = ln.weight > 0 ? (l.weight / ln.weight) * ln.h : 0;
      l.ly0 = ln.y + ln.offset;
      l.ly1 = l.ly0 + lh;
      ln.offset += lh;
    });

    const linksByRight = [...links].sort((a, b) => a.rightIdx - b.rightIdx || a.leftIdx - b.leftIdx);
    linksByRight.forEach(l => {
      const rn = rightNodes[l.rightIdx];
      const rh = rn.weight > 0 ? (l.weight / rn.weight) * rn.h : 0;
      l.ry0 = rn.y + rn.offset;
      l.ry1 = l.ry0 + rh;
      rn.offset += rh;
    });

    const x0 = leftX + nodeW;
    const x1 = rightX;
    const cxMid = (x0 + x1) / 2;

    const ribbonsSvg = links.map((l, idx) => {
      const d = [
        `M ${x0} ${l.ly0.toFixed(1)}`,
        `C ${cxMid} ${l.ly0.toFixed(1)}, ${cxMid} ${l.ry0.toFixed(1)}, ${x1} ${l.ry0.toFixed(1)}`,
        `L ${x1} ${l.ry1.toFixed(1)}`,
        `C ${cxMid} ${l.ry1.toFixed(1)}, ${cxMid} ${l.ly1.toFixed(1)}, ${x0} ${l.ly1.toFixed(1)}`,
        'Z'
      ].join(' ');
      return `<path class="sankey-ribbon" data-ridx="${idx}" data-li="${l.leftIdx}" data-ri="${l.rightIdx}" d="${d}" fill="${l.token}" opacity="0.24" />`;
    }).join('');

    const leftSvg = leftNodes.map(nd => {
      const isSel = nd.name === state.selectedIngredient;
      return `<g class="sankey-node sankey-left-node" data-li="${nd.idx}">
        <rect x="${leftX}" y="${nd.y.toFixed(1)}" width="${nodeW}" height="${Math.max(6, nd.h).toFixed(1)}" rx="3" fill="${isSel ? 'var(--primary)' : 'var(--border-hover)'}" />
        <text x="${leftX - 10}" y="${(nd.y + nd.h / 2 + 4).toFixed(1)}" text-anchor="end" font-size="12" font-weight="${isSel ? 700 : 500}" fill="var(--text)">${esc(nd.name)} <tspan font-family="var(--font-mono)" fill="var(--text-muted)">(${nd.menuCount})</tspan></text>
      </g>`;
    }).join('');

    const rightSvg = rightNodes.map(nd => `
      <g class="sankey-node sankey-right-node" data-ri="${nd.idx}">
        <rect x="${rightX}" y="${nd.y.toFixed(1)}" width="${nodeW}" height="${Math.max(6, nd.h).toFixed(1)}" rx="3" fill="${nd.token}" />
        <text x="${rightX + nodeW + 10}" y="${(nd.y + nd.h / 2 + 4).toFixed(1)}" font-size="12" font-weight="600" fill="var(--text)">${esc(nd.pillar.short)} <tspan font-family="var(--font-mono)" font-weight="400" fill="var(--text-muted)">(${nd.weight})</tspan></text>
      </g>
    `).join('');

    wrap.innerHTML = `<svg class="sankey-svg" style="min-width:960px;width:100%;height:auto;display:block;" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="Sankey flow diagram from top 16 ingredients to eight benefit pillars">
      <text x="12" y="18" text-anchor="start" font-size="12" font-weight="600" fill="var(--text-muted)">Top ingredients</text>
      <text x="${rightX}" y="18" text-anchor="start" font-size="12" font-weight="600" fill="var(--text-muted)">Benefit pillars</text>
      ${ribbonsSvg}
      ${leftSvg}
      ${rightSvg}
    </svg>`;

    const svgEl = wrap.querySelector('.sankey-svg');
    const allRibbons = svgEl.querySelectorAll('.sankey-ribbon');
    const allNodes = svgEl.querySelectorAll('.sankey-node');

    function clearHl() {
      svgEl.classList.remove('has-hover');
      allRibbons.forEach(r => r.classList.remove('is-hl'));
      allNodes.forEach(n => n.classList.remove('is-hl'));
      hideTooltip();
    }

    svgEl.querySelectorAll('.sankey-left-node').forEach(gn => {
      const li = Number(gn.getAttribute('data-li'));
      const nd = leftNodes[li];
      gn.addEventListener('mouseenter', evt => {
        svgEl.classList.add('has-hover');
        gn.classList.add('is-hl');
        const rSet = new Set();
        const myLinks = [];
        allRibbons.forEach(r => {
          if (Number(r.getAttribute('data-li')) === li) {
            r.classList.add('is-hl');
            rSet.add(Number(r.getAttribute('data-ri')));
            myLinks.push(links[Number(r.getAttribute('data-ridx'))]);
          }
        });
        svgEl.querySelectorAll('.sankey-right-node').forEach(rn => {
          if (rSet.has(Number(rn.getAttribute('data-ri')))) rn.classList.add('is-hl');
        });
        myLinks.sort((a, b) => b.weight - a.weight);
        const rows = myLinks.map(l => `<div class="tt-row"><span>${esc(l.pillar.short)}</span><strong class="mono-num">${l.menus.length} menus</strong></div>`).join('');
        showTooltip(`<div class="tt-head">${esc(nd.name)}</div><div class="tt-sub">Used in ${nd.menuCount} Re.juve menus</div>${rows}`, evt);
      });
      gn.addEventListener('mousemove', positionTooltip);
      gn.addEventListener('mouseleave', clearHl);
      gn.addEventListener('click', () => {
        state.selectedIngredient = nd.name;
        renderSankeySVG();
        renderIngredientList();
        renderIngredientDetail();
        document.getElementById('ing-detail-panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });

    svgEl.querySelectorAll('.sankey-right-node').forEach(gn => {
      const ri = Number(gn.getAttribute('data-ri'));
      const nd = rightNodes[ri];
      gn.addEventListener('mouseenter', evt => {
        svgEl.classList.add('has-hover');
        gn.classList.add('is-hl');
        const lSet = new Set();
        const myLinks = [];
        allRibbons.forEach(r => {
          if (Number(r.getAttribute('data-ri')) === ri) {
            r.classList.add('is-hl');
            lSet.add(Number(r.getAttribute('data-li')));
            myLinks.push(links[Number(r.getAttribute('data-ridx'))]);
          }
        });
        svgEl.querySelectorAll('.sankey-left-node').forEach(ln => {
          if (lSet.has(Number(ln.getAttribute('data-li')))) ln.classList.add('is-hl');
        });
        myLinks.sort((a, b) => b.weight - a.weight);
        const rows = myLinks.slice(0, 6).map(l => `<div class="tt-row"><span>${esc(l.ing)}</span><strong class="mono-num">${l.menus.length} menus</strong></div>`).join('');
        showTooltip(`<div class="tt-head">${esc(nd.pillar.key)}</div><div class="tt-sub">${esc(nd.pillar.description)}</div><div class="tt-rule"></div>${rows}`, evt);
      });
      gn.addEventListener('mousemove', positionTooltip);
      gn.addEventListener('mouseleave', clearHl);
    });

    allRibbons.forEach(r => {
      const l = links[Number(r.getAttribute('data-ridx'))];
      r.addEventListener('mouseenter', evt => {
        svgEl.classList.add('has-hover');
        r.classList.add('is-hl');
        svgEl.querySelector(`.sankey-left-node[data-li="${l.leftIdx}"]`).classList.add('is-hl');
        svgEl.querySelector(`.sankey-right-node[data-ri="${l.rightIdx}"]`).classList.add('is-hl');
        const samples = l.menus.slice(0, 4).join(', ') + (l.menus.length > 4 ? ` (+${l.menus.length - 4} more)` : '');
        showTooltip(`<div class="tt-head">${esc(l.ing)} to ${esc(l.pillar.short)}</div>
          <div class="tt-row"><span>Menus with score 4 or 5</span><strong class="mono-num">${l.menus.length}</strong></div>
          <div class="tt-row"><span>Cumulative weight</span><strong class="mono-num">${l.weight}</strong></div>
          <div class="tt-rule"></div>
          <div class="tt-sub" style="margin-bottom:0;">Examples: ${esc(samples)}</div>`, evt);
      });
      r.addEventListener('mousemove', positionTooltip);
      r.addEventListener('mouseleave', clearHl);
      r.addEventListener('click', () => {
        state.selectedIngredient = l.ing;
        renderSankeySVG();
        renderIngredientList();
        renderIngredientDetail();
      });
    });
  }

  function renderIngredientList() {
    const grid = document.getElementById('ing-bars-grid');
    const q = state.ingSearch.trim().toLowerCase();
    let list = DATA.top_ingredients.filter(ing => !q || ing.name.toLowerCase().includes(q));
    if (state.ingSort === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'en'));
    } else {
      list = [...list].sort((a, b) => b.menu_count - a.menu_count || a.name.localeCompare(b.name, 'en'));
    }

    const maxCount = DATA.top_ingredients[0] ? DATA.top_ingredients[0].menu_count : 37;
    if (list.length === 0) {
      grid.innerHTML = `<p style="grid-column:1/-1;color:var(--text-muted);font-size:var(--text-sm);padding:var(--space-4) 0;">No ingredients match that query.</p>`;
      return;
    }

    grid.innerHTML = list.map(ing => {
      const sel = ing.name === state.selectedIngredient ? 'selected' : '';
      const pct = Math.max(4, (ing.menu_count / maxCount) * 100);
      const top2 = (ing.top_benefits || []).slice(0, 2).map(b => {
        const p = PILLAR_BY_KEY[b.pillar];
        return p ? `<span class="key-item"><span class="swatch-bar" style="background:${PILLAR_TOKEN[p.key]}"></span>${esc(p.short)}</span>` : '';
      }).join('');
      return `<button type="button" class="ing-row-btn ${sel}" data-pick-ing="${esc(ing.name)}">
        <div class="ing-row-top">
          <span class="ing-name" title="${esc(ing.name)}">${esc(ing.name)}</span>
          <span class="ing-count">${ing.menu_count}</span>
        </div>
        <div class="capsule-track"><div class="capsule-fill-solid" style="width:${pct.toFixed(1)}%;background:var(--chart-1);"></div></div>
        <div class="ing-sub-tags">${top2}</div>
      </button>`;
    }).join('');
  }

  function renderIngredientDetail() {
    const panel = document.getElementById('ing-detail-panel');
    const ing = DATA.top_ingredients.find(x => x.name === state.selectedIngredient) || DATA.top_ingredients[0];
    if (!ing) return;

    const menus = ing.menu_ids.map(id => MENU_BY_ID[id]).filter(Boolean);
    menus.sort((a, b) => b.total_benefit_score - a.total_benefit_score || a.name.localeCompare(b.name, 'en'));

    const catTags = Object.entries(ing.categories || {})
      .sort((a, b) => b[1] - a[1])
      .map(([c, n]) => `<span class="chip-static"><span class="swatch-bar" style="background:${CATEGORY_TOKEN[c]}"></span><span>${esc(c)} <strong class="mono-num">${n}</strong></span></span>`)
      .join('');

    const maxW = Math.max(1, ...(ing.top_benefits || []).map(b => b.weight));
    const benBars = (ing.top_benefits || []).slice(0, 4).map(b => {
      const p = PILLAR_BY_KEY[b.pillar];
      if (!p) return '';
      const wPct = (b.weight / maxW) * 100;
      return `<div class="meter-row" style="grid-template-columns:136px minmax(0,1fr) 44px;">
        <span class="meter-label"><span class="swatch-bar" style="background:${PILLAR_TOKEN[p.key]}"></span><span>${esc(p.short)}</span></span>
        <span class="capsule-track"><span class="capsule-fill-solid" style="width:${wPct.toFixed(1)}%;background:${PILLAR_TOKEN[p.key]};"></span></span>
        <span class="meter-val">${b.weight}</span>
      </div>`;
    }).join('');

    const menuRows = menus.map(m => `
      <button type="button" class="ing-menu-btn" data-open-modal="${esc(m.id)}">
        <span style="display:inline-flex;align-items:center;gap:var(--space-2);min-width:0;">
          <span class="drink-bar drink-bar-sm" style="background:${esc(m.drink_color)}" aria-hidden="true"></span>
          <span style="font-weight:600;font-size:var(--text-sm);color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.name)}</span>
        </span>
        <span style="font-size:var(--text-xs);color:var(--text-muted);flex-shrink:0;">${esc(m.category)}</span>
      </button>
    `).join('');

    panel.innerHTML = `
      <div class="chart-header">
        <div>
          <h3 class="section-title">${esc(ing.name)}</h3>
          <div class="chart-readout">
            <span class="chart-readout-val">${ing.menu_count}</span>
            <span class="chart-readout-sub">menus (<span class="mono-num">${fmtDec((ing.menu_count / MENUS.length) * 100, 1)}%</span> of lineup)</span>
          </div>
        </div>
        <button type="button" class="btn btn-sm" id="btn-apply-ing-global">Filter menus</button>
      </div>
      <div class="chip-list" style="padding-top:0;margin-bottom:var(--space-4);">${catTags}</div>
      <div class="modal-block">
        <div class="block-heading">Dominant benefit contributions</div>
        <div style="display:flex;flex-direction:column;gap:var(--space-2);">${benBars || '<span class="block-muted">No strong score contributions yet.</span>'}</div>
      </div>
      <div class="modal-block" style="margin-top:var(--space-4);">
        <div class="block-heading">Menus containing ${esc(ing.name)}</div>
        <div class="ing-detail-list">${menuRows}</div>
      </div>
    `;

    document.getElementById('btn-apply-ing-global').addEventListener('click', () => {
      state.ingredientFilter = ing.name;
      switchTab('cards');
      renderAll();
    });
  }

  // ==========================================================================
  // TAB 5: COMPARATOR + SMART GOAL FINDER
  // ==========================================================================
  function renderCompareTab() {
    renderComparator();
    renderGoalFinder();
  }

  function buildMenuSelectOptions(selectedId) {
    let html = '<option value="">Choose a menu</option>';
    CATEGORIES.forEach(cat => {
      const items = MENUS.filter(m => m.category === cat).sort((a, b) => a.name.localeCompare(b.name, 'en'));
      html += `<optgroup label="${esc(cat)}">`;
      items.forEach(m => {
        html += `<option value="${esc(m.id)}" ${m.id === selectedId ? 'selected' : ''}>${esc(m.name)}</option>`;
      });
      html += '</optgroup>';
    });
    return html;
  }

  function renderComparator() {
    const slotsWrap = document.getElementById('compare-slots-grid');
    slotsWrap.innerHTML = [0, 1, 2].map(idx => {
      const mId = state.compareIds[idx] || '';
      const m = mId ? MENU_BY_ID[mId] : null;
      const tok = COMPARE_TOKENS[idx];
      return `<div class="slot-col" style="border-top-color:${tok};">
        <div class="slot-label-row">
          <span style="display:inline-flex;align-items:center;gap:var(--space-2);">
            <span class="swatch-bar" style="background:${tok}"></span>
            <span>Menu ${idx + 1}</span>
          </span>
          ${m ? `<button type="button" class="btn btn-sm" data-open-modal="${esc(m.id)}">Details</button>` : '<span style="font-size:var(--text-xs);color:var(--text-muted);font-weight:400;">Optional</span>'}
        </div>
        <div class="select-wrap" style="width:100%;">
          <select class="select-input compare-slot-select" style="width:100%;min-width:0;" data-slot-idx="${idx}" aria-label="Choose comparison menu ${idx + 1}">
            ${buildMenuSelectOptions(mId)}
          </select>
          <span class="select-chevron" aria-hidden="true">${ICON.chevronDown}</span>
        </div>
      </div>`;
    }).join('');

    slotsWrap.querySelectorAll('.compare-slot-select').forEach(sel => {
      sel.addEventListener('change', () => {
        const idx = Number(sel.getAttribute('data-slot-idx'));
        const val = sel.value;
        const next = [state.compareIds[0] || '', state.compareIds[1] || '', state.compareIds[2] || ''];
        if (val && next.includes(val) && next[idx] !== val) {
          showToast('That menu is already selected in another slot.');
          sel.value = next[idx];
          return;
        }
        next[idx] = val;
        state.compareIds = next.filter(Boolean);
        renderCompareTab();
        renderCompareTray();
      });
    });

    const selectedMenus = state.compareIds.map(id => MENU_BY_ID[id]).filter(Boolean);
    const radarWrap = document.getElementById('compare-radar-wrap');
    const legendWrap = document.getElementById('compare-radar-legend');
    const tableWrap = document.getElementById('compare-table-wrap');

    if (selectedMenus.length === 0) {
      radarWrap.innerHTML = `<p class="block-muted" style="padding:var(--space-8) 0;text-align:center;">Choose at least one menu above to render the eight-axis radar chart.</p>`;
      legendWrap.innerHTML = '';
      tableWrap.innerHTML = '';
      return;
    }

    const series = selectedMenus.map((m, i) => ({ menu: m, color: COMPARE_TOKENS[i] }));
    radarWrap.innerHTML = renderRadarSVG(series, { width: 520, height: 380, radius: 110 });
    bindRadarTooltips(radarWrap, series);

    legendWrap.innerHTML = series.map(s => `
      <span class="key-item">
        <span class="swatch-bar" style="background:${s.color}"></span>
        <span style="font-weight:600;">${esc(s.menu.name)}</span>
        <span class="mono-num" style="color:var(--text-muted)">${s.menu.total_benefit_score}/40</span>
      </span>
    `).join('');

    const ingFreq = Object.create(null);
    selectedMenus.forEach(m => m.canonical_ingredients.forEach(ci => { ingFreq[ci] = (ingFreq[ci] || 0) + 1; }));

    const headRow = `<tr><th>Attribute</th>${selectedMenus.map((m, i) => `
      <th style="width:auto;color:var(--text);font-size:var(--text-sm);border-bottom:2px solid ${COMPARE_TOKENS[i]};">
        <div style="display:flex;align-items:center;gap:var(--space-2);">
          <span class="drink-bar drink-bar-sm" style="background:${esc(m.drink_color)}" aria-hidden="true"></span>
          <span>${esc(m.name)}</span>
        </div>
      </th>`).join('')}</tr>`;

    const rows = [
      { label: 'Category', fn: m => `${esc(m.category)}, ${esc(m.subline)}` },
      { label: 'Sizes', fn: m => formatSizes(m.sizes_ml) ? `<span class="mono-num">${esc(formatSizes(m.sizes_ml))}</span>` : '<span style="color:var(--text-muted)">Not listed</span>' },
      { label: 'Verified calories', fn: m => m.calories_250ml !== null ? `<span class="mono-num">${fmtInt(m.calories_250ml)} kcal / 250 ml</span>` : '<span style="color:var(--text-muted)">Calories not published online</span>' },
      { label: 'Top pillar', fn: m => `<strong>${esc(m.top_benefit)}</strong> (<span class="mono-num">${m.total_benefit_score}/40</span>)` },
      {
        label: 'Shared & unique ingredients',
        fn: m => `<div style="display:flex;flex-wrap:wrap;gap:4px;">${m.canonical_ingredients.map(ci => {
          const shared = selectedMenus.length > 1 && ingFreq[ci] > 1;
          return `<span class="chip-static ${shared ? 'chip-shared' : ''}" title="${shared ? 'Shared ingredient' : 'Unique ingredient'}"><span>${esc(ci)}</span></span>`;
        }).join('')}</div>`
      },
      { label: 'Key nutrients', fn: m => esc(m.key_nutrients.join(', ')) },
      { label: 'Taste profile', fn: m => esc(m.taste_profile) },
      { label: 'Official Re.juve claim', fn: m => esc(m.official_claim || 'No explicit online product claim recorded.') }
    ];

    tableWrap.innerHTML = `<table class="compare-table">
      <thead>${headRow}</thead>
      <tbody>${rows.map(r => `<tr><th>${r.label}</th>${selectedMenus.map(m => `<td>${r.fn(m)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
    ${selectedMenus.length > 1 ? '<p style="margin-top:var(--space-2);font-size:var(--text-xs);color:var(--text-muted);">Filled chips mark shared ingredients across selected menus; muted chips mark unique ingredients.</p>' : ''}`;
  }

  function renderGoalFinder() {
    document.getElementById('goal-presets-grid').innerHTML = GOAL_PRESETS.map(p => `
      <button type="button" class="preset-btn ${state.goalPreset === p.id ? 'active' : ''}" data-preset-id="${p.id}">
        <span class="preset-title">${esc(p.title)}</span>
        <span class="preset-desc">${esc(p.desc)}</span>
      </button>
    `).join('');

    document.getElementById('goal-pillar-checks').innerHTML = PILLARS.map(p => {
      const checked = state.goalPillars.includes(p.key);
      return `<label class="check-pill ${checked ? 'checked' : ''}">
        <input type="checkbox" value="${esc(p.key)}" ${checked ? 'checked' : ''}>
        <span class="check-box" aria-hidden="true">${checked ? ICON.checkSm : ''}</span>
        <span class="swatch-bar" style="background:${PILLAR_TOKEN[p.key]}"></span>
        <span>${esc(p.short)}</span>
      </label>`;
    }).join('');

    document.querySelectorAll('#goal-diet-filters .toggle-pill').forEach(btn => {
      const on = Boolean(state.goalDiet[btn.getAttribute('data-goaldiet')]);
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });

    const recoWrap = document.getElementById('goal-reco-grid');
    const summaryEl = document.getElementById('goal-match-summary');

    if (state.goalPillars.length === 0) {
      summaryEl.textContent = 'Select at least one benefit pillar';
      recoWrap.innerHTML = `<div class="empty-panel" style="grid-column:1/-1;"><h2>No benefit pillars selected</h2><p>Pick a goal preset or check one or more benefit pillars above to rank matching menus.</p></div>`;
      return;
    }

    const candidates = MENUS.filter(m => {
      if (state.goalDiet.activeOnly && m.availability_status !== 'Active') return false;
      if (state.goalDiet.plantOnly && !m.is_plant_based) return false;
      if (state.goalDiet.spicesOnly && !m.has_spices) return false;
      if (state.goalDiet.proteinOnly && !m.is_high_protein) return false;
      return true;
    });

    const scored = candidates.map(m => {
      let wSum = 0, wMax = 0;
      state.goalPillars.forEach(pKey => {
        const w = (state.goalWeights && state.goalWeights[pKey]) ? state.goalWeights[pKey] : 3;
        wSum += (m.benefit_scores[pKey] || 0) * w;
        wMax += 5 * w;
      });
      return { menu: m, pct: wMax > 0 ? Math.round((wSum / wMax) * 100) : 0 };
    });

    scored.sort((a, b) =>
      b.pct - a.pct ||
      b.menu.total_benefit_score - a.menu.total_benefit_score ||
      a.menu.name.localeCompare(b.menu.name, 'en')
    );

    const top8 = scored.slice(0, 8);
    summaryEl.innerHTML = `Top <span class="mono-num">${top8.length}</span> of <span class="mono-num">${candidates.length}</span> candidates`;

    if (top8.length === 0) {
      recoWrap.innerHTML = `<div class="empty-panel" style="grid-column:1/-1;"><h2>No menus match all dietary filters</h2><p>Turn off one of the dietary preferences above to broaden your matches.</p></div>`;
      return;
    }

    recoWrap.innerHTML = top8.map(item => {
      const m = item.menu;
      const isComp = state.compareIds.includes(m.id);
      const matched = state.goalPillars.map(pKey => {
        const p = PILLAR_BY_KEY[pKey];
        return `<span class="chip-static"><span class="swatch-bar" style="background:${PILLAR_TOKEN[p.key]}"></span><span>${esc(p.short)} <strong class="mono-num">${m.benefit_scores[pKey] || 0}/5</strong></span></span>`;
      }).join('');

      return `<article class="reco-card">
        <div class="reco-head">
          <div style="display:flex;align-items:flex-start;gap:var(--space-2);min-width:0;">
            <span class="drink-bar" style="background:${esc(m.drink_color)}" aria-hidden="true"></span>
            <div style="min-width:0;">
              <div style="font-weight:700;font-size:var(--text-md);line-height:24px;color:var(--text);">${esc(m.name)}</div>
              <div style="font-size:var(--text-xs);color:var(--text-muted);">${esc(m.category)}, ${esc(m.availability_status)}</div>
            </div>
          </div>
          <span class="mono-num" style="font-size:var(--text-md);font-weight:800;color:var(--text);flex-shrink:0;">${item.pct}%</span>
        </div>

        <div class="capsule-track"><div class="capsule-fill-solid" style="width:${item.pct}%;background:var(--chart-1);"></div></div>
        <div class="chip-list" style="padding-top:0;margin-top:0;">${matched}</div>
        <p class="block-muted">${esc(m.benefit_summary)}</p>

        <div style="display:flex;gap:var(--space-2);margin-top:auto;padding-top:var(--space-2);">
          <button type="button" class="btn btn-sm" data-open-modal="${esc(m.id)}">Details</button>
          <button type="button" class="btn btn-sm ${isComp ? 'btn-mark-on' : ''}" data-toggle-compare="${esc(m.id)}">${isComp ? ICON.bookmarkFilled : ICON.bookmark}<span>${isComp ? 'Compared' : 'Compare'}</span></button>
        </div>
      </article>`;
    }).join('');
  }

  // ==========================================================================
  // FLOATING COMPARISON TRAY (DYNAMIC FOOTER CLEARANCE)
  // ==========================================================================
  function renderCompareTray() {
    const tray = document.getElementById('compare-tray');
    const chips = document.getElementById('tray-chips');
    const shouldShow = state.compareIds.length > 0 && state.activeTab !== 'compare';

    tray.classList.toggle('visible', shouldShow);
    document.body.classList.toggle('has-compare-tray', shouldShow);

    chips.innerHTML = state.compareIds.map(id => {
      const m = MENU_BY_ID[id];
      if (!m) return '';
      return `<span class="tray-chip">
        <span class="drink-bar drink-bar-sm" style="background:${esc(m.drink_color)}" aria-hidden="true"></span>
        <span>${esc(m.name)}</span>
        <button type="button" data-remove-compare="${esc(m.id)}" aria-label="Remove ${esc(m.name)}">${ICON.closeSm}</button>
      </span>`;
    }).join('');

    document.getElementById('btn-go-compare').textContent = `Compare (${state.compareIds.length}/3)`;
  }

  function toggleCompare(menuId) {
    const idx = state.compareIds.indexOf(menuId);
    if (idx >= 0) {
      state.compareIds.splice(idx, 1);
    } else {
      if (state.compareIds.length >= 3) {
        showToast('You can compare up to 3 menus at once.');
        return;
      }
      state.compareIds.push(menuId);
    }
    renderCompareTray();
    if (state.activeTab === 'cards') renderCardsTab(getFilteredMenus());
    if (state.activeTab === 'compare') renderCompareTab();
    if (state.modalMenuId === menuId) renderDetailModal(menuId);
  }

  // ==========================================================================
  // OPAQUE DETAIL MODAL (FOCUS MANAGEMENT & INERT BACKGROUND)
  // ==========================================================================
  function openModal(menuId) {
    if (!MENU_BY_ID[menuId]) return;
    hideTooltip();
    lastFocusedBeforeModal = document.activeElement;
    state.modalMenuId = menuId;
    renderDetailModal(menuId);

    const backdrop = document.getElementById('menu-modal');
    backdrop.classList.add('open');
    document.body.classList.add('modal-open');
    const shell = document.getElementById('app-shell');
    if (shell) shell.inert = true;

    const titleEl = document.getElementById('modal-title-text');
    if (titleEl) titleEl.focus();
  }

  function closeModal() {
    state.modalMenuId = null;
    document.getElementById('menu-modal').classList.remove('open');
    document.body.classList.remove('modal-open');
    const shell = document.getElementById('app-shell');
    if (shell) shell.inert = false;
    hideTooltip();
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      lastFocusedBeforeModal.focus();
    }
    lastFocusedBeforeModal = null;
  }

  function renderDetailModal(menuId) {
    const m = MENU_BY_ID[menuId];
    if (!m) return;
    const inner = document.getElementById('modal-dialog-inner');
    const isComp = state.compareIds.includes(m.id);
    const sizesStr = formatSizes(m.sizes_ml);
    const calText = m.calories_250ml !== null
      ? `${fmtInt(m.calories_250ml)} kcal per 250 ml`
      : 'Calories not published online';

    const statusCls = m.availability_status === 'Active'
      ? 'status-active'
      : (m.availability_status === 'Seasonal / limited' ? 'status-seasonal' : 'status-archive');

    const radarSeries = [{ menu: m, color: 'var(--chart-1)' }];

    const scoreRows = PILLARS.map(p => {
      const sc = m.benefit_scores[p.key] || 0;
      return `<div class="score-row">
        <span style="display:inline-flex;align-items:center;gap:6px;min-width:0;">
          <span class="swatch-bar" style="background:${PILLAR_TOKEN[p.key]}"></span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.short)}</span>
        </span>
        <strong class="mono-num" style="color:var(--text)">${sc}/5</strong>
      </div>`;
    }).join('');

    const canonChips = m.canonical_ingredients.map(ci =>
      `<button type="button" class="chip-btn" data-modal-ing="${esc(ci)}" title="Filter menus containing ${esc(ci)}"><span>${esc(ci)}</span></button>`
    ).join('');

    const traits = [];
    if (m.is_plant_based) traits.push('Plant-based');
    if (m.has_spices) traits.push('Spiced & herbal');
    if (m.is_high_protein) traits.push('High protein');

    const officialText = m.official_claim
      ? esc(m.official_claim)
      : 'No explicit online product claim recorded; see ingredient nutrition context below.';

    inner.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-wrap">
          <span class="drink-bar drink-bar-lg" style="background:${esc(m.drink_color)}" aria-hidden="true"></span>
          <div style="min-width:0;">
            <h2 class="modal-title" id="modal-title-text" tabindex="-1">${esc(m.name)}</h2>
            <div class="card-meta-line" style="margin-top:var(--space-1);">
              <span>${esc(m.category)}, ${esc(m.subline)}</span>
              <span class="status-tag ${statusCls}">${esc(m.availability_status)}</span>
              ${traits.map(t => `<span class="chip-static"><span>${t}</span></span>`).join('')}
            </div>
            <div class="card-meta-line" style="margin-top:var(--space-2);">
              <span>Sizes: <strong class="mono-num" style="color:var(--text)">${sizesStr ? esc(sizesStr) : 'Special format'}</strong></span>
              <span>Calories: <strong class="${m.calories_250ml !== null ? 'mono-num' : ''}" style="color:var(--text)">${esc(calText)}</strong></span>
            </div>
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-sm ${isComp ? 'btn-mark-on' : ''}" data-toggle-compare="${esc(m.id)}" aria-pressed="${isComp}">
            ${isComp ? ICON.bookmarkFilled : ICON.bookmark}
            <span>${isComp ? 'Compared' : 'Compare'}</span>
          </button>
          <button type="button" class="btn btn-icon-sm" id="btn-close-modal" aria-label="Close detail dialog">${ICON.close}</button>
        </div>
      </div>

      <div class="modal-body">
        <div class="modal-col">
          <div class="modal-block">
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:var(--space-2);">
              <span class="block-heading" style="margin:0;">Analytical benefit scores</span>
              <span class="mono-num" style="font-size:var(--text-sm);font-weight:700;">Total ${m.total_benefit_score}/40</span>
            </div>
            <div id="modal-radar-wrap">${renderRadarSVG(radarSeries, { width: 500, height: 360, radius: 102 })}</div>
            <div class="score-list">${scoreRows}</div>
          </div>

          <div class="modal-block">
            <div class="block-heading">Taste profile</div>
            <p class="block-muted">${esc(m.taste_profile)}</p>
          </div>
        </div>

        <div class="modal-col">
          <div class="modal-block">
            <div class="block-heading">Summary</div>
            <p class="block-prose">${esc(m.benefit_summary)}</p>
          </div>

          <div class="modal-block">
            <div class="block-heading">Ingredients</div>
            <div class="chip-list" style="padding-top:0;margin:0 0 var(--space-2);">${canonChips}</div>
            <p class="block-muted">Full blend: ${esc(m.ingredients.join(', '))}</p>
          </div>

          <div class="modal-block">
            <div class="block-heading">Key nutrients</div>
            <div class="chip-list" style="padding-top:0;margin:0;">${m.key_nutrients.map(n => `<span class="chip-static" title="${esc(n)}"><span>${esc(n)}</span></span>`).join('')}</div>
          </div>

          <div class="modal-block">
            <div class="block-heading">Official Re.juve claim (verified)</div>
            <p class="block-prose">${officialText}</p>
          </div>

          <div class="modal-block">
            <div class="block-heading">Ingredient nutrition context</div>
            <p class="block-prose">${esc(m.ingredient_notes)}</p>
          </div>

          <div class="modal-block">
            <div class="block-heading">Verified sources</div>
            <p class="block-muted">${esc((m.sources || []).join(', '))}</p>
          </div>
        </div>
      </div>
    `;

    bindRadarTooltips(inner.querySelector('#modal-radar-wrap'), radarSeries);
    inner.querySelector('#btn-close-modal').addEventListener('click', closeModal);
    inner.querySelectorAll('[data-modal-ing]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.ingredientFilter = btn.getAttribute('data-modal-ing');
        closeModal();
        switchTab('cards');
        renderAll();
      });
    });
  }

  // ==========================================================================
  // NAVIGATION & BOOT
  // ==========================================================================
  function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('.tab-btn').forEach(btn => {
      const on = btn.getAttribute('data-tab') === tabId;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    document.querySelectorAll('.tab-panel').forEach(panel => {
      panel.classList.toggle('active', panel.id === 'tab-' + tabId);
    });
    renderActiveTab();
    renderCompareTray();
  }

  function renderActiveTab() {
    const filtered = getFilteredMenus();
    if (state.activeTab === 'overview') renderOverviewTab(filtered);
    else if (state.activeTab === 'cards') renderCardsTab(filtered);
    else if (state.activeTab === 'matrix') renderMatrixTab(filtered);
    else if (state.activeTab === 'ingredients') renderIngredientsTab();
    else if (state.activeTab === 'compare') renderCompareTab();
  }

  function renderAll() {
    renderFilterControls();
    renderActiveTab();
    renderCompareTray();
  }

  function resetAllFilters() {
    state.search = '';
    state.category = 'ALL';
    state.status = 'ALL';
    state.plantBased = false;
    state.hasSpices = false;
    state.highProtein = false;
    state.ingredientFilter = null;
    document.getElementById('global-search').value = '';
    renderAll();
  }

  function downloadJSON() {
    const blob = new Blob([JSON.stringify(DATA, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rejuve-indonesia-menu-verified.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Downloaded rejuve-indonesia-menu-verified.json.');
  }

  function initEvents() {
    const themeBtn = document.getElementById('btn-theme-menu');
    const themePop = document.getElementById('theme-popover');

    function setThemePopover(open) {
      themePop.classList.toggle('open', open);
      themeBtn.setAttribute('aria-expanded', String(open));
    }

    themeBtn.addEventListener('click', evt => {
      evt.stopPropagation();
      setThemePopover(!themePop.classList.contains('open'));
    });

    themePop.addEventListener('click', evt => {
      const item = evt.target.closest('[data-theme-choice]');
      if (!item) return;
      applyThemeChoice(item.getAttribute('data-theme-choice'), true);
      setThemePopover(false);
    });

    document.addEventListener('click', evt => {
      if (themePop.classList.contains('open') && !themePop.contains(evt.target) && evt.target !== themeBtn) {
        setThemePopover(false);
      }
    });

    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (state.themeChoice === 'system') applyThemeChoice('system', true);
      });
    }

    document.getElementById('btn-download-json').addEventListener('click', downloadJSON);

    document.getElementById('btn-toggle-method').addEventListener('click', function () {
      const panel = document.getElementById('method-panel');
      const open = panel.classList.toggle('open');
      this.setAttribute('aria-expanded', String(open));
      document.getElementById('method-chevron').style.transform = open ? 'rotate(180deg)' : '';
    });

    const searchInput = document.getElementById('global-search');
    searchInput.addEventListener('input', () => {
      state.search = searchInput.value;
      renderAll();
    });
    document.getElementById('btn-clear-search').addEventListener('click', () => {
      state.search = '';
      searchInput.value = '';
      searchInput.focus();
      renderAll();
    });

    document.getElementById('status-filter-group').addEventListener('click', evt => {
      const btn = evt.target.closest('[data-status]');
      if (!btn) return;
      state.status = btn.getAttribute('data-status');
      renderAll();
    });

    document.getElementById('chip-plant').addEventListener('click', () => { state.plantBased = !state.plantBased; renderAll(); });
    document.getElementById('chip-spices').addEventListener('click', () => { state.hasSpices = !state.hasSpices; renderAll(); });
    document.getElementById('chip-protein').addEventListener('click', () => { state.highProtein = !state.highProtein; renderAll(); });

    document.getElementById('category-pills').addEventListener('click', evt => {
      const btn = evt.target.closest('[data-cat]');
      if (!btn || btn.disabled) return;
      const cat = btn.getAttribute('data-cat');
      state.category = (state.category === cat && cat !== 'ALL') ? 'ALL' : cat;
      renderAll();
    });

    document.getElementById('btn-reset-filters').addEventListener('click', resetAllFilters);

    document.querySelector('.tabs-nav').addEventListener('click', evt => {
      const btn = evt.target.closest('[data-tab]');
      if (!btn) return;
      switchTab(btn.getAttribute('data-tab'));
    });

    document.getElementById('overview-bar-mode').addEventListener('click', evt => {
      const btn = evt.target.closest('[data-barmode]');
      if (!btn) return;
      state.overviewBarMode = btn.getAttribute('data-barmode');
      document.querySelectorAll('#overview-bar-mode .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderOverviewBars(getFilteredMenus());
    });

    document.getElementById('card-sort-field').addEventListener('change', evt => {
      const v = evt.target.value;
      state.cardSortField = v;
      state.cardSortDir = (v === 'name') ? 'asc' : 'desc';
      renderCardsTab(getFilteredMenus());
    });

    document.getElementById('btn-sort-dir').addEventListener('click', () => {
      state.cardSortDir = state.cardSortDir === 'asc' ? 'desc' : 'asc';
      renderCardsTab(getFilteredMenus());
    });

    document.getElementById('sankey-mode-group').addEventListener('click', evt => {
      const btn = evt.target.closest('[data-sankey]');
      if (!btn) return;
      state.sankeyMode = btn.getAttribute('data-sankey');
      document.querySelectorAll('#sankey-mode-group .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderSankeySVG();
    });

    document.getElementById('ing-search-input').addEventListener('input', evt => {
      state.ingSearch = evt.target.value;
      renderIngredientList();
    });

    document.getElementById('ing-sort-group').addEventListener('click', evt => {
      const btn = evt.target.closest('[data-ingsort]');
      if (!btn) return;
      state.ingSort = btn.getAttribute('data-ingsort');
      document.querySelectorAll('#ing-sort-group .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderIngredientList();
    });

    document.getElementById('ing-bars-grid').addEventListener('click', evt => {
      const btn = evt.target.closest('[data-pick-ing]');
      if (!btn) return;
      state.selectedIngredient = btn.getAttribute('data-pick-ing');
      renderIngredientList();
      renderIngredientDetail();
      renderSankeySVG();
    });

    document.getElementById('btn-reset-compare-default').addEventListener('click', () => {
      state.compareIds = DEFAULT_COMPARE_IDS.filter(id => MENU_BY_ID[id]);
      renderCompareTab();
      renderCompareTray();
    });

    document.getElementById('goal-presets-grid').addEventListener('click', evt => {
      const btn = evt.target.closest('[data-preset-id]');
      if (!btn) return;
      const preset = GOAL_PRESETS.find(p => p.id === btn.getAttribute('data-preset-id'));
      if (!preset) return;
      state.goalPreset = preset.id;
      state.goalPillars = [...preset.pillars];
      state.goalWeights = Object.assign({}, preset.weights);
      state.goalDiet = Object.assign({}, preset.diet);
      renderGoalFinder();
    });

    document.getElementById('goal-pillar-checks').addEventListener('change', evt => {
      const cb = evt.target;
      if (cb.type !== 'checkbox') return;
      state.goalPreset = null;
      if (cb.checked) {
        if (!state.goalPillars.includes(cb.value)) state.goalPillars.push(cb.value);
      } else {
        state.goalPillars = state.goalPillars.filter(k => k !== cb.value);
      }
      state.goalWeights = {};
      state.goalPillars.forEach(k => { state.goalWeights[k] = 3; });
      renderGoalFinder();
    });

    document.getElementById('goal-diet-filters').addEventListener('click', evt => {
      const btn = evt.target.closest('[data-goaldiet]');
      if (!btn) return;
      const k = btn.getAttribute('data-goaldiet');
      state.goalDiet[k] = !state.goalDiet[k];
      renderGoalFinder();
    });

    document.getElementById('btn-go-compare').addEventListener('click', () => {
      switchTab('compare');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.getElementById('btn-clear-compare').addEventListener('click', () => {
      state.compareIds = [];
      renderCompareTray();
      if (state.activeTab === 'cards') renderCardsTab(getFilteredMenus());
      if (state.activeTab === 'compare') renderCompareTab();
    });

    document.getElementById('tray-chips').addEventListener('click', evt => {
      const btn = evt.target.closest('[data-remove-compare]');
      if (!btn) return;
      toggleCompare(btn.getAttribute('data-remove-compare'));
    });

    document.addEventListener('click', evt => {
      const ingBtn = evt.target.closest('[data-ing-filter]');
      if (ingBtn) {
        evt.stopPropagation();
        const name = ingBtn.getAttribute('data-ing-filter');
        state.ingredientFilter = (state.ingredientFilter === name) ? null : name;
        renderAll();
        return;
      }

      const compBtn = evt.target.closest('[data-toggle-compare]');
      if (compBtn) {
        evt.stopPropagation();
        toggleCompare(compBtn.getAttribute('data-toggle-compare'));
        return;
      }

      const modalTrigger = evt.target.closest('[data-open-modal]');
      if (modalTrigger) {
        openModal(modalTrigger.getAttribute('data-open-modal'));
      }
    });

    const backdrop = document.getElementById('menu-modal');
    backdrop.addEventListener('click', evt => {
      if (evt.target === backdrop) closeModal();
    });

    document.addEventListener('keydown', evt => {
      if (evt.key === 'Escape') {
        if (state.modalMenuId) closeModal();
        else if (themePop.classList.contains('open')) setThemePopover(false);
      }
    });
  }

  (function boot() {
    let saved = 'system';
    try {
      const v = localStorage.getItem('satung-theme');
      if (v === 'light' || v === 'dark') saved = v;
    } catch (e) {}
    applyThemeChoice(saved, false);

    const meta = DATA.metadata;
    document.getElementById('fact-total-menus').textContent = meta.total_menus;
    document.getElementById('fact-categories').textContent = meta.total_categories;
    document.getElementById('fact-pillars').textContent = meta.total_benefit_pillars;
    document.getElementById('fact-ingredients').textContent = meta.unique_ingredients_tracked;

    const avail = meta.availability_counts || {};
    document.getElementById('fact-availability-note').textContent =
      `${avail['Active'] || 0} active, ${avail['Seasonal / limited'] || 0} seasonal, ${avail['Archive / legacy'] || 0} archive`;

    populateSortFields();
    initEvents();
    renderAll();
  })();
})();
</script>
</body>
</html>
"""


def build() -> None:
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"Dataset not found: {DATA_PATH}")

    with DATA_PATH.open("r", encoding="utf-8") as f:
        data = json.load(f)

    embedded_json = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    embedded_json = (
        embedded_json
        .replace("</", "<\\/")
        .replace("\u2028", "\\u2028")
        .replace("\u2029", "\\u2029")
    )

    if "%%REJUVE_DATA_JSON%%" not in HTML_TEMPLATE:
        raise RuntimeError("Placeholder %%REJUVE_DATA_JSON%% missing from template.")

    final_html = HTML_TEMPLATE.replace("%%REJUVE_DATA_JSON%%", embedded_json, 1)

    ext_refs = re.findall(r'<(?:script|link|img)[^>]+(?:src|href)=["\']https?://', final_html, flags=re.I)
    if ext_refs:
        raise RuntimeError(f"External CDN references detected: {ext_refs}")

    FAVICON_PATH.write_text(FAVICON_SVG, encoding="utf-8")
    OUTPUT_PATH.write_text(final_html, encoding="utf-8")

    print(f"Built: {OUTPUT_PATH}")
    print(f"Built: {FAVICON_PATH}")
    print(f"  - Embedded menus : {data['metadata']['total_menus']}")
    print(f"  - Embedded JSON  : {len(embedded_json.encode('utf-8')):,} bytes")
    print(f"  - index.html size: {OUTPUT_PATH.stat().st_size:,} bytes")
    print(f"  - External CDNs  : 0 (offline-ready + local ALLO font)")


if __name__ == "__main__":
    build()
