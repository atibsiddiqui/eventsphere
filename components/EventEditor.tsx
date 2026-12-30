"use client";

import { useState } from "react";
import { mediaUrl, qrUrl, supabase } from "@/lib/supabase";
import { CATEGORIES, type EventItem } from "@/lib/types";
import { useUser } from "@/lib/useUser";
import { Note } from "./ui";

// The site shows and accepts times in India Standard Time
const toInput = (iso?: string) => (iso ? new Date(new Date(iso).getTime() + 5.5 * 3600e3).toISOString().slice(0, 16) : "");
const fromInput = (v: string) => new Date(`${v}:00+05:30`).toISOString();

export default function EventEditor({ event, onSaved }: { event?: EventItem; onSaved: (id: string) => void }) {
  const { user, role } = useUser();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [people, setPeople] = useState(() => (event?.lineup ?? []).map((p) => ({ ...p, key: crypto.randomUUID() })));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const t = (k: string) => String(f.get(k) ?? "").trim();
    const lines = (k: string) => t(k).split("\n").map((x) => x.trim()).filter(Boolean);
    if (t("ends_at") <= t("starts_at")) return setMsg("The end time must be after the start time.");
    setBusy(true);
    setMsg("");
    const row: Record<string, unknown> = {
      title: t("title"), category: t("category"), tagline: t("tagline"), description: t("description"), venue: t("venue"), city: t("city"),
      starts_at: fromInput(t("starts_at")), ends_at: fromInput(t("ends_at")), fee: Number(t("fee")), capacity: Number(t("capacity")),
      incharge_name: t("incharge_name"), incharge_phone: t("incharge_phone"), incharge_email: t("incharge_email"), volunteer_info: t("volunteer_info"),
      instructions: lines("instructions"),
      rules: lines("rules"),
      prizes: lines("prizes").slice(0, 10).map((l) => { const [place, amount = ""] = l.split("|"); return { place: place.trim(), amount: Number(amount.replace(/[^0-9]/g, "")) }; }),
      team: lines("team").slice(0, 20).map((l) => { const [name, role = "", phone = ""] = l.split("|").map((x) => x.trim()); return phone ? { name, role, phone } : { name, role }; }),
      agenda: lines("agenda").map((l) => { const [time, ...rest] = l.split("|"); return rest.length ? { time: time.trim(), title: rest.join("|").trim() } : { time: "", title: l }; }),
      is_published: f.has("is_published"),
    };
    if (role === "admin") row.is_featured = f.has("is_featured");
    const file = f.get("qr") as File;
    if (file?.size) {
      const path = `${user!.id}/${crypto.randomUUID()}.${file.type.split("/")[1]}`;
      const up = await supabase!.storage.from("payment-qr").upload(path, file);
      if (up.error) { setBusy(false); return setMsg(`QR upload failed: ${up.error.message}`); }
      row.payment_qr_path = path;
    }
    for (const [field, column] of [["logo", "logo_path"], ["cover", "cover_path"]]) {
      const image = f.get(field) as File;
      if (!image?.size) continue;
      const path = `${user!.id}/${crypto.randomUUID()}.${image.type.split("/")[1]}`;
      const up = await supabase!.storage.from("event-media").upload(path, image);
      if (up.error) { setBusy(false); return setMsg(`Image upload failed: ${up.error.message}`); }
      row[column] = path;
    }
    const lineup: EventItem["lineup"] = [];
    for (const person of people) {
      const name = t(`name_${person.key}`);
      if (!name) continue;
      let photo = person.photo;
      const pic = f.get(`photo_${person.key}`) as File;
      if (pic?.size) {
        const path = `${user!.id}/${crypto.randomUUID()}.${pic.type.split("/")[1]}`;
        const up = await supabase!.storage.from("event-media").upload(path, pic);
        if (up.error) { setBusy(false); return setMsg(`Photo upload failed: ${up.error.message}`); }
        photo = path;
      }
      lineup.push(photo ? { name, photo } : { name });
    }
    row.lineup = lineup;
    if (!event) {
      row.owner_id = user!.id;
      row.slug = `${t("title").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "event"}-${crypto.randomUUID().slice(0, 6)}`;
    }
    const q = event ? supabase!.from("events").update(row).eq("id", event.id) : supabase!.from("events").insert(row);
    const { data, error } = await q.select("id").single();
    setBusy(false);
    if (error) return setMsg(error.message);
    setMsg("Saved.");
    onSaved(data.id);
  }

  const input = (name: keyof EventItem, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">{label}<input name={name} defaultValue={(event?.[name] as string) ?? ""} className="field" {...props} /></label>
  );

  return (
    <form onSubmit={submit} className="card grid gap-4 sm:grid-cols-2">
      {input("title", "Title", { required: true, minLength: 3, maxLength: 120 })}
      <label className="block">Category (sets the font, colours and artwork)<select name="category" defaultValue={event?.category} className="field">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
      {input("tagline", "Tagline", { maxLength: 160 })}
      {input("venue", "Venue", { required: true })}
      {input("city", "City", { required: true })}
      <label className="block">Starts (IST)<input type="datetime-local" name="starts_at" required defaultValue={toInput(event?.starts_at)} className="field" /></label>
      <label className="block">Ends (IST)<input type="datetime-local" name="ends_at" required defaultValue={toInput(event?.ends_at)} className="field" /></label>
      {input("fee", "Fee in ₹ (0 = free)", { type: "number", min: 0, max: 100000, required: true, defaultValue: event?.fee ?? 0 })}
      {input("capacity", "Seats", { type: "number", min: 1, required: true, defaultValue: event?.capacity ?? 100 })}
      <label className="block">Payment QR image (paid events)<input type="file" name="qr" accept="image/png,image/jpeg,image/webp" className="field" />
        {event?.payment_qr_path && <img src={qrUrl(event.payment_qr_path)} alt="Current payment QR" className="mt-2 w-28 rounded-xl bg-white p-1" />}
      </label>
      {input("incharge_name", "Incharge name", { required: true })}
      {input("incharge_phone", "Incharge phone", { type: "tel" })}
      {input("incharge_email", "Incharge email", { type: "email" })}
      {input("volunteer_info", "Volunteer message")}
      <label className="block sm:col-span-2">Description<textarea name="description" rows={4} maxLength={4000} defaultValue={event?.description} className="field" /></label>
      <label className="block">Instructions (one per line)<textarea name="instructions" rows={4} defaultValue={event?.instructions.join("\n")} className="field" /></label>
      <label className="block">Schedule (one per line: 10:00 AM | Keynote)<textarea name="agenda" rows={4} defaultValue={event?.agenda.map((a) => (a.time ? `${a.time} | ${a.title}` : a.title)).join("\n")} className="field" /></label>
      <label className="block">Event logo (square image)<input type="file" name="logo" accept="image/png,image/jpeg,image/webp" className="field" /></label>
      <label className="block">Cover picture (wide image)<input type="file" name="cover" accept="image/png,image/jpeg,image/webp" className="field" /></label>
      <label className="block">Prize money (one per line: First prize | 25000)<textarea name="prizes" rows={4} defaultValue={event?.prizes.map((x) => `${x.place} | ${x.amount}`).join("\n")} className="field" /></label>
      <label className="block">Rules and regulations (one per line)<textarea name="rules" rows={4} defaultValue={event?.rules.join("\n")} className="field" /></label>
      <label className="block sm:col-span-2">Organizing team (one per line: Name | Role | Phone, phone is optional and public)<textarea name="team" rows={4} defaultValue={event?.team.map((x) => [x.name, x.role, x.phone].filter(Boolean).join(" | ")).join("\n")} className="field" /></label>
      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="mb-1">Lineup: speakers, artists or hosts (up to 9)</legend>
        {people.map((person) => (
          <div key={person.key} className="flex flex-wrap items-center gap-2">
            <input name={`name_${person.key}`} defaultValue={person.name} placeholder="Name" aria-label="Name" maxLength={60} className="field !mt-0 !w-52" />
            {person.photo && <img src={mediaUrl(person.photo)} alt="" className="h-11 w-11 object-cover" />}
            <input type="file" name={`photo_${person.key}`} accept="image/png,image/jpeg,image/webp" aria-label="Photo" className="max-w-[15rem] text-sm" />
            <button type="button" className="chip" onClick={() => setPeople(people.filter((x) => x.key !== person.key))}>Remove</button>
          </div>
        ))}
        {people.length < 9 && <button type="button" className="btn-ghost btn-sm" onClick={() => setPeople([...people, { name: "", key: crypto.randomUUID() }])}>+ Add person</button>}
        <p className="text-xs text-slate-400">Photos up to 3 MB. Cut-outs with a transparent background look best on the colour blocks. Only upload photos you have permission to use.</p>
      </fieldset>
      <label><input type="checkbox" name="is_published" defaultChecked={event?.is_published ?? true} /> Published (visible to everyone)</label>
      {role === "admin" && <label><input type="checkbox" name="is_featured" defaultChecked={event?.is_featured} /> Spotlight on home page</label>}
      {role !== "admin" && <p className="text-sm text-amber-200 sm:col-span-2">An admin reviews new events. Changing a live event (other than seats or visibility) hides it and pauses booking until it is approved again.</p>}
      <div className="sm:col-span-2"><Note text={msg} /></div>
      <button className="btn sm:col-span-2" disabled={busy}>{busy ? "Saving…" : event ? "Save changes" : "Create event"}</button>
    </form>
  );
}
