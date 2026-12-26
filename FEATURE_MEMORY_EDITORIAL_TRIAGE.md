# Feature memory: editorial triage and reviewer invitations

Updated: 2026-12-25

## What this feature does

- The editor pipeline reads submitted manuscripts from Firebase Realtime Database rather than rendering its local sample cards.
- Editors can open manuscript details, download uploaded files through owner-checked five-minute Cloudinary links, and request revisions or desk-reject a newly submitted manuscript.
- Editors can invite one to five registered reviewers with a deadline. The manuscript status changes to `UNDER_REVIEW`, an audit entry is added, and Firebase notifications are written for the author and invited reviewers.
- Reviewers can accept or decline invitations from their dashboard. Their response updates the manuscript assignment and notifies the author and assigning editor.

## Data model

- Manuscripts remain canonical at `users/{authorUid}/manuscripts/{submissionId}`.
- Editorial state changes are recorded in `statusHistory/{pushId}` with `fromStatus`, `toStatus`, `note`, `changedById`, and `createdAt`.
- Reviewer assignments are stored in `reviewerAssignments/{invitationId}` on the manuscript.
- Reviewer invitation inbox items are stored at `users/{reviewerUid}/reviewInvitations/{invitationId}`.
- Notifications remain under each account at `users/{uid}/notifications/{notificationId}`.
- Reviewer eligibility is read from the trusted registration profile field `profile.requestedRole === "REVIEWER"`; expertise comes from `profile.interests`.

## Route and code map

- `src/lib/data/editor.ts` contains Firebase reads, editorial transitions, reviewer invitations, responses, and notification writes.
- `src/lib/server/editor-api.ts` and `src/lib/server/reviewer-api.ts` enforce staff roles for API requests.
- `POST /api/editor/submissions/{id}/action` accepts `assign-reviewers`, `request-changes`, or `desk-reject`.
- `GET /api/reviewer/invitations` returns the signed-in reviewer's invitations.
- `PATCH /api/reviewer/invitations/{id}` accepts `{ "response": "ACCEPTED" | "DECLINED" }`.
- `GET /api/editor/submissions/{id}/files/{fileId}` resolves a private Cloudinary download after checking editor access and the Firebase file record.
- Editor UI: `src/app/dashboard/editor/page.tsx`, `src/app/dashboard/editor/triage/[id]/page.tsx`, and `src/components/submission-triage/SubmissionTriage.tsx`.
- Reviewer inbox UI: `src/app/dashboard/reviewer/page.tsx` and `src/components/reviewer-dashboard/ReviewerDashboard.tsx`.

## Permissions and validation

- Editorial page access is gated by the `EDITOR` session role; editor APIs accept `EDITOR` or `ADMIN` claims.
- Reviewer inbox APIs require the `REVIEWER` session role and only address invitation records beneath that reviewer's UID.
- Mutating requests reject a different `Origin` when one is present.
- Editors may send at most five invitations at a time. Deadlines must be one to 90 days ahead. Revision and rejection notes require at least ten non-space characters.
- Status transitions use a Realtime Database transaction and reject stale submissions with HTTP 409.

## Current limits and next work

- Editorial list and reviewer lookup currently scan the Firebase `users` tree. Add a denormalized editorial index before this is used at large account volume.
- Journal-level editor assignments are not represented in the current profile/session model, so an `EDITOR` claim currently sees the global editorial pipeline. Add journal-scoped authorization before creating accounts for multiple editorial tenants.
- The full reviewer report form and editorial decision page are still preview implementations. This feature covers invitations and initial triage only; it does not persist review reports or accept/reject decisions after peer review.
- Contact, billing, membership checkout, and administrative workspace screens contain separate preview functionality and should be handled as separate feature memories when implemented.

## Verification

- `npm run typecheck` passes after the implementation.
- The UI flow still needs a manual check with one `EDITOR`, one `REVIEWER`, a submitted author manuscript, and Firebase Admin access configured.
