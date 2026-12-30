# Setup

You need [Node.js 22 or newer](https://nodejs.org), [VS Code](https://code.visualstudio.com), and GitHub and Supabase accounts.

## Updating from an earlier version
1. In Supabase > **SQL Editor > New query**, paste all of `supabase/upgrade.sql` and click **Run**.
   It may warn about a destructive operation: it replaces some rules, and keeps your accounts, events and bookings.
2. Stop the website (`Ctrl+C`) and replace the project files with the new ones. Keep your `.env.local`.
3. Run `npm install`, then `npm run check`, then `npm run dev`.

## 1. Open in VS Code
Unzip, choose **File > Open Folder**, pick `eventsphere`, open **Terminal > New Terminal** and run:
```bash
npm install
npm run dev
```
Open http://localhost:3000. It runs in demo mode until Supabase is linked.

## 2. Link Supabase
1. At [supabase.com](https://supabase.com) create a new project and wait until it is ready.
2. **SQL Editor > New query**: paste all of `supabase/setup.sql` and click **Run** (only once).
   Then in another new query do the same with `supabase/upgrade.sql`.
3. Click **Connect** at the top. Copy the **Project URL** and the **publishable key** (`sb_publishable_...`).
4. Create a file named `.env.local` next to `package.json`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
   ```
5. For easy testing, turn **off** "Confirm email" (Authentication > Sign In / Providers > Email).
6. Run `npm run check`, then restart with `npm run dev`.

### Make yourself admin
Sign up on the website, then run in the SQL Editor:
```sql
select make_admin('you@example.com');
```
Refresh: you now see **Dashboard** and **Admin**.

## 3. Put it on GitHub
Install [Git](https://git-scm.com). In VS Code open **Source Control** on the left and choose **Publish to GitHub**.
`node_modules` and your `.env.local` are left out automatically.

## 4. Put it online (free)
1. At [vercel.com](https://vercel.com) sign in with GitHub and import the repository.
2. Add the same variables as in `.env.local`, then **Deploy**.
3. In Supabase > Authentication > URL Configuration set **Site URL** to your Vercel address,
   and add `https://your-address.vercel.app/**` under Redirect URLs.

Camera check-in on a phone needs this step, because phones allow the camera only on `https`.

## Optional: online payment (Razorpay)
Without this, paid events use the organizer's QR and a screenshot.
1. Create a [Razorpay](https://razorpay.com) account, switch the dashboard to **Test Mode** and generate API keys.
2. In Supabase, copy a **secret key** (Project Settings > API Keys).
3. Add to `.env.local` (and to Vercel). Never share these or put them on GitHub:
   ```
   RAZORPAY_KEY_ID=rzp_test_xxxx
   RAZORPAY_KEY_SECRET=xxxx
   SUPABASE_SECRET_KEY=sb_secret_xxxx
   ```
4. Run `npm run check` (it should say TEST mode), restart, and book a paid event using Razorpay's test payment details.
5. Real money needs Razorpay's account verification (KYC), then live keys.

All online money goes to **your** Razorpay account. If other organizers run paid events, you must pay them yourself or keep the QR method.

## Optional: emails for real users
Supabase's built-in email reaches only your own Supabase team, about 2 emails an hour. For "Forgot password" and
email confirmation to work for everyone, add your own sender under Authentication > Emails > SMTP Settings.

## Before real visitors
- Delete or edit the sample events; their venues, people and prices are made up.
- Put your contact details in `lib/site.ts`.
- Read the pages under `app/info/[page]/page.tsx` (privacy, terms, refunds) and change them to match how you work.
- Turn "Confirm email" back on once email sending is set up.
- Upload a payment QR for each paid event (if not using online payment).
