# Repository Guidelines

## Project Structure & Module Organization

- `app/` contains Next.js App Router pages. The calendar is in `app/page.tsx`; `/settings` and `/stats` have separate pages. Shared styling lives in `app/globals.css`.
- `lib/` holds reusable application integrations, currently the browser-side Supabase client in `lib/supabase/client.ts`.
- `supabase/migrations/` contains ordered SQL schema changes, and `supabase/seed.sql` provides seed data.
- `scripts/` contains operational checks such as `test-supabase.mjs`.
- `data/closure_days/` stores source holiday lists. Static web assets belong in `public/`.
- `SPEC.md` and `IMPLEMENTATION.md` describe product behavior and implementation decisions. Update them for material changes.

## Build, Test, and Development Commands

- `npm install`: install dependencies from `package-lock.json`.
- `npm run dev`: start the local Next.js server at `http://localhost:3000`.
- `npm run lint`: run ESLint with Next.js Core Web Vitals and TypeScript rules.
- `npm run build`: create a production build and catch type or rendering errors.
- `npm start`: serve the completed production build.
- `npm run test:supabase`: verify `.env.local` credentials and query the `person` table.
- `supabase migration up`: apply committed migrations to a local Supabase instance. Never run `supabase db push` without explicit user approval; prefer local Supabase for migration development and verification.

## Coding Style & Naming Conventions

Use TypeScript with strict checking, two-space indentation, and single quotation marks for string literals. Follow React conventions: PascalCase for components and types, camelCase for functions and variables, and uppercase names for module constants. Name routes with lowercase folders and database objects with `snake_case`. Prefer the `@/` alias for root imports. Run `npm run lint` before submitting changes; no formatter is configured.

## Testing Guidelines

No unit-test framework or coverage threshold is configured. For TypeScript, configuration, or dependency changes, run `npm run lint` and `npm run build`. For documentation or data-only changes, run only checks relevant to the modified files. Run `npm run test:supabase` when modifying queries, environment handling, migrations, or seed data. Manually verify affected calendar, settings, and stats flows at desktop and narrow mobile widths. If adding tests, colocate them as `*.test.ts` or `*.test.tsx` and add the runner command to `package.json`.

## Working Boundaries

Do not create branches, commits, tags, pushes, or pull requests unless the user explicitly requests it. The user handles Git operations by default.

## Security & Configuration

Keep Supabase values in `.env.local`; never commit credentials or service-role keys. Review SQL migrations carefully and favor additive, reversible schema changes.
