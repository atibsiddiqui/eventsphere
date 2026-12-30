"use client";

import { useRouter } from "next/navigation";
import EventEditor from "@/components/EventEditor";
import { Gate } from "@/components/ui";

export default function NewEvent() {
  const router = useRouter();
  return (
    <div className="pt-8">
      <h1 className="mb-6 text-3xl font-extrabold">New event</h1>
      <Gate roles={["organizer", "admin"]}><EventEditor onSaved={(id) => router.push(`/dashboard/${id}`)} /></Gate>
    </div>
  );
}
