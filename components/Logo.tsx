import { mediaUrl, supabase } from "@/lib/supabase";
import type { Category, EventItem } from "@/lib/types";

const ICON: Partial<Record<Category, string>> = { Marathon: "medal", Cultural: "masks", Gaming: "gamepad", Conference: "cap", Wedding: "ring", Meetup: "handshake" };
const star = Array.from({ length: 28 }, (_, i) => {
  const r = i % 2 ? 37 : 49, a = (i * Math.PI) / 14;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");

function Mark({ kind }: { kind: Category }) {
  if (kind === "Stand-up")
    return (<><polygon points={star} fill="#e5233d" stroke="#17120a" strokeWidth="2.5" /><text x="50" y="62" textAnchor="middle" fontFamily="Bangers, sans-serif" fontSize="34" fill="#fff" transform="rotate(-10 50 50)">HA!</text></>);
  if (kind === "Music")
    return (<><circle cx="50" cy="50" r="48" fill="#0b0218" /><g fill="none"><circle cx="50" cy="50" r="42" stroke="#ff2e97" strokeWidth="3" /><circle cx="50" cy="50" r="33" stroke="#3ef2ff" strokeWidth="1.5" /></g><circle cx="50" cy="50" r="23" fill="#ff2e97" /><path d="M54 36v21a8 7 0 1 1-4-6V36l14 4v7z" fill="#fff" /></>);
  if (kind === "Hackathon")
    return (<><path d="M50 2 92 26v48L50 98 8 74V26z" fill="#1d4ed8" stroke="#00e0ff" strokeWidth="4" /><path d="M57 18 30 56h17l-6 28 30-40H54z" fill="#fff" /></>);
  if (kind === "Coding")
    return (<><rect x="3" y="3" width="94" height="94" rx="14" fill="#000" stroke="#39ff14" strokeWidth="4" /><text x="50" y="66" textAnchor="middle" fontFamily="VT323, monospace" fontSize="52" fill="#39ff14">{">_"}</text></>);
  return (<><circle cx="50" cy="50" r="48" fill="#fff" /><image href={`/art/${ICON[kind] ?? "trophy"}.webp`} x="12" y="12" width="76" height="76" /></>);
}

export default function Logo({ event, className = "h-16 w-16" }: { event: EventItem; className?: string }) {
  if (event.logo_path && supabase) return <img src={mediaUrl(event.logo_path)} alt={`${event.title} logo`} className={`shrink-0 rounded-full border-4 border-white object-cover ${className}`} />;
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={`${event.title} logo`} className={`shrink-0 drop-shadow-xl ${className}`}>
      <Mark kind={event.category} />
    </svg>
  );
}
