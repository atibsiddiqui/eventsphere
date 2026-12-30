import { supabase } from "./supabase";

export async function payApi(step: "order" | "verify" | "sync", body: object = {}) {
  const { data } = await supabase!.auth.getSession();
  const res = await fetch(`/api/pay/${step}`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token}` },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Something went wrong. Please try again.");
  return json;
}

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

const load = () => new Promise<void>((ok, no) => {
  if ((window as any).Razorpay) return ok();
  const tag = document.createElement("script");
  tag.src = SCRIPT;
  tag.onload = () => ok();
  tag.onerror = () => { tag.remove(); no(new Error("Could not open the payment window. Check your internet.")); };
  document.body.appendChild(tag);
});

/** Opens Razorpay. Resolves with its signed reply, or null if the person closed the window. */
export async function checkout(options: Record<string, unknown>): Promise<Record<string, string> | null> {
  await load();
  return new Promise((done) => {
    new (window as any).Razorpay({ ...options, handler: done, modal: { ondismiss: () => done(null) } }).open();
  });
}
