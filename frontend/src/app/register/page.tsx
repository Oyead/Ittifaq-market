import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create account",
  description: "Open your stall in the Ittifaq marketplace and meet verified buyers.",
};

export default function RegisterPage() {
  return (
    <AuthShell
      description="Open a stall, meet verified buyers, and bring your craft to a market that values the story behind it."
      eyebrow="Open your stall"
      footer={
        <p className="text-center">
          Already have an account?{" "}
          <Link
            className="font-bold text-copper-deep underline decoration-copper/40 underline-offset-4 transition hover:text-teal-deep"
            href="/login"
          >
            Sign in
          </Link>
        </p>
      }
      title="Join the market"
    >
      <RegisterForm />
    </AuthShell>
  );
}
