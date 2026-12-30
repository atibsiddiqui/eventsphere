import { mediaUrl, supabase } from "@/lib/supabase";
import { themeOf } from "@/lib/themes";
import type { Category, EventItem } from "@/lib/types";

/** Poster art: a themed backdrop with 3D objects. An uploaded cover picture replaces it. */
type Item = [name: string, x: number, y: number, size: number, tilt?: number];

const ITEMS: Record<Category, Item[]> = {
  "Stand-up": [["rofl", 140, 70, 140, -14], ["joy", 535, 260, 130, 12], ["clap", 150, 280, 100, -10], ["mic", 250, 80, 300, -8]],
  Music: [["drum", 140, 255, 150, -8], ["headphones", 510, 70, 150, 12], ["notes", 165, 70, 100, -12], ["guitar", 245, 75, 310, 0]],
  Hackathon: [["laptop", 145, 250, 160, -6], ["bulb", 520, 60, 130, 14], ["robot", 510, 265, 135, 6], ["rocket", 250, 70, 290, 0]],
  Coding: [["keyboard", 440, 315, 160, 10], ["stopwatch", 525, 55, 125, 12], ["bug", 165, 55, 90, -18], ["trophy", 385, 120, 260, 4]],
  Marathon: [["shoe", 140, 270, 130, -10], ["medal", 520, 70, 130, 12], ["runner", 260, 90, 280]],
  Cultural: [["diya", 140, 260, 140], ["drum", 520, 260, 130, 10], ["masks", 510, 60, 130, 10], ["dancer", 260, 80, 290]],
  Gaming: [["joystick", 140, 255, 140, -10], ["trophy", 515, 60, 130, 10], ["gamepad", 240, 80, 320, -6]],
  Conference: [["chart", 140, 250, 140, -8], ["bulb", 520, 70, 130, 12], ["cap", 255, 85, 290]],
  Wedding: [["bouquet", 140, 240, 160, -10], ["ring", 270, 85, 280, 8]],
  Meetup: [["coffee", 510, 255, 150, 10], ["bulb", 160, 70, 120, -12], ["handshake", 255, 85, 290]],
};

const BACK: Record<Category, [string, string, string]> = {
  "Stand-up": ["#ffd60a", "#ff9f0a", "#e5233d"], Music: ["#3b0a75", "#12022e", "#ff2e97"], Hackathon: ["#0b2a6b", "#040a1c", "#00e0ff"],
  Coding: ["#06210a", "#010401", "#39ff14"], Marathon: ["#ff8a00", "#e52e00", "#ffe066"], Cultural: ["#e6005c", "#ff7b00", "#ffe600"],
  Gaming: ["#5b00d6", "#14003d", "#00f5ff"], Conference: ["#1f6fe0", "#06245c", "#7df9ff"], Wedding: ["#e0486b", "#6d0036", "#ffd6a5"],
  Meetup: ["#0fa18f", "#063b36", "#f0f3bd"],
};
const many = (n: number) => Array.from({ length: n }, (_, i) => i);

function Backdrop({ kind, c }: { kind: Category; c: string }) {
  if (kind === "Stand-up")
    return (
      <>
        <g fill="#fff" opacity=".28">{many(18).map((i) => <path key={i} d="M400 225 L370 -300 L430 -300Z" transform={`rotate(${i * 20} 400 225)`} />)}</g>
        {[0, 800].map((x) => <g key={x} fill={c}><rect x={x ? x : -600} y="-600" width="600" height="1650" />{many(12).map((i) => <circle key={i} cx={x} cy={i * 90 - 270} r="62" />)}</g>)}
        <g transform="translate(525 150) rotate(8) scale(.85)">
          <path d="M0 0h170a20 20 0 0 1 20 20v60a20 20 0 0 1-20 20H60L20 135l8-35H0a20 20 0 0 1-20-20V20A20 20 0 0 1 0 0z" fill="#fff" stroke="#17120a" strokeWidth="5" />
          <text x="85" y="72" textAnchor="middle" fontFamily="Bangers, sans-serif" fontSize="52" fill="#17120a">HA HA!</text>
        </g>
      </>
    );
  if (kind === "Music")
    return (
      <>
        <g fill="none" strokeWidth="5">{many(6).map((i) => <circle key={i} cx="400" cy="225" r={90 + i * 48} stroke={i % 2 ? "#3ef2ff" : c} opacity={0.75 - i * 0.11} />)}</g>
        {many(80).map((i) => <rect key={i} className="eq" style={{ animationDelay: `${(i % 7) * 0.14}s` }} x={i * 20 - 396} y={410 - ((i * 47) % 90)} width="12" height={400} rx="6" fill={i % 2 ? "#3ef2ff" : c} opacity=".8" />)}
      </>
    );
  if (kind === "Hackathon")
    return (
      <>
        <g stroke={c} opacity=".18">{many(41).map((i) => <path key={i} d={`M${i * 40 - 400} -400V850`} />)}{many(32).map((i) => <path key={i} d={`M-400 ${i * 40 - 400}H1200`} />)}</g>
        <circle cx="400" cy="225" r="165" fill={c} opacity=".12" />
        <circle cx="400" cy="225" r="165" fill="none" stroke={c} strokeWidth="6" strokeDasharray="60 18" />
        <text x="400" y="428" textAnchor="middle" fontFamily="Orbitron, sans-serif" fontWeight="800" fontSize="34" fill={c}>24:00:00</text>
      </>
    );
  if (kind === "Coding")
    return (
      <>
        <g transform="translate(165 85)">
          <rect width="330" height="280" rx="12" fill="#000" stroke={c} strokeWidth="3" />
          <path d="M0 36H330" stroke={c} strokeWidth="2" />
          {[["#ff5f56", 20], ["#ffbd2e", 42], ["#27c93f", 64]].map(([f, x]) => <circle key={x} cx={x as number} cy="18" r="6" fill={f as string} />)}
          <g fontFamily="VT323, monospace" fontSize="26" fill={c}>
            {["$ ./solve", "for (i = 0; i < n; i++)", "  if (seen[x - a[i]])", "    return true;", "> test 1 ... OK", "> test 2 ... OK", "ACCEPTED_"].map((t, i) => <text key={t} x="18" y={70 + i * 33} xmlSpace="preserve">{t}</text>)}
          </g>
        </g>
      </>
    );
  return (
    <>
      <g fill="#fff" opacity=".1">{many(14).map((i) => <path key={i} d="M400 225 L370 -300 L430 -300Z" transform={`rotate(${i * 25.7} 400 225)`} />)}</g>
      <circle cx="400" cy="225" r="155" fill={c} opacity=".35" />
      {many(30).map((i) => <circle key={i} cx={(i * 137) % 800} cy={(i * 89) % 450} r={3 + (i % 4)} fill={c} opacity=".8" />)}
    </>
  );
}

export default function Art({ event, category, className = "" }: { event?: EventItem; category?: Category; className?: string }) {
  const kind = event?.category ?? category ?? "Music";
  if (event?.cover_path && supabase) return <img src={mediaUrl(event.cover_path)} alt="" className={`object-cover ${className}`} />;
  const [a, b, c] = BACK[kind];
  const id = `bg-${themeOf(kind)}`;
  return (
    <svg viewBox="125 35 580 430" preserveAspectRatio="xMidYMid meet" className={className} aria-hidden>
      <defs><radialGradient id={id} gradientUnits="userSpaceOnUse" cx="400" cy="225" r="460"><stop stopColor={a} /><stop offset="1" stopColor={b} /></radialGradient></defs>
      <rect x="-600" y="-600" width="2000" height="1650" fill={a} />
      <rect x="-600" y="-600" width="2000" height="1650" fill={`url(#${id})`} />
      <Backdrop kind={kind} c={c} />
      {ITEMS[kind].map(([name, x, y, size, tilt = 0], i) => (
        <g key={i} transform={`rotate(${tilt} ${x + size / 2} ${y + size / 2})`}>
          <image className="bob" style={{ animationDelay: `${i * -1.3}s` }} href={`/art/${name}.webp`} x={x} y={y} width={size} height={size} />
        </g>
      ))}
    </svg>
  );
}
