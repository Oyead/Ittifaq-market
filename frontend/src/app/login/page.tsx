import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Return to your Ittifaq account and continue the conversation.",
};

export default function LoginPage() {
  return (
    <AuthShell
      description="Pick up where you left off, check your saved finds, and keep your deals moving."
      eyebrow="Welcome back"
      footer={
        <p className="text-center">
          New to the market?{" "}
          <Link
            className="font-bold text-copper-deep underline decoration-copper/40 underline-offset-4 transition hover:text-teal-deep"
            href="/register"
          >
            Create an account
          </Link>
        </p>
      }
      title="Sign in to Ittifaq"
    >
      <LoginForm />
    </AuthShell>
  );
}
