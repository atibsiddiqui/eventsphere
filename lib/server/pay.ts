// Server only: these keys have no NEXT_PUBLIC_ prefix, so they never reach the browser.
import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";

const config = () => ({
  url: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/(rest\/v1\/?)?$/, ""),
  serviceKey: process.env.SUPABASE_SECRET_KEY?.trim(),
  keyId: process.env.RAZORPAY_KEY_ID?.trim(),
  keySecret: process.env.RAZORPAY_KEY_SECRET?.trim(),
  api: process.env.RAZORPAY_API_BASE?.trim() || "https://api.razorpay.com/v1", // overridden only by tests
});

/** Online payment switches on only when all the keys are present. Otherwise the QR method is used. */
export const onlinePayments = () => {
  const c = config();
  return !!(c.url && c.serviceKey && c.keyId && c.keySecret);
};
export const publicKeyId = () => config().keyId!;

export const admin = () => createClient(config().url!, config().serviceKey!, { auth: { persistSession: false, autoRefreshToken: false } });

/** The logged-in person who sent this request, checked with Supabase. */
export async function userFrom(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token || !onlinePayments()) return null;
  const { data } = await admin().auth.getUser(token);
  return data.user;
}

export async function razorpay(path: string, body?: object) {
  const { api, keyId, keySecret } = config();
  const res = await fetch(api + path, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    headers: { authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`, ...(body && { "content-type": "application/json" }) },
    body: body && JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error?.description ?? `Payment service error ${res.status}`);
  return json;
}

/** Razorpay signs "order_id|payment_id" with the key secret. */
export function signatureOk(orderId: string, paymentId: string, signature: string) {
  const expected = Buffer.from(createHmac("sha256", config().keySecret!).update(`${orderId}|${paymentId}`).digest("hex"));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Turns a received payment into a ticket, or refunds it if no seat can be given. Safe to repeat. */
export async function settle(orderId: string, paymentId: string): Promise<"booked" | "refunded"> {
  const db = admin();
  const { data: order, error } = await db.from("payment_orders").select("*").eq("order_id", orderId).single();
  if (error) throw new Error(error.message);
  if (order.state === "booked" || order.state === "refunded") return order.state;

  if (order.state === "created") {
    let payment = await razorpay(`/payments/${encodeURIComponent(paymentId)}`);
    if (payment.order_id !== orderId || payment.amount !== order.amount) throw new Error("This payment does not match the order");
    if (payment.status === "authorized") payment = await razorpay(`/payments/${encodeURIComponent(paymentId)}/capture`, { amount: order.amount, currency: "INR" });
    if (payment.status !== "captured") throw new Error("The payment is not complete yet");
  }
  const { data: state, error: failed } = await db.rpc("confirm_online_booking", { ref: orderId, pay: paymentId });
  if (failed) throw new Error(failed.message);
  if (state === "booked") return "booked";
  if (state === "refund_due") await razorpay(`/payments/${encodeURIComponent(order.payment_id ?? paymentId)}/refund`, {});
  const done = await db.from("payment_orders").update({ state: "refunded" }).eq("order_id", orderId);
  if (done.error) throw new Error(done.error.message);
  return "refunded";
}

export const fail = (message: string, status = 400) => Response.json({ error: message }, { status });
