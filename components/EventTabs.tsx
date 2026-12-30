"use client";

import Link from "next/link";
import { useState } from "react";
import { prizePool, rupees } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { LOOK } from "@/lib/themes";
import type { EventItem } from "@/lib/types";
import Lineup from "./Lineup";
import Reviews from "./Reviews";
import { Gate, Note } from "./ui";

const TABS = ["About", "Prizes", "Rules", "Organizing team", "Schedule", "Volunteer", "Reviews"];

export default function EventTabs({ event: e, open }: { event: EventItem; open: boolean }) {
  const [tab, setTab] = useState("About");
  const COLORS = LOOK[e.category].blocks;
  return (
    <div>
      <div role="tablist" className="flex flex-wrap gap-2">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className="tab px-4 py-2 text-sm font-bold uppercase">{t}</button>)}
      </div>
      <div key={tab} role="tabpanel" className="rise mt-5">
        {tab === "About" && (
          <>
            <p className="whitespace-pre-line text-lg">{e.description}</p>
            {e.lineup.length > 0 && <><h2 className="mb-4 mt-8 text-3xl font-bold">Lineup</h2><Lineup people={e.lineup} category={e.category} /></>}
          </>
        )}
        {tab === "Prizes" && (e.prizes.length ? (
          <>
            <p className="display text-4xl">{rupees(prizePool(e.prizes))} prize pool</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {e.prizes.map((p, i) => (
                <div key={i} className="p-5 text-center text-white" style={{ background: COLORS[i % 4], borderRadius: "var(--card-radius, 0)" }}>
                  <p aria-hidden className="text-4xl">{["🥇", "🥈", "🥉"][i] ?? "🏅"}</p>
                  <p className="display text-3xl">{rupees(p.amount)}</p><p className="font-bold uppercase">{p.place}</p>
                </div>
              ))}
            </div>
          </>
        ) : <p className="card">This event has no prize money.</p>)}
        {tab === "Rules" && (
          <>
            <h2 className="mb-3 text-2xl font-bold">Rules and regulations</h2>
            <ol className="space-y-2">{e.rules.map((r, i) => <li key={i} className="card flex gap-4 !p-4"><b className="display link text-2xl">{i + 1}</b>{r}</li>)}</ol>
            {!e.rules.length && <p className="card">No special rules.</p>}
            {e.instructions.length > 0 && <><h2 className="mb-3 mt-8 text-2xl font-bold">Instructions</h2><ul className="card space-y-2">{e.instructions.map((x) => <li key={x}>✓ {x}</li>)}</ul></>}
          </>
        )}
        {tab === "Organizing team" && (
          <>
            <div className="card mb-4"><p className="kicker">Event incharge</p><p className="text-xl font-bold">{e.incharge_name}</p><p className="link">{[e.incharge_phone, e.incharge_email].filter(Boolean).join(" · ")}</p></div>
            <div className="grid gap-4 sm:grid-cols-2">
              {e.team.map((m, i) => (
                <div key={i} className="card flex items-center gap-4 !p-4">
                  <span className="display flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl text-white" style={{ background: COLORS[i % 4] }}>{m.name[0]}</span>
                  <span><b>{m.name}</b><br /><span className="text-sm opacity-80">{m.role}</span>{m.phone && <><br /><a className="link text-sm" href={`tel:${m.phone}`}>{m.phone}</a></>}</span>
                </div>
              ))}
            </div>
          </>
        )}
        {tab === "Schedule" && (
          <ol className="card space-y-4">
            {e.agenda.map((a, i) => <li key={i}><p className="display link text-xl">{a.time}</p><p className="font-semibold">{a.title}</p></li>)}
            {!e.agenda.length && <li>Schedule coming soon.</li>}
          </ol>
        )}
        {tab === "Reviews" && <Reviews eventId={e.id} />}
        {tab === "Volunteer" && (
          <div className="card"><p className="mb-3">{e.volunteer_info}</p><Gate><VolunteerForm eventId={e.id} /></Gate></div>
        )}
      </div>
      <div className="mt-8">{open ? <Link href={`/events/${e.slug}/register`} className="btn">Register now →</Link> : <button className="btn" disabled>Registration closed</button>}</div>
    </div>
  );
}

function VolunteerForm({ eventId }: { eventId: string }) {
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setBusy(true);
    const { error } = await supabase!.from("volunteers").insert({ event_id: eventId, ...Object.fromEntries(new FormData(ev.currentTarget)) });
    setBusy(false);
    if (error) return setMsg(error.code === "23505" ? "You have already applied for this event." : error.message);
    setDone(true);
  }
  if (done) return <p className="font-semibold">Application sent. See its status in My Tickets.</p>;
  return (
    <form onSubmit={submit} className="grid gap-3">
      <label>Name<input name="full_name" required minLength={2} maxLength={100} className="field" /></label>
      <label>Phone<input name="phone" type="tel" required pattern="[0-9+ \(\)\-]{7,20}" className="field" /></label>
      <label>When are you free?<input name="availability" required maxLength={200} className="field" /></label>
      <Note text={msg} bad />
      <button className="btn" disabled={busy}>Sign up to volunteer</button>
    </form>
  );
}
