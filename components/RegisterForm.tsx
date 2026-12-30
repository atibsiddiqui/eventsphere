"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { money } from "@/lib/format";
import { checkout, payApi } from "@/lib/pay-client";
import { qrUrl, supabase } from "@/lib/supabase";
import type { EventItem, Registration } from "@/lib/types";
import { useUser } from "@/lib/useUser";
import Ticket from "./Ticket";
import { Note } from "./ui";

const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

const problem = (m: string) => (m.includes("payment_ref_key") ? "This UPI reference number was already used for another booking." : m);

function PayFields({ event }: { event: EventItem }) {
  return (
    <div className="boxed p-4 text-center">
      <p className="font-bold">1. Scan and pay {money(event.fee)}</p>
      <img src={qrUrl(event.payment_qr_path!)} alt="Organizer payment QR" className="mx-auto my-3 w-56 rounded-none bg-white p-3" />
      <label className="block text-left">2. UPI reference number (UTR, 12 digits)
        <input name="payment_ref" required inputMode="numeric" pattern="[0-9 ]{12,20}" title="12 digits, shown in your UPI app after paying" placeholder="e.g. 412345678901" className="field" />
      </label>
      <label className="mt-3 block text-left">3. Payment screenshot<input name="proof" type="file" required accept="image/png,image/jpeg,image/webp" className="field" /></label>
    </div>
  );
}

/** online: pay by Razorpay. Otherwise the person pays the organizer's QR and uploads proof. */
export default function RegisterForm({ event, online }: { event: EventItem; online: boolean }) {
  const { user } = useUser();
  const [mine, setMine] = useState<Registration | null | undefined>(undefined);
  const [fresh, setFresh] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const paid = event.fee > 0;
  const soldOut = (event.taken ?? 0) >= event.capacity;

  const loadMine = useCallback(
    () => supabase!.from("registrations").select("*").eq("event_id", event.id).eq("user_id", user!.id).maybeSingle().then(({ data }) => setMine(data)),
    [user, event.id],
  );
  useEffect(() => {
    if (!user) return;
    // first finish any earlier payment that did not reach us (closed window, lost network)
    (online && paid ? payApi("sync").catch(() => {}) : Promise.resolve()).then(loadMine);
  }, [user, online, paid, loadMine]);

  async function payOnline(form: FormData) {
    const details = { event_id: event.id, full_name: String(form.get("full_name")), email: String(form.get("email")), phone: String(form.get("phone")), accepted_rules: form.has("accepted_rules") };
    setBusy(true);
    try {
      const order = await payApi("order", details);
      const reply = await checkout({
        key: order.keyId, order_id: order.orderId, amount: order.amount, currency: "INR", name: "EventSphere", description: event.title,
        prefill: { name: details.full_name, email: details.email, contact: details.phone },
      });
      if (!reply) return;
      const { state } = await payApi("verify", reply);
      if (state === "refunded") return setError("Sorry, this booking could not be made (the last seat may be gone). Your money is being refunded.");
      setFresh(true);
      await loadMine();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  /** Checks the payment fields and uploads the screenshot. Returns null after showing what is wrong. */
  async function pay(form: FormData) {
    const file = form.get("proof") as File | null;
    const payment_ref = String(form.get("payment_ref")).replace(/\s/g, "");
    if (!/^[0-9]{12}$/.test(payment_ref)) return setError("The UPI reference number has exactly 12 digits."), null;
    if (!file || !EXT[file.type] || file.size > 5 * 1024 * 1024) return setError("Attach a PNG, JPG or WebP screenshot under 5 MB."), null;
    setBusy(true);
    const proof_path = `${user!.id}/${crypto.randomUUID()}.${EXT[file.type]}`;
    const up = await supabase!.storage.from("payment-proofs").upload(proof_path, file);
    if (up.error) { setBusy(false); return setError(`Upload failed: ${up.error.message}`), null; }
    return { proof_path, payment_ref };
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    if (paid && online) return payOnline(form);
    const payment = paid ? await pay(form) : {};
    if (!payment) return;
    setBusy(true);
    const { data, error } = await supabase!.from("registrations").insert({
      event_id: event.id, full_name: form.get("full_name"), email: form.get("email"), phone: form.get("phone"), accepted_rules: form.has("accepted_rules"), ...payment,
    }).select().single();
    setBusy(false);
    if (error) return setError(problem(error.message));
    setFresh(true);
    setMine(data);
  }

  async function resend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const payment = await pay(new FormData(e.currentTarget));
    if (!payment) return;
    const { error } = await supabase!.rpc("resubmit_payment", { reg_id: mine!.id, ref: payment.payment_ref, proof: payment.proof_path });
    setBusy(false);
    if (error) return setError(problem(error.message));
    setMine({ ...mine!, ...payment, status: "pending" });
  }

  if (mine === undefined) return <p className="mt-6 opacity-70">Loading…</p>;
  if (mine)
    return (
      <div className="mt-6">
        <Ticket reg={mine} event={event} celebrate={fresh} />
        {mine.status === "rejected" && paid && !online && !mine.payment_id && event.payment_qr_path && (
          <form onSubmit={resend} className="card no-print mt-6 space-y-4">
            <p className="font-bold">Send your payment details again</p>
            <p className="text-sm opacity-80">If you already paid, do not pay twice: enter that payment's reference number and screenshot.</p>
            <PayFields event={event} />
            <Note text={error} bad />
            <button className="btn w-full" disabled={busy}>{busy ? "Submitting…" : "Send again"}</button>
          </form>
        )}
        <p className="no-print mt-4 text-center"><Link href="/tickets" className="link font-semibold">See all my tickets →</Link></p>
      </div>
    );
  if (soldOut) return <p className="card mt-6">This event is sold out.</p>;
  if (paid && !online && !event.payment_qr_path) return <p className="card mt-6">The organizer has not opened payments yet. Please check back soon.</p>;

  return (
    <form onSubmit={submit} className="card mt-6 space-y-4">
      <label className="block">Full name<input name="full_name" required minLength={2} maxLength={100} defaultValue={user?.user_metadata?.full_name} className="field" /></label>
      <label className="block">Email<input name="email" type="email" required defaultValue={user?.email} className="field" /></label>
      <label className="block">Phone<input name="phone" type="tel" required pattern="[0-9+ \(\)\-]{7,20}" className="field" /></label>
      {paid && !online && <PayFields event={event} />}
      {event.rules.length > 0 && (
        <div className="boxed p-4 text-sm">
          <p className="mb-2 font-bold uppercase">Rules and regulations</p>
          <ol className="max-h-36 list-decimal space-y-1 overflow-y-auto pl-5">{event.rules.map((r) => <li key={r}>{r}</li>)}</ol>
          <label className="mt-3 flex gap-2 font-semibold"><input type="checkbox" name="accepted_rules" required /> I have read and accept these rules</label>
        </div>
      )}
      <Note text={error} bad />
      <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : !paid ? "Get my free ticket" : online ? `Pay ${money(event.fee)} and book` : "Submit for verification"}</button>
      {paid && online && <p className="text-center text-sm opacity-80">UPI, cards and netbanking, handled by Razorpay. Your ticket appears right after payment.</p>}
    </form>
  );
}
