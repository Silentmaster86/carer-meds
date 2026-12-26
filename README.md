# Carer Meds

A local-first Progressive Web App for people who look after someone else's medicines. A carer keeps a list of medicines for each person (Mum, Dad, a client), sees when each one runs out and when to order the repeat prescription, logs pharmacy collections, adds reorder reminders to the phone calendar and prints a medicine list for the GP.

**Live app:** https://carer-meds.netlify.app (open it on a phone and choose *Add to Home screen*)

**Not a medical device.** The app does not give medical advice, check interactions or calculate doses. It only stores what the user copies from the prescription label and does stock-keeping arithmetic on it.

| Today (phone) | Pharmacy collection | Calendar | List for the GP |
|---|---|---|---|
| ![Today screen on a phone](docs/screenshots/mobile-today.png) | ![Recording a pharmacy collection](docs/screenshots/mobile-collection.png) | ![Calendar of reorder and run-out dates](docs/screenshots/mobile-calendar.png) | ![Medicine list for the GP](docs/screenshots/mobile-gp-list.png) |

![Today screen on a desktop](docs/screenshots/desktop-today.png)

## The problem

In the UK the NHS App already lets a patient order their own repeat prescriptions. The gap is the carer: an adult child or a care worker who manages medicines for several people, each with a different GP surgery and pharmacy. They keep track with boxes on a shelf, notes and memory, and the usual failure is noticing too late that a box is nearly empty, when the surgery needs 2–3 working days to issue the next prescription.

Carer Meds answers three questions for every medicine: *how much is left today, when does it run out, and when do I have to order the next prescription?*

## What it does

- **People and medicines:** name, GP surgery and pharmacy for each person; medicine name, strength, form, units per day, stock and reorder lead time, as written on the label.
- **Today:** every medicine grouped into *reorder now*, *reorder in the next 7 days* and *enough stock*.
- **Pharmacy collection:** enter the units collected; the app adds them to the stock estimated for that day and keeps a history.
- **Calendar and `.ics` export:** upcoming reorder and run-out dates by month, and a calendar file with a 9:00 reminder on each reorder date, created in the browser.
- **List for the GP:** a printable table of a person's medicines (or "Save as PDF").
- **Offline and installable:** works without a connection after the first visit and can be added to the home screen.
- **English and Polish** interface.

## How the dates are worked out

- **Runs out on** = date the stock was counted + whole days the stock covers (`floor(stock ÷ units per day)`, capped at 100 years).
- **Order repeat prescription by** = run-out date − the reorder lead time set for that medicine (0–60 days).
- **Status:** *out of stock* from the run-out date, *reorder now* from the reorder date, *reorder soon* within 7 days of it, otherwise *enough stock*.
- **Pharmacy collection:** the estimated stock on the collection day plus the units collected becomes the new stock count.
- **`.ics` file:** one all-day event per medicine on its reorder date (or today if that date has passed) with a 9:00 reminder and a stable `UID`, so importing the file again updates the events instead of duplicating them.

All date maths uses UTC calendar dates (`YYYY-MM-DD`), so time zones and clock changes never move a date. These are stock-keeping estimates from the numbers the user entered, not clinical advice.

## Key decisions

- **Local-first, no backend.** Health data is special-category data under UK GDPR. Keeping it in the browser's IndexedDB (via Dexie) means there is no server to breach, no account and no consent flow for data processing. The trade-off is no sync between devices and no push notifications, which is why reminders go through the phone's own calendar.
- **Non-clinical by design.** Software that calculates or recommends doses is a medical device under UK MHRA rules. The app stores doses exactly as entered and never suggests, checks or changes them; this rule is written into [`AGENTS.md`](AGENTS.md) so every contributor (human or AI) follows it.
- **Pure functions for the arithmetic.** Forecasts (`src/db/stock.ts`), calendar entries (`src/db/calendar.ts`) and the `.ics` writer (`src/db/ics.ts`) are plain functions with unit tests for month, year and DST boundaries, fractional daily amounts and text escaping.
- **Transactions for stock changes.** A pharmacy collection reads the medicine, writes the history record and updates the stock in one Dexie transaction; deleting a person removes their medicines and collections in one transaction too.
- **Locale-aware numbers.** `1,5` in Polish and `1.5` in English are both one and a half; `1,024` in English is a thousand and twenty-four.
- **Strict security headers.** The production Content Security Policy allows only the app's own origin, with no inline scripts or styles and no third-party requests. The same headers are used by `vite preview`, so the end-to-end tests run under them.

## Quality

- **Unit and component tests** (Vitest + Testing Library + fake IndexedDB): validation, forecasts, repository transactions, `.ics` output and the main screens.
- **End-to-end tests** (Playwright) on desktop Chrome, Pixel 7 (Chrome) and iPhone 14 (WebKit/Safari): adding people and medicines, persistence after reload, language switching, deletion, Today and collections, calendar download, print layout, no horizontal scrolling on phones and no errors under the production CSP.
- **CI** (GitHub Actions) runs lint, unit tests, type check, build and all end-to-end tests on every pull request.

## How it was built

I worked as the tech lead of a small team of AI coding agents. Each stage was planned with me, implemented by an agent on its own branch and opened as a pull request. CI and an automated code review checked every PR; I reviewed the result, decided which review findings to fix or reject and merged.

| Stage | Scope |
|---|---|
| 1 | Project setup, CI, PWA, people and medicines |
| 2 | Run-out and reorder dates, "Today" screen, pharmacy collections |
| 3 | Calendar, `.ics` export, medicine list for the GP |
| 4 | Safari tests, mobile layout, security headers, deployment, this README |

## Privacy

All data is stored in the browser's IndexedDB on the user's device. There is no backend, no analytics and nothing is sent to a server. Clearing the browser's site data deletes it.

## Tech

React 19, TypeScript, Vite, React Router, Dexie (IndexedDB), vite-plugin-pwa (Workbox), Vitest + Testing Library, Playwright, oxlint, GitHub Actions, Netlify.

## Run locally

```bash
npm ci
npm run dev        # http://localhost:5173
npm run check      # lint, unit tests, type check and build
npx playwright install chromium webkit   # once
npm run test:e2e   # desktop, Android and iPhone browsers
```

## Deploy

The repository includes [`netlify.toml`](netlify.toml). On Netlify choose *Add new site → Import an existing project → GitHub → carer-meds*; the build settings are read from the file. The build also writes `_headers` (security and cache headers) and `_redirects` (single-page app routing) into `dist`.
