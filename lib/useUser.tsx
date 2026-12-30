"use client";

import type { User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "./supabase";

export type Role = "attendee" | "organizer" | "admin";
type Auth = { user: User | null; role: Role; loading: boolean };

const Context = createContext<Auth>({ user: null, role: "attendee", loading: true });
export const useUser = () => useContext(Context);

// Read before Supabase clears the address bar: did this tab open a password-reset link?
const fromResetLink = typeof window !== "undefined" && window.location.hash.includes("type=recovery");

/** One shared login state, so every component sees the user and role at the same moment. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<Auth>({ user: null, role: "attendee", loading: !!supabase });

  useEffect(() => {
    if (!supabase) return;
    let latest = 0;
    const load = async (user: User | null) => {
      const request = ++latest;
      let role: Role = "attendee";
      if (user) {
        const { data } = await supabase!.from("profiles").select("role").eq("id", user.id).maybeSingle();
        role = (data?.role as Role) ?? "attendee";
      }
      if (request === latest) setAuth({ user, role, loading: false });
    };
    // setTimeout: Supabase calls must not run inside the auth callback itself
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      // Supabase may send the reset link to the home page instead: move to the right page
      if (event === "PASSWORD_RECOVERY" && fromResetLink && window.location.pathname !== "/reset-password") window.location.assign("/reset-password");
      setTimeout(() => load(s?.user ?? null), 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <Context.Provider value={auth}>{children}</Context.Provider>;
}
