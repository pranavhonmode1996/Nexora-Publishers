# Registration profile persistence in Firestore

## Behavior

- Firebase Authentication creates the account in the browser.
- The registration API verifies the user's Firebase ID token and applies the allowed public role.
- The API stores registration details in Cloud Firestore at `users/{uid}` under the `profile` map.
- The `createdAt` value is retained when a registration profile write is retried; `updatedAt` changes on each successful write.
- Registration profile writes no longer create or update `users/{uid}/profile` in Realtime Database.
- Author account profile screens and editorial submission author labels now read profile details from Firestore.
- Manuscripts and other author workspace data continue to use Realtime Database.
- Ran the migration against the configured Firebase project: 4 existing registration profiles were copied to Firestore; 0 were skipped. Source profiles were left in Realtime Database so existing workspace data remains intact.

## Firebase setup

Cloud Firestore must be enabled in the same Firebase project used by Firebase Authentication. The server must have valid Firebase Admin credentials. The Admin SDK bypasses client Firestore security rules; client access is not needed for the registration write.

## Existing accounts

The migration copies any legacy `users/{uid}/profile` map into the matching Firestore `users/{uid}.profile`, preserving fields already present in Firestore. Do not create a new Firebase Auth account to retry for an email that is already registered.

## Verification

After registering, inspect Cloud Firestore for the `users` collection and the document whose ID matches the Firebase Auth UID. Confirm its `profile` map contains the submitted details. Also verify the registration API responds with `{ "ok": true }`.
