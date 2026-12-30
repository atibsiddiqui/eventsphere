"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { day, money, month, prizePool, rupees } from "@/lib/format";
import { CATEGORIES, ORG_TYPES, type EventItem } from "@/lib/types";
import { themeOf } from "@/lib/themes";
import Art from "./Art";
import Logo from "./Logo";

const KEY = "eventsphere:plan";

export default function Explorer({ events }: { events: EventItem[] }) {
  const [plan, setPlan] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [kind, setKind] = useState("All");
  const [city, setCity] = useState("");
  const cities = [...new Set(events.map((e) => e.city))].sort();

  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); if (Array.isArray(v)) setPlan(v); } catch {}
  }, []);
  const toggle = (id: string) => {
    const next = plan.includes(id) ? plan.filter((x) => x !== id) : [...plan, id];
    setPlan(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  };

  const shown = events.filter((e) =>
    (category === "All" || e.category === category) &&
    (kind === "All" || e.organizations?.type === kind) && (!city || e.city === city) &&
    `${e.title} ${e.venue} ${e.city} ${e.category} ${e.organizations?.name ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  const chosen = events.filter((e) => plan.includes(e.id));

  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search events, colleges, venues or cities" aria-label="Search events" className="field max-w-md" />
      <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="City" className="field ml-0 max-w-[14rem] sm:ml-3">
        <option value="">All cities</option>{cities.map((c) => <option key={c}>{c}</option>)}
      </select>
      <div className="mt-4 flex flex-wrap gap-2">
        {["All", ...ORG_TYPES].map((t) => (
          <button key={t} onClick={() => setKind(t)} aria-pressed={kind === t} className={`chip ${kind === t ? "!border-cyan-300 bg-cyan-400/20" : ""}`}>{t === "All" ? "All organizers" : t}</button>
        ))}
      </div>
      <div className="my-5 flex flex-wrap gap-2">
        {["All", ...CATEGORIES].map((c) => (
          <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c} className={`chip ${category === c ? "!border-fuchsia-400 bg-fuchsia-500/20" : ""}`}>{c}</button>
        ))}
      </div>
      {shown.length === 0 && <p className="card">No events match. Try another search.</p>}
      <div className="grid gap-9 sm:grid-cols-2">
        {shown.map((e, i) => {
          const left = e.capacity - (e.taken ?? 0);
          return (
            <article key={e.id} data-theme={themeOf(e.category)} className="themed theme-bg frame rise group flex flex-col overflow-hidden transition hover:-translate-y-2" style={{ animationDelay: `${i * 90}ms` }}>
              <Link href={`/events/${e.slug}`} className="relative block overflow-hidden">
                <Art event={e} className="h-56 w-full transition duration-500 group-hover:scale-110" />
                <span className="display absolute left-3 top-3 px-3 py-1 text-center leading-tight" style={{ background: "var(--surface)", borderRadius: "min(var(--card-radius, 0px), 12px)" }}>
                  <b className="block text-xl">{day(e.starts_at)}</b><span className="text-sm">{month(e.starts_at)}</span>
                </span>
                <span className="sticker display absolute right-3 top-3 px-3 py-1 text-lg">{money(e.fee)}</span>
              </Link>
              <div className="flex flex-1 flex-col p-5">
                <div className="relative z-10 -mt-14 mb-3 flex items-end justify-between gap-2">
                  <Logo event={e} />
                  {prizePool(e.prizes) > 0 && <span className="sticker display -rotate-3 px-3 py-1 text-lg">Prize {rupees(prizePool(e.prizes))}</span>}
                </div>
                <p className="kicker !text-xs">{e.category}</p>
                <h3 className="mt-1" style={{ fontSize: "calc(1.7rem * var(--scale, 1))", lineHeight: 1.1 }}>{e.title}</h3>
                <p className="mt-1 text-sm font-semibold">{e.tagline}</p>
                <p className="mt-1 text-sm opacity-80">{e.venue}, {e.city}</p>
                {e.organizations && <Link href={`/organizations/${e.organizations.id}`} className="link mt-1 text-sm font-semibold">by {e.organizations.name} · {e.organizations.type}</Link>}
                <div className="mt-3 h-2 overflow-hidden rounded-full" style={{ background: "var(--surface)" }}>
                  <div className="h-full" style={{ width: `${Math.min(100, ((e.taken ?? 0) / e.capacity) * 100)}%`, background: "var(--accent)" }} />
                </div>
                <p className="mt-1 text-xs opacity-80">{left > 0 ? `${left} of ${e.capacity} seats left` : "Sold out"}</p>
                <div className="mt-auto flex flex-wrap gap-3 pt-4">
                  <button onClick={() => toggle(e.id)} aria-pressed={plan.includes(e.id)} className={`${plan.includes(e.id) ? "btn" : "btn-ghost"} btn-sm`}>{plan.includes(e.id) ? "✓ In my plan" : "+ Add to plan"}</button>
                  <Link href={`/events/${e.slug}`} className="btn btn-sm">Details</Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {chosen.length > 0 && (
        <aside className="fixed inset-x-0 bottom-0 z-20 max-h-44 overflow-y-auto border-t border-white/10 bg-[#1b0a3d]/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto max-w-6xl">
            <p className="text-sm font-semibold">My plan ({chosen.length}) · Total {money(chosen.reduce((s, e) => s + e.fee, 0))}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {chosen.map((e) => (
                <li key={e.id} className="chip flex items-center gap-3">
                  <Link href={`/events/${e.slug}/register`}>Book {e.title} →</Link>
                  <button onClick={() => toggle(e.id)} aria-label={`Remove ${e.title}`}>×</button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      )}
    </>
  );
}
