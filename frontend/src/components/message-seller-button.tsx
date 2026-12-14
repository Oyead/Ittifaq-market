"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { createConversation } from "@/lib/messages";

export function MessageSellerButton({
  listingId,
  className = "btn-ghost w-full border border-border",
  label = "Message seller",
}: {
  listingId: number;
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (!ready) return;
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/listing/${listingId}`)}`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const conversation = await createConversation(listingId);
      router.push(`/messages/${conversation.conversation_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start conversation.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button className={className} disabled={busy} onClick={handleClick} type="button">
        {busy ? "Opening chat..." : label}
      </button>
      {error ? <p className="mt-2 text-xs font-medium text-ruby">{error}</p> : null}
    </div>
  );
}
