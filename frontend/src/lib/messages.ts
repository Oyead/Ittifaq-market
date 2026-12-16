import { apiFetch } from "./api";

export type ApiInquiry = {
  inquiry_id: number;
  message_id?: number;
  conversation_id?: number;
  listing_id: number;
  listing_title: string;
  listing_slug: string;
  sender: number | null;
  sender_name: string | null;
  recipient: number | null;
  recipient_name: string | null;
  message: string;
  type?: string;
  read_at: string | null;
  created_at: string;
};

export type MessageThread = {
  key: string;
  conversation_id?: number;
  legacy_key?: string | null;
  is_blocked?: boolean;
  blocked_by_me?: boolean;
  blocked_me?: boolean;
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

export type Conversation = {
  conversation_id: number;
  listing: MessageThread["listing"];
  buyer_id: number;
  seller_id: number;
  other_user: MessageThread["other_user"] | null;
  last_message: { body: string; created_at: string } | null;
  last_message_at: string | null;
  unread: number;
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
  const response = await apiFetch<{ count: number }>("/conversations/unread-count/");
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
  await apiFetch<{ updated: number }>("/conversations/read-all/", { method: "POST" });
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

export async function createConversation(listingId: number): Promise<Conversation> {
  return apiFetch<Conversation>("/conversations/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ listing_id: listingId }),
  });
}

export async function reportConversation(
  conversationId: number | string,
  reason: string,
  details = "",
): Promise<void> {
  await apiFetch(`/conversations/${conversationId}/report/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason, details }),
  });
}

export async function blockUser(userId: number): Promise<void> {
  await apiFetch("/blocks/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: userId }),
  });
}

export async function unblockUser(userId: number): Promise<void> {
  await apiFetch(`/blocks/${userId}/`, { method: "DELETE" });
}

type ApiMessage = {
  message_id: number;
  conversation_id: number;
  sender: number | null;
  sender_name: string | null;
  type: string;
  body: string;
  image_url?: string;
  client_msg_id?: string | null;
  created_at: string;
};

function normalizeMessage(message: ApiMessage | ApiInquiry): ApiInquiry {
  const raw = message as ApiMessage & ApiInquiry;
  return {
    inquiry_id: raw.inquiry_id ?? raw.message_id,
    message_id: raw.message_id ?? raw.inquiry_id,
    conversation_id: raw.conversation_id,
    listing_id: raw.listing_id ?? 0,
    listing_title: raw.listing_title ?? "",
    listing_slug: raw.listing_slug ?? "",
    sender: raw.sender ?? null,
    sender_name: raw.sender_name ?? null,
    recipient: raw.recipient ?? null,
    recipient_name: raw.recipient_name ?? null,
    message: raw.message ?? raw.body ?? "",
    type: raw.type,
    read_at: raw.read_at ?? null,
    created_at: raw.created_at,
  };
}

export async function sendConversationMessage(
  conversationId: number | string,
  body: string,
  clientMsgId?: string,
): Promise<ApiInquiry> {
  const message = await apiFetch<ApiMessage>(`/conversations/${conversationId}/messages/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      body,
      ...(clientMsgId ? { client_msg_id: clientMsgId } : {}),
    }),
  });
  return normalizeMessage(message);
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
  return new Intl.DateTimeFormat("en-EG", {
    day: "numeric",
    month: "short",
  }).format(date);
}
