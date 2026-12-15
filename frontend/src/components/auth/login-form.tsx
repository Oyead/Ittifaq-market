"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { loginWithPassword, type CurrentUser } from "@/lib/auth";

import { useAuth } from "./auth-provider";
import { VerifyPhone } from "./verify-phone";

export function LoginForm() {
  const router = useRouter();
  const { setSessionUser } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const next = await loginWithPassword(identifier, password);
      setSessionUser(next);
      if (next.phone_verified_at) {
        router.push("/");
        return;
      }
      setUser(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
    } finally {
      setLoading(false);
    }
  }

  if (user) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-success/25 bg-success/10 p-4">
          <p className="font-semibold text-ink">Welcome back, {user.user_name}.</p>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            One quick step before you enter the market.
          </p>
        </div>
        <VerifyPhone
          onVerified={(next) => {
            setSessionUser(next);
            router.push("/");
          }}
          phone={user.phone}
        />
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={submit}>
      <div>
        <label className="field-label" htmlFor="identifier">
          Email or phone
        </label>
        <input
          autoComplete="username"
          className="input-market"
          id="identifier"
          onChange={(event) => setIdentifier(event.target.value)}
          placeholder="you@example.com or +971..."
          required
          value={identifier}
        />
      </div>

      <div>
        <label className="field-label" htmlFor="login-password">
          Password
        </label>
        <div className="relative">
          <input
            autoComplete="current-password"
            className="input-market pr-24"
            id="login-password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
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
      </div>

      <div className="flex justify-end">
        <Link
          className="text-sm font-medium text-brand transition hover:underline"
          href="/forgot-password"
        >
          Forgot password?
        </Link>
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
        {loading ? "Opening the market..." : "Sign in"}
      </button>

      <p className="text-center text-xs leading-6 text-ink-soft">
        By signing in, you agree to keep deals honest and conversations kind.
      </p>
    </form>
  );
}
