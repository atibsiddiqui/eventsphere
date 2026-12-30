"use client";

import { useCallback, useEffect, useState } from "react";
import Lineup from "@/components/Lineup";
import { Badge, Gate, Note } from "@/components/ui";
import { longDate, money, shortDate } from "@/lib/format";
import { mediaUrl, qrUrl, supabase } from "@/lib/supabase";
import type { EventItem } from "@/lib/types";

function Panel() {
  const [apps, setApps] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [events, setEvents] = useState<EventItem[]>([]);
  const load = useCallback(async () => {
    const [a, l, e] = await Promise.all([
      supabase!.from("organizer_applications").select("*, profiles(email)").order("created_at", { ascending: false }),
      supabase!.from("sponsor_inquiries").select("*").order("created_at", { ascending: false }),
      supabase!.from("events").select("*, organizations(*)").eq("approval", "pending").order("starts_at"),
    ]);
    setApps(a.data ?? []); setLeads(l.data ?? []); setEvents(e.data ?? []); setMsg(a.error?.message ?? l.error?.message ?? e.error?.message ?? "");
  }, []);
  useEffect(() => { load(); }, [load]);
  async function review(app_id: string, approve: boolean) {
    const { error } = await supabase!.rpc("review_application", { app_id, approve });
    error ? setMsg(error.message) : load();
  }
  async function decide(ev: EventItem, approval: "approved" | "rejected") {
    const review_note = approval === "rejected" ? prompt("Reason for the organizer (optional)") : "";
    if (review_note === null) return;
    // updated_at guard: never approve a version you have not seen
    const { data, error } = await supabase!.from("events").update({ approval, review_note: review_note.slice(0, 500) })
      .eq("id", ev.id).eq("updated_at", ev.updated_at).select("id");
    await load();
    if (error) setMsg(error.message);
    else if (!data.length) setMsg("The organizer just changed this event. Please review it again.");
  }
  return (
    <div className="space-y-6">
      <Note text={msg} bad />
      <section className="card">
        <h2 className="mb-3 text-xl font-bold">Events waiting for approval ({events.length})</h2>
        {!events.length && <p className="text-slate-400">Nothing to review.</p>}
        {events.map((ev) => (
          <article key={ev.id} className="border-t border-white/10 py-4">
            <h3 className="text-lg font-bold">{ev.title}</h3>
            <p className="text-sm text-cyan-300">{ev.organizations?.name ?? "No organization"} · {ev.category}</p>
            <p className="text-sm text-slate-400">{longDate(ev.starts_at)} to {longDate(ev.ends_at)}<br />{ev.venue}, {ev.city} · {money(ev.fee)} · {ev.capacity} seats<br />Incharge: {ev.incharge_name} {ev.incharge_phone} {ev.incharge_email}</p>
            <p className="mt-2 whitespace-pre-line">{[ev.tagline, ev.description, ev.volunteer_info, ...ev.instructions, ...ev.rules, ...ev.prizes.map((x) => `${x.place}: ₹${x.amount}`), ...ev.team.map((x) => `${x.name}, ${x.role} ${x.phone ?? ""}`), ...ev.agenda.map((x) => `${x.time} ${x.title}`)].filter(Boolean).join("\n")}</p>
            {ev.lineup.length > 0 && <div className="mt-2 max-w-sm"><Lineup people={ev.lineup} category={ev.category} /></div>}
            {[ev.logo_path, ev.cover_path].map((path) => path && <img key={path} src={mediaUrl(path)} alt="" className="mr-2 mt-2 inline-block h-24 object-cover" />)}
            {ev.payment_qr_path && <img src={qrUrl(ev.payment_qr_path)} alt="Payment QR to verify" className="mt-2 w-32 rounded-xl bg-white p-1" />}
            <div className="mt-3 space-x-2"><button className="btn btn-sm" onClick={() => decide(ev, "approved")}>Approve event</button><button className="btn-ghost btn-sm" onClick={() => decide(ev, "rejected")}>Reject event</button></div>
          </article>
        ))}
      </section>
      <section className="card">
        <h2 className="mb-3 text-xl font-bold">Organizer applications</h2>
        {!apps.length && <p className="text-slate-400">None yet.</p>}
        {apps.map((a) => (
          <div key={a.id} className="flex flex-wrap justify-between gap-3 border-t border-white/10 py-3">
            <p><b>{a.org_name}</b> ({a.org_type}, {a.city}) <Badge status={a.status} /><br /><span className="text-sm text-slate-400">{a.profiles?.email} · {a.phone}</span><br />{a.details}</p>
            {a.status === "pending" && <span className="space-x-2"><button className="btn btn-sm" onClick={() => review(a.id, true)}>Approve</button><button className="btn-ghost btn-sm" onClick={() => review(a.id, false)}>Reject</button></span>}
          </div>
        ))}
      </section>
      <section className="card">
        <h2 className="mb-3 text-xl font-bold">Sponsor inquiries</h2>
        {!leads.length && <p className="text-slate-400">None yet.</p>}
        {leads.map((l) => <p key={l.id} className="border-t border-white/10 py-3"><b>{l.company}</b> · {l.tier} · {shortDate(l.created_at)}<br /><span className="text-sm text-slate-400">{l.contact_name} · {l.email} · {l.phone}</span><br />{l.message}</p>)}
      </section>
    </div>
  );
}

export default function Admin() {
  return (<div className="pt-8"><h1 className="mb-6 text-3xl font-extrabold">Admin</h1><Gate roles={["admin"]}><Panel /></Gate></div>);
}
