# Bus Duty Tracker – Implementation Plan

This file defines the order of features that must implemented.

Always:

- Read `SPEC.md` before starting any task
- Implement features strictly in this order
- Avoid adding functionality not listed here
- Keep solutions simple

---

## Phase 0 – Project Setup ✅ (completed)

Goal: working Next.js + Tailwind project.

Acceptance:

- App runs with `npm run dev`
- Routes exist:
  - `/`
  - `/stats`
  - `/settings`

- No errors

---

## Phase 1 – Database Foundation (Supabase) ✅ (completed)

### Feature 1.1 – Supabase setup

Tasks:

- Create Supabase client
- Add environment variables support
- Create SQL schema for:
  - Person
  - Trip
  - ClosureDay

- Add unique constraint on (date, period)

Acceptance:

- Tables created
- Local app can connect to Supabase
- Simple test query works

---

### Feature 1.2 – Seed initial data

Tasks:

- Insert:
  - Teacher A (main)
  - Teacher B (main)

Acceptance:

- Two main teachers exist in DB

---

## Phase 2 – Calendar UI (Frontend only) ✅ (completed)

### Feature 2.1 – Month calendar grid

Tasks:

- Month navigation (prev / next)
- Responsive grid
- Show days layout

Acceptance:

- Calendar renders correctly on mobile & desktop
- Month switching works

---

### Feature 2.2 – Trip slots UI

Tasks:

- Each day shows:
  - Morning slot
  - Afternoon slot

- Empty state visible

Acceptance:

- Slots visible for each open day

---

## Phase 3 – Assignments (CRUD) ✅ (completed)

### Feature 3.1 – Load assignments from DB

Tasks:

- Fetch trips for visible month
- Display assigned person name in slots

Acceptance:

- Existing assignments render correctly

---

### Feature 3.2 – Edit assignment

Tasks:

- Click slot → select person (modal or dropdown)
- Save to DB
- Update UI instantly

Acceptance:

- Can assign Teacher A/B
- Data persists after refresh

---

### Feature 3.3 – Substitutes support

Tasks:

- Create substitutes in DB (simple UI or temporary seed)
- Allow assigning substitutes

Acceptance:

- Substitutes selectable and stored

---

## Phase 4 – Closed Days ✅ (completed)

### Feature 4.1 – Manual closed days support

Tasks:

- Load ClosureDay from DB
- Gray out closed days
- Disable editing

Acceptance:

- Closed days blocked correctly

---

### Feature 4.2 – Import closed days

Tasks:

- Upload file (Academic_Calendar_YYYY-MM-DD format)
- Parse dates
- Store with academic year
- Show count imported

Acceptance:

- File import works
- Calendar reflects closures

---

## Phase 5 – Stats Page ✅ (completed)

### Feature 5.1 – Monthly stats

Tasks:

- Select month
- Compute:
  - Trips per person
  - Difference Teacher A vs B

Acceptance:

- Stats correct for sample data

---

## Phase 6 – Mobile-first calendar redesign ✅ (completed)

Tasks:

- Display the complete Monday-first month grid at every viewport size.
- Select an open day and edit Morning or Afternoon in an inline focused picker.
- Show stable, first-name-initial assignment badges, with visibly distinct empty slots.
- Use fixed bottom navigation and a centered mobile application frame on wide screens.
- Move substitute creation to Settings and retain responsive, full-width Settings controls.

Acceptance:

- Calendar assignments can be scanned and edited comfortably on a phone.
- Closed days and weekends remain non-editable.
- No horizontal page scrolling at narrow mobile widths.

---

## Phase 7 – Production

Tasks:

- Env vars for Supabase
- Deploy to Vercel
- Basic README usage instructions

Acceptance:

- Live URL works
- Data persists

---

## Global Rules

- No automatic scheduling
- No notifications
- No advanced auth
- No complex architecture
- No premature optimization
- Always prefer readability over flexibility
