Bus Duty Tracker is an internal Next.js app to track school bus duty assignments.

## Getting Started

### 1) Install dependencies

```bash
npm install
```

### 2) Configure environment variables

Copy `.env.example` to `.env.local` and fill in your Supabase values:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

### 3) Create database tables and seed data

Run the SQL in these files inside Supabase:

- `supabase/schema.sql`
- `supabase/seed.sql`

### 4) Run the development server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### Verify Supabase connection (optional)

```bash
npm run test:supabase
```

## Deploying to Vercel

1. Push the repo to GitHub.
2. Create a new Vercel project from the repo.
3. Add the same Supabase environment variables in Vercel.
4. Deploy.

See Next.js deployment docs if you need more details.
