import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { sanitizeNextPath } from "@/lib/auth";
export const instant = false;

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Register.title"),
    description: t("Register.description"),
  };
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const t = await getTranslations("Ui.Auth.Pages");
  const nextPath = sanitizeNextPath((await searchParams).next);
  const loginHref = nextPath
    ? `/login?next=${encodeURIComponent(nextPath)}`
    : "/login";

  return (
    <AuthShell
      description={t("registerDescription")}
      eyebrow={t("registerEyebrow")}
      footer={
        <p className="text-center">
          {t("registerFooterHave")}{" "}
          <Link
            className="font-bold text-copper-deep underline decoration-copper/40 underline-offset-4 transition hover:text-teal-deep"
            href={loginHref}
          >
            {t("registerFooterSignIn")}
          </Link>
        </p>
      }
      title={t("registerTitle")}
    >
      <RegisterForm nextPath={nextPath} />
    </AuthShell>
  );
}
