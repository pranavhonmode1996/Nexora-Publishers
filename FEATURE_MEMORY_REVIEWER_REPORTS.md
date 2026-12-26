# Feature memory: reviewer reports

Updated: 2026-12-25

## What this module does

- The reviewer dashboard now separates accepted invitations into active reviews and submitted reports into completed reviews.
- Review pages only load when the signed-in reviewer has an accepted invitation for that assignment.
- The form displays the assigned manuscript abstract and downloadable submitted files. Download links are authenticated Cloudinary private-download URLs issued by the server for five minutes.
- Reviewer drafts are saved in Firebase Realtime Database and restored when the reviewer returns.
- Final reports require at least ten characters of author-facing feedback and a checked conflict-of-interest declaration. Scores are integer values from 1 to 5, and the recommendation is one of accept, minor revision, major revision, or reject.
- A submitted report becomes read-only in the reviewer UI. The assigning editor receives a Firebase notification.

## Data model

- Reviewer drafts: `users/{reviewerUid}/reviewDrafts/{invitationId}`.
- Final report: `users/{authorUid}/manuscripts/{submissionId}/reviewReports/{invitationId}`.
- Assignment progress: `users/{authorUid}/manuscripts/{submissionId}/reviewerAssignments/{invitationId}` stores `reportStatus` and `reportSubmittedAt` after submission.
- The reviewer inbox item at `users/{reviewerUid}/reviewInvitations/{invitationId}` gets matching report completion metadata.
- The report includes `scores`, `authorComments`, `editorComments`, `recommendation`, `noConflict`, `reviewerId`, and `submittedAt`.
- The report is only included in editor/server data paths. Author submission mapping does not expose reviewer reports.

## Route and code map

- `src/lib/data/reviewer.ts` validates assignment ownership, returns assigned manuscripts, saves drafts, and transactionally submits reports.
- `PATCH /api/reviewer/reviews/{invitationId}` saves a Firebase draft.
- `POST /api/reviewer/reviews/{invitationId}` submits the final report.
- `GET /api/reviewer/reviews/{invitationId}/files/{fileId}` checks assignment ownership and redirects to a time-limited Cloudinary URL.
- `src/app/dashboard/reviewer/reviews/[id]/page.tsx` loads the accepted assignment on the server.
- `src/components/review-form/ReviewForm.tsx` provides the accessible form and client feedback; styles remain in `ReviewForm.scss`.
- `src/components/reviewer-dashboard/ReviewerDashboard.tsx` shows accepted assignments and completed review reports.

## Security and verification

- All review routes require a verified `REVIEWER` session claim and enforce same-origin checks for mutations.
- The server resolves the owner UID from the reviewer’s invitation. No owner UID supplied by the client is trusted.
- The final report write uses a Realtime Database transaction to prevent a second submission for the same assignment.
- `npm run typecheck` passes. Manual verification still needs an editor-created invitation accepted by a reviewer account, followed by draft save, reload, and final submission.

## Remaining work

- The editor decision workflow is now implemented in `FEATURE_MEMORY_EDITORIAL_DECISIONS.md` and reads these stored reports.
- Manuscript full-text display is not included; reviewers can read the saved abstract and download the original manuscript file.
