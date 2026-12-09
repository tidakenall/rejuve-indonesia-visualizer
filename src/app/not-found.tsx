import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col items-start justify-center gap-4 px-6">
      <span className="allo-brand text-sm font-black text-muted">
        the side : rejuve menu lab
      </span>
      <h1 className="allo-display text-xl font-extrabold text-text">Drink not found</h1>
      <p className="text-sm text-muted">
        That Re.juve menu entry does not exist in the verified 76-drink catalog.
      </p>
      <Link
        href="/"
        className="pressable inline-flex h-control items-center rounded-pill bg-primary px-5 text-sm font-bold text-on-primary"
      >
        Back to shopcase
      </Link>
    </main>
  );
}
