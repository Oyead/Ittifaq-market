"use client";

import Link from "next/link";

import { useAuth } from "@/components/auth/auth-provider";
import { MashrabiyaOverlay } from "@/components/ornaments";

export function HomeCta() {
  const { user, ready } = useAuth();

  if (!ready || user) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
      <div className="stitched-frame relative overflow-hidden rounded-[2rem] border border-gold/40 bg-brand-deep p-8 text-cream shadow-card sm:p-12 lg:p-16">
        <MashrabiyaOverlay
          className="pointer-events-none absolute inset-0 text-gold opacity-[0.08]"
          id="cta-mashrabiya"
        />
        <div className="relative grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold/90">
              Your stall is waiting
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-4xl leading-tight sm:text-5xl">
              Bring your craft to the market.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-8 text-cream/80">
              Open a stall in minutes, verify your phone, and meet buyers who
              value the story behind what you make.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            <Link
              className="btn-primary min-w-[220px] justify-center"
              href="/register"
            >
              Create your account
            </Link>
            <Link
              className="btn-secondary min-w-[220px] justify-center !border-white/45 !text-cream hover:!bg-white/10"
              href="/login"
            >
              I already have an account
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeTrustActions() {
  const { user, ready } = useAuth();

  if (!ready || user) return null;

  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <Link className="btn-primary" href="/register">
        Join the market
      </Link>
      <Link
        className="btn-secondary !border-white/45 !text-cream hover:!bg-white/10"
        href="/login"
      >
        Sign in
      </Link>
    </div>
  );
}
