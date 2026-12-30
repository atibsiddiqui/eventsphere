import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-28 text-center">
      <p className="gradient-text text-7xl font-extrabold">404</p>
      <p className="mt-2">That page is not on the guest list.</p>
      <Link href="/" className="btn mt-6">Back to events</Link>
    </div>
  );
}
