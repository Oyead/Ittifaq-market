"use client";

import { useEffect, useRef, useState } from "react";

type PhotoSlot = { id: string; url: string; name: string };

const MAX_PHOTOS = 4;
const MAX_BYTES = 8 * 1024 * 1024;

export function SellPhotoPicker() {
  const [photos, setPhotos] = useState<PhotoSlot[]>([]);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<PhotoSlot[]>([]);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    return () => {
      for (const p of photosRef.current) URL.revokeObjectURL(p.url);
    };
  }, []);

  function openPicker() {
    inputRef.current?.click();
  }

  function onFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setError(null);

    const remaining = MAX_PHOTOS - photos.length;
    const accepted: PhotoSlot[] = [];
    for (const file of files.slice(0, Math.max(0, remaining))) {
      const isAllowedType = file.type === "image/jpeg" || file.type === "image/png";
      const isAllowedExt = /\.(jpe?g|png)$/i.test(file.name);
      if (!isAllowedType && !isAllowedExt) {
        setError("Only JPG and PNG photos are accepted.");
        continue;
      }
      if (file.size > MAX_BYTES) {
        setError("Each photo must be 8 MB or smaller.");
        continue;
      }
      accepted.push({
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
        url: URL.createObjectURL(file),
        name: file.name,
      });
    }
    if (files.length > remaining) {
      setError(`You can add up to ${MAX_PHOTOS} photos.`);
    }
    if (accepted.length > 0) setPhotos((prev) => [...prev, ...accepted]);
    event.target.value = "";
  }

  function removePhoto(id: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((p) => p.id !== id);
    });
  }

  const slots = Array.from({ length: MAX_PHOTOS }, (_, i) => photos[i] ?? null);

  return (
    <div>
      <input
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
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
              className="group relative aspect-square overflow-hidden rounded-2xl border border-terracotta/20 bg-sand/30"
              key={photo.id}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={`Listing photo ${index + 1}`}
                className="h-full w-full object-cover"
                src={photo.url}
              />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-night/70 to-transparent px-2.5 pb-2.5 pt-8">
                <span className="truncate text-[0.65rem] font-semibold text-cream/90">
                  Photo {index + 1}
                </span>
                <button
                  aria-label={`Remove photo ${index + 1}`}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-cream/90 text-ink transition hover:bg-cream"
                  onClick={() => removePhoto(photo.id)}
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
              className="grid aspect-square place-items-center rounded-2xl border border-dashed border-terracotta/35 bg-sand/30 text-terracotta transition hover:border-gold/70 hover:bg-gold/10"
              key={`empty-${index}`}
              onClick={openPicker}
              type="button"
            >
              <span className="text-center text-xs font-semibold">
                <span className="mx-auto mb-1 grid h-9 w-9 place-items-center rounded-full bg-terracotta/10 text-xl leading-none">
                  +
                </span>
                <span className="block">Photo {index + 1}</span>
                <span className="mt-0.5 block font-medium text-ink-soft/70">Add</span>
              </span>
            </button>
          ),
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
        <p>JPG or PNG, up to 8 MB each. Natural light, no filters.</p>
        <p className="font-semibold text-terracotta">
          {photos.length}/{MAX_PHOTOS} added
        </p>
      </div>
      {error ? <p className="mt-2 text-xs font-medium text-ruby">{error}</p> : null}
    </div>
  );
}
