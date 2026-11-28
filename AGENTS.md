# AGENTS.md

## Commands

- `npm run dev` — start Next.js dev server (`http://localhost:3000`)
- `npm run build` — production build (`next build`)
- `npm run lint` — run ESLint (`eslint .`)
- `npm run typecheck` — run TypeScript compiler check (`tsc --noEmit`)
- `npm run test` — run Vitest integration tests (`vitest run`, requires `.env.local` with `DATABASE_URL`)
- `npm run check` — run all deterministic checks (`typecheck`, `lint`, `test`)
- `npm run db:generate` — generate Drizzle SQL migrations
- `npm run db:push` — push Drizzle schema directly to Neon
- `npm run db:migrate` — apply SQL migrations in `drizzle/`
- `npm run db:seed` — seed award categories and initial steward allowlist (`lib/db/seed.ts`)

## Project Docs

- Domain terms & banned synonyms: `GLOSSARY.md`
- Coding conventions & patterns: `CODING_STANDARDS.md`
- Architecture decisions: `docs/adr/`
- Brand & visual tokens: `docs/BRAND_GUIDELINES.md`
