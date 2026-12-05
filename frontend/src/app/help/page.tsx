import type { Metadata } from "next";
import Link from "next/link";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { ArrowRight } from "@/components/icons";
import { Badge, Breadcrumbs, TrustStrip } from "@/components/ui";
import { faqs } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Help & safety",
  description: "Answers for buyers and sellers, plus the Ittifaq trust guide.",
};

const topics = [
  { title: "Buying", body: "Payments, delivery, returns, and what to do if something is not as described.", href: "/trust-safety" },
  { title: "Selling", body: "Photos, pricing, phone verification, and keeping your stall in good standing.", href: "/sell" },
  { title: "Account", body: "Sign-in help, verification, saved finds, and notification settings.", href: "/account" },
  { title: "Trust & safety", body: "How to spot a good deal and keep every conversation protected.", href: "/trust-safety" },
];

export default function HelpPage() {
  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-primary" href="/messages">
            Contact support
          </Link>
        }
        description="Clear answers for the small questions and the important ones. If you cannot find what you need, message us — a person will read it."
        eyebrow="A little guidance"
        title="Help & safety."
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Help" }]} />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {topics.map((topic) => (
            <Link
              className="group rounded-2xl border border-terracotta/20 bg-cream/80 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-market"
              href={topic.href}
              key={topic.title}
            >
              <h2 className="font-display text-2xl text-ink transition group-hover:text-terracotta">{topic.title}</h2>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{topic.body}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-terracotta">
                Read more <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <section>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">Common questions</p>
                <h2 className="mt-1 font-display text-4xl text-ink">The short answers.</h2>
              </div>
              <Badge tone="teal">Updated this week</Badge>
            </div>

            <div className="mt-6 space-y-3">
              {faqs.map((faq, index) => (
                <details
                  className="group rounded-2xl border border-terracotta/20 bg-cream/85 p-5 shadow-sm open:border-gold/45 open:bg-cream"
                  key={faq.question}
                  open={index === 0}
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl text-ink">
                    {faq.question}
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-terracotta/20 text-terracotta transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 border-t border-terracotta/15 pt-3 text-sm leading-7 text-ink-soft">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-gold/35 bg-navy p-6 text-parchment shadow-lantern">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Still stuck?</p>
              <h2 className="mt-2 font-display text-3xl leading-tight text-cream">A person will read it.</h2>
              <p className="mt-3 text-sm leading-7 text-sandstone/75">
                Send a message with your order number and a short description. We usually reply the same day, and always within 24
                hours.
              </p>
              <Link className="btn-primary mt-5 w-full" href="/messages">
                Message support
              </Link>
              <p className="mt-3 text-center text-xs text-sandstone/60">support@ittifaq.market</p>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">Urgent safety concern?</p>
              <p className="mt-1">If someone is threatening or pressuring you, stop the conversation and report it immediately. Do not send money outside the platform.</p>
              <Link className="mt-3 inline-flex items-center gap-1.5 font-bold text-terracotta" href="/trust-safety">
                Open the safety guide <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-2xl border border-terracotta/15 bg-cream/70 p-5">
              <TrustStrip items={["Human support", "48h issue window", "Private reports"]} />
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}
