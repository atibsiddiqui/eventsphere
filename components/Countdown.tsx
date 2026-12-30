"use client";

import { useEffect, useState } from "react";

export default function Countdown({ to }: { to: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, new Date(to).getTime() - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [to]);
  const s = Math.floor((left ?? 0) / 1000);
  const parts = [["Days", Math.floor(s / 86400)], ["Hours", Math.floor(s / 3600) % 24], ["Mins", Math.floor(s / 60) % 60], ["Secs", s % 60]];
  return (
    <div className="flex gap-2" aria-label="Time until the event">
      {parts.map(([label, n]) => (
        <div key={label} className="count w-16 border border-white/15 bg-black/30 py-2 text-center">
          <div className="text-2xl font-bold tabular-nums">{left === null ? "--" : String(n).padStart(2, "0")}</div>
          <div className="text-[10px] uppercase tracking-widest opacity-75">{label}</div>
        </div>
      ))}
    </div>
  );
}
