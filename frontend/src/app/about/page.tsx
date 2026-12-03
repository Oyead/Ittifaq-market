import type { Metadata } from "next";
import Link from "next/link";

import { MashrabiyaOverlay, OrnateDivider, MarketGlyph } from "@/components/ornaments";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { Badge, Breadcrumbs, SectionHeading, Stat, TrustStrip } from "@/components/ui";

export const metadata: Metadata = {
  title: "About",
  description: "Why we built a warmer marketplace for everyday buying and selling.",
};

const values = [
  { title: "Reputation over noise", body: "A stall earns its place through honest listings, clear answers, and good reviews — not a bigger banner.", glyph: "home" as const },
  { title: "Local, but open", body: "We start with the neighborhoods we know, then make room for craftspeople and collectors across the region.", glyph: "service" as const },
  { title: "Human pace", body: "A good deal can take a conversation. We leave room for questions, offers, and the small courtesies of a real market.", glyph: "fashion" as const },
];

export default function AboutPage() {
  return (
    <MarketShell>
      <PageIntro
        actions={
          <>
            <Link className="btn-primary" href="/register">
              Open a stall
            </Link>
            <Link className="btn-secondary" href="/browse">
              Browse the market
            </Link>
          </>
        }
        description="Ittifaq is a marketplace for people who still like the sound of a deal being made: a question, a story, a fair price, a handshake."
        eyebrow="Our story"
        title="A modern market, with the warmth left in."
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About" }]} />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h2 className="font-display text-4xl leading-tight text-ink sm:text-5xl">
              We missed the market that knew your name.
            </h2>
            <div className="mt-5 space-y-4 text-base leading-8 text-ink-soft">
              <p>
                The old market was not just a place to buy things. It was a place to ask after someone&apos;s family, to hear why a
                piece was made the way it was, and to decide whether a price felt fair. The internet made buying faster, but it
                flattened a lot of that.
              </p>
              <p>
                Ittifaq is our attempt to bring the useful parts of the old market online: verified people, clear records, room
                for a conversation, and a reputation that follows a stall from one deal to the next.
              </p>
              <p>
                We are not trying to recreate a museum. We are building a working market for pre-loved finds, small makers, and
                the people who value a thing with a little history.
              </p>
            </div>
            <OrnateDivider className="my-8 opacity-70" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="finds listed" value="12k+" />
              <Stat label="verified stalls" value="2.4k" />
              <Stat label="buyer rating" value="4.8" />
              <Stat label="cities" value="7" />
            </div>
          </div>

          <div className="arch-card relative overflow-hidden border border-gold/40 bg-navy p-8 text-parchment shadow-lantern">
            <MashrabiyaOverlay
              className="pointer-events-none absolute inset-0 text-gold opacity-[0.1]"
              id="about-mashrabiya"
            />
            <div className="relative">
              <Badge tone="gold">The Ittifaq idea</Badge>
              <p className="mt-5 font-display text-4xl leading-[1.05] text-cream">
                “A market should feel like a place you can return to.”
              </p>
              <p className="mt-5 text-sm leading-7 text-sandstone/75">
                That is the test we use for every feature: does it make the marketplace feel more trustworthy, more human, or
                easier to return to?
              </p>
              <div className="mt-6 border-t border-white/10 pt-5">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">The team</p>
                <p className="mt-2 text-sm leading-7 text-sandstone/70">
                  A small group of builders, designers, and marketplace people who have spent too long in markets and not enough
                  time in spreadsheets.
                </p>
              </div>
            </div>
          </div>
        </div>

        <section className="mt-14">
          <SectionHeading
            description="Three habits we want to keep as the market grows."
            eyebrow="What we protect"
            title="The values under the awning."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {values.map((value) => (
              <article className="rounded-[1.5rem] border border-terracotta/20 bg-cream/80 p-6" key={value.title}>
                <span className="grid h-14 w-12 place-items-center rounded-t-[3rem] border border-terracotta/25 bg-sand/60 text-terracotta">
                  <MarketGlyph className="h-7 w-7" name={value.glyph} />
                </span>
                <h3 className="mt-5 font-display text-2xl text-ink">{value.title}</h3>
                <p className="mt-2 text-sm leading-7 text-ink-soft">{value.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-14 rounded-[1.5rem] border border-gold/25 bg-gold/10 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-ink-soft">Come in</p>
              <h2 className="mt-1 font-display text-4xl text-ink">The lanterns are lit.</h2>
              <p className="mt-2 max-w-xl text-sm leading-7 text-ink-soft">
                Browse for something with a story, or open a stall and let your own find travel onward.
              </p>
              <div className="mt-4">
                <TrustStrip items={["Verified people", "Local payments", "Human support"]} />
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link className="btn-primary" href="/browse">
                Browse finds
              </Link>
              <Link className="btn-secondary" href="/register">
                Start selling
              </Link>
            </div>
          </div>
        </section>
      </div>
    </MarketShell>
  );
}
