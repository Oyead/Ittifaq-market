"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { createConversation } from "@/lib/messages";

export function MessageSellerButton({
  listingId,
  className = "btn-ghost w-full border border-border",
  label,
}: {
  listingId: number;
  className?: string;
  label?: string;
}) {
  const t = useTranslations("Ui.MessageSeller");
  const router = useRouter();
  const { user, ready } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resolvedLabel = label ?? t("messageSeller");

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
    } catch {
      setError(t("couldNotStart"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button className={className} disabled={busy} onClick={handleClick} type="button">
        {busy ? t("openingChat") : resolvedLabel}
      </button>
      {error ? <p className="mt-2 text-xs font-medium text-ruby">{error}</p> : null}
    </div>
  );
}
