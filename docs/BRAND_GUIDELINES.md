# KAHANNI — Brand Identity & Design System Guidelines

**Version:** 1.0  
**Batch:** CSE ’29 (2025–2029 B.Tech CSE) · TKM College of Engineering, Kollam  
**Document Owner:** KAHANNI Design & Engineering  
**Status:** Active

---

## 1. Brand Overview

### 1.1 Name & Meaning
**KAHANNI** (*"story"* / *"tale"*) is the official batch identity for the CSE ’29 (2025–2029 B.Tech Computer Science & Engineering) cohort of TKM College of Engineering. The name anchors the digital memory book as a living chronicle—capturing people, milestones, photographs, inside jokes, and letters to future selves.

### 1.2 Brand Positioning & Voice
- **Essence:** Warm, nostalgic, human, and enduring—like a well-loved physical scrapbook preserved digitally.
- **Tone of Voice:** Affectionate, grounded, slightly poetic, and never corporate or clinical.
- **Primary Tagline:** *One batch. A thousand stories.*
- **Secondary Signatures:**
  - *CSE ’29 MEMORY BOOK* (Header subtitle)
  - *CSE ’29 · B.TECH · TKMCE* (Footer & legal line)
  - *— where our story began.* (Cinematic walk-in entrance reveal)

---

## 2. Logo System — "The Leaf-Nib Quill"

### 2.1 Concept & Symbolism
The **KAHANNI** emblem fuses two core symbols into a single negative-space mark:
1. **The Olive Leaf (`#526B50`):** Represents four years of growth, TKMCE's lush Kollam campus, and the tradition of pressing a leaf inside a cherished notebook.
2. **The Fountain-Pen Nib & Ink Flourish (`#A65E3F`):** The leaf's central negative-space midrib forms a classic fountain-pen slit and breather hole tapering to a nib tip, releasing a terracotta ink drop and a delicate calligraphic stroke—symbolizing the batch writing its own *Kahanni*.

### 2.2 Geometric Construction
- **Canonical Artboard:** `viewBox="0 0 64 64"` (1:1 square ratio, centered on `x = 32`).
- **True Negative Space:** The central vein and nib breather hole are cut out using `fill-rule="evenodd"` so the mark adapts transparently to any background surface without halo artifacts.
- **Engineering Source of Truth:**
  - Inline React SVG component: `components/kahanni-logo.tsx`
  - App Router vector favicon: `app/icon.svg`

### 2.3 Approved Variants

| Variant | Prop / Asset | Leaf Fill | Ink Accent | Approved Surface |
|---|---|---|---|---|
| **Primary (Light Surface)** | `<KahanniLogo tone="default" />` | `#526B50` (Olive) | `#A65E3F` (Terracotta Clay) | Warm Paper (`#F6EEDC`), Cream (`#FFFAF0`), Sand (`#EEE1C9`) |
| **Reversed (Dark Surface)** | `<KahanniLogo tone="light" />` | `#D9C8A9` (Warm Parchment) | `#E5A382` (Soft Terracotta) | Dark Footer (`#2F231B`), Cinema Vignette Overlays |
| **App Icon / Favicon** | `app/icon.svg` | `#526B50` on `#F6EEDC` tile (`rx="14"`) | `#A65E3F` + `#D9B98C` border | Browser tabs, bookmarks, OS shortcuts |

### 2.4 Sizing & Clearspace Standards
- **Header Navigation Badge:** `28px` mark centered inside a `42px × 42px` circular frame (`.brand-mark`).
- **Hero Signature:** `30px` inline alongside the `KAHANNI` wordmark.
- **Footer Lockup:** `34px` (`tone="light"`) paired with stacked wordmark and batch metadata.
- **Subpage Header Lockup:** `26px` inline with `KAHANNI · CSE ’29`.
- **Minimum Size:** Never render the standalone SVG below `16px` (favicon) or `20px` (UI chrome).
- **Clearspace:** Maintain at least `25%` of the mark's width as unobstructed breathing room around the emblem.

### 2.5 Logo Usage Don'ts
- **Do not** stretch, skew, or alter the 1:1 aspect ratio.
- **Do not** recolor the emblem with neon, pure black (`#000000`), or off-palette hues.
- **Do not** apply heavy drop shadows, outer glows, or 3D bevels.
- **Do not** rotate the Leaf-Nib Quill off its vertical axis.
- **Do not** replace the transparent negative-space vein with an opaque white fill.

---

## 3. Color Palette

All surfaces and components derive from the root CSS custom properties in `app/globals.css`.

### 3.1 Core Tokens

| Token | CSS Variable | Hex | RGB | Role |
|---|---|---|---|---|
| **Warm Paper** | `--paper` | `#F6EEDC` | `246, 238, 220` | Primary page canvas & header backdrop |
| **Deep Paper** | `--paper-deep` | `#EEE1C9` | `238, 225, 201` | Secondary bands, photo placeholders, subtle depth |
| **Sand** | `--sand` | `#D9B98C` | `217, 185, 140` | Selection highlight, scrapbook tape, warm dividers |
| **Terracotta Clay** | `--clay` | `#A65E3F` | `166, 94, 63` | Primary CTAs, italic emphasis, logo ink accent |
| **Deep Clay** | `--clay-dark` | `#87452F` | `135, 69, 47` | Hover states, eyebrows, accessible accent text |
| **Campus Olive** | `--olive` | `#526B50` | `82, 107, 80` | Primary logo leaf, stickers, checklist ticks |
| **Warm Ink** | `--ink` | `#34312D` | `52, 49, 45` | Primary body copy & headings |
| **Muted Sepia** | `--muted` | `#655B4E` | `101, 91, 78` | Captions, metadata, secondary labels |
| **Hairline** | `--line` | `rgba(76, 59, 43, 0.16)` | — | Structural borders & section dividers |

### 3.2 Contrast & Accessibility Rules
- Primary body text (`#34312D`) on Warm Paper (`#F6EEDC`) exceeds **WCAG AAA** contrast (`11.2:1`).
- Primary buttons (`#FFF8EF` text on `#A65E3F` / `#87452F`) meet **WCAG AA** for bold UI labels.
- Never place `--sand` (`#D9B98C`) text directly on `--paper` (`#F6EEDC`); reserve `--sand` for borders, tape accents, or dark-surface highlights.

---

## 4. Typography System

Fonts are loaded via `next/font/google` in `app/layout.tsx` and exposed as CSS variables in `app/globals.css`.

| Role | Font Family | CSS Variable | Weight / Tracking | Usage |
|---|---|---|---|---|
| **Brand Wordmark (Signature Script)** | Dancing Script (`Kahanni`) | `--brand-script` | `700`, tight `0.01em` tracking, Title Case (`Kahanni`) | Header wordmark, hero signature, scroll entrance reveal, subpage & footer lockups |
| **Display Headlines** | Playfair Display | `--display` | `500–600`, `-0.025em` tracking | Hero `h1`, section `h2`, editorial titles |
| **Body & UI** | DM Sans | `--body` | `400–700`, `16px / 1.6` | Paragraphs, navigation, buttons, uppercase eyebrows (`0.14em` tracking) |
| **Handwritten Scrapbook** | Caveat | `--hand` | `400–600`, `19px–34px` | Polaroid captions, entrance footnotes, closing doodle, hero checklist |
| **Malayalam Support** | Noto Serif Malayalam | `--malayalam` | `400–700` | Optional Malayalam copy or batch quotes |

> **Script Rule:** Always render the `Kahanni` wordmark in **Title Case** (`Kahanni`, never all-caps `KAHANNI`) with near-zero letter-spacing (`0.01em`) so cursive strokes connect naturally.

---

## 5. Surface, Layout & Motion Standards

### 5.1 Tactile Scrapbook Language
- **Paper Grain & Dot Matrix:** Hero uses subtle fractal-noise SVG texture (`mix-blend-mode: multiply`); Memory Lane uses an `8px` sepia dot grid.
- **Polaroid Framing:** Cream card border (`#FFFDF7` with `#D8CFBD` edge), generous bottom caption margin (`34px`), gentle hand-placed tilts (`-7deg` to `+6deg`), and translucent sand masking tape.
- **Editorial Borders:** Hairline `1px` warm borders (`var(--line)`) and restrained border radii (`4px–6px` for cards/buttons, `50%` for circular stamps and badges).

### 5.2 Motion & Accessibility
- **Library:** Framer Motion (`framer-motion`).
- **Reduced Motion:** All animated sections (`TkmScrollEntrance`, `Hero`) must respect `useReducedMotion()` and provide a calm, static fallback without hiding content.
- **GPU-Only Transforms:** Scroll-linked reveals animate only `opacity`, `y`, and `scaleX`.

---

## 6. Engineering Reference

| Asset / File | Purpose |
|---|---|
| `components/kahanni-logo.tsx` | Single source of truth for the **KAHANNI** Leaf-Nib Quill SVG |
| `app/icon.svg` | Vector favicon rendered in browser tabs |
| `app/layout.tsx` | Root font variables and global SEO metadata |
| `app/globals.css` | Design tokens, typography rules, and responsive layout system |
| `components/site-header.tsx` | Sticky navigation bar with circular logo badge + `KAHANNI` lockup |
| `components/tkm-scroll-entrance.tsx` | Full-bleed scroll walk-in with Beat 2 `KAHANNI` reveal |
| `components/hero.tsx` | Homepage hero with `KAHANNI` signature and polaroid collage |
| `components/footer.tsx` | Dark-surface footer with `tone="light"` logo lockup |
| `components/collection-page.tsx` | Shared subpage shell header (`KAHANNI · CSE ’29`) |
| `app/people/[slug]/page.tsx` | Individual student profile header (`KAHANNI · CSE ’29`) |
