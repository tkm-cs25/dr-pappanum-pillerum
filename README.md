# KAHANNI — Digital Memory Book

A scrapbook-inspired Next.js App Router foundation for the CSE ’29 (2025–2029 B.Tech CSE) batch of TKM College of Engineering.

## Current build

Stage 1–2 foundation: design tokens, typography, shared navigation/section/card/footer components, and a complete responsive homepage concept. Route shells are included for the planned sections and individual student profiles. The current student names, award examples, and project tiles are clearly demo placeholders. The photography uses generic Unsplash images only as layout stand-ins; replace them with batch-approved photographs before launch.

The community, upload, voting, authentication, and admin publishing flows are intentionally not simulated. They require the Supabase integration and moderation rules in later stages.

## Stack

- Next.js 15 App Router + TypeScript
- Tailwind CSS 4 (with a detailed custom CSS design system)
- Framer Motion
- Lucide React
- Supabase dependencies and environment placeholders (integration comes after UI approval)

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Brand Identity & Design System

Full company-standard brand and design documentation is maintained in [`docs/BRAND_GUIDELINES.md`](docs/BRAND_GUIDELINES.md).

### Batch Identity — KAHANNI
- **Name**: **KAHANNI** (CSE ’29 · 2025–2029 B.Tech CSE Batch, TKM College of Engineering, Kollam)
- **Logo ("The Leaf-Nib Quill")**: An olive-green leaf (`#526B50`) whose negative-space central vein forms a fountain-pen nib above a terracotta clay (`#A65E3F`) ink dot and calligraphic flourish—symbolizing growth, TKMCE's green campus, and writing our shared story.
- **Reusable SVG Component**: `components/kahanni-logo.tsx` (`<KahanniLogo size={40} tone="default" | "light" />`)
- **Vector Favicon**: `app/icon.svg` (automatically served by Next.js App Router)

### Design Tokens
- Paper: `#F6EEDC` (`--paper`) / `#EEE1C9` (`--paper-deep`)
- Sand: `#D9B98C` (`--sand`)
- Terracotta Clay: `#A65E3F` (`--clay`) / `#87452F` (`--clay-dark`)
- Olive: `#526B50` (`--olive`)
- Ink: `#34312D` (`--ink`) / `#655B4E` (`--muted`)

### Typography
- **Brand Wordmark**: Dancing Script (`--font-brand` / `--brand-script`) — Title Case `Kahanni`
- **Display Headlines**: Playfair Display (`--font-display`)
- **Body / UI**: DM Sans (`--font-body`)
- **Handwritten Notes & Captions**: Caveat (`--font-hand`)
- **Malayalam Script Support**: Noto Serif Malayalam (`--font-malayalam`)

## Next stages

1. Add the route pages and shared page shell.
2. Add real student profiles and albums.
3. Integrate Supabase Auth, PostgreSQL, Storage, and RLS policies.
4. Build moderated community flows and admin RBAC.
5. Add automated tests, accessibility checks, and Vercel deployment config.

Never put `SUPABASE_SERVICE_ROLE_KEY` in a `NEXT_PUBLIC_` variable or client bundle.
