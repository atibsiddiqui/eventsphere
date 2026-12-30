# How EventSphere works (simple version)

## The idea
Colleges and city groups run many events. They need one place to publish them, take bookings, check people in and hand out certificates.

## Three kinds of users
- **Attendee**: everyone who signs up.
- **Organizer**: an attendee whose application the admin approved.
- **Admin**: set once, with a command in the Supabase SQL Editor.

## The life of an event
1. An organizer creates it. It is **hidden**.
2. The admin approves it. Now everyone sees it.
3. People book. At the gate the organizer scans each QR code.
4. After the event: winners are announced, certificates and reviews open for people who came.

## Three ways to book
| Event | What happens |
|---|---|
| Free | The ticket is confirmed immediately |
| Paid, QR method | Pay the organizer's QR, enter the 12-digit UPI reference and a screenshot, wait for the organizer to verify |
| Paid, online (if switched on) | Pay through Razorpay; the server checks the payment and confirms the ticket |

## Questions you may be asked

**Why Next.js?** It gives pages that load fast and can be shared, and lets the same project hold the small server part for payments.

**What is Supabase?** A hosted PostgreSQL database with login and file storage.

**Where is the backend?** Mostly in the database (`supabase/*.sql`). The only custom server code is for payments (`app/api/pay`).

**Can someone change the price or approve their own event from the browser?** No. The database decides status, checks seats and resets approval when an organizer edits an event.

**What is Row Level Security?** Rules inside the database about which rows each user may see or change. For example, you can only read your own bookings.

**How do you stop one ticket being used twice?** The first scan saves the check-in time. A second scan is refused. A ticket for another event is refused too.

**How do you stop two people taking the last seat?** The database locks the event row while it counts seats.

**How do you know an online payment is real?** Razorpay signs it with a secret only our server knows. The server checks the signature and asks Razorpay for the amount and status.

**What is the difference between the publishable and secret keys?** The publishable key is meant for the browser and is limited by the security rules. The secret key bypasses them, so it stays on the server.

**What would you improve next?** Email tickets, payment webhooks, splitting money between organizers and support for more languages.

## Be honest about this
Learn the code you present: open the files named above and follow one booking from the form (`components/RegisterForm.tsx`) to the database rule (`prepare_registration` in `supabase/upgrade.sql`).
If your college asks whether you used AI tools, say so.
