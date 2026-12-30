export type Category = "Stand-up" | "Music" | "Hackathon" | "Coding" | "Marathon" | "Cultural" | "Gaming" | "Conference" | "Wedding" | "Meetup";
export const CATEGORIES: Category[] = ["Stand-up", "Music", "Hackathon", "Coding", "Marathon", "Cultural", "Gaming", "Conference", "Wedding", "Meetup"];

export const ORG_TYPES = ["College", "College Fest", "City", "Club"] as const;
export type Organization = { id: string; name: string; type: (typeof ORG_TYPES)[number]; city: string; about: string };

export type EventItem = {
  id: string; owner_id: string | null; slug: string; title: string; category: Category; tagline: string; description: string;
  venue: string; city: string; starts_at: string; ends_at: string; fee: number; capacity: number; payment_qr_path: string | null;
  incharge_name: string; incharge_phone: string; incharge_email: string; volunteer_info: string;
  instructions: string[]; agenda: { time: string; title: string }[]; is_featured: boolean; is_published: boolean;
  taken?: number;
  prizes: { place: string; amount: number }[]; team: { name: string; role: string; phone?: string }[]; rules: string[];
  logo_path: string | null; cover_path: string | null;
  lineup: { name: string; photo?: string }[];
  organization_id: string | null; organizations?: Organization | null;
  approval: "pending" | "approved" | "rejected"; review_note: string; updated_at: string;
  winners?: Winner[];
};

/** reg is the booking that gets the winner certificate (optional) */
export type Winner = { place: string; name: string; reg?: string };

export type Registration = {
  id: string; event_id: string; user_id: string; full_name: string; email: string; phone: string; ticket_code: string;
  proof_path: string | null; status: "pending" | "confirmed" | "rejected"; checked_in_at: string | null; accepted_rules: boolean; created_at: string;
  payment_ref?: string | null; payment_id?: string | null;
};
