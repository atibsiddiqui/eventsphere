"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md py-24 text-center">
      <h1 className="text-3xl font-extrabold">Something went wrong</h1>
      <p className="my-4 text-slate-300">Check your internet and try again.</p>
      <button className="btn" onClick={reset}>Try again</button>
    </div>
  );
}
