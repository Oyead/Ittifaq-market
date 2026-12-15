import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata = {
  title: "Forgot password | Ittifaq",
  description: "Request a one-time link to reset your Ittifaq password.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      description="Enter the email on your account. We will send a single-use link to choose a new password."
      eyebrow="Account recovery"
      footer={
        <p>
          Remembered it?{" "}
          <Link className="font-semibold text-brand hover:underline" href="/login">
            Sign in instead
          </Link>
        </p>
      }
      title="Reset your password"
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
