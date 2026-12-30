import orgs from "@/data/organizations.json";
import seed from "@/data/seed.json";
import { supabase } from "./supabase";
import type { EventItem, Organization } from "./types";

const demoOrgs = orgs.map((o) => ({ ...o, id: o.name.toLowerCase().replace(/ /g, "-") })) as Organization[];

const demoEvents = seed.map((e) => ({
  incharge_name: "Event desk", incharge_phone: "", incharge_email: "incharge@example.com",
  volunteer_info: "Join the crew: help with entry, guidance and stage support.",
  owner_id: null, payment_qr_path: null, is_published: true, taken: 0, logo_path: null, cover_path: null, approval: "approved", review_note: "", updated_at: "", ...e, id: e.slug,
  organizations: demoOrgs.find((o) => o.name === e.organization),
  organization_id: demoOrgs.find((o) => o.name === e.organization)?.id,
})) as unknown as EventItem[];

export async function getEvents(): Promise<{ events: EventItem[]; demo: boolean; problem?: string }> {
  if (!supabase) return { events: demoEvents, demo: true };
  const signal = AbortSignal.timeout(8000);
  const [list, seats] = await Promise.all([
    supabase.from("events").select("*, organizations(*)").eq("is_published", true).eq("approval", "approved").order("starts_at").abortSignal(signal),
    supabase.rpc("seats_taken").abortSignal(signal),
  ]);
  if (list.error) {
    console.error("Supabase:", list.error.message);
    return { events: [], demo: false, problem: "We could not reach the database. Check .env.local and that supabase/setup.sql was run." };
  }
  const taken = new Map<string, number>((seats.data ?? []).map((s: any) => [s.event_id, Number(s.taken)]));
  return { events: list.data.map((e) => ({ ...e, taken: taken.get(e.id) ?? 0 })) as EventItem[], demo: false };
}

export async function getOrganizations(): Promise<Organization[]> {
  if (!supabase) return demoOrgs;
  const { data, error } = await supabase.from("organizations").select("*").order("name").abortSignal(AbortSignal.timeout(8000));
  if (error) console.error("Supabase:", error.message);
  return (data ?? []) as Organization[];
}
