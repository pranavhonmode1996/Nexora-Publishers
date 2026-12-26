# Feature memory: editorial decisions

Updated: 2026-12-26

## What this module does

- Editors can open a manuscript once it has at least one submitted reviewer report.
- The decision page reads saved reviewer recommendations, scores, comments to the author, confidential comments to the editor, and submission dates from Firebase Realtime Database.
- Editors can save a private decision draft or record a final Accept, Minor revision, Major revision, or Reject decision.
- Recording a decision transactionally updates the manuscript status, decision timestamp, decision letter, and status history. A Firebase notification links the author to the submission details.
- Authors see the final decision letter on their authorized submission detail page. Reviewer-only comments and editor decision drafts are not included in the author data model.

## Data model

- Private draft: `users/{authorUid}/manuscripts/{submissionId}/editorialDecisionDraft`.
- Final decision: `users/{authorUid}/manuscripts/{submissionId}/editorialDecision`, with `decision`, final `status`, `letter`, `editorId`, and `decidedAt`.
- Final status mapping: Accept → `ACCEPTED`; Minor/Major revision → `REVISION_REQUESTED`; Reject → `REJECTED`.
- Audit event: `statusHistory/{eventId}`.
- Author notification: `users/{authorUid}/notifications/{notificationId}`.
- Reviewer reports remain at `reviewReports/{invitationId}` and are displayed only to editors.

## Route and code map

- `src/lib/data/editor.ts` loads reports and decision drafts, saves drafts, and transactionally records final decisions.
- `PATCH /api/editor/submissions/{id}/decision` saves a draft.
- `POST /api/editor/submissions/{id}/decision` records the final decision.
- `src/app/dashboard/editor/decisions/[id]/page.tsx` role-checks and loads the editor decision data.
- `src/components/editorial-decision/EditorialDecision.tsx` renders reports and the decision form; styles are in `EditorialDecision.scss`.
- `src/lib/data/author.ts` maps only the public final decision letter into author submission records.
- `src/components/submission-detail/SubmissionDetail.tsx` displays the letter to the author.

## Validation and access

- Page access requires an `EDITOR` claim. Decision API endpoints accept `EDITOR` or `ADMIN` and enforce same-origin on mutations.
- Final decisions require at least one submitted reviewer report and a letter with at least 30 characters.
- The final write checks that the manuscript is still `UNDER_REVIEW` and has no previous editorial decision. A stale or already-decided manuscript is rejected.
- The final report notification does not include the decision letter; the author reads it from the authenticated submission detail page.

## Verification and limits

- `npm run typecheck` passes.
- Manual verification still requires a submitted reviewer report and editor/author accounts.
- This module does not create APC invoices, publish issues, or send email. Payment and production steps remain separate modules.
