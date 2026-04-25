"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export default function UnlockPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    setStatus(null);

    try {
      const response = await fetch("/api/access/unlock", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email })
      });

      const json = (await response.json()) as { message: string };

      if (!response.ok) {
        throw new Error(json.message);
      }

      setStatus(json.message);
      window.location.href = "/dashboard";
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to unlock dashboard access"
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl items-center px-6 py-12">
      <section className="w-full rounded-2xl border border-slate-800 bg-[#111a2a]/75 p-8 shadow-xl shadow-black/30">
        <p className="text-sm uppercase tracking-[0.18em] text-blue-300">Member Access</p>
        <h1 className="mt-3 text-3xl font-bold text-white">Unlock Your Dashboard</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Enter the same email used at Stripe checkout. Once your payment is confirmed through the
          webhook, access is granted instantly and saved in a secure cookie.
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium text-slate-200" htmlFor="email">
            Checkout Email
          </label>
          <input
            id="email"
            className="h-10 w-full rounded-md border border-slate-700 bg-slate-900 px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            type="email"
            placeholder="you@creatorstudio.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <button
            type="submit"
            className="inline-flex h-10 items-center rounded-md bg-blue-500 px-4 text-sm font-semibold text-slate-950 transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isLoading}
          >
            {isLoading ? "Verifying purchase..." : "Unlock Dashboard"}
          </button>
        </form>

        {status ? <p className="mt-4 text-sm text-emerald-300">{status}</p> : null}
        {error ? <p className="mt-4 text-sm text-red-400">{error}</p> : null}

        <div className="mt-6 flex flex-wrap gap-3 text-sm">
          <a
            href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
            className="rounded-md border border-blue-400/50 px-3 py-2 text-blue-200 transition hover:text-white"
          >
            Buy Access
          </a>
          <Link
            href="/"
            className="rounded-md border border-slate-700 px-3 py-2 text-slate-300 transition hover:border-slate-500"
          >
            Back to Landing Page
          </Link>
        </div>
      </section>
    </main>
  );
}
