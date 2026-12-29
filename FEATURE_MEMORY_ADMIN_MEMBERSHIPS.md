# Admin membership management

## Scope

Admins can review membership applications stored in Firestore, activate applications after payment verification or waiver, and reject applications that are pending payment or waived.

## Data flow

- `membershipApplications/{applicationId}` is the source of application and payment status.
- Approving creates `memberships/{applicationId}` with the active membership details and updates `users/{userId}.membership.activeMembershipId` in a Firestore transaction.
- The author membership view reads this Firestore pointer and membership document. It falls back to the legacy Realtime Database membership record for existing accounts.
- Rejecting a pending application updates it to `REJECTED` and cancels its invoice only while that invoice remains `DUE`.
- Paid or active applications cannot be rejected from this workflow; refunds need a separate billing action.

## Files

- `src/lib/data/admin-memberships.ts`: Firestore reads and transactional review actions.
- `src/app/api/admin/memberships/route.ts` and `src/app/api/admin/memberships/[id]/route.ts`: admin-protected endpoints.
- `src/components/admin-membership-manager/`: accessible membership table and review panel with component-local SCSS.
- `src/app/dashboard/admin/[screen]/page.tsx` and `src/components/admin-workspace/AdminWorkspace.tsx`: admin screen integration.
- `src/lib/data/author.ts`: reads newly activated Firestore memberships and preserves the legacy fallback.
- Billing status models and views include `CANCELLED` for invoices cancelled after application rejection.

## Operational notes

Payment verification or waiver is performed in the existing admin billing screen. The membership screen then exposes activation. Firebase Admin credentials and Firestore access must be configured for the server.
