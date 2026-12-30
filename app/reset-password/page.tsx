"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Note } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";

/** The link in the "reset password" email lands here, already signed in. */
export default function ResetPassword() {
  const { user, loading } = useUser();
  const [expired, setExpired] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("error")) setExpired(hash.get("error_description") ?? "This link does not work.");
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password !== f.get("again")) return setMsg("The two passwords do not match.");
    setBusy(true);
    setMsg("");
    const { error } = await supabase!.auth.updateUser({ password });
    setBusy(false);
    if (error) setMsg(error.message);
    else setDone(true);
  }

  const askAgain = <Link href="/login?mode=forgot" className="btn mt-4">Send a new link</Link>;
  const type = show ? "text" : "password";

  return (
    <div className="rise mx-auto max-w-sm py-14">
      <h1 className="text-3xl font-extrabold">New password</h1>
      {!supabase ? <p className="card mt-6">Connect Supabase first (see SETUP.md).</p>
      : done ? (
        <div className="card mt-6"><p role="status">Your password is changed. You are logged in.</p><Link href="/" className="btn mt-4">Go to events</Link></div>
      ) : expired ? (
        <div className="card mt-6"><p role="status">{expired}</p>{askAgain}</div>
      ) : loading ? <p className="mt-6">Loading…</p>
      : !user ? (
        <div className="card mt-6"><p>Open this page from the reset link in your email.</p>{askAgain}</div>
      ) : (
        <form onSubmit={submit} className="card mt-6 space-y-4">
          <p className="break-all text-sm text-slate-400">For {user.email}</p>
          <label className="block">New password<input name="password" type={type} required minLength={6} autoComplete="new-password" className="field" /></label>
          <label className="block">Type it again<input name="again" type={type} required minLength={6} autoComplete="new-password" className="field" /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={show} onChange={(x) => setShow(x.target.checked)} /> Show password</label>
          <Note text={msg} />
          <button className="btn w-full" disabled={busy}>{busy ? "Saving…" : "Save new password"}</button>
        </form>
      )}
    </div>
  );
}
