"use client";

import {useTranslations} from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useState, type FormEvent } from "react";

import { register, type CurrentUser } from "@/lib/auth";

import { useAuth } from "./auth-provider";
import {
  isPasswordValid,
  PasswordRequirements,
} from "./password-requirements";
import { VerifyPhone } from "./verify-phone";

export function RegisterForm({ nextPath }: { nextPath?: string }) {
  const router = useRouter();
  const t = useTranslations("Ui.Auth.Register");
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
      setError(t("passwordError"));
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
      setError(err instanceof Error ? err.message : t("errorFallback"));
    } finally {
      setLoading(false);
    }
  }

  if (user) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-success/25 bg-success/10 p-4">
          <p className="font-semibold text-ink">{t("almostOpen")}</p>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            {t("verifyPrompt", {phone: user.phone})}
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
        <label className="field-label" htmlFor="register-name">
          {t("name")}
        </label>
        <input
          autoComplete="name"
          className="input-market"
          id="register-name"
          onChange={(event) => setName(event.target.value)}
          placeholder={t("namePlaceholder")}
          required
          value={name}
        />
      </div>

      <div>
        <label className="field-label" htmlFor="register-email">
          {t("email")}
        </label>
        <input
          autoComplete="email"
          className="input-market"
          id="register-email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t("emailPlaceholder")}
          required
          type="email"
          value={email}
        />
      </div>

      <div>
        <label className="field-label" htmlFor="register-phone">
          {t("phone")}
        </label>
        <input
          autoComplete="tel"
          className="input-market"
          id="register-phone"
          inputMode="tel"
          onChange={(event) => setPhone(event.target.value)}
          placeholder={t("phonePlaceholder")}
          required
          type="tel"
          value={phone}
        />
        <p className="mt-2 text-xs leading-5 text-ink-soft">
          {t("phoneHint")}
        </p>
      </div>

      <div>
        <label className="field-label" htmlFor="register-password">
          {t("password")}
        </label>
        <div className="relative">
          <input
            autoComplete="new-password"
            className="input-market pe-24"
            id="register-password"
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
        {loading ? t("opening") : t("createAccount")}
      </button>

      <p className="text-center text-xs leading-6 text-ink-soft">
        {t("agreeNote")}
      </p>
    </form>
  );
}
