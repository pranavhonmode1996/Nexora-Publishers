# Feature memory: contact inquiries

## Behavior

- The public `/contact` form submits validated name, email, subject, optional journal, and message data to `POST /api/contact`.
- Successful inquiries are stored in the Cloud Firestore `contactInquiries` collection with status `NEW` and a creation timestamp.
- The UI disables submission while the request is pending, resets on success, and presents accessible success or error feedback.
- Requests are same-origin checked, length and enum validated, protected by a honeypot, and limited to five submissions per IP per hour per app process.
- The form does not accept file attachments; it does not report a file as uploaded or save incomplete file metadata.

## Access and setup

- Writes use Firebase Admin Firestore credentials configured for the same project as the app.
- No client Firestore access or Firestore rules exception is needed for form submission.
- Contact inquiries can currently be reviewed in Firebase Console → Firestore → `contactInquiries`. A staff inbox, status changes, and email delivery are not part of this module.

## Code map

- `src/app/api/contact/route.ts` validates, rate-limits, and stores inquiries.
- `src/components/contact-page/ContactPage.tsx` submits the form and shows success/error state.
- `src/components/contact-page/ContactPage.scss` keeps the form-specific and honeypot styles separate.
