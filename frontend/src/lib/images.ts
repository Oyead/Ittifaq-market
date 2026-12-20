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

const PLACEHOLDER_COLORS = ["3a4048", "2f6f82", "a4581f", "7d1a12"] as const;

function placeholderImageUrl(value: string): string {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  const color = PLACEHOLDER_COLORS[Math.abs(hash) % PLACEHOLDER_COLORS.length];
  return `https://placehold.co/800x600/${color}/f4f7fa.png`;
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
