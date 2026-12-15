import Link from "next/link";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata = {
  title: "Choose a new password | Ittifaq",
  description: "Choose a new password for your Ittifaq account.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      description="Choose a strong new password. This link can only be used once."
      eyebrow="Account recovery"
      footer={
        <p>
          Need a new link?{" "}
          <Link
            className="font-semibold text-brand hover:underline"
            href="/forgot-password"
          >
            Request another
          </Link>
        </p>
      }
      title="Choose a new password"
    >
      <Suspense
        fallback={<p className="text-sm text-ink-soft">Loading reset form...</p>}
      >
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
