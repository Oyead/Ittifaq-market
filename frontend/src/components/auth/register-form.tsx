"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { register, type CurrentUser } from "@/lib/auth";

import { useAuth } from "./auth-provider";
import {
  isPasswordValid,
  PasswordRequirements,
} from "./password-requirements";
import { VerifyPhone } from "./verify-phone";

export function RegisterForm() {
  const router = useRouter();
  const { setSessionUser } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!isPasswordValid(password)) {
      setError(
        "Password must be at least 8 characters and include at least one uppercase letter and one number.",
      );
      return;
    }
    setLoading(true);
    try {
      const next = await register({
        user_name: name,
        user_email: email,
        phone,
        password,
      });
      setSessionUser(next);
      setUser(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account");
    } finally {
      setLoading(false);
    }
  }

  if (user) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-success/25 bg-success/10 p-4">
          <p className="font-semibold text-ink">Your stall is almost open.</p>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            Verify {user.phone} to start listing, buying, and messaging.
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
        <label className="field-label" htmlFor="register-name">
          Your name
        </label>
        <input
          autoComplete="name"
          className="input-market"
          id="register-name"
          onChange={(event) => setName(event.target.value)}
          placeholder="How buyers should know you"
          required
          value={name}
        />
      </div>

      <div>
        <label className="field-label" htmlFor="register-email">
          Email
        </label>
        <input
          autoComplete="email"
          className="input-market"
          id="register-email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          required
          type="email"
          value={email}
        />
      </div>

      <div>
        <label className="field-label" htmlFor="register-phone">
          Phone
        </label>
        <input
          autoComplete="tel"
          className="input-market"
          id="register-phone"
          inputMode="tel"
          onChange={(event) => setPhone(event.target.value)}
          placeholder="+201001234567"
          required
          type="tel"
          value={phone}
        />
        <p className="mt-2 text-xs leading-5 text-ink-soft">
          We use your phone to verify sellers and keep the market trustworthy.
        </p>
      </div>

      <div>
        <label className="field-label" htmlFor="register-password">
          Password
        </label>
        <div className="relative">
          <input
            autoComplete="new-password"
            className="input-market pr-24"
            id="register-password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Choose a password"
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
        {loading ? "Opening your stall..." : "Create account"}
      </button>

      <p className="text-center text-xs leading-6 text-ink-soft">
        By joining, you agree to keep deals honest and conversations kind.
      </p>
    </form>
  );
}
