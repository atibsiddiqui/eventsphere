import { admin, fail, settle, signatureOk, userFrom } from "@/lib/server/pay";

/** Step 2: the browser reports a payment. Trust it only if Razorpay's signature matches. */
export async function POST(req: Request) {
  const user = await userFrom(req);
  if (!user) return fail("Please log in again.", 401);
  const b = await req.json().catch(() => ({}));
  const orderId = String(b.razorpay_order_id ?? ""), paymentId = String(b.razorpay_payment_id ?? "");
  const { data: order } = await admin().from("payment_orders").select("user_id").eq("order_id", orderId).maybeSingle();
  if (order?.user_id !== user.id) return fail("Payment order not found.", 404);
  if (!signatureOk(orderId, paymentId, String(b.razorpay_signature ?? ""))) return fail("The payment could not be verified.");
  try {
    return Response.json({ state: await settle(orderId, paymentId) });
  } catch (e) {
    console.error("Payment:", e);
    return fail("Your payment is received but the ticket is not ready yet. Open My Tickets in a minute.", 502);
  }
}
