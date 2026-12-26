# Feature memory: membership applications

## Behavior

- Membership checkout requires a Firebase session; signed-out users return to sign-in with checkout as the callback path.
- Checkout profile fields are prefilled from the signed-in user's Firestore registration profile where available.
- The user selects Individual or Institutional, a one-, two-, or three-year term, and enters affiliation, country, and journal details.
- `POST /api/membership/applications` derives the UID and email from the verified Firebase session, validates the request, recalculates the quote on the server, and stores it in Firestore `membershipApplications/{applicationId}`.
- Applications begin with `status: PENDING_PAYMENT` and `paymentStatus: NOT_COLLECTED`. The UI shows the saved application ID and states that no charge was made.
- The Individual two-year quote retains the existing displayed amount of USD 2,530. Other term discounts follow the checkout table.

## Security and limits

- The API checks request origin and applies an in-memory limit of five submissions per UID per hour.
- The client does not supply or control a price, UID, email, application status, or payment status.
- No payment provider or card details are used. Payment collection and staff approval remain separate work.

## Code map

- `src/app/membership/checkout/page.tsx` requires sign-in and loads profile defaults from Firestore.
- `src/app/api/membership/applications/route.ts` validates, quotes, rate-limits, and saves applications.
- `src/components/membership-checkout/MembershipCheckout.tsx` handles selection and confirmation states.
- Styles stay in `src/components/membership-checkout/MembershipCheckout.scss`.
