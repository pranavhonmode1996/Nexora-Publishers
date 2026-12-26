# Feature memory: manuscript persistence

Updated: 2026-12-25

## Storage location

The manuscript submission flow uses **Firebase Realtime Database**, not Cloud Firestore. The canonical path is:

```text
users/{uid}/manuscripts/{submissionId}
```

File metadata is stored under `files/{fileId}` in the same manuscript record. Uploaded file bytes are stored separately in Cloudinary as authenticated raw assets. Submission history is stored under `statusHistory/{eventId}`.

## Write flow

- `POST /api/author/submissions` saves or updates a draft using `saveAuthorDraft` in `src/lib/data/author.ts`.
- File uploads are recorded by `addAuthorManuscriptFile` after the Cloudinary upload succeeds.
- `POST /api/author/submissions/{id}/submit` calls `submitAuthorDraft`, changing status from `DRAFT` to `SUBMITTED`, writing the submitted timestamp and history entry, and adding an author notification.
- The author API derives the UID from the verified Firebase session; it does not accept an owner UID from the request body.

## Read-only verification

On 2026-12-25, Firebase Admin inspection found one submitted manuscript record in Realtime Database. Its title, abstract, journal, author entry, three keywords, one file metadata record, and one status history entry were present. Cloud Firestore had no root collections or user/manuscript documents at the time of the check.

If a user expects to see these records in Cloud Firestore, the app would need an explicit Firestore write/migration. The current code does not write manuscript data to Firestore.
