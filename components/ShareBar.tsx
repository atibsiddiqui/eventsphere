"use client";

import { useEffect, useState } from "react";
import { longDate } from "@/lib/format";
import type { EventItem } from "@/lib/types";

/** 2027-02-06T12:30:00.000Z -> 20270206T123000Z, the format Google Calendar wants */
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, "");

export default function ShareBar({ event: e }: { event: EventItem }) {
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setUrl(window.location.href), []);

  const where = `${e.venue}, ${e.city}`;
  const invite = `${e.title} · ${longDate(e.starts_at)} · ${where}\n${url}`;
  const calendar = new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${stamp(e.starts_at)}/${stamp(e.ends_at)}`, location: where, details: `${e.tagline}\n${url}` });

  return (
    <div className="flex flex-wrap gap-2 pt-2">
      <a className="btn-ghost btn-sm" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(invite)}`}>WhatsApp</a>
      <a className="btn-ghost btn-sm" target="_blank" rel="noreferrer" href={`https://calendar.google.com/calendar/render?${calendar}`}>Add to calendar</a>
      <button className="btn-ghost btn-sm" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); } catch {} }}>{copied ? "Copied ✓" : "Copy link"}</button>
    </div>
  );
}
