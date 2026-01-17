# Bus Duty Tracker – Specification

## 1. Purpose

Internal web app to track and fairly distribute school bus trip supervision duties between two main teachers, with support for substitutes and school closure days.

Used by a small group of staff. Must be simple, fast, and mobile-friendly.

---

## 2. Users & Roles

### Main teachers

- Teacher A
- Teacher B

### Substitute teachers

- Zero or more
- Can be assigned to any trip

No complex permission system required initially.

---

## 3. Core Concepts

### Trip

A single supervision duty.

Each school day has up to **2 trips**:

- Morning
- Afternoon

Trips are tracked individually (not by day).

### Assignment

Each trip can be assigned to:

- Teacher A
- Teacher B
- A substitute teacher

### Closed day

A date when school is closed (holiday, vacation, weekend override). Summer vacation closed by default, starting on July 1st ends on August 31st.

On closed days:

- Trips cannot be created or edited
- Day is visually grayed out in the calendar

Closures vary by academic year.

---

## 4. Main Features

### 4.1 Calendar View (Main screen)

- Month view calendar
- The week starts on Monday
- Responsive (desktop + mobile)
- Each day shows:
  - Morning trip assignment
  - Afternoon trip assignment

Actions:

- Click a trip → assign/change responsible person
- Create/edit assignments for open school days only

Closed days:

- Gray background
- Not clickable / not editable

Weekends:

- Treated as closed by default

---

### 4.2 Assignment Rules

- Morning and afternoon trips are independent
- Same person may do both trips
- Substitutes allowed for any trip
- Editing is always allowed for past and future open days

No automatic balancing logic. Balance is computed from data.

---

### 4.3 Stats Page

Monthly statistics:

For selected month:

- Total trips per person
- Difference between Teacher A and Teacher B
- Count includes substitutes

Optional:

- Filter by month and academic year

Displayed as simple table.

---

### 4.4 Closed Days Management

Settings page or section:

- Upload academic calendar file (pdf)
- File contains dates when school is closed
- Closed days are highlighted in yellow
- Imported dates are stored with academic year
- App uses this data to block calendar days

MVP format example:

```
YYYY-MM-DD
YYYY-MM-DD
```

On import:

- Validate dates
- Ignore duplicates
- Show how many days imported

---

## 5. Data Model (Logical)

### Person

- id
- name
- type: "main" | "substitute"

### Trip

- id
- date (YYYY-MM-DD)
- period: "morning" | "afternoon"
- person_id (nullable)

Unique constraint:

- (date, period)

### ClosureDay

- id
- date
- academic_year (string, e.g. "2025-2026")

---

## 6. Tech Stack

Required:

- Next.js (App Router)
- TypeScript
- Tailwind CSS v4
- Supabase (Postgres + SDK)

Deployment:

- Vercel

---

## 7. UX Guidelines

- Clean and minimal UI
- Calendar is primary focus
- Few clicks to assign trips
- Works comfortably on phone
- No visual clutter
- Clear indication of:
  - Who is assigned
  - Closed days
  - Empty trips

---

## 8. Non-Goals (Out of Scope)

- Payroll calculations
- Notifications
- Automatic scheduling
- Advanced permissions
- Audit logs
- Multi-school support

---

## 9. Definition of Done (MVP)

- Calendar view works on desktop and mobile
- Trips can be assigned for morning & afternoon
- Substitutes supported
- Closed days block editing
- Monthly stats page works correctly
- Data persists in Supabase
- Deployed on Vercel

---

## 10. Development Rules

- Keep implementation simple
- No over-engineering
- No unnecessary abstractions
- Prefer clarity over flexibility
- Follow this spec strictly unless explicitly changed
