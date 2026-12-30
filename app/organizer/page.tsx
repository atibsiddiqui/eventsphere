"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Art from "@/components/Art";
import { Badge, Gate, Note } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { CATEGORIES, ORG_TYPES } from "@/lib/types";
import { useUser } from "@/lib/useUser";

function Apply() {
  const { user, role } = useUser();
  const [app, setApp] = useState<any>(undefined);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    const { data } = await supabase!.from("organizer_applications").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(1);
    setApp(data?.[0] ?? null);
  }, [user]);
  useEffect(() => { load(); }, [load]);

  if (role !== "attendee") return <div className="card">You are an approved organizer. <Link href="/dashboard" className="btn ml-3">Open dashboard</Link></div>;
  if (app === undefined) return <p>Loading…</p>;
  if (app && app.status !== "rejected") return <p className="card">Your application for <b>{app.org_name}</b> is <Badge status={app.status} />. We will review it soon.</p>;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const { error } = await supabase!.from("organizer_applications").insert(Object.fromEntries(new FormData(e.currentTarget)));
    error ? (error.code === "23505" ? load() : setMsg(error.message)) : load();
  }
  return (
    <form onSubmit={submit} className="card space-y-3">
      {app && <p className="text-amber-200">Your last application was not approved. You can apply again.</p>}
      <label className="block">Organization or your name<input name="org_name" required maxLength={100} className="field" /></label>
      <label className="block">Type<select name="org_type" className="field">{ORG_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label className="block">City<input name="city" required maxLength={80} className="field" /></label>
      <label className="block">Phone<input name="phone" type="tel" required maxLength={30} className="field" /></label>
      <label className="block">What events will you host?<textarea name="details" required maxLength={2000} rows={4} className="field" /></label>
      <Note text={msg} bad />
      <button className="btn w-full">Apply to organize</button>
    </form>
  );
}

export default function Organizer() {
  return (
    <div className="pt-10">
      <h1 className="text-4xl font-extrabold">Host anything. <span className="gradient-text">Sell out everything.</span></h1>
      <p className="mt-3 max-w-2xl text-slate-300">For colleges, fests, clubs and city organizers. Once an admin approves your event, you get an event page, online booking, payment verification, QR tickets and gate check-in.</p>
      <div className="my-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {CATEGORIES.map((c) => (
          <div key={c} className="overflow-hidden rounded-none border border-white/10"><Art category={c} className="h-28 w-full" /><p className="p-2 text-center text-sm">{c}</p></div>
        ))}
      </div>
      <div className="mx-auto max-w-xl"><Gate><Apply /></Gate></div>
    </div>
  );
}
