/** Ribbon of parallel curved lines. */
export default function Waves({ className = "", id = "w" }: { className?: string; id?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 800 240" preserveAspectRatio="none" className={`pointer-events-none ${className}`} fill="none">
      <defs>
        <linearGradient id={id} x1="0" x2="1"><stop stopColor="#ff1f3d" /><stop offset=".5" stopColor="#d600e8" /><stop offset="1" stopColor="#6a3cff" /></linearGradient>
      </defs>
      <g className="drift" stroke={`url(#${id})`} strokeWidth="2">
        {Array.from({ length: 11 }, (_, i) => (
          <path key={i} d={`M-80 ${40 + i * 13} C 160 ${-20 + i * 16}, 300 ${190 + i * 6}, 520 ${80 + i * 11} S 780 ${20 + i * 14}, 900 ${60 + i * 10}`} />
        ))}
      </g>
    </svg>
  );
}
