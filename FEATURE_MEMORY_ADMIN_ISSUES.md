# Admin issue and publication workflow

## Scope

Admins can create journal issues, assign ready accepted manuscripts from the same journal, schedule publication, and publish an issue once its scheduled time arrives.

## Data flow

- Issue records live in Firestore collection `publicationIssues`.
- `publicationIssueKeys` provides a transactionally created uniqueness key for journal, volume, and issue number.
- `publicationAssignments/{submissionId}` prevents assigning a manuscript to more than one issue.
- Assignments require an accepted manuscript at the `READY_TO_PUBLISH` production stage and an exact journal match.
- Publishing is claimed as `PUBLISHING` before manuscript records are updated. Retrying resumes updates after a partial failure; already published records in the same issue are idempotently skipped.
- Successful publication updates each author manuscript in Realtime Database to `PUBLISHED`, stores its issue metadata, advances the production stage, and creates an author notification.
- The production workflow blocks direct publication for manuscripts assigned to an issue.

## Files

- `src/lib/data/admin-issues.ts`: Firestore issue records, assignment transactions, scheduling, and publication orchestration.
- `src/app/api/admin/issues/route.ts`: admin-protected create, assign, schedule, and publish operations.
- `src/components/admin-issue-manager/`: issue planning UI and component-local SCSS.
- `src/app/dashboard/admin/[screen]/page.tsx` and `src/components/admin-workspace/AdminWorkspace.tsx`: admin screen integration.
- `src/lib/data/admin-production.ts` and `src/app/api/admin/production/route.ts`: prevent production-only publishing after assignment to an issue.

## Operational notes

Firebase Admin access to both Firestore and Realtime Database is required. Issue publishing is manual after the scheduled time; this feature does not run a scheduled background job.
