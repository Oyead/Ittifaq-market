import { apiFetch } from "@/lib/api";

export type StoredImage = {
  id: string;
  url: string;
  objectKey: string;
  mimeType: string;
  sizeBytes: number | null;
  width: number | null;
  height: number | null;
  status?: "pending" | "ready";
};

type PresignResponse = {
  id: string;
  uploadUrl: string;
  objectKey: string;
  url: string;
};

const IMAGE_ID_PATTERN =
  /\/api\/v1\/images\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i;

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_BASE ?? "/api/v1").replace(
  /\/api\/v1\/?$/,
  "",
);

const PLACEHOLDER_PALETTES = [
  ["#f4e4c8", "#0f766e", "#134e4a"],
  ["#d9f0ea", "#b45309", "#78350f"],
  ["#fde2d8", "#9f1239", "#4c0519"],
  ["#e0e7ff", "#1d4ed8", "#172554"],
] as const;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function placeholderImageUrl(value: string): string {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  const palette = PLACEHOLDER_PALETTES[Math.abs(hash) % PLACEHOLDER_PALETTES.length];
  const label =
    value
      .split("/")
      .pop()
      ?.replace(/\.[a-z0-9]+$/i, "")
      .replace(/[-_]+/g, " ")
      .trim()
      .slice(0, 18) || "Ittifaq";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="18" fill="${palette[0]}"/><circle cx="48" cy="34" r="16" fill="${palette[1]}" opacity="0.18"/><path d="M18 74c10-14 20-21 30-21s20 7 30 21" fill="none" stroke="${palette[1]}" stroke-width="4" stroke-linecap="round" opacity="0.35"/><text x="48" y="54" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" font-weight="700" fill="${palette[2]}">${escapeXml(label)}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function imageIdFromUrl(value: string): string | null {
  const match = IMAGE_ID_PATTERN.exec(value);
  return match?.[1] ?? null;
}

export function resolveImageUrl(value: string): string {
  if (!value) return value;
  if (/^(https?:)?\/\//i.test(value) || value.startsWith("data:") || value.startsWith("blob:")) {
    return value;
  }
  if (value.startsWith("/media/")) return placeholderImageUrl(value);
  if (value.startsWith("/")) return `${API_ORIGIN}${value}`;
  return value;
}

async function uploadDirect(file: Blob, filename: string): Promise<StoredImage> {
  const form = new FormData();
  form.append("file", file, filename);
  return apiFetch<StoredImage>("/images/", {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(30000),
  });
}

export async function uploadImage(
  file: Blob,
  filename: string,
): Promise<StoredImage> {
  const contentType = file.type || "application/octet-stream";

  try {
    const presign = await apiFetch<PresignResponse>("/images/presign/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contentType }),
    });

    const put = await fetch(presign.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: file,
      signal: AbortSignal.timeout(30000),
    });
    if (!put.ok) {
      throw new Error("Upload to storage failed");
    }

    return await apiFetch<StoredImage>(`/images/${presign.id}/confirm/`, {
      method: "POST",
    });
  } catch (error) {
    // Fall back to server-side upload for local/dev setups without R2 CORS/public config.
    if (error instanceof Error && /storage is not configured/i.test(error.message)) {
      return uploadDirect(file, filename);
    }
    // If presign/confirm path fails due to CORS/network to R2, try direct upload.
    if (error instanceof TypeError || (error instanceof Error && /Upload to storage failed/i.test(error.message))) {
      try {
        return await uploadDirect(file, filename);
      } catch {
        throw error;
      }
    }
    throw error;
  }
}

export async function deleteImage(urlOrId: string): Promise<void> {
  const id = imageIdFromUrl(urlOrId) ?? urlOrId;
  await apiFetch<void>(`/images/${id}/delete/`, { method: "DELETE" });
}
