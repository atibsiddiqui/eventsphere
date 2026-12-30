"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { isOpen, longDate, money } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import type { EventItem, Registration } from "@/lib/types";
import { themeOf } from "@/lib/themes";
import Art from "./Art";
import { RateEvent } from "./Reviews";
import { Badge } from "./ui";

/** onChange (My Tickets) also turns on cancelling and reviews. */
export default function Ticket({ reg, event, celebrate, onChange }: { reg: Registration; event: EventItem; celebrate?: boolean; onChange?: () => void }) {
  const [qr, setQr] = useState("");
  const [problem, setProblem] = useState("");
  const ok = reg.status === "confirmed";
  const cancellable = !!onChange && reg.status !== "rejected" && !reg.checked_in_at && !reg.proof_path && !reg.payment_id && isOpen(event.starts_at);

  async function cancel() {
    if (!confirm("Cancel this booking? Your seat will be given up.")) return;
    const { error } = await supabase!.rpc("cancel_booking", { reg_id: reg.id });
    error ? setProblem(error.message) : onChange!();
  }
  useEffect(() => { if (ok) QRCode.toDataURL(reg.ticket_code, { width: 360, margin: 2 }).then(setQr); }, [ok, reg.ticket_code]);

  return (
    <div data-theme={themeOf(event.category)} className="frame relative overflow-hidden bg-white text-slate-900 shadow-2xl">
      {celebrate && Array.from({ length: 36 }, (_, i) => (
        <span key={i} aria-hidden className="confetti no-print" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.1}s`, background: ["#d946ef", "#8b5cf6", "#22d3ee", "#facc15"][i % 4] }} />
      ))}
      <Art event={event} className="h-36 w-full" />
      <div className="themed theme-bg p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 style={{ fontSize: "calc(1.5rem * var(--scale, 1))", lineHeight: 1.1 }}>{event.title}</h3>
          <span className="rounded-full bg-slate-900"><Badge status={reg.status} /></span>
        </div>
        <p className="text-sm opacity-80">{longDate(event.starts_at)}<br />{event.venue}, {event.city}</p>
        <p className="mt-2 font-semibold">{reg.full_name} · {money(event.fee)}</p>
      </div>
      <div className="relative border-t-2 border-dashed border-slate-300 p-5 text-center">
        {ok ? (
          <>
            {qr && <img src={qr} alt="Entry QR code" className="mx-auto w-44" />}
            <p className="mt-1 break-all text-[11px] text-slate-500">{reg.ticket_code}</p>
            {reg.checked_in_at && (
              <p className="font-semibold text-emerald-700">Checked in · <Link href={`/tickets/certificate/${reg.id}`} className="no-print underline">Get certificate</Link></p>
            )}
            <div className="themed no-print mt-3 flex justify-center gap-3">
              <a href={qr} download={`ticket-${event.slug}.png`} className="btn btn-sm">Download QR</a>
              <button onClick={() => window.print()} className="btn btn-sm">Print</button>
            </div>
          </>
        ) : (
          <p className="text-sm">
            {reg.status === "pending" ? "Payment is being verified. Your QR appears here once approved."
              : event.fee > 0 ? <>Payment was not approved. <Link href={`/events/${event.slug}/register`} className="font-bold underline">Send it again</Link> or contact the event incharge.</>
              : "This booking was not approved. Contact the event incharge."}
          </p>
        )}
        {onChange && reg.checked_in_at && <RateEvent eventId={reg.event_id} />}
        {cancellable && <button onClick={cancel} className="no-print mt-3 text-xs font-semibold text-slate-600 underline">Cancel booking</button>}
        {problem && <p role="status" className="text-sm text-rose-700">{problem}</p>}
      </div>
    </div>
  );
}
