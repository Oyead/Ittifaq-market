"use client";

import {useTranslations} from "next-intl";
import {Link} from "@/i18n/navigation";
import {useSearchParams} from "next/navigation";
import { useState, type FormEvent } from "react";

import { confirmPasswordReset } from "@/lib/auth";

import {
  isPasswordValid,
  PasswordRequirements,
} from "./password-requirements";

export function ResetPasswordForm() {
  const t = useTranslations("Ui.Auth.ResetPassword");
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
      setError(t("missingToken"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("mismatch"));
      return;
    }
    if (!isPasswordValid(password)) {
      setError(t("passwordError"));
      return;
    }
    setLoading(true);
    try {
      await confirmPasswordReset(token, password);
      setDone(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("errorFallback"));
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-success/25 bg-success/10 p-4">
          <p className="font-semibold text-ink">{t("updated")}</p>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            {t("updatedBody")}
          </p>
        </div>
        <Link className="btn-primary w-full text-center" href="/login">
          {t("goToSignIn")}
        </Link>
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={submit}>
      <div>
        <label className="field-label" htmlFor="reset-password">
          {t("newPassword")}
        </label>
        <div className="relative">
          <input
            autoComplete="new-password"
            className="input-market pe-24"
            id="reset-password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder={t("newPasswordPlaceholder")}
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

      <div>
        <label className="field-label" htmlFor="reset-password-confirm">
          {t("confirmPassword")}
        </label>
        <input
          autoComplete="new-password"
          className="input-market"
          id="reset-password-confirm"
          onChange={(event) => setConfirmPassword(event.target.value)}
          placeholder={t("confirmPlaceholder")}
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
        {loading ? t("updating") : t("resetPassword")}
      </button>

      <p className="text-center text-xs leading-6 text-ink-soft">
        {t("expiryNote")}
      </p>
    </form>
  );
}
