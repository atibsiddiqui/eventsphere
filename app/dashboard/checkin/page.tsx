"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Scanner from "@/components/Scanner";
import { Gate, Note } from "@/components/ui";
import { shortDate } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";

function Desk() {
  const { user, role } = useUser();
  const wanted = useSearchParams().get("event");
  const [events, setEvents] = useState<{ id: string; title: string; starts_at: string }[] | null>(null);
  const [eid, setEid] = useState("");
  const [camera, setCamera] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let q = supabase!.from("events").select("id, title, starts_at").order("starts_at");
    if (role !== "admin") q = q.eq("owner_id", user!.id);
    q.then(({ data, error }) => {
      setEvents(data ?? []);
      setError(error?.message ?? "");
      // never guess: the person at the gate picks, unless there is only one choice
      setEid(data?.find((e) => e.id === wanted)?.id ?? (data?.length === 1 ? data[0].id : ""));
    });
  }, [user, role, wanted]);

  async function check(code: string) {
    code = code.trim();
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(code)) return setResult({ ok: false, message: "That is not an EventSphere ticket" });
    const { data, error } = await supabase!.rpc("check_in", { code, eid });
    setResult(error ? { ok: false, message: error.message } : data);
  }

  if (!events) return <p>Loading…</p>;
  return (
    <div className="card space-y-4">
      <Note text={error} bad />
      <label className="block">Which event is this gate for?
        <select value={eid} onChange={(e) => { setEid(e.target.value); setResult(null); }} className="field">
          <option value="">{events.length ? "Choose an event" : "You have no events yet"}</option>
          {events.map((e) => <option key={e.id} value={e.id}>{e.title} ({shortDate(e.starts_at)})</option>)}
        </select>
      </label>
      {eid && (
        <>
          <button className="btn w-full" onClick={() => setCamera(!camera)}>{camera ? "Stop camera" : "Scan with camera"}</button>
          {camera && <Scanner key={eid} onCode={check} />}
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); check(String(new FormData(e.currentTarget).get("code"))); }}>
            <input name="code" required placeholder="Ticket code" aria-label="Ticket code" className="field !mt-0" />
            <button className="btn">Check</button>
          </form>
          {result && <p role="status" className={`rise rounded-none p-5 text-center text-xl font-bold ${result.ok ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"}`}>{result.ok ? "✓ " : "✕ "}{result.message}</p>}
        </>
      )}
    </div>
  );
}

export default function CheckIn() {
  return (<div className="mx-auto max-w-md pt-8"><h1 className="mb-6 text-3xl font-extrabold">Gate check-in</h1><Gate roles={["organizer", "admin"]}><Suspense><Desk /></Suspense></Gate></div>);
}
