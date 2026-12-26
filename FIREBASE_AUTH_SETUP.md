# Firebase Authentication setup

The application uses Firebase Authentication for email/password and Google sign-in. Firebase Admin verifies ID tokens and issues a five-day or one-day `httpOnly` session cookie. Registration profile data is stored in the Cloud Firestore `users/{uid}` document under its `profile` map. Public registration can assign only `AUTHOR` or `REVIEWER`; staff roles must be granted by a trusted administrator. Password reset codes, expiration, single-use validation, and password updates are managed by Firebase Authentication.

## Local configuration

The Firebase web app values supplied for `collegestuff-a6661` are in the ignored `.env.local`. Do not commit that file. Copy `.env.example` for another environment and configure the following server-only values:

- `FIREBASE_PROJECT_ID`: `collegestuff-a6661`
- `FIREBASE_ADMIN_CLIENT_EMAIL`: the service account email
- `FIREBASE_ADMIN_PRIVATE_KEY`: the service account private key with line breaks represented as `\n`

Download a service account key from Firebase Console → Project settings → Service accounts. Keep it server-side and never add it to a `NEXT_PUBLIC_` variable or commit it. On Google Cloud, Application Default Credentials can be used instead of the email/private-key pair.

Set `APP_URL` to the application origin. Restart the Next.js server after changing environment variables.

## Firebase Console settings

1. In Authentication → Sign-in method, enable **Email/Password** and **Google**. Set a support email for Google sign-in.
2. In Authentication → Settings → Authorized domains, add `localhost` and the production hostname.
3. In Authentication → Settings, enable email enumeration protection. The application returns the same generic response for registered and unregistered emails; Firebase's setting also reduces account discovery through its Auth API.
4. In Authentication → Templates, configure the email verification handler for `http://localhost:3000/verify-email` locally and `https://your-host/verify-email` in production. Configure the password reset handler for `http://localhost:3000/reset-password` and `https://your-host/reset-password`, respectively. Reset links are validated through Firebase and then applied by Firebase Auth.
5. Firebase's built-in password reset email template is shared across account providers. Add a line directing users who normally sign in with Google to continue using Google; a provider-specific email requires a custom Firebase email sender/extension.
6. Confirm Cloud Firestore is enabled in this project. Profile writes are made by the server Admin SDK; no client Firestore permissions are needed for registration.
7. Set the server-only `CLOUDINARY_URL` in `.env.local` and in your deployment environment. Manuscript files are stored as authenticated Cloudinary raw assets; the server issues owner-checked, five-minute download links. Do not expose this value in a `NEXT_PUBLIC_` variable or commit it.

## Author submission data

Registration identity/profile data is stored in Cloud Firestore at `users/{uid}.profile`. Existing author workspace data (manuscripts, file metadata, status history, notifications, membership, and action tasks) remains scoped under `users/{uid}` in Realtime Database. Manuscript file bytes are stored in the Cloudinary `author-submissions/{uid}/{manuscriptId}` folder as authenticated raw assets. The submission wizard saves drafts to the account, uploads files, and changes a draft to `SUBMITTED` only after the required fields and files are present.

## Run

```bash
npm install
npm run dev
```

## Manual flow checklist

- Register with valid profile details; verify that the Firebase Auth user and Cloud Firestore `users/{uid}` document with a `profile` map are created.
- Try a duplicate email, invalid email, weak password, mismatched password, and unchecked terms.
- Open the verification email, return to `/verify-email`, and confirm that sign-in is then allowed.
- Try signing in with a wrong password and with an unverified account; the app uses a generic credential error and offers verification resend.
- Sign in with Google and confirm the account lands on the dashboard allowed by its custom role.
- Request a password reset, open the action link, and set a new password.
- Request a reset for a real password account and for a made-up email; both responses must show the same generic confirmation.
- Follow the reset link, set a password satisfying the displayed rules, then confirm the old password fails and the new password succeeds at `/login`.
- Reopen the same reset link and confirm it shows the expired/invalid state. Repeat with an expired Firebase action code.
- Request reset for a Google-only account. The Firebase-managed email template is shared across providers, so it should include a note for Google users to sign in with Google.
- Make more than three reset requests for one email in an hour and more than ten from one IP in an hour; subsequent requests should be rate limited with the same generic response.
- Visit a dashboard while signed out and while signed in with the wrong role; check redirects.
- Use the account menu to sign out and confirm the protected dashboard redirects again.

The sign-in, registration, password-reset request, and password-reset confirmation endpoints also have in-memory attempt limits. Firebase Auth has its own abuse controls; production deployments with multiple app instances should use a shared rate-limit store if strict cross-instance quotas are required.
