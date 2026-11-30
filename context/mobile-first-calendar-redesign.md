# Mobile-first calendar redesign

## Goal

Make the calendar the clear, usable primary experience on a phone. The application is mobile-first at every viewport size. The design should follow the interaction rhythm of iPhone Calendar: scan a full month, tap a date, then manage that day below the grid.

## Mobile calendar

- Show the complete month in a compact seven-column grid starting on Monday.
- Provide previous-month, next-month, and Today controls in a compact calendar header.
- A current-day treatment and a selected-day treatment must be visually distinct.
- Each open weekday displays exactly two small, color-coded badges, stacked vertically with no AM/PM labels:
  - Top badge is the Morning assignment.
  - Bottom badge is the Afternoon assignment.
  - An assignment is represented by the first letter of the person's first name only. This must continue to work when names use the `First Last` format.
  - Two matching letters mean the same person is assigned to both sessions; different letters mean different people are assigned.
- Keep a person's color stable anywhere their assignment appears, so the month can be scanned quickly.
- Empty assignments are visually distinguishable from assigned ones without adding text labels to the grid.
- Weekends and closure days are visually muted. Closure days cannot be selected for editing or assigned.

## Selected-day editing

- Tapping an open date selects it and displays an inline panel directly below the calendar.
- The panel identifies the selected date and contains two large, accessible rows labeled Morning and Afternoon.
- Tapping a row opens a focused picker containing Unassigned, main teachers, and substitutes.
- Selecting a person, or Unassigned, updates the relevant assignment using the existing persistence flow and refreshes both the selected-day panel and its calendar badge.
- Loading, saving, and error states must remain clear and must not make the calendar layout jump.

## Navigation and responsive layout

- Replace the current header links with fixed bottom navigation for Calendar, Stats, and Settings.
- Reserve bottom safe-area space so page content is never obscured by the navigation.
- Use touch targets of at least 44 by 44 CSS pixels for interactive controls.
- Do not allow horizontal page scrolling at 320px, 375px, or 430px viewport widths.
- On wider screens, display the same mobile interface in a centered, bounded application frame. Do not introduce a separate desktop layout, desktop navigation, or desktop-specific calendar behavior.
- Apply the same mobile-safe spacing and full-width control treatment to Stats and Settings at every viewport size.
- Move substitute creation out of the calendar screen so the primary screen remains focused on schedule scanning and editing.

## Acceptance criteria

- At the target mobile widths, the complete month is visible and calendar assignments are readable without horizontal scrolling.
- A day with Morning Randy and Afternoon Daniela displays `R` above `D`; Morning Randy and Afternoon Randy displays `R` above `R`.
- The two badge positions remain consistently ordered as Morning then Afternoon.
- Selecting an open date exposes both assignments in the inline editor and changes persist after refresh.
- Closed days and weekends cannot be edited.
- Month navigation and Today select and display the correct month and date state.
- Keyboard focus remains visible and editing controls have accessible names.
- On wide screens, the app stays in its centered mobile frame and retains the same bottom navigation, controls, and interactions as on a phone.
