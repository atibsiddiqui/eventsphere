import { mediaUrl, supabase } from "@/lib/supabase";
import { LOOK } from "@/lib/themes";
import type { Category, EventItem } from "@/lib/types";

/** Poster collage: one colour block per person, name in the top right corner. */
export default function Lineup({ people, category }: { people: EventItem["lineup"]; category: Category }) {
  const { blocks, faces } = LOOK[category];
  return (
    <ul className="grid grid-cols-2 gap-2.5">
      {people.slice(0, 9).map((p, i) => (
        <li key={i} className={`rise relative overflow-hidden text-white ${i === people.length - 1 && i % 2 === 0 ? "col-span-2 aspect-[2/1]" : "aspect-square sm:aspect-[5/4]"}`} style={{ background: blocks[i % blocks.length], animationDelay: `${i * 90}ms` }}>
          {p.photo && supabase
            ? <img src={mediaUrl(p.photo)} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
            : <img src={`/art/${faces[i % faces.length]}.webp`} alt="" className="absolute inset-x-0 bottom-0 mx-auto h-[82%] object-contain" />}
          <span className="absolute right-0 top-0 max-w-[75%] bg-black/55 px-2 py-1 text-right text-[11px] font-extrabold uppercase leading-tight">{p.name}</span>
        </li>
      ))}
    </ul>
  );
}
