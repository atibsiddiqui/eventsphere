import { admin, razorpay, settle, userFrom } from "@/lib/server/pay";

/** Recovery: if the browser closed right after paying, finish the booking the next time the person visits. */
export async function POST(req: Request) {
  const user = await userFrom(req);
  if (!user) return Response.json({ booked: 0, refunded: 0 });
  const done = { booked: 0, refunded: 0 };
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const { data: open } = await admin().from("payment_orders").select("order_id, payment_id, state")
    .eq("user_id", user.id).in("state", ["created", "refund_due"]).gte("created_at", since).order("created_at", { ascending: false }).limit(10);
  for (const order of open ?? []) {
    try {
      let paymentId = order.payment_id;
      if (order.state === "created") {
        const { items } = await razorpay(`/orders/${encodeURIComponent(order.order_id)}/payments`);
        paymentId = items.find((p: { status: string }) => p.status === "captured" || p.status === "authorized")?.id;
      }
      if (paymentId) done[await settle(order.order_id, paymentId)]++;
    } catch (e) {
      console.error("Payment sync:", e);
    }
  }
  return Response.json(done);
}
