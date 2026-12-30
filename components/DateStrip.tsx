import { day, month, time } from "@/lib/format";

export default function DateStrip({ start, end }: { start: string; end: string }) {
  return (
    <div className="datestrip display flex items-center gap-3 pt-4">
      <span className="whitespace-nowrap text-2xl">{day(start)} {month(start)}</span>
      <span aria-hidden className="rule h-1 flex-1" />
      <span className="text-right text-base">{time(start)} to {time(end)}</span>
    </div>
  );
}
