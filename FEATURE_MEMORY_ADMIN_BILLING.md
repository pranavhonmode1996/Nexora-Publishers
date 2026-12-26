# Feature memory: admin billing and payment review

## Behavior

- The admin Payments screen lists Firestore invoices with payer, amount, description, payment reference, and current status.
- Admins can verify a submitted offline payment, return it for correction with a reason, or waive a due invoice with a reason.
- Every invoice transition uses a Firestore transaction and records the acting administrator and timestamp.
- For membership invoices, the matching membership application receives the corresponding payment state in the same transaction.
- The author invoices screen's `PAYMENT_REVIEW` status can be verified here and changed to `PAID`; authors cannot mark their own invoices paid.

## API and data paths

- `GET /api/admin/invoices` lists Firebase invoices for an administrator.
- `PATCH /api/admin/invoices/{id}` accepts `VERIFY_PAYMENT`, `RETURN_FOR_CORRECTION`, or `WAIVE`.
- Invoice records are stored in Firestore `invoices/{invoiceId}`.
- Membership request records are stored in `membershipApplications/{applicationId}`.
- `src/lib/data/admin-billing.ts` contains server-side listing and transaction logic.
- `src/components/admin-invoice-manager/AdminInvoiceManager.tsx` renders the review table and decision controls; styles are in `AdminInvoiceManager.scss`.

## Security and limits

- API routes require a verified `ADMIN` Firebase claim and check origin on state changes.
- Return and waive actions require a reason of at least ten characters.
- No card data or payment gateway is used. Verification records a human-confirmed offline payment only.
- Refunds, APC invoice creation, email notices, and payment collection remain separate work.
