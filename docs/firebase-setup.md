# Connect Jaga to Firebase

**Status:** Source compiles and unit tests pass in GitHub Actions. Live authentication, data persistence, and booking functions are **not deployed or end-to-end tested**. Example events are illustrative.

## 1. Configure a Firebase project
1. Open https://console.firebase.google.com and create/select a Firebase project.
2. Register a **Web app**. Copy the web configuration values (API key, auth domain, project ID, app ID).
3. In Authentication > Sign-in method, enable **Email/Password**.
4. In Cloud Firestore, create a database. Choose a nearby location and record the region; database location cannot easily be changed later.
5. For production Cloud Functions deployment, Firebase requires the **Blaze plan** (billing account). Set a billing budget and alerts. See https://firebase.google.com/docs/functions/get-started and https://firebase.google.com/docs/functions/faq-and-troubleshooting.
6. If email notifications are needed, choose a mail provider and verify its sender domain.

## 2. Download the repository
```bash
git clone https://github.com/Gafarxo/Jaga---Health-Screening-Appointment-Platform.git
cd Jaga---Health-Screening-Appointment-Platform
npm install
npm --prefix functions install
cp .env.example .env
```

Open `.env` and fill out:
```ini
VITE_FIREBASE_API_KEY=your_web_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_APP_ID=your_web_app_id
VITE_FIREBASE_REGION=asia-southeast1
```
The Firebase **web API key** is a client configuration identifier, *not* a secret credential. Restrict access using Firebase Authentication, Firestore Security Rules, and API-key restrictions. **Never commit** `.env`, Admin SDK service-account JSON, or mail-provider API keys.

## 3. Check locally
```bash
npm run build
npm test
npm --prefix functions run build
npm run dev
```

## 4. Authenticate CLI and deploy
```bash
npm install -g firebase-tools
firebase login
firebase use --add
# Select your Jaga project and assign it as the default alias.
```

Before sending real emails, set:
```bash
firebase functions:secrets:set SENDGRID_API_KEY
```

Set the non-secret `EMAIL_FROM` parameter as prompted by the CLI (a verified sender address). Then deploy:
```bash
firebase deploy --only firestore,functions,hosting
```

## 5. Provision trusted roles
All new accounts start as **members**. Organizer and administrator roles are **Firebase Authentication custom claims** assigned only by a trusted server-side Admin SDK process (not a browser component). After role assignment, users must refresh their sign-in token/sign back in. Never publish Admin SDK credentials.

## 6. Validate before real usage
Verify:
- Member sign-up/sign-in and rejected unauthenticated bookings.
- Organizer submission and admin approval of events.
- Verified-only public event listing.
- Capacity transactions under simultaneous booking requests.
- Cancellation/rescheduling and duplicate-booking protection.
- Firestore Security Rules authorization.
- Confirmation/reminder delivery with a verified sender.

Do **not** upload health records, diagnoses, medical results, or live participant details until privacy and functional validation is completed.

## Known technical limitations
The current hourly email dispatcher scans appointments within 24 hours of start time, so email confirmations are not immediate for bookings made earlier. Email dispatch is not yet production-grade idempotent. A durable message queue/trigger and emulator integration tests are recommended before launch. This is currently an academic MVP starter.
