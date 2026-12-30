import { prizePool, rupees } from "@/lib/format";
import { themeOf } from "@/lib/themes";
import type { EventItem } from "@/lib/types";
import Art from "./Art";
import Countdown from "./Countdown";
import DateStrip from "./DateStrip";
import Logo from "./Logo";

/** The big themed banner used on the home slider and on each event page. */
export default function Poster({ event: e, children }: { event: EventItem; children: React.ReactNode }) {
  const pool = prizePool(e.prizes);
  return (
    <div data-theme={themeOf(e.category)} className="themed theme-bg frame grid overflow-hidden lg:min-h-[34rem] lg:grid-cols-2">
      <div className="order-2 flex min-w-0 flex-col justify-center p-5 sm:p-9 lg:order-1">
        <div className="flex items-center gap-4">
          <Logo event={e} className="h-16 w-16 sm:h-20 sm:w-20" />
          <p className="kicker">{e.organizations?.name ?? "EventSphere presents"}</p>
        </div>
        <h1 className="title-xl mt-4">{e.title}</h1>
        <p className="mt-2 text-lg font-semibold">{e.tagline}</p>
        <p className="opacity-80">{e.venue}, {e.city}</p>
        {pool > 0 && <p className="sticker display mt-4 w-fit -rotate-2 px-4 py-1.5 text-2xl">Win {rupees(pool)}</p>}
        <div className="mt-4"><Countdown to={e.starts_at} /></div>
        <div className="my-5 flex flex-wrap gap-4">{children}</div>
        <DateStrip start={e.starts_at} end={e.ends_at} />
      </div>
      <div className="relative order-1 aspect-[16/11] lg:order-2 lg:aspect-auto">
        <Art event={e} className="absolute inset-0 h-full w-full" />
      </div>
    </div>
  );
}
