import { apiFetch } from "./api";

export type ApiInquiry = {
  inquiry_id: number;
  listing_id: number;
  listing_title: string;
  listing_slug: string;
  sender: number | null;
  sender_name: string | null;
  recipient: number | null;
  recipient_name: string | null;
  message: string;
  read_at: string | null;
  created_at: string;
};

export type MessageThread = {
  key: string;
  listing: {
    listing_id: number;
    title: string;
    slug: string;
    price: string;
    picture_url: string | null;
    glyph: string;
    tone: string;
    location: string | null;
    condition_label: string;
  };
  other_user: {
    user_id: number;
    name: string;
    slug: string;
    shop: string;
    picture_url: string | null;
    location: string | null;
    is_verified: boolean;
    rating_avg: string;
    rating_count: number;
  };
  messages: ApiInquiry[];
  unread: number;
  last_message: string;
  last_at: string | null;
};

export async function getMessageThreads(): Promise<MessageThread[]> {
  return apiFetch<MessageThread[]>("/inquiries/threads/");
}

export async function getMessageThread(key: string): Promise<MessageThread | null> {
  const threads = await apiFetch<MessageThread[]>(
    `/inquiries/threads/?key=${encodeURIComponent(key)}`,
  );
  return threads[0] ?? null;
}

export async function getUnreadMessageCount(): Promise<number> {
  const response = await apiFetch<{ count: number }>("/inquiries/unread-count/");
  return response.count;
}

export async function markThreadRead(key: string): Promise<void> {
  await apiFetch<{ updated: number }>("/inquiries/read/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ thread: key }),
  });
}

export async function markAllMessagesRead(): Promise<void> {
  await apiFetch<{ updated: number }>("/inquiries/read_all/", { method: "POST" });
}

export async function replyToThread(
  inquiryId: number,
  message: string,
): Promise<ApiInquiry> {
  return apiFetch<ApiInquiry>("/inquiries/reply/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ inquiry_id: inquiryId, message }),
  });
}

const ACTIVITY_EVENT = "ittifaq:activity";

export function announceActivityChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(ACTIVITY_EVENT));
  }
}

export function onActivityChanged(handler: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(ACTIVITY_EVENT, handler);
  return () => window.removeEventListener(ACTIVITY_EVENT, handler);
}

export function formatMessageTime(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = Date.now();
  const diffMinutes = Math.round((now - date.getTime()) / 60000);
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffMinutes < 24 * 60) return `${Math.floor(diffMinutes / 60)}h ago`;
  return new Intl.DateTimeFormat("en-AE", {
    day: "numeric",
    month: "short",
  }).format(date);
}
