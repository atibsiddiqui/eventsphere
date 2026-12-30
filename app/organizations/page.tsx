import Link from "next/link";
import { getOrganizations } from "@/lib/events";

export const dynamic = "force-dynamic";

export default async function Organizations() {
  const list = await getOrganizations();
  return (
    <div className="pt-10">
      <h1 className="text-4xl font-extrabold">Colleges, fests and <span className="gradient-text">city organizers</span></h1>
      {!list.length && <p className="card mt-6">No organizations yet.</p>}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((o) => (
          <Link key={o.id} href={`/organizations/${o.id}`} className="card rise transition hover:-translate-y-1 hover:border-fuchsia-400/60">
            <span className="flex h-12 w-12 items-center justify-center rounded-none bg-gradient-to-br from-fuchsia-500 to-cyan-400 text-2xl font-extrabold">{o.name[0]}</span>
            <h2 className="mt-3 text-xl font-bold">{o.name}</h2>
            <p className="text-sm text-cyan-300">{o.type} · {o.city}</p>
            <p className="mt-2 text-sm text-slate-400">{o.about}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
