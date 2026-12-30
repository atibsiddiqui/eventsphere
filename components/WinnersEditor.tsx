"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import type { EventItem, Registration, Winner } from "@/lib/types";
import { Note } from "./ui";

export default function WinnersEditor({ event, attendees, onSaved }: { event: EventItem; attendees: Registration[]; onSaved: () => void }) {
  // start with one empty row per prize, so the organizer only fills in names
  const [rows, setRows] = useState(() => {
    const start: Winner[] = event.winners?.length ? event.winners : event.prizes.map((p) => ({ place: p.place, name: "" }));
    return (start.length ? start : [{ place: "Winner", name: "" }]).map((w) => ({ ...w, key: crypto.randomUUID() }));
  });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const change = (key: string, part: Partial<Winner>) => { setMsg(""); setRows((all) => all.map((r) => (r.key === key ? { ...r, ...part } : r))); };

  async function save() {
    const winners = rows.flatMap(({ place, name, reg }) => {
      const who = name.trim() || attendees.find((a) => a.id === reg)?.full_name;
      return who ? [{ place: place.trim() || "Winner", name: who, ...(reg && { reg }) }] : [];
    });
    setBusy(true);
    const { error } = await supabase!.from("events").update({ winners }).eq("id", event.id).select("id").single();
    setBusy(false);
    setMsg(error ? error.message : winners.length ? "Saved. Winners are now shown on the event page." : "Saved. No winners are shown.");
    if (!error) onSaved();
  }

  return (
    <section className="card space-y-3">
      <h2 className="text-xl font-bold">Winners</h2>
      <p className="text-sm text-slate-400">Announce after the event. Pick a ticket holder to give them a winner certificate (it unlocks once their attendance is marked). For a team, type the team name and pick the team leader.</p>
      {rows.map((r, i) => (
        <div key={r.key} className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
          <input value={r.place} onChange={(e) => change(r.key, { place: e.target.value })} maxLength={60} aria-label={`Prize ${i + 1}`} placeholder="Prize" className="field !mt-0 !w-44" />
          <input value={r.name} onChange={(e) => change(r.key, { name: e.target.value })} maxLength={80} aria-label={`Winner name ${i + 1}`} placeholder="Winner or team name" className="field !mt-0 !w-56" />
          <select value={r.reg ?? ""} onChange={(e) => change(r.key, { reg: e.target.value || undefined })} aria-label={`Certificate ${i + 1}`} className="field !mt-0 !w-56">
            <option value="">No certificate link</option>
            {attendees.map((a) => <option key={a.id} value={a.id}>{a.full_name} ({a.email})</option>)}
          </select>
          <button type="button" className="chip" onClick={() => { setMsg(""); setRows(rows.filter((x) => x.key !== r.key)); }}>Remove</button>
        </div>
      ))}
      <div className="flex flex-wrap gap-3">
        {rows.length < 10 && <button type="button" className="btn-ghost btn-sm" onClick={() => setRows([...rows, { key: crypto.randomUUID(), place: "", name: "" }])}>+ Add winner</button>}
        <button className="btn btn-sm" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save winners"}</button>
      </div>
      <Note text={msg} />
    </section>
  );
}
