import Link from "next/link";
import { notFound } from "next/navigation";
import Banner from "@/components/Banner";
import Logo from "@/components/Logo";
import RegisterForm from "@/components/RegisterForm";
import { Gate } from "@/components/ui";
import { getEvents } from "@/lib/events";
import { isOpen, longDate } from "@/lib/format";
import { onlinePayments } from "@/lib/server/pay";
import { themeOf } from "@/lib/themes";

export const dynamic = "force-dynamic";

export default async function Register({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { events, demo, problem } = await getEvents();
  const event = events.find((e) => e.slug === slug);
  if (!event) {
    if (problem) return <Banner demo={demo} problem={problem} />;
    notFound();
  }
  const theme = themeOf(event.category);
  return (
    <>
      <div aria-hidden data-theme={theme} className="theme-bg bg-fx fixed inset-0 -z-10" />
      <div data-theme={theme} className="themed mx-auto max-w-md pt-8">
        <Link href={`/events/${slug}`} className="no-print link text-sm font-semibold">← Event details</Link>
        <div className="no-print mt-3 flex items-center gap-4">
          <Logo event={event} />
          <h1 className="min-w-0 break-words" style={{ fontSize: "calc(2.2rem * var(--scale, 1))", lineHeight: 1.05 }}>{event.title}</h1>
        </div>
        <p className="no-print mt-2 opacity-80">{longDate(event.starts_at)}</p>
        {isOpen(event.starts_at) ? <Gate><RegisterForm event={event} online={onlinePayments()} /></Gate> : <p className="card mt-6">Registration is closed. Past tickets are in My Tickets.</p>}
      </div>
    </>
  );
}
