import { createClient } from "@supabase/supabase-js";

// Also accepts the URL if it was copied with a trailing "/" or "/rest/v1/"
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/(rest\/v1\/?)?$/, "");
const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)?.trim();

/** null until .env.local is filled in. The site then shows sample events (demo mode). */
export const supabase = url && key && !url.includes("YOUR-PROJECT") ? createClient(url, key) : null;

export const mediaUrl = (path: string) => supabase!.storage.from("event-media").getPublicUrl(path).data.publicUrl;
export const qrUrl = (path: string) => supabase!.storage.from("payment-qr").getPublicUrl(path).data.publicUrl;
