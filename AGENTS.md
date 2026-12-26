# Rules for agents

- This is a **non-clinical** tool. Never add features that calculate, suggest or check doses, detect interactions, diagnose or give treatment advice. Doses are copied by the user from the prescription and stored as entered (UK MHRA medical-device boundary).
- Data is **local-first**: IndexedDB via Dexie, no backend, no analytics, no third-party requests with user data.
- UI text lives in `src/i18n/messages.ts`; every key needs `en` and `pl`.
- Work on a branch and open a PR; never push to `main`. Run `npm run check` and `npm run test:e2e` before opening a PR.
