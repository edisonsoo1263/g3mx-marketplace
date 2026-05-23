"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, X, AlertCircle, Star, ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface MultiImageDropProps {
  value: string[];
  onChange: (next: string[]) => void;
  /** Hard cap on number of stored images. */
  max?: number;
  /** Max accepted size per file in bytes. Default 5MB. */
  maxBytes?: number;
}

const ACCEPT = ["image/png", "image/jpeg", "image/webp", "image/avif"];

/**
 * MultiImageDrop — drag/drop or click-to-browse picker that accepts up to
 * `max` cover images. First image is treated as the marketplace thumbnail
 * (the rest become the PDP gallery in order).
 *
 * Files are read into data URLs for local preview. The seller backend will
 * swap these for CDN uploads when wired up.
 */
export function MultiImageDrop({
  value,
  onChange,
  max = 10,
  maxBytes = 5 * 1024 * 1024,
}: MultiImageDropProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  function ingest(files: FileList | null) {
    setError(null);
    if (!files || files.length === 0) return;
    const remaining = max - value.length;
    if (remaining <= 0) {
      setError(`Maximum ${max} images reached. Remove one to add more.`);
      return;
    }
    const toRead = Array.from(files).slice(0, remaining);
    const rejected: string[] = [];
    const accepted: File[] = [];
    for (const f of toRead) {
      if (!ACCEPT.includes(f.type)) {
        rejected.push(`${f.name}: unsupported format`);
      } else if (f.size > maxBytes) {
        rejected.push(
          `${f.name}: larger than ${(maxBytes / 1024 / 1024).toFixed(0)}MB`,
        );
      } else {
        accepted.push(f);
      }
    }
    if (rejected.length > 0) {
      setError(rejected.join(" · "));
    }
    if (accepted.length === 0) return;

    // Read each file sequentially and append.
    Promise.all(
      accepted.map(
        (file) =>
          new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve(typeof reader.result === "string" ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(file);
          }),
      ),
    ).then((urls) => {
      const valid = urls.filter((u): u is string => !!u);
      if (valid.length === 0) return;
      onChange([...value, ...valid].slice(0, max));
    });
  }

  function removeAt(idx: number) {
    onChange(value.filter((_, i) => i !== idx));
  }

  function move(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[idx], next[target]] = [next[target]!, next[idx]!];
    onChange(next);
  }

  function makePrimary(idx: number) {
    if (idx === 0) return;
    const next = [...value];
    const [picked] = next.splice(idx, 1);
    if (picked) next.unshift(picked);
    onChange(next);
  }

  const isFull = value.length >= max;

  return (
    <div className="space-y-3">
      <label
        htmlFor="cover-images"
        onDragOver={(e) => {
          e.preventDefault();
          if (!isFull) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (!isFull) ingest(e.dataTransfer.files);
        }}
        className={cn(
          "relative block rounded-2xl overflow-hidden select-none",
          "border-2 border-dashed transition-[border-color,background-color,box-shadow]",
          isFull
            ? "border-[var(--color-border-subtle)] cursor-not-allowed opacity-60"
            : "cursor-pointer",
          !isFull && dragOver
            ? "border-[var(--color-neon-cyan)] bg-[var(--color-neon-cyan)]/5 shadow-[0_0_0_4px_oklch(78%_0.18_200/15%)]"
            : !isFull
            ? "border-[var(--color-border-strong)] hover:border-[var(--color-neon-cyan)]/60"
            : "",
        )}
        aria-label="Upload cover images"
      >
        <input
          ref={inputRef}
          id="cover-images"
          type="file"
          accept={ACCEPT.join(",")}
          multiple
          disabled={isFull}
          onChange={(e) => ingest(e.target.files)}
          className="sr-only"
        />
        <div className="min-h-[180px] sm:min-h-0 sm:aspect-[16/5] flex flex-col items-center justify-center gap-3 px-4 sm:px-6 py-6 sm:py-0 text-center">
          <span className="grid place-items-center size-12 rounded-xl bg-[var(--color-bg-panel-elevated)] border border-[var(--color-border-subtle)]">
            <ImagePlus className="size-5 text-[var(--color-neon-cyan)]" />
          </span>
          <div>
            <div className="text-sm sm:text-base font-semibold text-white">
              {isFull
                ? `Maximum ${max} images reached`
                : "Tap or drop to add covers"}
            </div>
            <div className="text-xs text-white/60 mt-1">
              PNG, JPG, WEBP up to{" "}
              {(maxBytes / 1024 / 1024).toFixed(0)}MB each
            </div>
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/40 mt-2">
              {value.length} / {max} uploaded · first is the cover
            </div>
          </div>
        </div>
      </label>

      {error && (
        <div className="flex items-start gap-2 text-xs text-[var(--color-danger)]">
          <AlertCircle className="size-3.5 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {value.length > 0 && (
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {value.map((src, i) => {
            const isPrimary = i === 0;
            return (
              <li
                key={`${i}-${src.slice(-32)}`}
                className={cn(
                  "group relative rounded-xl overflow-hidden border bg-[var(--color-bg-deep)]",
                  isPrimary
                    ? "border-[var(--color-neon-cyan)] shadow-[0_0_24px_oklch(78%_0.18_200/25%)]"
                    : "border-[var(--color-border-subtle)]",
                )}
              >
                <div className="relative aspect-[4/3]">
                  <Image
                    src={src}
                    alt={`Cover ${i + 1}`}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>

                {/* Primary badge / make-primary action.
                    "Set cover" is hover-only on lg+; on touch it stays
                    visible so phone/tablet users can still promote. */}
                {isPrimary ? (
                  <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 h-5 rounded text-[9px] font-mono font-bold uppercase tracking-[0.14em] bg-[var(--color-neon-cyan)] text-[var(--color-text-inverse)]">
                    <Star className="size-2.5" /> Cover
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => makePrimary(i)}
                    aria-label={`Make image ${i + 1} the cover`}
                    className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 h-5 rounded text-[9px] font-mono font-bold uppercase tracking-[0.14em] bg-black/60 text-white border border-white/20 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity cursor-pointer hover:bg-[var(--color-neon-cyan)] hover:text-[var(--color-text-inverse)] hover:border-transparent"
                  >
                    <Star className="size-2.5" /> Set cover
                  </button>
                )}

                {/* Remove (cancel) button — always visible so it works
                    on touch. */}
                <button
                  type="button"
                  onClick={() => removeAt(i)}
                  aria-label={`Remove image ${i + 1}`}
                  className="absolute top-1.5 right-1.5 grid place-items-center size-8 sm:size-7 rounded-full bg-black/70 backdrop-blur text-white border border-white/20 cursor-pointer hover:bg-[var(--color-danger)] hover:border-transparent transition-colors"
                >
                  <X className="size-4 sm:size-3.5" />
                </button>

                {/* Reorder controls — always visible on touch (mobile +
                    tablet) so users can rearrange without a hover state. */}
                <div className="absolute bottom-1.5 inset-x-1.5 flex items-center justify-between gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    aria-label="Move left"
                    className="grid place-items-center size-8 sm:size-7 rounded-md bg-black/70 backdrop-blur text-white border border-white/20 cursor-pointer hover:border-[var(--color-neon-cyan)] disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="size-4 sm:size-3.5" />
                  </button>
                  <span className="text-[10px] font-mono font-bold text-white tabular-nums bg-black/70 px-1.5 py-0.5 rounded border border-white/10">
                    {i + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    disabled={i === value.length - 1}
                    aria-label="Move right"
                    className="grid place-items-center size-8 sm:size-7 rounded-md bg-black/70 backdrop-blur text-white border border-white/20 cursor-pointer hover:border-[var(--color-neon-cyan)] disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ArrowRight className="size-4 sm:size-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
