import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Chrome";
import { AuthProvider } from "@/lib/useUser";
import "@fontsource/pixelify-sans/500.css";
import "@fontsource/pixelify-sans/700.css";
import Waves from "@/components/Waves";
import "@fontsource/bangers/400.css";
import "@fontsource/tilt-neon/400.css";
import "@fontsource/orbitron/800.css";
import "@fontsource/vt323/400.css";
import "@fontsource/anton/400.css";
import "@fontsource/yatra-one/400.css";
import "@fontsource/russo-one/400.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/great-vibes/400.css";
import "@fontsource/fredoka/700.css";
import "./globals.css";

const about = "Discover, book and host events of every kind.";
export const metadata: Metadata = { title: "EventSphere", description: about, openGraph: { title: "EventSphere", description: about, siteName: "EventSphere", type: "website" } };
export const viewport = { themeColor: "#12052b" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="scroll-smooth">
      <body>
        <div aria-hidden className="bg-fx pointer-events-none fixed inset-0 -z-10 overflow-hidden opacity-30">
          <Waves id="bg1" className="absolute -left-40 top-[45%] h-64 w-[70%] -rotate-6" />
          <Waves id="bg2" className="absolute -right-40 top-[12%] h-64 w-[60%] -rotate-12" />
        </div>
        <AuthProvider>
        <Navbar />
        <main className="mx-auto min-h-[70vh] max-w-6xl px-4 pb-36">{children}</main>
        <footer className="bg-[#12052b] border-t border-white/10 px-4 py-8 text-center text-sm text-slate-400">
          EventSphere · <Link href="/organizer" className="hover:text-fuchsia-300">Host an event</Link> · <Link href="/sponsor" className="hover:text-fuchsia-300">Become a sponsor</Link>
          <p className="mt-2 flex flex-wrap justify-center gap-4 text-xs">
            {[["privacy", "Privacy"], ["terms", "Terms"], ["refunds", "Refunds"], ["contact", "Contact"]].map(([page, label]) => <Link key={page} href={`/info/${page}`} className="hover:text-fuchsia-300">{label}</Link>)}
          </p>
        </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
