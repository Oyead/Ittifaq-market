"use client";

import { useRouter } from "next/navigation";

import { useAuth } from "./auth-provider";

export function SignOutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const { signOut } = useAuth();

  return (
    <button
      className={className}
      onClick={async () => {
        await signOut();
        router.push("/login");
      }}
      type="button"
    >
      Sign out
    </button>
  );
}
