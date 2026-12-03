"use client";

import { useState, type FormEvent } from "react";

import { requestOtp, verifyOtp, type CurrentUser } from "@/lib/auth";

type VerifyPhoneProps = {
  phone: string;
  onVerified: (user: CurrentUser) => void;
};

export function VerifyPhone({ phone, onVerified }: VerifyPhoneProps) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function sendCode(event?: FormEvent) {
    event?.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await requestOtp();
      setDevCode(result.dev_code ?? null);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the code");
    } finally {
      setLoading(false);
    }
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      onVerified(await verifyOtp(code));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify the code");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-gold/35 bg-gold/10 p-4">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold/20 text-terracotta">
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
            >
              <rect height="14" rx="3" stroke="currentColor" strokeWidth="1.6" width="14" x="5" y="3" />
              <path d="M9 7h6M9 10h4M9 17h6" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
            </svg>
          </span>
          <div>
            <p className="font-semibold text-ink">Verify your phone</p>
            <p className="mt-1 text-sm leading-6 text-ink-soft">
              {sent
                ? `Enter the code sent to ${phone}.`
                : `We will send a one-time code to ${phone}.`}
            </p>
          </div>
        </div>
      </div>

      {!sent ? (
        <form onSubmit={sendCode}>
          <button className="btn-primary w-full" disabled={loading} type="submit">
            {loading ? "Sending..." : "Send verification code"}
          </button>
        </form>
      ) : (
        <form className="space-y-4" onSubmit={verify}>
          <div>
            <label className="field-label" htmlFor="otp-code">
              Verification code
            </label>
            <input
              autoComplete="one-time-code"
              className="input-market text-center text-lg tracking-[0.45em]"
              id="otp-code"
              inputMode="numeric"
              maxLength={6}
              onChange={(event) => setCode(event.target.value)}
              placeholder="000000"
              required
              value={code}
            />
          </div>
          {devCode ? (
            <p className="rounded-xl border border-turquoise/30 bg-turquoise/10 px-3 py-2 text-sm text-deep-teal">
              Developer code: <span className="font-bold">{devCode}</span>
            </p>
          ) : null}
          <button className="btn-primary w-full" disabled={loading} type="submit">
            {loading ? "Verifying..." : "Verify phone"}
          </button>
          <button
            className="btn-ghost w-full text-sm"
            disabled={loading}
            onClick={() => sendCode()}
            type="button"
          >
            Send a new code
          </button>
        </form>
      )}

      {error ? (
        <p
          aria-live="polite"
          className="rounded-xl border border-ruby/25 bg-ruby/10 px-3 py-2 text-sm text-ruby"
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
