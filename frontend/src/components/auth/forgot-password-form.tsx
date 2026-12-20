"use client";

import {useTranslations} from "next-intl";
import {Link} from "@/i18n/navigation";
import { useState, type FormEvent } from "react";

import { requestPasswordReset } from "@/lib/auth";

export function ForgotPasswordForm() {
  const t = useTranslations("Ui.Auth.ForgotPassword");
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
      setError(err instanceof Error ? err.message : t("errorFallback"));
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-success/25 bg-success/10 p-4">
          <p className="font-semibold text-ink">{t("checkInbox")}</p>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            {t("sentBody")}
          </p>
        </div>
        <Link className="btn-secondary w-full text-center" href="/login">
          {t("backToSignIn")}
        </Link>
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={submit}>
      <div>
        <label className="field-label" htmlFor="reset-email">
          {t("email")}
        </label>
        <input
          autoComplete="email"
          className="input-market"
          id="reset-email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t("emailPlaceholder")}
          required
          type="email"
          value={email}
        />
        <p className="mt-2 text-xs leading-5 text-ink-soft">
          {t("hint")}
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
        {loading ? t("sending") : t("sendLink")}
      </button>

      <Link
        className="block text-center text-sm font-medium text-brand transition hover:underline"
        href="/login"
      >
        {t("backToSignIn")}
      </Link>
    </form>
  );
}
