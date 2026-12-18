# Firebase Authentication setup

The application uses Firebase Authentication for email/password and Google sign-in. Firebase Admin verifies ID tokens and issues a five-day or one-day `httpOnly` session cookie. Registration profile data is stored under `users/{uid}/profile` in Realtime Database. Public registration can assign only `AUTHOR` or `REVIEWER`; staff roles must be granted by a trusted administrator.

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
3. In Authentication → Templates, set the action URL to `http://localhost:3000/verify-email` for local development, and to `https://your-host/verify-email` in production. The handler applies verification codes and forwards password reset codes to the existing `/forgot-password` screen.
4. Confirm the Realtime Database for this project is enabled at the configured database URL. Profile writes are made by the server Admin SDK; no client database permissions are needed for this flow.

## Run

```bash
npm install
npm run dev
```

## Manual flow checklist

- Register with valid profile details; verify that the Firebase Auth user and `users/{uid}/profile` record are created.
- Try a duplicate email, invalid email, weak password, mismatched password, and unchecked terms.
- Open the verification email, return to `/verify-email`, and confirm that sign-in is then allowed.
- Try signing in with a wrong password and with an unverified account; the app uses a generic credential error and offers verification resend.
- Sign in with Google and confirm the account lands on the dashboard allowed by its custom role.
- Request a password reset, open the action link, and set a new password.
- Visit a dashboard while signed out and while signed in with the wrong role; check redirects.
- Use the account menu to sign out and confirm the protected dashboard redirects again.

The sign-in, registration, and Firebase session endpoints also have a small in-memory IP/email attempt limiter. Firebase Auth has its own abuse controls; production deployments with multiple app instances should add a shared limiter if a strict cross-instance quota is required.
