import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { sanitizeNextPath } from "@/lib/auth";
export const instant = false;

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Login.title"),
    description: t("Login.description"),
  };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const t = await getTranslations("Ui.Auth.Pages");
  const nextPath = sanitizeNextPath((await searchParams).next);
  const registerHref = nextPath
    ? `/register?next=${encodeURIComponent(nextPath)}`
    : "/register";

  return (
    <AuthShell
      description={t("loginDescription")}
      eyebrow={t("loginEyebrow")}
      footer={
        <p className="text-center">
          {t("loginFooterNew")}{" "}
          <Link
            className="font-bold text-copper-deep underline decoration-copper/40 underline-offset-4 transition hover:text-teal-deep"
            href={registerHref}
          >
            {t("loginFooterCreate")}
          </Link>
        </p>
      }
      title={t("loginTitle")}
    >
      <LoginForm nextPath={nextPath} />
    </AuthShell>
  );
}
