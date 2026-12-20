"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { deleteImage, imageIdFromUrl, resolveImageUrl, uploadImage } from "@/lib/images";

const MAX_PHOTOS = 4;
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_DIMENSION = 1280;
const JPEG_QUALITY = 0.72;

type SellPhotoPickerProps = {
  photos: string[];
  onChange: (photos: string[]) => void;
};

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not decode image"));
    image.src = src;
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, encoded] = dataUrl.split(",", 2);
  const mime = /:(.*?);/.exec(header ?? "")?.[1] ?? "image/jpeg";
  const binary = atob(encoded ?? "");
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: mime });
}

async function toOptimizedDataUrl(file: File): Promise<string> {
  const original = await readFile(file);
  const image = await loadImage(original);
  let { width, height } = image;

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const scale = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return original;

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}

export function SellPhotoPicker({ photos, onChange }: SellPhotoPickerProps) {
  const t = useTranslations("Ui.PhotoPicker");
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function openPicker() {
    inputRef.current?.click();
  }

  async function onFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    setError(null);

    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      setError(t("maxPhotos", { max: MAX_PHOTOS }));
      return;
    }

    const accepted: string[] = [];
    setProcessing(true);
    try {
      for (const file of files.slice(0, remaining)) {
        const isAllowedType = ["image/jpeg", "image/png", "image/webp"].includes(
          file.type,
        );
        const isAllowedExt = /\.(jpe?g|png|webp)$/i.test(file.name);
        if (!isAllowedType && !isAllowedExt) {
          setError(t("allowedTypesStrict"));
          continue;
        }
        if (file.size > MAX_BYTES) {
          setError(t("maxSizeLimit", { size: MAX_BYTES / (1024 * 1024) }));
          continue;
        }
        try {
          const dataUrl = await toOptimizedDataUrl(file);
          const blob = dataUrlToBlob(dataUrl);
          const filename = `${file.name.replace(/\.[^.]+$/, "") || "photo"}.jpg`;
          const stored = await uploadImage(blob, filename);
          accepted.push(stored.url);
        } catch (uploadError) {
          const message =
            uploadError instanceof DOMException && uploadError.name === "TimeoutError"
              ? t("timeoutDetailed")
              : uploadError instanceof Error &&
                  (uploadError.message === "Could not read file" ||
                    uploadError.message === "Could not decode image")
                ? t(uploadError.message === "Could not read file" ? "readError" : "decodeError")
                : uploadError instanceof Error
                  ? uploadError.message
                  : t("uploadOneFailed");
          setError(message);
        }
      }
      if (files.length > remaining) {
        setError(t("maxPhotos", { max: MAX_PHOTOS }));
      }
      if (accepted.length > 0) onChange([...photos, ...accepted]);
    } finally {
      setProcessing(false);
    }
  }

  function removePhoto(index: number) {
    const photo = photos[index];
    if (photo && imageIdFromUrl(photo)) {
      void deleteImage(photo).catch(() => undefined);
    }
    onChange(photos.filter((_, i) => i !== index));
  }

  const slots = Array.from({ length: MAX_PHOTOS }, (_, i) => photos[i] ?? null);

  return (
    <div>
      <input
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        multiple
        onChange={onFiles}
        ref={inputRef}
        type="file"
      />
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {slots.map((photo, index) =>
          photo ? (
            <div
              className="group relative aspect-square overflow-hidden rounded-2xl border border-border bg-sand/30"
              key={`${index}-${photo.slice(-24)}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={t("alt", { index: index + 1 })}
                className="h-full w-full object-cover"
                src={resolveImageUrl(photo)}
              />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-night/70 to-transparent px-2.5 pb-2.5 pt-8">
                <span className="truncate text-[0.65rem] font-semibold text-cream/90">
                  {t("photoLabel", { index: index + 1 })}
                </span>
                <button
                  aria-label={t("removePhoto", { label: t("photoLabel", { index: index + 1 }) })}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-cream/90 text-ink transition hover:bg-cream"
                  onClick={() => removePhoto(index)}
                  type="button"
                >
                  <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 16 16">
                    <path
                      d="M4 4l8 8M12 4 4 12"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeWidth="1.6"
                    />
                  </svg>
                </button>
              </div>
            </div>
          ) : (
            <button
              className="grid aspect-square place-items-center rounded-2xl border border-dashed border-border bg-sand/30 text-brand transition hover:border-gold/70 hover:bg-gold/10 disabled:cursor-wait disabled:opacity-60"
              disabled={processing}
              key={`empty-${index}`}
              onClick={openPicker}
              type="button"
            >
              <span className="text-center text-xs font-semibold">
                <span className="mx-auto mb-1 grid h-9 w-9 place-items-center rounded-md bg-brand/10 text-xl leading-none">
                  {processing ? "…" : "+"}
                </span>
                <span className="block">{t("photoLabel", { index: index + 1 })}</span>
                <span className="mt-0.5 block font-medium text-ink-soft/70">{t("addShort")}</span>
              </span>
            </button>
          ),
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
        <p>{t("hintDetailed")}</p>
        <p className="font-semibold text-brand">
          {t("added", { count: photos.length, max: MAX_PHOTOS })}
        </p>
      </div>
      {error ? <p className="mt-2 text-xs font-medium text-ruby">{error}</p> : null}
    </div>
  );
}
