"use client";

import {useTranslations} from "next-intl";
import {Link, useRouter} from "@/i18n/navigation";
import { useState, type FormEvent } from "react";

import { loginWithPassword, type CurrentUser } from "@/lib/auth";

import { useAuth } from "./auth-provider";
import { VerifyPhone } from "./verify-phone";

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const router = useRouter();
  const t = useTranslations("Ui.Auth.Login");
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
        router.push(nextPath || "/");
        return;
      }
      setUser(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("errorFallback"));
    } finally {
      setLoading(false);
    }
  }

  if (user) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-success/25 bg-success/10 p-4">
          <p className="font-semibold text-ink">{t("welcomeBack", {name: user.user_name})}</p>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            {t("verifyStep")}
          </p>
        </div>
        <VerifyPhone
          onVerified={(next) => {
            setSessionUser(next);
            router.push(nextPath || "/");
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
          {t("emailOrPhone")}
        </label>
        <input
          autoComplete="username"
          className="input-market"
          id="identifier"
          onChange={(event) => setIdentifier(event.target.value)}
          placeholder={t("emailOrPhonePlaceholder")}
          required
          value={identifier}
        />
      </div>

      <div>
        <label className="field-label" htmlFor="login-password">
          {t("password")}
        </label>
        <div className="relative">
          <input
            autoComplete="current-password"
            className="input-market pe-24"
            id="login-password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder={t("passwordPlaceholder")}
            required
            type={showPassword ? "text" : "password"}
            value={password}
          />
          <button
            className="absolute inset-y-0 end-2 my-auto rounded-xl px-3 py-1 text-xs font-bold uppercase tracking-[0.08em] text-brand transition hover:bg-brand/10"
            onClick={() => setShowPassword((value) => !value)}
            type="button"
          >
            {showPassword ? t("hide") : t("show")}
          </button>
        </div>
      </div>

      <div className="flex justify-end">
        <Link
          className="text-sm font-medium text-brand transition hover:underline"
          href="/forgot-password"
        >
          {t("forgotPassword")}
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
        {loading ? t("opening") : t("signIn")}
      </button>

      <p className="text-center text-xs leading-6 text-ink-soft">
        {t("agreeNote")}
      </p>
    </form>
  );
}
