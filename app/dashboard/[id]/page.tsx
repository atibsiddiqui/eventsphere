"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import EventEditor from "@/components/EventEditor";
import WinnersEditor from "@/components/WinnersEditor";
import { Badge, Gate, Note } from "@/components/ui";
import { money } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import type { EventItem, Registration } from "@/lib/types";
import { useUser } from "@/lib/useUser";

function csv(name: string, rows: string[][]) {
  // Leading =,+,-,@ would run as a formula in Excel
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function Manage({ id }: { id: string }) {
  const { user, role } = useUser();
  const router = useRouter();
  const [event, setEvent] = useState<EventItem | null | undefined>(undefined);
  const [regs, setRegs] = useState<Registration[]>([]);
  const [vols, setVols] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState("Bookings");
  const [find, setFind] = useState("");

  const load = useCallback(async () => {
    const [e, r, v] = await Promise.all([
      supabase!.from("events").select("*").eq("id", id).maybeSingle(),
      supabase!.from("registrations").select("*").eq("event_id", id).order("created_at", { ascending: false }),
      supabase!.from("volunteers").select("*").eq("event_id", id),
    ]);
    setEvent(e.data);
    setRegs(r.data ?? []);
    setVols(v.data ?? []);
    setMsg(e.error?.message ?? r.error?.message ?? "");
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (event === undefined) return <p>Loading…</p>;
  if (!event || (role !== "admin" && event.owner_id !== user!.id)) return <p className="card">Event not found in your account.</p>;

  async function decide(reg: Registration, status: string) {
    if (status === "rejected" && reg.payment_id && !confirm("Rejecting does not send the money back. Refund it from your Razorpay dashboard. Reject anyway?")) return;
    setMsg("");
    const { error } = await supabase!.from("registrations").update({ status }).eq("id", reg.id);
    error ? setMsg(error.message.includes("payment_ref_key") ? "That UPI reference is already on another booking." : error.message) : load();
  }
  const confirmed = regs.filter((r) => r.status === "confirmed");
  const present = confirmed.filter((r) => r.checked_in_at).length;
  async function rpc(name: string, args: object) {
    const { error } = await supabase!.rpc(name, args);
    error ? setMsg(error.message) : load();
  }
  async function volunteer(volId: string, change: object) {
    const { error } = await supabase!.from("volunteers").update(change).eq("id", volId);
    error ? setMsg(error.message) : load();
  }
  async function viewProof(path: string) {
    const tab = window.open("", "_blank"); // open first so popup blockers allow it
    const { data, error } = await supabase!.storage.from("payment-proofs").createSignedUrl(path, 120);
    if (error || !tab) { tab?.close(); return setMsg(error?.message ?? "Allow pop-ups to view the screenshot."); }
    tab.opener = null;
    tab.location.href = data.signedUrl;
  }
  async function remove() {
    if (!confirm("Delete this event and all its bookings? This cannot be undone.")) return;
    const { error } = await supabase!.from("events").delete().eq("id", id);
    error ? setMsg(error.message) : router.push("/dashboard");
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">{event.title}</h1>
        <span className="flex gap-2">{event.approval === "approved" && event.is_published && <Link href={`/events/${event.slug}`} className="btn-ghost btn-sm">View page</Link>}<button onClick={remove} className="btn-ghost btn-sm text-rose-300">Delete</button></span>
      </div>
      <Note text={msg} bad />
      <p className="card mb-6 !p-4"><Badge status={event.approval} /> {{ pending: "Waiting for admin approval. It is not public yet.", approved: "Approved by admin.", rejected: "Not approved. Edit and save to send it again." }[event.approval]}{event.review_note && ` Admin note: ${event.review_note}`}</p>
      <div role="tablist" className="mb-4 flex flex-wrap gap-2">
        {["Bookings", "Attendance", "Volunteers", "Winners", "Edit event"].map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-bold uppercase ${tab === t ? "bg-yellow-300 text-black" : "border border-white/25"}`}>{t}</button>)}
      </div>
      {tab === "Bookings" && (
        <section className="card overflow-x-auto">
          <div className="mb-3 flex justify-between"><h2 className="text-xl font-bold">Bookings ({regs.length})</h2>
            <button className="btn-ghost btn-sm" onClick={() => csv(`${event.slug}-bookings.csv`, [["Name", "Email", "Phone", "Status", "UPI reference", "Online payment ID", "Accepted rules"], ...regs.map((r) => [r.full_name, r.email, r.phone, r.status, r.payment_ref ?? "", r.payment_id ?? "", r.accepted_rules ? "yes" : "no"])])}>Export CSV</button>
          </div>
          {event.fee > 0 && regs.some((r) => r.status === "pending") && <p className="mb-3 text-sm text-amber-200">Before you approve: find the same UPI reference and amount ({money(event.fee)}) in your bank or UPI app. A screenshot alone can be faked.</p>}
          {!regs.length ? <p className="text-slate-400">No bookings yet.</p> : (
            <table className="w-full text-left text-sm">
              <tbody>
                {regs.map((r) => (
                  <tr key={r.id} className="border-t border-white/10">
                    <td className="py-2 pr-3"><b>{r.full_name}</b><br /><span className="text-slate-400">{r.email} · {r.phone}</span>{r.payment_ref && <><br />UPI ref <b className="select-all tracking-wider">{r.payment_ref}</b></>}{r.payment_id && <><br /><span className="text-emerald-300">Paid online</span> <span className="select-all">{r.payment_id}</span></>}</td>
                    <td className="pr-3"><Badge status={r.status} /></td>
                    <td className="space-x-2 whitespace-nowrap text-right">
                      {r.proof_path && <button className="chip" onClick={() => viewProof(r.proof_path!)}>Screenshot</button>}
                      {r.status !== "confirmed" && <button className="chip text-emerald-300" onClick={() => decide(r, "confirmed")}>Approve</button>}
                      {r.status !== "rejected" && !r.checked_in_at && <button className="chip text-rose-300" onClick={() => decide(r, "rejected")}>Reject</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
      {tab === "Attendance" && (
        <section className="card">
          <div className="grid grid-cols-3 gap-3 text-center">
            {[["Expected", confirmed.length], ["Present", present], ["Not arrived", confirmed.length - present]].map(([l, n]) => <div key={l} className="border border-white/15 py-3"><p className="pixel text-3xl font-bold">{n}</p><p className="text-xs uppercase">{l}</p></div>)}
          </div>
          <div className="my-3 h-3 bg-white/10"><div className="h-full bg-emerald-400" style={{ width: `${confirmed.length ? (present / confirmed.length) * 100 : 0}%` }} /></div>
          <div className="flex flex-wrap items-center gap-2">
            <input value={find} onChange={(x) => setFind(x.target.value)} placeholder="Find attendee" aria-label="Find attendee" className="field !mt-0 !w-60" />
            <Link href={`/dashboard/checkin?event=${id}`} className="btn-ghost btn-sm">Scan QR</Link>
            <button className="btn-ghost btn-sm" onClick={() => csv(`${event.slug}-attendance.csv`, [["Name", "Email", "Phone", "Attendance", "Time"], ...confirmed.map((r) => [r.full_name, r.email, r.phone, r.checked_in_at ? "Present" : "Absent", r.checked_in_at ?? ""])])}>Export attendance</button>
          </div>
          {!confirmed.length && <p className="mt-3 text-slate-400">No confirmed bookings yet.</p>}
          {confirmed.filter((r) => `${r.full_name} ${r.email}`.toLowerCase().includes(find.toLowerCase())).map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-3 border-t border-white/10 py-2">
              <span><b>{r.full_name}</b><br /><span className="text-sm text-slate-400">{r.email}</span></span>
              <span className="flex flex-wrap justify-end gap-2">
                {r.checked_in_at && <Link href={`/tickets/certificate/${r.id}`} className="chip">Certificate</Link>}
                <button className={`chip ${r.checked_in_at ? "!border-emerald-400 bg-emerald-500/20" : ""}`} onClick={() => rpc("mark_attendance", { reg_id: r.id, present: !r.checked_in_at })}>{r.checked_in_at ? "✓ Present (undo)" : "Mark present"}</button>
              </span>
            </div>
          ))}
        </section>
      )}
      {tab === "Volunteers" && (
        <section className="card">
          <div className="mb-3 flex justify-between"><h2 className="text-xl font-bold">Volunteers ({vols.length})</h2>
            <button className="btn-ghost btn-sm" onClick={() => csv(`${event.slug}-volunteers.csv`, [["Name", "Phone", "Free", "Status", "Duty", "Attended"], ...vols.map((v) => [v.full_name, v.phone, v.availability, v.status, v.duty, v.attended_at ?? ""])])}>Export CSV</button>
          </div>
          {!vols.length && <p className="text-slate-400">No volunteer applications yet.</p>}
          {vols.map((v) => (
            <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-3">
              <span><b>{v.full_name}</b> <Badge status={v.status} /><br /><span className="text-sm text-slate-400">{v.phone} · {v.availability}</span></span>
              <span className="flex flex-wrap items-center gap-2">
                <input defaultValue={v.duty} maxLength={100} placeholder="Duty, e.g. Entry gate" aria-label={`Duty for ${v.full_name}`} className="field !mt-0 !w-48" onBlur={(x) => x.target.value !== v.duty && volunteer(v.id, { duty: x.target.value })} />
                {v.status !== "approved" && <button className="chip text-emerald-300" onClick={() => volunteer(v.id, { status: "approved" })}>Accept</button>}
                {v.status !== "rejected" && <button className="chip text-rose-300" onClick={() => volunteer(v.id, { status: "rejected" })}>Decline</button>}
                {v.status === "approved" && <button className="chip" onClick={() => rpc("mark_volunteer", { vol_id: v.id, present: !v.attended_at })}>{v.attended_at ? "✓ Present (undo)" : "Mark present"}</button>}
              </span>
            </div>
          ))}
        </section>
      )}
      {tab === "Winners" && <WinnersEditor event={event} attendees={confirmed} onSaved={load} />}
      {tab === "Edit event" && <EventEditor event={event} onSaved={load} />}
    </>
  );
}

export default function ManageEvent() {
  const { id } = useParams<{ id: string }>();
  return <div className="pt-8"><Gate roles={["organizer", "admin"]}><Manage id={id} /></Gate></div>;
}
