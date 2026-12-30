"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Gate } from "@/components/ui";
import { shortDate } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { themeOf } from "@/lib/themes";
import type { EventItem, Registration } from "@/lib/types";

type Row = Registration & { events: EventItem | null };

function Sheet({ id }: { id: string }) {
  const [row, setRow] = useState<Row | null | undefined>(undefined);
  useEffect(() => {
    // Row Level Security: only the ticket holder and the event's managers can read this
    supabase!.from("registrations").select("*, events(*, organizations(*))").eq("id", id).maybeSingle().then(({ data }) => setRow(data as Row | null));
  }, [id]);

  if (row === undefined) return <p>Loading…</p>;
  const e = row?.events;
  if (!row || !e) return <p className="card">Certificate not found in your account.</p>;
  if (row.status !== "confirmed" || !row.checked_in_at) return <p className="card">The certificate unlocks after attendance is marked at the event.</p>;
  const win = (e.winners ?? []).find((w) => w.reg === row.id);

  return (
    <>
      {/* A4 landscape, with colours, one page */}
      <style>{`@page { size: A4 landscape; margin: 8mm; }
        @media print { main { min-height: 0 !important; padding: 0 !important; max-width: none !important; } main > div { padding: 0 !important; }
          .certificate { width: 270mm !important; max-width: none !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }`}</style>
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href="/tickets" className="link font-semibold">← My tickets</Link>
        <button className="btn" onClick={() => window.print()}>Download / print</button>
      </div>
      <div data-theme={themeOf(e.category)} className="certificate mx-auto aspect-[297/210] w-full max-w-4xl bg-[#fffdf7] text-center text-slate-900" style={{ containerType: "inline-size" }}>
        <div className="flex h-full flex-col items-center justify-between" style={{ border: "1.4cqw solid var(--bg)", outline: "0.4cqw solid var(--accent)", outlineOffset: "-2.6cqw", padding: "5cqw 6cqw 4cqw" }}>
          <div>
            <p className="pixel font-bold" style={{ fontSize: "2.4cqw" }}>▚ EventSphere</p>
            <p className="font-extrabold uppercase" style={{ fontSize: "3.4cqw", letterSpacing: "0.18em", marginTop: "1.2cqw" }}>Certificate of {win ? "achievement" : "participation"}</p>
          </div>
          <div className="w-full">
            <p style={{ fontSize: "1.8cqw" }}>This certifies that</p>
            <p className="break-words border-b border-slate-400" style={{ fontFamily: '"Great Vibes", cursive', fontSize: "7cqw", lineHeight: 1.25, margin: "0 8cqw" }}>{row.full_name}</p>
            <p style={{ fontSize: "1.8cqw", marginTop: "1.4cqw" }}>{win ? <>won <b>{win.place}</b> at</> : "took part in"}</p>
            <p className="break-words uppercase" style={{ fontFamily: "var(--font), sans-serif", fontWeight: "var(--weight, 700)", fontSize: "4.6cqw", lineHeight: 1.2 }}>{e.title}</p>
            <p style={{ fontSize: "1.6cqw" }}>held at {e.venue}, {e.city} on {shortDate(e.starts_at)}</p>
          </div>
          <div className="flex w-full items-end justify-between gap-4" style={{ fontSize: "1.5cqw" }}>
            <p className="w-1/3 border-t border-slate-500 pt-1"><b>{e.incharge_name}</b><br />Event incharge</p>
            <p className="text-slate-500" style={{ fontSize: "1.2cqw" }}>Certificate no.<br />{row.id.slice(0, 8).toUpperCase()}</p>
            <p className="w-1/3 border-t border-slate-500 pt-1"><b>{e.organizations?.name ?? "EventSphere"}</b><br />Organizer</p>
          </div>
        </div>
      </div>
    </>
  );
}

export default function CertificatePage() {
  const { id } = useParams<{ id: string }>();
  return <div className="pt-8"><Gate><Sheet id={id} /></Gate></div>;
}
