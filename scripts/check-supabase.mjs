// Run with: npm run check
// Tells you whether the website can talk to your Supabase project.
import { createClient } from "@supabase/supabase-js";

function fail(message) {
  console.error(`\n❌ ${message}\n`);
  process.exit(1);
}

try {
  process.loadEnvFile(".env.local");
} catch {
  fail("No .env.local file in this folder. Create it next to package.json (see SETUP.md).");
}

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/(rest\/v1\/?)?$/, "");
const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();

if (!url || url.includes("YOUR-PROJECT")) fail("NEXT_PUBLIC_SUPABASE_URL is not filled in.");
if (!key || key.includes("your-key")) fail("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not filled in.");

let secret = key.startsWith("sb_secret_");
try { secret ||= JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role === "service_role"; } catch {}
if (secret) fail("That is a SECRET key. Never put it in this file. Use the publishable key, and replace the secret key in Supabase.");

const db = createClient(url, key);
const events = await db.from("events").select("id");
if (events.error) fail(`Could not read your events: ${events.error.message}\n   Check the URL and key, and that supabase/setup.sql ran without errors.`);
const seats = await db.rpc("seats_taken");
if (seats.error) fail(`Database functions are missing: ${seats.error.message}\n   Run supabase/setup.sql in a new project.`);

const upgraded = await db.from("events").select("winners").limit(1);
if (upgraded.error) fail(`Connected, but the new database changes are missing: ${upgraded.error.message}\n   In Supabase > SQL Editor, run supabase/upgrade.sql, then check again.`);

console.log(`\n✅ Connected to Supabase. ${events.data.length} events found.`);

// Online payment is optional: all three keys, or none of them
const pay = ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "SUPABASE_SECRET_KEY"];
const set = pay.filter((name) => process.env[name]?.trim());
if (!set.length) console.log("ℹ️  Online payment is off (the QR and screenshot method is used).\n");
else if (set.length < pay.length) fail(`Online payment needs all three keys. Missing: ${pay.filter((n) => !set.includes(n)).join(", ")}`);
else {
  const server = createClient(url, process.env.SUPABASE_SECRET_KEY.trim(), { auth: { persistSession: false } });
  const orders = await server.from("payment_orders").select("order_id").limit(1);
  if (orders.error) fail(`SUPABASE_SECRET_KEY does not work: ${orders.error.message}`);
  const basic = Buffer.from(`${process.env.RAZORPAY_KEY_ID.trim()}:${process.env.RAZORPAY_KEY_SECRET.trim()}`).toString("base64");
  const res = await fetch(`${process.env.RAZORPAY_API_BASE || "https://api.razorpay.com/v1"}/orders?count=1`, { headers: { authorization: `Basic ${basic}` } });
  if (!res.ok) fail(`Razorpay rejected the keys (error ${res.status}). Copy the Key Id and Key Secret again.`);
  const test = process.env.RAZORPAY_KEY_ID.startsWith("rzp_test_");
  console.log(`✅ Online payment is on (${test ? "TEST mode: no real money" : "LIVE: real money"}).\n`);
}
