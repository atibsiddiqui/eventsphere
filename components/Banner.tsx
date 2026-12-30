export default function Banner({ demo, problem }: { demo: boolean; problem?: string }) {
  if (!demo && !problem) return null;
  return (
    <p className="notice mt-4 rounded-none border border-amber-400/40 bg-amber-400/10 px-4 py-2 text-sm text-amber-200">
      {problem ?? "Demo mode: sample events only. Connect Supabase to enable accounts and booking (see SETUP.md)."}
    </p>
  );
}
