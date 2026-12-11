# Jaga — Architecture and constraints

## Roles
- **Member**: browses approved events, books, cancels and reschedules their appointments.
- **Organizer**: submits events pending administrator verification, enters event schedule and capacity.
- **Administrator**: approves events and manages privilege assignments from the trusted Firebase Admin SDK.

Custom claim `role=organizer|admin` is provisioned server-side. The default role is member. Users cannot self-assign roles.

## Collections
- `events/{id}`: title, description, date, city, location, eligibility, organizerId, status, capacity, startHour.
- `slots/{id}`: eventId, startAt (ISO UTC), capacity, reserved.
- `appointments/{uid}_{eventId}`: userId, eventId, slotId, startAt, status, createdAt, reminderSent.

Booking IDs enforce **at most one active appointment per user per event**. Transactions validate published status, positive capacity, no prior active reservation and slot future time, then increment/decrement counters atomically. Rescheduling is also atomic.

## Time handling
Organizer event date/hours are interpreted in **Asia/Kuala_Lumpur** (UTC+08:00). Stored slot timestamps are UTC ISO strings. Display is explicitly localized to Asia/Kuala_Lumpur. If international deployments are introduced, configure each event's IANA timezone instead.

## Notification delivery
The reminder scheduler runs hourly and checks reservations starting within the next 24 hours. This is an approximate window, not guaranteed delivery. Email requires configuring the `SENDGRID_API_KEY` secret and `EMAIL_FROM` parameter. Delivery needs test accounts and a verified sender. The demo does **not** send emails.

## Deployment and verification checklist
- Enable Firebase Authentication Email/Password and Cloud Firestore.
- Deploy functions, security rules, indexes, and hosting.
- Create trusted organizer/admin role claims using Admin SDK.
- Validate sign-in, listing, verification, booking, cancellation, and concurrent requests using Firebase Emulator Suite.
- Configure sender authentication, domain and email secrets for reminders.
- Review accessibility and relevant privacy law before using real participant contact information.

## Current limitations
This is a starter implementation, not a clinical or production-ready system. There is no provider licensing validation, verified email delivery evidence, health-data consent workflow, user acceptance testing, production load testing, or operational monitoring. Demo data is illustrative, not actual available screening programs. Cloud Functions need deployment and end-to-end testing.
