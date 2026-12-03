import type { Metadata } from "next";
import Link from "next/link";

import { MashrabiyaOverlay, OrnateDivider } from "@/components/ornaments";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { Badge, Breadcrumbs, TrustStrip } from "@/components/ui";

export const metadata: Metadata = {
  title: "Trust & safety",
  description: "How Ittifaq keeps the warmth of the market and the clarity of a modern marketplace.",
};

const principles = [
  {
    title: "Real people, real numbers",
    body: "Sellers verify a phone number before a stall opens. It is not a guarantee, but it is a trail back to a person.",
  },
  {
    title: "Payments with a record",
    body: "Pay through the providers inside checkout. Every payment is linked to an order that both sides can see.",
  },
  {
    title: "Conversations that stay put",
    body: "Keep chat and delivery details in Messages. If a deal goes sideways, the thread is the clearest record.",
  },
  {
    title: "A fair path to resolve",
    body: "If an item is not as described, report it within 48 hours of delivery. Add photos and a short note; we will help.",
  },
];

const redFlags = [
  "A seller asks you to pay by bank transfer or a link outside Ittifaq.",
  "The price is far below the market and the seller rushes you.",
  "A profile refuses to answer simple questions or sends only stock photos.",
  "Someone asks for a verification code, card number, or password in chat.",
];

export default function TrustSafetyPage() {
  return (
    <MarketShell>
      <PageIntro
        actions={
          <>
            <Link className="btn-primary" href="/help">
              Get help
            </Link>
            <Link className="btn-secondary" href="/messages">
              Report a concern
            </Link>
          </>
        }
        description="The best markets run on reputation. We keep that warmth and add clear records, verified people, and a fair path when something goes wrong."
        eyebrow="A market built on trust"
        title="Trust is the whole point."
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Trust & safety" }]} />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid gap-4 md:grid-cols-2">
          {principles.map((principle, index) => (
            <article className="relative overflow-hidden rounded-[1.5rem] border border-terracotta/20 bg-cream/80 p-6 shadow-sm" key={principle.title}>
              <div className="flex items-start gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/35 bg-gold/10 font-display text-xl text-terracotta">
                  {`0${index + 1}`}
                </span>
                <div>
                  <h2 className="font-display text-2xl text-ink">{principle.title}</h2>
                  <p className="mt-2 text-sm leading-7 text-ink-soft">{principle.body}</p>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-[1.5rem] border border-terracotta/20 bg-cream/85 p-6 shadow-market sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-terracotta">Red flags</p>
            <h2 className="mt-1 font-display text-4xl text-ink">Pause when a deal feels rushed.</h2>
            <ul className="mt-5 space-y-4">
              {redFlags.map((flag) => (
                <li className="flex gap-3 text-sm leading-7 text-ink-soft" key={flag}>
                  <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ruby/10 text-xs font-bold text-ruby">
                    !
                  </span>
                  {flag}
                </li>
              ))}
            </ul>
            <OrnateDivider className="my-6 opacity-60" />
            <p className="text-sm leading-7 text-ink-soft">
              Trust your instinct. If something feels wrong, stop the conversation, keep the record, and contact support. No deal is
              worth your account or your safety.
            </p>
          </section>

          <aside className="space-y-4">
            <div className="arch-card-sm relative overflow-hidden border border-gold/35 bg-navy p-6 text-parchment shadow-lantern">
              <MashrabiyaOverlay
                className="pointer-events-none absolute inset-0 text-gold opacity-[0.08]"
                id="trust-aside-mashrabiya"
              />
              <div className="relative">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">If something goes wrong</p>
                <h2 className="mt-2 font-display text-3xl leading-tight text-cream">Keep the record. Open the order.</h2>
                <p className="mt-3 text-sm leading-7 text-sandstone/75">
                  Report an issue within 48 hours of delivery. Add photos, the order number, and a short description of what happened.
                </p>
                <Link className="btn-primary mt-5 w-full" href="/orders">
                  Go to orders
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">Safety at a glance</p>
              <div className="mt-3">
                <TrustStrip items={["Verified sellers", "Secure payments", "Saved threads", "Human support"]} />
              </div>
            </div>

            <div className="rounded-2xl border border-terracotta/15 bg-cream/70 p-5">
              <Badge tone="teal">Community standards</Badge>
              <p className="mt-3 text-sm leading-7 text-ink-soft">
                Treat every stall like a neighbor&apos;s shop. Be clear, be kind, and leave a review that helps the next person.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}
