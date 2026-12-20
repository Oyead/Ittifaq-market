import type { Metadata } from "next";
import {Link} from "@/i18n/navigation";
import {getTranslations} from "next-intl/server";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const instant = false;

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("ResetPassword.title"),
    description: t("ResetPassword.description"),
  };
}

export default async function ResetPasswordPage() {
  const t = await getTranslations("Ui.Auth.Pages");

  return (
    <AuthShell
      description={t("resetDescription")}
      eyebrow={t("resetEyebrow")}
      footer={
        <p>
          {t("resetFooterNeed")}{" "}
          <Link
            className="font-semibold text-brand hover:underline"
            href="/forgot-password"
          >
            {t("resetFooterRequest")}
          </Link>
        </p>
      }
      title={t("resetTitle")}
    >
      <Suspense
        fallback={<p className="text-sm text-ink-soft">{t("loadingForm")}</p>}
      >
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
