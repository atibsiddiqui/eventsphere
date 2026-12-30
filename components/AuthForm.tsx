"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Note } from "./ui";

const emailProblem = (m: string) =>
  /rate limit|security purposes/i.test(m) ? "Too many emails were requested. Please try again later."
  : /not authorized|sending/i.test(m) ? "The email could not be sent. The site owner needs to set up email (see SETUP.md)."
  : m;

export default function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const mode = params.get("mode");
  const signup = mode === "signup", forgot = mode === "forgot";
  const raw = params.get("next") ?? "/";
  const next = /^\/(?![\/\\])/.test(raw) ? raw : "/"; // only paths on this site
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return setMsg("Connect Supabase first (see SETUP.md).");
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")), password = String(f.get("password"));
    setBusy(true);
    setMsg("");
    if (forgot) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset-password` });
      setBusy(false);
      return setMsg(error ? emailProblem(error.message) : "If that email has an account, a reset link is on its way. Check spam too.");
    }
    const { data, error } = signup
      ? await supabase.auth.signUp({ email, password, options: { data: { full_name: f.get("full_name") }, emailRedirectTo: `${location.origin}/login` } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMsg(error.message);
    else if (data.session) router.push(next);
    else setMsg("Check your email to confirm your account, then log in.");
  }

  const to = (m: string) => `/login?${m ? `mode=${m}&` : ""}next=${encodeURIComponent(next)}`;

  return (
    <div className="rise mx-auto max-w-sm py-14">
      <h1 className="text-3xl font-extrabold">
        {forgot ? "Reset your password" : <>{signup ? "Join " : "Welcome back to "}<span className="gradient-text">EventSphere</span></>}
      </h1>
      <form key={mode} onSubmit={submit} className="card mt-6 space-y-4">
        {signup && <label className="block">Full name<input name="full_name" required maxLength={100} className="field" /></label>}
        <label className="block">Email<input name="email" type="email" required autoComplete="email" className="field" /></label>
        {!forgot && (
          <>
            <label className="block">Password<input name="password" type={show ? "text" : "password"} required minLength={6} autoComplete={signup ? "new-password" : "current-password"} className="field" /></label>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={show} onChange={(x) => setShow(x.target.checked)} /> Show password</label>
              {!signup && <Link className="text-fuchsia-300" href={to("forgot")} onClick={() => setMsg("")}>Forgot password?</Link>}
            </div>
          </>
        )}
        <Note text={msg} />
        <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : forgot ? "Send reset link" : signup ? "Create account" : "Log in"}</button>
      </form>
      <Link className="mt-4 block text-sm text-fuchsia-300" href={to(signup || forgot ? "" : "signup")} onClick={() => setMsg("")}>
        {forgot ? "← Back to log in" : signup ? "Already have an account? Log in" : "New here? Create an account"}
      </Link>
    </div>
  );
}
