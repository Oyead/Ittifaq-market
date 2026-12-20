"use client";

import {useTranslations} from "next-intl";
import {useRouter} from "@/i18n/navigation";

import { useAuth } from "./auth-provider";

export function SignOutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const { signOut } = useAuth();
  const t = useTranslations("Ui.Auth.SignOut");

  return (
    <button
      className={className}
      onClick={async () => {
        await signOut();
        router.push("/login");
      }}
      type="button"
    >
      {t("signOut")}
    </button>
  );
}
