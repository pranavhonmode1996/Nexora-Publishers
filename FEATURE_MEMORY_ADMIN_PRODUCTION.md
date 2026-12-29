# Admin production workflow

## Scope

The admin Production screen now lists accepted and published manuscripts from the existing editorial manuscript records and lets admins advance each manuscript through copyediting, typesetting, author proof, ready to publish, and published.

## Data flow

- The production stage is stored under the existing Realtime Database manuscript record at `users/{uid}/manuscripts/{id}/production`.
- Stage updates use an RTDB transaction and compare the stage shown by the client to prevent stale or concurrent transitions.
- Completing the final stage changes the manuscript status to `PUBLISHED`.
- Each successful transition appends production history and sends an author notification.
- Only admins can call the stage update endpoint.

## Files

- `src/lib/data/admin-production.ts`: queue data and transactional stage transitions.
- `src/app/api/admin/production/route.ts`: authenticated stage update API.
- `src/components/admin-production-manager/`: production queue and component-local SCSS.
- `src/lib/data/editor.ts`: shared editorial manuscript mapping includes production stage data and can optionally include published articles.
- `src/app/dashboard/admin/[screen]/page.tsx` and `src/components/admin-workspace/AdminWorkspace.tsx`: admin screen integration.

## Operational notes

Each stage is a workflow checkpoint. The current feature does not upload production files or send proof documents; those actions require a connected file and proof workflow.
