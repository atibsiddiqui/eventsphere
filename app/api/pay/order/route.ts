import { randomUUID } from "node:crypto";
import { admin, fail, publicKeyId, razorpay, userFrom } from "@/lib/server/pay";

/** Step 1: check the person may book, then open a Razorpay order for the event's fee. */
export async function POST(req: Request) {
  const user = await userFrom(req);
  if (!user) return fail("Please log in again.", 401);
  const b = await req.json().catch(() => ({}));
  const full_name = String(b.full_name ?? "").trim(), email = String(b.email ?? "").trim(), phone = String(b.phone ?? "").trim();
  if (full_name.length < 2 || full_name.length > 100) return fail("Enter your full name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("Enter a valid email.");
  if (!/^[0-9+ ()-]{7,20}$/.test(phone)) return fail("Enter a valid phone number.");

  const db = admin();
  const amount = await db.rpc("online_booking_amount", { uid: user.id, eid: b.event_id, accepted: b.accepted_rules === true });
  if (amount.error) return fail(amount.error.message);
  try {
    const order = await razorpay("/orders", { amount: amount.data, currency: "INR", receipt: randomUUID().replace(/-/g, "") });
    const { error } = await db.from("payment_orders").insert({ order_id: order.id, event_id: b.event_id, user_id: user.id, full_name, email, phone, amount: amount.data });
    if (error) return fail(error.message, 500);
    return Response.json({ orderId: order.id, amount: amount.data, keyId: publicKeyId() });
  } catch (e) {
    console.error("Razorpay:", e);
    return fail("The payment service did not respond. Please try again.", 502);
  }
}
