"use client";

import { useCallback, useEffect, useState } from "react";
import { shortDate } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";
import { Note } from "./ui";

export const Stars = ({ n }: { n: number }) => <span aria-label={`${n} out of 5 stars`} role="img" className="link text-lg tracking-widest">{"★".repeat(n)}{"☆".repeat(5 - n)}</span>;

export default function Reviews({ eventId }: { eventId: string }) {
  const { role } = useUser();
  const [rows, setRows] = useState<any[] | null>(null);
  const load = useCallback(() => {
    if (!supabase) return setRows([]);
    supabase.from("reviews").select("id, author, stars, comment, created_at").eq("event_id", eventId).order("created_at", { ascending: false }).limit(50)
      .then(({ data }) => setRows(data ?? []));
  }, [eventId]);
  useEffect(load, [load]);

  if (!rows) return <p>Loading…</p>;
  if (!rows.length) return <p className="card">No reviews yet. People who attend can rate the event from My Tickets.</p>;
  const average = rows.reduce((s, r) => s + r.stars, 0) / rows.length;
  return (
    <>
      <p className="display mb-4 text-4xl">{average.toFixed(1)} <span className="text-2xl">★ from {rows.length} {rows.length === 1 ? "review" : "reviews"}</span></p>
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.id} className="card !p-4">
            <p className="flex flex-wrap items-center justify-between gap-2"><Stars n={r.stars} /><span className="text-sm opacity-80">{r.author} · {shortDate(r.created_at)}</span></p>
            {r.comment && <p className="mt-1 break-words">{r.comment}</p>}
            {role === "admin" && <button className="chip mt-2" onClick={async () => { await supabase!.from("reviews").delete().eq("id", r.id); load(); }}>Remove review</button>}
          </li>
        ))}
      </ul>
    </>
  );
}

export function RateEvent({ eventId }: { eventId: string }) {
  const [stars, setStars] = useState(0);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!stars) return setMsg("Tap a star first.");
    const comment = String(new FormData(e.currentTarget).get("comment")).trim();
    const { error } = await supabase!.from("reviews").insert({ event_id: eventId, stars, comment });
    if (error) return setMsg(error.code === "23505" ? "You have already rated this event." : error.message);
    setDone(true);
  }

  if (done) return <p role="status" className="mt-3 font-semibold">Thanks for your review.</p>;
  return (
    <form onSubmit={submit} className="no-print mt-3 border-t border-slate-200 pt-3 text-sm text-slate-900">
      <p className="font-semibold">How was it?</p>
      <div className="flex justify-center">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => { setStars(n); setMsg(""); }} aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={stars === n} className="px-1 text-2xl text-amber-600">{n <= stars ? "★" : "☆"}</button>
        ))}
      </div>
      <input name="comment" maxLength={500} placeholder="Say something (optional)" aria-label="Comment" className="w-full border border-slate-300 bg-white px-2 py-1.5" />
      {msg && <p role="status" className="mt-1 text-rose-700">{msg}</p>}
      <button className="mt-2 border-2 border-slate-900 px-3 py-1 text-xs font-bold uppercase">Send review</button>
    </form>
  );
}
