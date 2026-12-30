"use client";

import { useState } from "react";
import { Note } from "@/components/ui";
import { supabase } from "@/lib/supabase";

const PACKS = [
  { tier: "Bronze", price: "₹10,000", color: "from-amber-700 to-orange-400", perks: ["Logo on event materials", "Social media mention"] },
  { tier: "Silver", price: "₹25,000", color: "from-slate-500 to-slate-200", perks: ["Everything in Bronze", "Banner at the venue", "Stage mention"] },
  { tier: "Gold", price: "₹50,000", color: "from-yellow-600 to-yellow-200", perks: ["Everything in Silver", "Stall at the venue", "Title placement"] },
];
const RULES = ["Sponsorship is confirmed only after written approval and payment.", "Logos and banners are due 10 days before the event.", "Tobacco, alcohol, gambling and unlawful promotions are not accepted.", "Organizers may decline content that does not suit the audience.", "Refund terms are agreed in writing before payment."];

export default function Sponsor() {
  const [tier, setTier] = useState("Silver");
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return setMsg("Connect Supabase first (see SETUP.md).");
    setBusy(true);
    const { error } = await supabase.from("sponsor_inquiries").insert(Object.fromEntries(new FormData(e.currentTarget)));
    setBusy(false);
    error ? setMsg(error.message) : setDone(true);
  }
  return (
    <div className="pt-10">
      <h1 className="text-4xl font-extrabold">Put your brand <span className="gradient-text">in the crowd</span></h1>
      <div className="mt-8 grid gap-5 sm:grid-cols-3">
        {PACKS.map((p) => (
          <button key={p.tier} type="button" onClick={() => setTier(p.tier)} aria-pressed={tier === p.tier} className={`card text-left transition hover:-translate-y-1 ${tier === p.tier ? "!border-fuchsia-400" : ""}`}>
            <span className={`block h-2 w-16 rounded-full bg-gradient-to-r ${p.color}`} />
            <span className="mt-4 block text-xl font-bold">{p.tier}</span>
            <span className="block text-3xl font-extrabold">{p.price}</span>
            {p.perks.map((x) => <span key={x} className="mt-2 block text-sm text-slate-300">✓ {x}</span>)}
          </button>
        ))}
      </div>
      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="text-2xl font-bold">Rules and regulations</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-slate-300">{RULES.map((r) => <li key={r}>{r}</li>)}</ol>
        </section>
        {done ? <p className="card h-fit text-emerald-300">Thank you. We have received your inquiry.</p> : (
          <form onSubmit={submit} className="card space-y-3">
            <label className="block">Company<input name="company" required maxLength={200} className="field" /></label>
            <label className="block">Your name<input name="contact_name" required maxLength={100} className="field" /></label>
            <label className="block">Email<input name="email" type="email" required maxLength={200} className="field" /></label>
            <label className="block">Phone<input name="phone" type="tel" maxLength={30} className="field" /></label>
            <label className="block">Package<select name="tier" value={tier} onChange={(e) => setTier(e.target.value)} className="field">{PACKS.map((p) => <option key={p.tier}>{p.tier}</option>)}</select></label>
            <label className="block">Message<textarea name="message" maxLength={2000} rows={3} className="field" /></label>
            <Note text={msg} bad />
            <button className="btn w-full" disabled={busy}>Send inquiry</button>
          </form>
        )}
      </div>
    </div>
  );
}
