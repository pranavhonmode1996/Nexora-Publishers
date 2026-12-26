# Feature memory: admin user and role management

## Behavior

- The admin user screen lists real accounts from Firebase Authentication and joins each account with its Firestore `users/{uid}.profile` details.
- Firebase Auth pagination returns 100 accounts at a time; administrators can load additional pages and search the accounts already loaded.
- An administrator can set an account's platform role to `AUTHOR`, `REVIEWER`, `EDITOR`, or `ADMIN`.
- Role updates write the Firestore profile role fields and Firebase Auth custom claim. The user must sign in again for the updated claim to take effect in a new session.
- An administrator cannot change their own role from this screen.
- The `/dashboard/admin` route and all admin screen routes now require the `ADMIN` role.

## Access and validation

- `GET /api/admin/users` and `PATCH /api/admin/users/{uid}/role` require a verified Firebase session with the `ADMIN` claim.
- Role changes enforce same-origin, validate the target UID and role, and reject self-role changes.
- The public registration endpoint still permits only author or reviewer registration. Staff roles can be assigned only by an administrator.

## Code map

- `src/lib/data/admin-users.ts` lists Firebase Auth users and updates custom role claims plus Firestore profile role data.
- `src/lib/server/admin-api.ts` enforces administrator access for admin APIs.
- `src/app/api/admin/users/route.ts` lists paginated accounts.
- `src/app/api/admin/users/[uid]/role/route.ts` changes one user's role.
- `src/components/admin-user-manager/AdminUserManager.tsx` renders search, pagination, and role editing; styles are in `AdminUserManager.scss`.
- Admin page guards are in `src/app/dashboard/admin/page.tsx` and `src/app/dashboard/admin/[screen]/page.tsx`.

## Limits

- Role changes do not send an email.
- Other admin workspace screens remain preview data pending their own Firebase integrations.
