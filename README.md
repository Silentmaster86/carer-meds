# Carer Meds

A local-first Progressive Web App for people who look after someone else's medicines. Keep a list of medicines for each person you care for, record how much is left, see when each runs out and when to reorder a repeat prescription, log pharmacy collections, add reorder reminders to a phone calendar and print a medicine list for the GP.

**Not a medical device.** The app does not give medical advice, check interactions or calculate doses. It only stores what the user copies from the prescription.

## Status

Stage 3 of 4: people and medicines, run-out and reorder dates, a "Today" screen, pharmacy collections, a calendar with `.ics` export, a printable medicine list for the GP, offline storage, English and Polish UI, installable PWA.

## How the dates are worked out

- **Runs out on** = date the stock was counted + whole days the stock covers (`floor(stock ÷ units per day)`).
- **Order repeat prescription by** = run-out date − the reorder lead time set for that medicine (0–60 days).
- **Status:** *out of stock* from the run-out date, *reorder now* from the reorder date, *reorder soon* within 7 days of it, otherwise *enough stock*.
- **Pharmacy collection:** the estimated stock on the collection day plus the units collected becomes the new stock count.

The `.ics` file is generated in the browser: one all-day event per medicine on its reorder date (or today if that date has passed) with a 9:00 reminder. Nothing is uploaded.

These are stock-keeping estimates from the numbers the user entered, not clinical advice.

| Stage | Scope |
|---|---|
| 1 | Project setup, CI, PWA, people and medicines |
| 2 | Run-out and reorder dates, "Today" screen, pharmacy collections |
| 3 | Calendar, `.ics` export, medicine list for the GP |
| 4 | Mobile testing, deployment, case-study README |

## Privacy

All data is stored in the browser's IndexedDB on the user's device. There is no backend and nothing is sent to a server. Clearing browser data deletes it.

## Tech

React 19, TypeScript, Vite, React Router, Dexie (IndexedDB), vite-plugin-pwa, Vitest + Testing Library, Playwright (desktop and mobile), GitHub Actions.

## Run locally

```bash
npm ci
npm run dev        # http://localhost:5173
npm run check      # lint, unit tests, type check and build
npm run test:e2e   # Playwright (needs `npx playwright install chromium` once)
```
