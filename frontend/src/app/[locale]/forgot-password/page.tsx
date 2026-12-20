import {Link} from "@/i18n/navigation";

import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";

import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const instant = false;

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("ForgotPassword.title"),
    description: t("ForgotPassword.description"),
  };
}

export default async function ForgotPasswordPage() {
  const t = await getTranslations("Ui.Auth.Pages");

  return (
    <AuthShell
      description={t("forgotDescription")}
      eyebrow={t("forgotEyebrow")}
      footer={
        <p>
          {t("forgotFooterRemembered")}{" "}
          <Link className="font-semibold text-brand hover:underline" href="/login">
            {t("forgotFooterSignIn")}
          </Link>
        </p>
      }
      title={t("forgotTitle")}
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
