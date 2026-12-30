# ✦ EventSphere

An event platform for colleges, fests, clubs and cities. Organizers create events, an admin approves them,
and people discover them, book tickets, get in with a QR code and receive certificates.

Built with **Next.js, React, TypeScript, Tailwind CSS and Supabase**. Setup: [SETUP.md](SETUP.md). Explanation: [HOW-IT-WORKS.md](HOW-IT-WORKS.md).

## Features

| Who | What they can do |
|---|---|
| Visitor | Browse and filter by college, fest, city or club, plan events, share on WhatsApp, add to calendar, read reviews and winners, send sponsor inquiries |
| Attendee | Book free or paid tickets, get a QR ticket, cancel a free booking, volunteer, download certificates, rate events, reset a forgotten password |
| Organizer | Create events, verify payments, scan tickets at the gate, mark attendance, manage volunteers, announce winners, see charts, export CSV |
| Admin | Approve every event and organizer, spotlight events, remove reviews, read sponsor inquiries |

Also: a separate look for each kind of event, works on phones, can be added to the home screen.

## How the parts connect

```mermaid
flowchart LR
  B[Browser] -->|pages| N[Next.js website]
  B -->|login, data, images| S[(Supabase: Auth, Postgres, Storage)]
  N -->|public event list| S
  B -->|online payment| R[Razorpay]
  N -->|create and check orders| R
  N -->|book after payment| S
```

## Data model

```mermaid
erDiagram
  PROFILES ||--o| ORGANIZATIONS : owns
  PROFILES ||--o{ ORGANIZER_APPLICATIONS : sends
  ORGANIZATIONS ||--o{ EVENTS : hosts
  EVENTS ||--o{ REGISTRATIONS : has
  PROFILES ||--o{ REGISTRATIONS : books
  EVENTS ||--o{ VOLUNTEERS : has
  EVENTS ||--o{ REVIEWS : receives
  EVENTS ||--o{ PAYMENT_ORDERS : "paid through"
  PROFILES ||--o{ VOLUNTEERS : applies
  PROFILES ||--o{ REVIEWS : writes
```

`SPONSOR_INQUIRIES` stands alone.

## Security
The browser is never trusted. PostgreSQL Row Level Security, column permissions and triggers decide who can read or change what,
so editing the page in developer tools does not get a free ticket or admin rights. Secret keys stay on the server.

## Tests
`tests/rules.sql` tries forbidden actions (self-approval, seeing other bookings, reusing a ticket, and more).
GitHub Actions runs it, and builds the website, on every push. To run it yourself you need an empty PostgreSQL database:

```bash
DATABASE_URL=postgresql://user:password@localhost:5432/testdb sh tests/run.sh
```

## Folders
```
app/          pages and the payment API (app/api/pay)
components/   interface pieces and artwork
lib/          Supabase client, login state, payments, helpers
supabase/     setup.sql, then upgrade.sql
tests/        database security tests
scripts/      npm run check: tests your keys
data/         sample events for demo mode
public/art/   3D artwork (Microsoft Fluent Emoji, MIT licence)
```

## Known limits
- QR payments are verified by hand. Online payments all go to one Razorpay account; splitting money between organizers is not built.
- There is no payment webhook: a payment interrupted by a closed window is completed when the person next opens My Tickets.
- Tickets are shown on the website, not emailed.
- Times are shown in India Standard Time.
