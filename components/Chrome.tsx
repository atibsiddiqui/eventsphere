"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";

export default function Navbar() {
  const { user, role } = useUser();
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const router = useRouter();
  const links = [
    ["/", "Events"], ["/organizations", "Organizations"], ["/organizer", "Organizer"], ["/sponsor", "Sponsor"],
    ...(user ? [["/tickets", "My Tickets"]] : []),
    ...(role !== "attendee" ? [["/dashboard", "Dashboard"]] : []),
    ...(role === "admin" ? [["/admin", "Admin"]] : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#12052b]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between px-4 py-3">
        <Link href="/" className="pixel text-2xl font-bold">▚ Event<span className="gradient-text">Sphere</span></Link>
        <button className="chip md:hidden" onClick={() => setOpen(!open)} aria-expanded={open}>Menu</button>
        <nav onClick={() => setOpen(false)} className={`${open ? "flex" : "hidden"} w-full flex-col gap-3 pt-4 md:flex md:w-auto md:flex-row md:items-center md:gap-5 md:pt-0`}>
          {links.map(([href, label]) => (
            <Link key={href} href={href} className={`text-sm hover:text-fuchsia-300 ${path === href ? "text-fuchsia-300" : ""}`}>{label}</Link>
          ))}
          {user ? (
            <>
              <span title={`Logged in as ${user.email}`} className="max-w-[11rem] truncate text-xs text-slate-400 md:hidden xl:inline">{user.email}</span>
              <button className="btn-ghost btn-sm" onClick={async () => { await supabase!.auth.signOut(); router.push("/"); }}>Log out</button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm hover:text-fuchsia-300">Login</Link>
              <Link href="/login?mode=signup" className="btn btn-sm">Register</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
