"use client";

import { rupees, shortDate } from "@/lib/format";

/* One colour for every chart: each shows a single measure. Values are written out, so colour carries no meaning. */
const BAR = "#d946ef";
type Ev = { id: string; title: string; capacity: number; fee: number; registrations: { status: string; checked_in_at: string | null; created_at: string }[] };
type Row = { id: string; name: string; value: number; of: number; label: string };

function Bars({ title, rows, empty }: { title: string; rows: Row[]; empty: string }) {
  return (
    <section className="card !p-4">
      <h2 className="mb-3 text-base font-bold">{title}</h2>
      {!rows.length && <p className="text-sm text-slate-400">{empty}</p>}
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.id} title={`${r.name}: ${r.label}`}>
            <p className="flex justify-between gap-3 text-sm"><span className="truncate">{r.name}</span><span className="shrink-0 tabular-nums">{r.label}</span></p>
            <div className="mt-1 h-2 rounded-r bg-white/10">
              <div className="h-full rounded-r" style={{ width: `${r.of ? Math.min(100, (r.value / r.of) * 100) : 0}%`, background: BAR }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Insights({ events }: { events: Ev[] }) {
  const per = events.map((e) => {
    const live = e.registrations.filter((r) => r.status !== "rejected");
    const confirmed = e.registrations.filter((r) => r.status === "confirmed");
    return { ...e, booked: live.length, confirmed: confirmed.length, present: confirmed.filter((r) => r.checked_in_at).length, revenue: confirmed.length * e.fee };
  });
  const top = Math.max(0, ...per.map((e) => e.revenue));

  // bookings made on each of the last 14 days (India time)
  const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
  const days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - (13 - i) * 864e5));
  const made = events.flatMap((e) => e.registrations.map((r) => dayKey(new Date(r.created_at))));
  const counts = days.map((d) => made.filter((k) => k === dayKey(d)).length);
  const most = Math.max(1, ...counts);

  return (
    <div className="mt-6 grid gap-3 lg:grid-cols-2">
      <Bars title="Seats booked" empty="No events yet." rows={per.map((e) => ({ id: e.id, name: e.title, value: e.booked, of: e.capacity, label: `${e.booked} of ${e.capacity}` }))} />
      <Bars title="Revenue by event" empty="No paid bookings confirmed yet." rows={per.filter((e) => e.revenue > 0).map((e) => ({ id: e.id, name: e.title, value: e.revenue, of: top, label: rupees(e.revenue) }))} />
      <section className="card !p-4">
        <h2 className="mb-3 text-base font-bold">Bookings in the last 14 days: {counts.reduce((a, b) => a + b, 0)}</h2>
        <div className="flex h-28 items-end gap-0.5 border-b border-white/20">
          {counts.map((n, i) => (
            <div key={i} title={`${shortDate(days[i].toISOString())}: ${n}`} className="flex h-full flex-1 flex-col items-center justify-end">
              {n > 0 && <span className="text-[10px] tabular-nums">{n}</span>}
              <div className="w-full max-w-[1.5rem] rounded-t" style={{ height: `${(n / most) * 85}%`, background: BAR }} />
            </div>
          ))}
        </div>
        <p className="mt-1 flex justify-between text-xs text-slate-400"><span>{shortDate(days[0].toISOString())}</span><span>Today</span></p>
      </section>
      <Bars title="Attendance" empty="Appears once people check in." rows={per.filter((e) => e.present > 0).map((e) => ({ id: e.id, name: e.title, value: e.present, of: e.confirmed, label: `${e.present} of ${e.confirmed} came` }))} />
    </div>
  );
}
