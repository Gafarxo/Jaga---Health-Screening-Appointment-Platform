# Jaga verification checklist

## Prerequisites
- [ ] Firebase project created
- [ ] Email/password authentication enabled
- [ ] Firestore created in a chosen location
- [ ] Hosting configured
- [ ] Deployment credentials available
- [ ] Email sender and SENDGRID_API_KEY configured as Firebase secret

## Functional tests (Firebase Emulator Suite)
- [ ] Unauthenticated users can browse **verified** events but cannot book.
- [ ] Member accounts cannot publish/approve events or grant roles.
- [ ] Organizer submits draft events; public feed excludes them until approved.
- [ ] Administrator approves draft; expected slots appear.
- [ ] Booking decreases available capacity by exactly one.
- [ ] Two simultaneous reservations for one remaining seat produce one success.
- [ ] Duplicate reservation for the same event fails.
- [ ] Cancellation releases exactly one seat; repeated cancellation fails.
- [ ] Rescheduling atomically moves a reservation between slots.
- [ ] Other members cannot read or edit private appointments.
- [ ] Scheduled notifications reach the intended recipient only, without duplication.
- [ ] Browser reload preserves server-side appointment state.

## Release gating
No real health-related participant details until security, privacy and booking concurrency checks pass. Demo events are not real screenings. Review errors and indexes before deployment.
