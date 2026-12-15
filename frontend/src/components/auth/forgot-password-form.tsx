"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { requestPasswordReset } from "@/lib/auth";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await requestPasswordReset(email);
      setSent(true);
      setEmail("");
      if (result.detail) setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not request a reset link");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-success/25 bg-success/10 p-4">
          <p className="font-semibold text-ink">Check your inbox.</p>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            If an account exists for that email, a password reset link has been sent.
          </p>
        </div>
        <Link className="btn-secondary w-full text-center" href="/login">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={submit}>
      <div>
        <label className="field-label" htmlFor="reset-email">
          Email
        </label>
        <input
          autoComplete="email"
          className="input-market"
          id="reset-email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          required
          type="email"
          value={email}
        />
        <p className="mt-2 text-xs leading-5 text-ink-soft">
          We will send a one-time link that expires shortly.
        </p>
      </div>

      {error ? (
        <p
          aria-live="polite"
          className="rounded-xl border border-ruby/25 bg-error/10 px-3 py-2 text-sm text-ruby"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <button className="btn-primary w-full" disabled={loading} type="submit">
        {loading ? "Sending link..." : "Send reset link"}
      </button>

      <Link
        className="block text-center text-sm font-medium text-brand transition hover:underline"
        href="/login"
      >
        Back to sign in
      </Link>
    </form>
  );
}
