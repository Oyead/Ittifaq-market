import type { Metadata } from "next";
import Link from "next/link";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { ArrowRight } from "@/components/icons";
import { Badge, Breadcrumbs, ProgressSteps, TrustStrip } from "@/components/ui";
import { categories } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Sell a find",
  description: "Open a stall and list something worth passing on.",
};

const steps = ["Photos", "Details", "Price", "Publish"];

export default function SellPage() {
  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/help">
            Seller guide
          </Link>
        }
        compact
        description="A clear listing is a kind listing. Add honest photos, describe the little marks, and set a price you can stand behind."
        eyebrow="Open a stall"
        title="List a find."
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Sell" }]} />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="rounded-2xl border border-terracotta/15 bg-cream/70 p-5">
          <ProgressSteps active={0} steps={steps} />
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <form className="space-y-5">
            <section className="rounded-2xl border border-terracotta/20 bg-cream/85 p-5 shadow-market sm:p-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-terracotta">Step 1</p>
                  <h2 className="mt-1 font-display text-3xl text-ink">Show it in daylight</h2>
                </div>
                <Badge tone="gold">Photos</Badge>
              </div>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                Four clear photos are enough: the whole piece, a close-up, any marks, and what is included.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[1, 2, 3, 4].map((slot) => (
                  <button
                    className="grid aspect-square place-items-center rounded-2xl border border-dashed border-terracotta/35 bg-sand/30 text-terracotta transition hover:border-gold/70 hover:bg-gold/10"
                    key={slot}
                    type="button"
                  >
                    <span className="text-center text-xs font-semibold">
                      <span className="block text-2xl">+</span>
                      Photo {slot}
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs text-ink-soft">JPG or PNG, up to 8 MB each. Natural light, no filters.</p>
            </section>

            <section className="rounded-2xl border border-terracotta/20 bg-cream/85 p-5 shadow-market sm:p-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-terracotta">Step 2</p>
                  <h2 className="mt-1 font-display text-3xl text-ink">Tell the truth, warmly</h2>
                </div>
                <Badge tone="clay">Details</Badge>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="field-label">Listing title</span>
                  <input className="input-market" placeholder="e.g. Hand-cut brass lantern" />
                </label>
                <label className="block">
                  <span className="field-label">Category</span>
                  <select className="input-market" defaultValue={categories[0].name}>
                    {categories.map((category) => (
                      <option key={category.slug}>{category.name}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="field-label">Condition</span>
                  <select className="input-market" defaultValue="Excellent">
                    {["Like new", "Excellent", "Good", "For parts"].map((condition) => (
                      <option key={condition}>{condition}</option>
                    ))}
                  </select>
                </label>
                <label className="block sm:col-span-2">
                  <span className="field-label">Description</span>
                  <textarea
                    className="input-market min-h-32 resize-y"
                    placeholder="What is it, how does it feel, and what should a buyer know?"
                  />
                </label>
                <label className="block">
                  <span className="field-label">Location</span>
                  <input className="input-market" placeholder="Area, city" />
                </label>
                <label className="block">
                  <span className="field-label">Delivery</span>
                  <select className="input-market" defaultValue="Pickup or local delivery">
                    {["Pickup only", "Pickup or local delivery", "Courier across the UAE"].map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
              </div>
            </section>

            <section className="rounded-2xl border border-terracotta/20 bg-cream/85 p-5 shadow-market sm:p-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-terracotta">Step 3</p>
                  <h2 className="mt-1 font-display text-3xl text-ink">Set a fair price</h2>
                </div>
                <Badge tone="teal">Price</Badge>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_1fr]">
                <label className="block">
                  <span className="field-label">Price (AED)</span>
                  <input className="input-market" placeholder="240" type="number" />
                </label>
                <label className="block">
                  <span className="field-label">Open to offers?</span>
                  <select className="input-market" defaultValue="Yes, quietly">
                    {["No, fixed price", "Yes, quietly", "Yes, actively"].map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="mt-4 rounded-2xl border border-gold/25 bg-gold/10 p-4 text-sm leading-6 text-ink-soft">
                <p className="font-bold text-ink">A small pricing note</p>
                <p className="mt-1">
                  Look at three similar finds, then price for the story and condition — not just the category. Buyers trust a
                  seller who explains the number.
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-terracotta/20 bg-cream/85 p-5 shadow-market sm:p-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-terracotta">Step 4</p>
                  <h2 className="mt-1 font-display text-3xl text-ink">Open the stall</h2>
                </div>
                <Badge tone="ruby">Publish</Badge>
              </div>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                Your phone number must be verified before the listing goes live. You can pause the listing at any time.
              </p>
              <label className="mt-4 flex items-start gap-3 text-sm leading-6 text-ink-soft">
                <input className="mt-1 accent-terracotta" type="checkbox" />
                <span>I have described the item honestly and agree to the seller standards.</span>
              </label>
              <Link className="btn-primary mt-5 w-full sm:w-auto" href="/listing/brass-lantern">
                Publish my listing
              </Link>
            </section>
          </form>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-gold/35 bg-navy p-6 text-parchment shadow-lantern">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Why sell here</p>
              <h2 className="mt-2 font-display text-3xl leading-tight text-cream">A stall with a reputation.</h2>
              <p className="mt-3 text-sm leading-7 text-sandstone/75">
                Buyers come for the story. Phone verification, clear payment records, and saved conversations help your stall
                earn trust.
              </p>
              <div className="mt-5">
                <TrustStrip items={["Verified buyers", "Secure payouts", "Saved chats"]} />
              </div>
            </div>

            <div className="rounded-2xl border border-terracotta/20 bg-cream/80 p-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-terracotta">Photo checklist</p>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-ink-soft">
                {["The whole item", "A close-up of texture", "Every mark or flaw", "What comes with it"].map((item) => (
                  <li className="flex gap-2" key={item}>
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-terracotta" href="/help">
                Read the full guide <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">Need a hand?</p>
              <p className="mt-1">Message the community team from Help. We usually reply the same day.</p>
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}
