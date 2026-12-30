import Link from "next/link";
import Banner from "@/components/Banner";
import Explorer from "@/components/Explorer";
import HeroSlider from "@/components/HeroSlider";
import Winners from "@/components/Winners";
import { getEvents } from "@/lib/events";
import { isOpen, prizePool, rupees } from "@/lib/format";
import { themeOf } from "@/lib/themes";
import { CATEGORIES } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { events, demo, problem } = await getEvents();
  const upcoming = events.filter((e) => isOpen(e.starts_at));
  const champions = events.filter((e) => e.winners?.length).reverse().slice(0, 6);

  return (
    <>
      <Banner demo={demo} problem={problem} />
      {upcoming.length ? <HeroSlider events={[...upcoming].sort((x, y) => Number(y.is_featured) - Number(x.is_featured)).slice(0, 5)} /> : <h1 className="py-24 text-center text-4xl font-bold">New events are coming soon</h1>}
      <section className="mt-10 grid grid-cols-3 gap-3 text-center">
        {[[String(upcoming.length), "Events", "bg-[#f72585]"], [rupees(upcoming.reduce((n, e) => n + prizePool(e.prizes), 0)), "Prize money", "bg-yellow-300 !text-black"], [String(new Set(upcoming.map((e) => e.organization_id).filter(Boolean)).size), "Organizers", "bg-[#4361ee]"]].map(([n, label, color]) => (
          <div key={label} className={`${color} -skew-x-3 py-4 text-white`}><p className="pixel text-xl font-bold sm:text-4xl">{n}</p><p className="text-xs font-bold uppercase tracking-widest">{label}</p></div>
        ))}
      </section>
      <div className="my-10 overflow-hidden -rotate-1 bg-[#ff1f3d] py-3" aria-hidden>
        <div className="marquee flex w-max gap-10 whitespace-nowrap pixel text-2xl font-bold text-white">
          {[...CATEGORIES, ...CATEGORIES, ...CATEGORIES, ...CATEGORIES].map((c, i) => <span key={i}>{c} ✦</span>)}
        </div>
      </div>
      <section id="events" className="scroll-mt-24">
        <h2 className="mb-4 text-4xl font-bold">Find your <span className="gradient-text">next experience</span></h2>
        <Explorer events={upcoming} />
      </section>
      {champions.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-4 text-4xl font-bold">Hall of <span className="gradient-text">fame</span></h2>
          <div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {champions.map((e) => (
              <div key={e.id} data-theme={themeOf(e.category)} className="themed theme-bg frame p-5">
                <h3 className="mb-3" style={{ fontSize: "calc(1.4rem * var(--scale, 1))", lineHeight: 1.15 }}><Link href={`/events/${e.slug}`}>{e.title}</Link></h3>
                <Winners winners={e.winners!} />
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="mt-16 grid gap-4 sm:grid-cols-3">
        {[["1", "Pick an event", "Browse, filter and add favourites to your plan."], ["2", "Book in a minute", "Free events confirm instantly. Paid events: scan, pay and upload proof."], ["3", "Scan and enter", "Show your QR ticket at the gate."]].map(([n, t, d]) => (
          <div key={n} className="card"><span className="gradient-text text-4xl font-extrabold">{n}</span><h3 className="mt-2 font-bold">{t}</h3><p className="text-sm text-slate-400">{d}</p></div>
        ))}
      </section>
    </>
  );
}
