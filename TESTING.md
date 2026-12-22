# Casa Feliz @ Fame: Testing

## Automated checks

| Check | Command | Covers |
|---|---|---|
| Types | `npx tsc -b` | TypeScript errors |
| Lint | `npm run lint` | oxlint rules |
| Build | `npm run build` | Production bundle |
| Email logic | `npm run test:email` | 28 checks: event validation, recipients, idempotency, templates |
| Database rules | `bash tests/run_sql_tests.sh` | 73 checks (Linux or WSL with PostgreSQL 16; see tests/sql) |

The database suite creates a throwaway Postgres, runs migrations 001 to 009, and asserts that:
- overlapping dates are blocked, and back-to-back stays are allowed;
- prices are computed on the server, and clients cannot write bookings directly;
- guests see only their own data, and anonymous users see no private tables;
- guests and co-hosts cannot call staff or superhost functions;
- internal notification functions are not callable by clients;
- role changes are audited.

## Manual checklist (your real project)

Mark each item as you go. Use two phones or a phone and a laptop so you have two accounts.

### A. Accounts and roles
- [ ] Sign up with Google, choose a username and password, and register a fingerprint.
- [ ] Sign out, then sign in with username and password.
- [ ] Sign out, then sign in with fingerprint.
- [ ] Sign in with Google.
- [ ] Superhost: add a co-host by email (the person must have signed up first). The co-host lands on /cohost.
- [ ] A guest visiting /superhost or /cohost is redirected away.
- [ ] A co-host visiting /superhost/revenue is redirected away.

### B. Property setup (Superhost)
- [ ] Property: set name, description, price per night, capacity, check-in and check-out times.
- [ ] Location: search an address, drag the pin, save. The map shows on the public page (needs VITE_MAPBOX_TOKEN).
- [ ] Amenities: tick some, save.
- [ ] Photos: upload 5 or more. The first photo appears as the main photo.
- [ ] Payment accounts: add GCash or bank details and upload the QR image.
- [ ] Availability: block a date range.

### C. Booking
- [ ] As a guest, open the booking page. Blocked and booked dates are not selectable.
- [ ] The price shown matches nights x rate plus fees.
- [ ] Create an online booking. It shows Pending and Unpaid.
- [ ] Try to book the same dates from a second account. It must be refused.
- [ ] Try to create a fourth pending booking. It must be refused (limit is 3).

### D. Payments
- [ ] Online: upload a proof image and a reference number. The status becomes Submitted.
- [ ] Staff: open the proof (signed link), then verify. The booking is Paid.
- [ ] Staff: reject a proof with a reason. The guest sees the reason and can resubmit.
- [ ] Onsite: staff records the payment. The booking is Paid.
- [ ] No QR code appears until the booking is Approved and Paid.

### E. Cancellation and refunds
- [ ] Within 24 hours of creating the booking, the guest can cancel. After 24 hours the button is gone.
- [ ] Cancelling a paid online booking creates a refund request.
- [ ] Staff: mark the refund as processing, then completed (reference required) or declined (notes required).
- [ ] A paid onsite booking cannot be cancelled by the guest.

### F. QR check-in
- [ ] Approved and paid: the guest sees a QR code.
- [ ] Staff scan on the real camera (HTTPS or the Vercel URL, camera permission allowed).
- [ ] Scanning before the check-in date shows a clear blocker message.
- [ ] A valid scan on the check-in date succeeds and records the staff member.
- [ ] Scanning the same QR again is rejected (one-time token).
- [ ] Check-out marks the stay Completed.

### G. Reviews and notifications
- [ ] The review form appears only after the stay is Completed, and only once per booking.
- [ ] Superhost: hide a review. It disappears from the public page but stays in the list.
- [ ] The bell shows an unread count, clicking an item opens its page, and Mark all as read works.
- [ ] Staff are notified of new bookings, payment proofs and cancellations. The guest is notified of approvals and refunds.

### H. Emails (after deploying send-email and setting the Gmail secrets)
- [ ] Make a booking with your own guest account: the confirmation email arrives (check spam too).
- [ ] A new booking, approval, payment verified, cancellation and refund each produce an email.
- [ ] Repeating an action does not send a duplicate (the log shows sent once).
- [ ] Check spam if nothing arrives.

### I. Phone and browser
- [ ] On a phone, no page scrolls sideways.
- [ ] The notification dropdown fits the screen.
- [ ] Revenue charts: tooltips on tap, "View as table" works.
- [ ] Refreshing a deep link (for example /guest/bookings/...) works on Vercel.

### J. Security spot checks
- [ ] `.env` is not in your GitHub repo.
- [ ] The Supabase service_role key appears nowhere in your code.
- [ ] Payment proofs open only through signed links, and the bucket is private.
