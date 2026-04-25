import Link from "next/link";

export default function PurchaseSuccessPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center px-6 py-12">
      <section className="w-full rounded-2xl border border-slate-800 bg-[#111a2a]/75 p-8">
        <p className="text-sm uppercase tracking-[0.18em] text-blue-300">Payment Received</p>
        <h1 className="mt-3 text-3xl font-bold text-white">You&apos;re all set</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Stripe checkout is complete. If your webhook is configured, your purchase entitlement has
          already been recorded. Continue to the unlock screen and confirm your checkout email.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/unlock"
            className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-blue-400"
          >
            Unlock Dashboard
          </Link>
          <Link
            href="/"
            className="rounded-md border border-slate-700 px-4 py-2 text-sm text-slate-200 transition hover:border-slate-500"
          >
            Return Home
          </Link>
        </div>
      </section>
    </main>
  );
}
