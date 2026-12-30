import Link from "next/link";
import { notFound } from "next/navigation";
import { SITE } from "@/lib/site";

// Plain starting text for a student project. It is not legal advice: read it and change it to match how you really work.
const PAGES: Record<string, { title: string; parts: [string, string][] }> = {
  privacy: {
    title: "Privacy",
    parts: [
      ["What we collect", "Your name, email and password (stored by our database provider, Supabase). When you book: your phone number, payment screenshot and UPI reference for QR payments, or the payment ID for online payments, and when you were checked in. When you volunteer, review or send an inquiry: what you type."],
      ["Who can see it", "You see your own bookings. The organizer of an event sees the bookings, volunteers and payment proof for that event. The site admin can see everything. Reviews and winner names are public; a review shows only your first name."],
      ["Payments", "Online payments are handled by Razorpay. Card and bank details are entered on Razorpay's window and never reach this website."],
      ["Keeping and deleting", "Records are kept while the event and your account exist. To get a copy or have your data deleted, contact us."],
    ],
  },
  terms: {
    title: "Terms of use",
    parts: [
      ["Bookings", "A ticket is for the person named on it. One account can hold one ticket per event. A paid booking is confirmed when the payment is verified."],
      ["At the event", "Follow the event's rules and the instructions of the organizers. Organizers may refuse entry to anyone who breaks them."],
      ["Organizers", "Organizers are responsible for their events, including the information shown, permissions, safety, prizes and refunds. Events appear only after an admin approves them."],
      ["Fair use", "Do not book with false details, upload fake payment proof, or try to disrupt the website."],
    ],
  },
  refunds: {
    title: "Cancellation and refunds",
    parts: [
      ["Free events", "You can cancel from My Tickets any time before the event starts."],
      ["Paid events", "Ask the event incharge (named on the event page) to cancel. The organizer decides whether the fee is returned."],
      ["Cancelled by the organizer", "If an event is cancelled, the organizer returns the fee to the same payment method."],
      ["Paid online but no ticket?", "Open My Tickets while logged in: the ticket is created then, or the money is refunded if no seat is left. Banks can take a few working days to show a refund."],
    ],
  },
  contact: { title: "Contact", parts: [["About an event", "Use the event incharge's phone or email on the event page. That is the quickest way."]] },
};

// only these four addresses exist; anything else is a real "not found"
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(PAGES).map((page) => ({ page }));

export default async function Info({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  const content = Object.hasOwn(PAGES, page) ? PAGES[page] : null;
  if (!content) notFound();
  const contact = [SITE.owner, SITE.email, SITE.phone].filter(Boolean).join(" · ");
  return (
    <div className="mx-auto max-w-2xl pt-10">
      <h1 className="mb-6 text-3xl font-extrabold">{content.title}</h1>
      {content.parts.map(([heading, text]) => (
        <section key={heading} className="mb-5"><h2 className="mb-1 text-lg">{heading}</h2><p className="text-slate-300">{text}</p></section>
      ))}
      <section className="card">
        <h2 className="mb-1 text-lg">About this website</h2>
        <p className="text-slate-300">{contact || "The site owner has not added contact details yet."}</p>
      </section>
      <p className="mt-6 flex flex-wrap gap-4 text-sm">
        {Object.entries(PAGES).filter(([key]) => key !== page).map(([key, p]) => <Link key={key} href={`/info/${key}`} className="link">{p.title}</Link>)}
      </p>
    </div>
  );
}
