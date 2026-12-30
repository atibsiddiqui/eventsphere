"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { EventItem } from "@/lib/types";
import Logo from "./Logo";
import Poster from "./Poster";

export default function HeroSlider({ events }: { events: EventItem[] }) {
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || events.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setAt((i) => (i + 1) % events.length), 6000);
    return () => clearInterval(t);
  }, [paused, events.length]);
  const e = events[at % events.length];

  return (
    <section className="pt-6" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)}>
      <div key={e.slug} className="rise">
        <Poster event={e}>
          <Link href={`/events/${e.slug}/register`} className="btn">Book now</Link>
          <Link href={`/events/${e.slug}`} className="btn-ghost">Prizes and rules</Link>
        </Poster>
      </div>
      <div className="mt-7 flex justify-center gap-4">
        {events.map((x, i) => (
          <button key={x.slug} onClick={() => setAt(i)} aria-label={`Show ${x.title}`} aria-pressed={i === at} className={`rounded-2xl p-1 transition ${i === at ? "scale-125 bg-white/20" : "opacity-60 hover:opacity-100"}`}>
            <Logo event={x} className="h-12 w-12 sm:h-14 sm:w-14" />
          </button>
        ))}
      </div>
    </section>
  );
}
