import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
export const instant = false;

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Login.title"),
    description: t("Login.description"),
  };
}

export default async function LoginPage() {
  const t = await getTranslations("Ui.Auth.Pages");

  return (
    <AuthShell
      description={t("loginDescription")}
      eyebrow={t("loginEyebrow")}
      footer={
        <p className="text-center">
          {t("loginFooterNew")}{" "}
          <Link
            className="font-bold text-copper-deep underline decoration-copper/40 underline-offset-4 transition hover:text-teal-deep"
            href="/register"
          >
            {t("loginFooterCreate")}
          </Link>
        </p>
      }
      title={t("loginTitle")}
    >
      <LoginForm />
    </AuthShell>
  );
}
