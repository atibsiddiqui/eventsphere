const fmt = (o: Intl.DateTimeFormatOptions) => (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { ...o, timeZone: "Asia/Kolkata" }).format(new Date(iso));

export const longDate = fmt({ dateStyle: "full", timeStyle: "short" });
export const shortDate = fmt({ day: "numeric", month: "short", year: "numeric" });
export const time = fmt({ hour: "numeric", minute: "2-digit" });
export const day = fmt({ day: "2-digit" });
export const month = fmt({ month: "short" });
export const money = (n: number) => (n > 0 ? `₹${n.toLocaleString("en-IN")}` : "Free");
export const isOpen = (iso: string) => new Date(iso).getTime() > Date.now();
export const prizePool = (p: { amount: number }[] = []) => p.reduce((sum, x) => sum + (Number(x.amount) || 0), 0);
export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
