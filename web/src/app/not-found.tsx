import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <p className="text-6xl" aria-hidden="true">🍲</p>
      <h1 className="mt-4 text-3xl font-extrabold">Page not found</h1>
      <Link href="/kits" className="mt-6 inline-block font-bold text-mirchi hover:underline">
        See all kits →
      </Link>
    </div>
  );
}
