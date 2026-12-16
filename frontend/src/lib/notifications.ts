import { apiFetch } from "./api";

export type ApiNotification = {
  notification_id: number;
  kind: "message" | "order" | "review" | "listing" | "system";
  title: string;
  body: string;
  href: string;
  metadata: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
  actor: number | null;
  actor_name: string | null;
};

type NotificationPage = {
  results?: ApiNotification[];
};

export async function getNotifications(limit = 100): Promise<ApiNotification[]> {
  const response = await apiFetch<NotificationPage | ApiNotification[]>(
    `/notifications/?page_size=${limit}`,
  );
  return Array.isArray(response) ? response : (response.results ?? []);
}

export async function getUnreadNotificationCount(): Promise<number> {
  const response = await apiFetch<{ count: number }>("/notifications/unread-count/");
  return response.count;
}

export async function markNotificationRead(id: number): Promise<ApiNotification> {
  return apiFetch<ApiNotification>(`/notifications/${id}/read/`, { method: "POST" });
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiFetch<{ updated: number }>("/notifications/read_all/", { method: "POST" });
}

export function formatNotificationTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  const diffMinutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffMinutes < 24 * 60) return `${Math.floor(diffMinutes / 60)}h ago`;
  if (diffMinutes < 7 * 24 * 60) return `${Math.floor(diffMinutes / (24 * 60))}d ago`;
  return new Intl.DateTimeFormat("en-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
