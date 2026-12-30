import Link from "next/link";
import { notFound } from "next/navigation";
import Banner from "@/components/Banner";
import EventTabs from "@/components/EventTabs";
import Poster from "@/components/Poster";
import ShareBar from "@/components/ShareBar";
import Winners from "@/components/Winners";
import { getEvents } from "@/lib/events";
import { isOpen, longDate, money } from "@/lib/format";
import { themeOf } from "@/lib/themes";

export const dynamic = "force-dynamic";

// the title and text that WhatsApp and search engines show for a shared link
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = (await getEvents()).events.find((x) => x.slug === slug);
  if (!e) return {};
  const description = `${longDate(e.starts_at)} · ${e.venue}, ${e.city}. ${e.tagline}`;
  return { title: `${e.title} · EventSphere`, description, openGraph: { title: e.title, description } };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { events, demo, problem } = await getEvents();
  const e = events.find((x) => x.slug === slug);
  if (!e) {
    if (problem) return <Banner demo={demo} problem={problem} />;
    notFound();
  }
  const open = isOpen(e.starts_at);
  const theme = themeOf(e.category);
  return (
    <>
      <div aria-hidden data-theme={theme} className="theme-bg fixed inset-0 -z-10" />
      <div data-theme={theme} className="themed">
        <Banner demo={demo} />
        <div className="mt-6">
          <Poster event={e}>
            {open ? <Link href={`/events/${e.slug}/register`} className="btn">Register now →</Link> : <button className="btn" disabled>Registration closed</button>}
          </Poster>
        </div>
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            {e.organizations && <p className="mb-4 font-semibold">Organized by <Link href={`/organizations/${e.organizations.id}`} className="link underline">{e.organizations.name}</Link> · {e.organizations.type}</p>}
            {!!e.winners?.length && <section className="card mb-6"><h2 className="mb-3 text-2xl">Winners</h2><Winners winners={e.winners} /></section>}
            <EventTabs event={e} open={open} />
          </div>
          <aside className="card h-fit space-y-3">
            <p className="display text-4xl">{money(e.fee)}</p>
            <p>{longDate(e.starts_at)}</p>
            <p>{e.venue}, {e.city}</p>
            <a className="link font-semibold" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.venue}, ${e.city}`)}`}>Open in Maps ↗</a>
            <p className="text-sm opacity-80">{Math.max(0, e.capacity - (e.taken ?? 0))} of {e.capacity} seats left</p>
            <ShareBar event={e} />
          </aside>
        </div>
      </div>
    </>
  );
}
