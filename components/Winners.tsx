import type { EventItem } from "@/lib/types";

export default function Winners({ winners }: { winners: NonNullable<EventItem["winners"]> }) {
  return (
    <ul className="space-y-2">
      {winners.map((w, i) => (
        <li key={i} className="flex items-center gap-3">
          <span aria-hidden className="text-2xl">{["🥇", "🥈", "🥉"][i] ?? "🏅"}</span>
          <span className="min-w-0 break-words"><b>{w.name}</b><br /><span className="text-sm opacity-80">{w.place}</span></span>
        </li>
      ))}
    </ul>
  );
}
