import { notFound } from "next/navigation";
import Banner from "@/components/Banner";
import Explorer from "@/components/Explorer";
import { getEvents, getOrganizations } from "@/lib/events";
import { isOpen } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function OrganizationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [orgs, { events, demo, problem }] = await Promise.all([getOrganizations(), getEvents()]);
  const org = orgs.find((o) => o.id === id);
  if (!org) notFound();
  return (
    <div className="pt-10">
      <Banner demo={demo} problem={problem} />
      <p className="text-cyan-300">{org.type} · {org.city}</p>
      <h1 className="text-4xl font-extrabold">{org.name}</h1>
      <p className="mb-8 mt-2 text-slate-300">{org.about}</p>
      <Explorer events={events.filter((e) => e.organization_id === id && isOpen(e.starts_at))} />
    </div>
  );
}
