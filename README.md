# Jaga — Community Health Screening Appointment Platform

A community screening **event-discovery and appointment-management** web application. The scope is event details, capacity-controlled bookings, cancellations, organizer administration, and reminders — **not** diagnosis or clinical record storage.

## Status
This repository contains a fresh implementation starter reconstructed from the project specification. It is **not** a transfer of the separate ChatGPT Work project's source code (that source was not available in this chat). Demo mode is usable without cloud credentials; Firebase deployment requires configuration and testing.

## Local start
```bash
npm install
npm run dev
```
Open the URL printed by Vite. Without `.env`, the application runs in **local demonstration mode** with example screening events and appointments stored in browser local storage. Demo bookings are **not** production-safe across users.

## Firebase setup
1. Create a Firebase project, enable **Email/Password** authentication and **Cloud Firestore**.
2. Copy `.env.example` to `.env` and supply your Firebase web application settings.
3. Install the Firebase CLI and run `firebase login`, `firebase use --add`.
4. Install Functions dependencies via `npm --prefix functions install`.
5. Deploy Security Rules, indexes and Cloud Functions using `firebase deploy --only firestore,functions`.
6. Create users through the application, and grant verified organizer/admin roles **server-side** using custom claims. Never grant roles from browser code.

Role claims example (in a trusted Admin SDK environment only): `admin.auth().setCustomUserClaims(uid, {role: "organizer"})` or `{role:"admin"}`. Users sign out and back in after claim changes.

## Cloud features
- Authenticated member booking/cancellation via HTTPS callable functions
- Verified event publication (organizer submission, administrator approval)
- Firestore transactions protecting capacity and duplicate reservations
- Periodic reminder dispatcher; email delivery requires the `SENDGRID_API_KEY` secret and configured `EMAIL_FROM` variable
- Client-side role-aware interface; authorization is enforced **on the server**, not just by UI controls

## Scripts
- `npm run dev` — frontend development
- `npm run build` — frontend TypeScript validation and production build
- `npm run test` — booking logic tests
- `npm --prefix functions run build` — Functions TypeScript build

## Data and privacy
Only identity/contact information necessary for booking and event scheduling belongs in the platform. **Do not enter diagnoses, symptoms, test results, national IDs, or other clinical data.** Never commit `.env`, service-account credentials or secrets.

See `docs/architecture.md` for the data model and limitations.
