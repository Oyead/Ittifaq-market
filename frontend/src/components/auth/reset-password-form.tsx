"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { confirmPasswordReset } from "@/lib/auth";

import {
  isPasswordValid,
  PasswordRequirements,
} from "./password-requirements";

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("This reset link is missing its token.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!isPasswordValid(password)) {
      setError(
        "Password must be at least 8 characters and include at least one uppercase letter and one number.",
      );
      return;
    }
    setLoading(true);
    try {
      await confirmPasswordReset(token, password);
      setDone(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset password");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-success/25 bg-success/10 p-4">
          <p className="font-semibold text-ink">Password updated.</p>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            Your old sessions were signed out. Sign in with your new password.
          </p>
        </div>
        <Link className="btn-primary w-full text-center" href="/login">
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={submit}>
      <div>
        <label className="field-label" htmlFor="reset-password">
          New password
        </label>
        <div className="relative">
          <input
            autoComplete="new-password"
            className="input-market pr-24"
            id="reset-password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Choose a strong password"
            required
            type={showPassword ? "text" : "password"}
            value={password}
          />
          <button
            className="absolute inset-y-0 right-2 my-auto rounded-xl px-3 py-1 text-xs font-bold uppercase tracking-[0.08em] text-brand transition hover:bg-brand/10"
            onClick={() => setShowPassword((value) => !value)}
            type="button"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <PasswordRequirements password={password} />
      </div>

      <div>
        <label className="field-label" htmlFor="reset-password-confirm">
          Confirm new password
        </label>
        <input
          autoComplete="new-password"
          className="input-market"
          id="reset-password-confirm"
          onChange={(event) => setConfirmPassword(event.target.value)}
          placeholder="Repeat your new password"
          required
          type={showPassword ? "text" : "password"}
          value={confirmPassword}
        />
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

      <button className="btn-primary w-full" disabled={loading || !token} type="submit">
        {loading ? "Updating password..." : "Reset password"}
      </button>

      <p className="text-center text-xs leading-6 text-ink-soft">
        Reset links are single-use and expire shortly.
      </p>
    </form>
  );
}
