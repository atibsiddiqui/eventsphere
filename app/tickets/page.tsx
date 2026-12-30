"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Ticket from "@/components/Ticket";
import { Badge, Gate, Note } from "@/components/ui";
import { payApi } from "@/lib/pay-client";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";

function List() {
  const { user } = useUser();
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState("");
  const [vols, setVols] = useState<any[]>([]);
  useEffect(() => {
    if (user) supabase!.from("volunteers").select("*, events(title)").eq("user_id", user.id).then(({ data }) => setVols(data ?? []));
  }, [user]);
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);
  useEffect(() => {
    if (user) supabase!.from("registrations").select("*, events(*)").eq("user_id", user.id).order("created_at", { ascending: false })
      .then(({ data, error }) => { setRows(data ?? []); setError(error?.message ?? ""); });
  }, [user, version]);
  // finishes an online payment whose window was closed too early (does nothing if online payment is off)
  useEffect(() => {
    if (user) payApi("sync").then((r) => r.booked && reload()).catch(() => {});
  }, [user]);
  if (!rows) return <p>Loading…</p>;
  return (
    <>
      <Note text={error} bad />
      {vols.map((v) => <p key={v.id} className="card mb-3 !p-4">Volunteer for <b>{v.events?.title ?? "an event"}</b> <Badge status={v.status} />{v.duty && ` · Duty: ${v.duty}`}{v.attended_at && " · ✓ attendance marked"}</p>)}
      {!rows.length && <p className="card">No tickets yet. <Link href="/" className="text-fuchsia-300">Find an event</Link>.</p>}
      <div className="grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {rows.filter((r) => r.events).map((r) => <Ticket key={r.id} reg={r} event={r.events} onChange={reload} />)}
      </div>
    </>
  );
}

export default function Tickets() {
  return (<div className="pt-8"><h1 className="mb-6 text-3xl font-extrabold">My tickets</h1><Gate><List /></Gate></div>);
}
