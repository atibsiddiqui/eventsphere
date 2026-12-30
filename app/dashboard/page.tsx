"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Insights from "@/components/Insights";
import { Badge, Gate, Note } from "@/components/ui";
import { money, shortDate } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";

function Board() {
  const { user, role } = useUser();
  const [events, setEvents] = useState<any[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let q = supabase!.from("events").select("*, registrations(status, checked_in_at, created_at)").order("starts_at");
    if (role !== "admin") q = q.eq("owner_id", user!.id);
    q.then(({ data, error }) => { setEvents(data ?? []); setError(error?.message ?? ""); });
  }, [user, role]);
  if (!events) return <p>Loading…</p>;

  const regs = events.flatMap((e) => e.registrations.map((r: any) => ({ ...r, fee: e.fee })));
  const confirmed = regs.filter((r) => r.status === "confirmed");
  const stats = [
    ["Events", events.length], ["Confirmed tickets", confirmed.length], ["Awaiting approval", regs.filter((r) => r.status === "pending").length],
    ["Checked in", regs.filter((r) => r.checked_in_at).length], ["Verified revenue", `₹${confirmed.reduce((s, r) => s + r.fee, 0).toLocaleString("en-IN")}`],
  ];
  return (
    <>
      <Note text={error} bad />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {stats.map(([l, v]) => <div key={l} className="card !p-4"><p className="text-2xl font-extrabold">{v}</p><p className="text-xs text-slate-400">{l}</p></div>)}
      </div>
      {events.length > 0 && <Insights events={events} />}
      <div className="mt-6 space-y-3">
        {!events.length && <p className="card">No events yet. Create your first one.</p>}
        {events.map((e) => (
          <Link key={e.id} href={`/dashboard/${e.id}`} className="card flex flex-wrap items-center justify-between gap-3 !p-4 hover:border-fuchsia-400/60">
            <span><b>{e.title}</b> <Badge status={e.approval} /><br /><span className="text-sm text-slate-400">{shortDate(e.starts_at)} · {money(e.fee)}{e.is_published ? "" : " · hidden"}</span></span>
            <span className="text-sm">{e.registrations.filter((r: any) => r.status !== "rejected").length} / {e.capacity} booked →</span>
          </Link>
        ))}
      </div>
    </>
  );
}

export default function Dashboard() {
  return (
    <div className="pt-8">
      <Gate roles={["organizer", "admin"]}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-extrabold">Dashboard</h1>
          <span className="flex gap-2"><Link href="/dashboard/checkin" className="btn-ghost">Gate check-in</Link><Link href="/dashboard/new" className="btn">+ New event</Link></span>
        </div>
        <Board />
      </Gate>
    </div>
  );
}
