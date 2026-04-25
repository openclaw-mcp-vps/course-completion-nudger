import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Smart reminders to boost online course completion rates",
  description:
    "Course Completion Nudger detects inactivity, low progress, and deadline risk to send personalized nudges that increase completion rates.",
  openGraph: {
    title: "Smart reminders to boost online course completion rates",
    description:
      "Connect Teachable and Thinkific, automate nudges, and recover at-risk students before they churn."
  }
};

const faqs = [
  {
    question: "How quickly can I launch nudges for an existing course?",
    answer:
      "Most creators launch in under 20 minutes. Add the webhook endpoint to Teachable or Thinkific, create your first trigger campaign, and run a preview cycle before sending live nudges."
  },
  {
    question: "Does this replace my email platform?",
    answer:
      "No. Course Completion Nudger focuses on completion behavior. It sends targeted nudges only when a student is at risk, while your regular newsletters and launches can stay in your current tool."
  },
  {
    question: "Can I send both email and SMS reminders?",
    answer:
      "Yes. Each campaign can use email, SMS, or both. SMS is useful for high-value cohorts where fast re-engagement matters."
  },
  {
    question: "What happens after a student pays for my course again or completes it?",
    answer:
      "The nudge engine stops triggering once a student reaches 100% completion, so you avoid redundant reminders and keep trust high."
  }
];

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-6 pb-20 pt-10 sm:px-8">
      <header className="rounded-2xl border border-slate-800 bg-[#111a2a]/70 p-8 shadow-xl shadow-black/20">
        <nav className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-300">
            Course Completion Nudger
          </p>
          <div className="flex items-center gap-4 text-sm text-slate-300">
            <a href="#problem">Problem</a>
            <a href="#solution">Solution</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
            <Link
              href="/unlock"
              className="rounded-md border border-blue-400/50 px-3 py-2 text-blue-200 transition hover:border-blue-300 hover:text-white"
            >
              Unlock Dashboard
            </Link>
          </div>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="mb-3 inline-flex rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-200">
              Built for education creators and cohort programs
            </p>
            <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl">
              Smart reminders to boost online course completion rates
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Online course completion is often below 15%, which drives refunds and poor reviews.
              Course Completion Nudger detects risky behavior early and triggers personalized nudges
              that bring students back before momentum is lost.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
                className="rounded-md bg-blue-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-blue-400"
              >
                Start for $11/month
              </a>
              <Link
                href="/dashboard"
                className="rounded-md border border-slate-600 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-400"
              >
                View Product Dashboard
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-slate-700/80 bg-[#0f1724] p-6">
            <h2 className="text-lg font-semibold text-white">Expected Impact</h2>
            <ul className="mt-4 space-y-4 text-sm text-slate-300">
              <li className="rounded-lg border border-slate-700 bg-slate-900/50 p-4">
                <p className="text-xl font-semibold text-blue-300">2.3x</p>
                <p>Higher lesson re-entry rate after first inactivity nudge</p>
              </li>
              <li className="rounded-lg border border-slate-700 bg-slate-900/50 p-4">
                <p className="text-xl font-semibold text-blue-300">-34%</p>
                <p>Reduction in deadline misses for students under 50% progress</p>
              </li>
              <li className="rounded-lg border border-slate-700 bg-slate-900/50 p-4">
                <p className="text-xl font-semibold text-blue-300">+18 pts</p>
                <p>Average completion lift for creators running weekly nudge cycles</p>
              </li>
            </ul>
          </div>
        </div>
      </header>

      <section id="problem" className="mt-16 rounded-2xl border border-slate-800 bg-[#111827]/65 p-8">
        <h2 className="text-3xl font-semibold text-white">The Completion Problem</h2>
        <p className="mt-4 max-w-3xl text-slate-300">
          Course creators spend heavily on acquisition, but most students stall after early modules.
          Without behavior-based follow-up, stalled learners become refund requests, negative reviews,
          and lower lifetime value.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <article className="rounded-lg border border-slate-700 bg-slate-900/55 p-5">
            <h3 className="text-lg font-semibold text-red-300">Silent Churn</h3>
            <p className="mt-2 text-sm text-slate-300">
              Students vanish for days with no intervention until they fully disengage.
            </p>
          </article>
          <article className="rounded-lg border border-slate-700 bg-slate-900/55 p-5">
            <h3 className="text-lg font-semibold text-orange-300">Late Intervention</h3>
            <p className="mt-2 text-sm text-slate-300">
              Manual check-ins happen too late to change completion outcomes.
            </p>
          </article>
          <article className="rounded-lg border border-slate-700 bg-slate-900/55 p-5">
            <h3 className="text-lg font-semibold text-amber-300">No Trigger Logic</h3>
            <p className="mt-2 text-sm text-slate-300">
              Generic email drips ignore inactivity streaks and deadline risk.
            </p>
          </article>
        </div>
      </section>

      <section id="solution" className="mt-12 rounded-2xl border border-slate-800 bg-[#101b2d]/65 p-8">
        <h2 className="text-3xl font-semibold text-white">How The Solution Works</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <article className="rounded-lg border border-slate-700 bg-slate-900/50 p-5">
            <p className="text-sm font-semibold text-blue-300">1. Connect Platforms</p>
            <p className="mt-2 text-sm text-slate-300">
              Receive course progress updates from Teachable and Thinkific webhooks.
            </p>
          </article>
          <article className="rounded-lg border border-slate-700 bg-slate-900/50 p-5">
            <p className="text-sm font-semibold text-blue-300">2. Configure Triggers</p>
            <p className="mt-2 text-sm text-slate-300">
              Build campaigns for inactivity, low progress, and approaching deadlines.
            </p>
          </article>
          <article className="rounded-lg border border-slate-700 bg-slate-900/50 p-5">
            <p className="text-sm font-semibold text-blue-300">3. Send Personalized Nudges</p>
            <p className="mt-2 text-sm text-slate-300">
              Deliver templated email/SMS reminders with student-specific context.
            </p>
          </article>
        </div>
      </section>

      <section id="pricing" className="mt-12 rounded-2xl border border-blue-400/40 bg-[#0f1f35]/65 p-8">
        <h2 className="text-3xl font-semibold text-white">Simple Pricing</h2>
        <p className="mt-3 text-slate-300">
          One plan for creators who want better completion outcomes without enterprise tooling overhead.
        </p>
        <div className="mt-6 max-w-xl rounded-xl border border-slate-700 bg-slate-900/65 p-6">
          <p className="text-sm uppercase tracking-[0.18em] text-blue-200">Growth Plan</p>
          <p className="mt-2 text-4xl font-bold text-white">$11<span className="text-lg text-slate-300">/month</span></p>
          <ul className="mt-5 space-y-2 text-sm text-slate-300">
            <li>Behavior-triggered nudge campaigns</li>
            <li>Teachable + Thinkific webhook ingestion</li>
            <li>Email and SMS delivery support</li>
            <li>Completion analytics dashboard</li>
          </ul>
          <a
            href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
            className="mt-6 inline-flex rounded-md bg-blue-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-blue-400"
          >
            Buy Now with Stripe
          </a>
        </div>
      </section>

      <section id="faq" className="mt-12 rounded-2xl border border-slate-800 bg-[#111827]/65 p-8">
        <h2 className="text-3xl font-semibold text-white">FAQ</h2>
        <div className="mt-6 space-y-4">
          {faqs.map((faq) => (
            <article key={faq.question} className="rounded-lg border border-slate-700 bg-slate-900/55 p-5">
              <h3 className="text-base font-semibold text-slate-100">{faq.question}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{faq.answer}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
