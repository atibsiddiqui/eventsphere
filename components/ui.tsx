"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser, type Role } from "@/lib/useUser";

/** Shows children only to logged-in users with one of the roles. The database enforces the same rules. */
export function Gate({ roles, children }: { roles?: Role[]; children: React.ReactNode }) {
  const { user, role, loading } = useUser();
  const path = usePathname();
  if (!supabase) return <p className="card mt-6">Connect Supabase to use this page (see SETUP.md).</p>;
  if (loading) return <p className="mt-10 text-center text-slate-400">Loading…</p>;
  if (!user)
    return (
      <div className="card mt-6 text-center">
        <p className="mb-4">Log in to continue.</p>
        <Link className="btn" href={`/login?next=${encodeURIComponent(path)}`}>Log in or sign up</Link>
      </div>
    );
  if (roles && !roles.includes(role)) return <p className="card mt-6">Your account does not have access to this page.</p>;
  return <>{children}</>;
}

export const Note = ({ text, bad }: { text: string; bad?: boolean }) =>
  text ? <p role="status" className={bad ? "text-rose-300" : "text-amber-200"}>{text}</p> : null;

export const Badge = ({ status }: { status: string }) => (
  <span className={`rounded-full px-3 py-0.5 text-xs font-semibold capitalize ${
    { confirmed: "bg-emerald-400/20 text-emerald-300", approved: "bg-emerald-400/20 text-emerald-300", rejected: "bg-rose-400/20 text-rose-300" }[status] ?? "bg-amber-400/20 text-amber-200"
  }`}>{status}</span>
);
