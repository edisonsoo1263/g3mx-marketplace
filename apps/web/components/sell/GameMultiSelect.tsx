"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X, CheckCheck, Eraser } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useDbGames } from "@/hooks/useDbGames";
import { pickGameName } from "@/lib/types/games";
import { games as localGames } from "@/lib/data/catalog";

interface GameMultiSelectProps {
  value: string[];
  onChange: (next: string[]) => void;
  max?: number;
}

interface DisplayGame {
  slug: string;
  name: string;
  publisher: string | null;
  accent: string | null;
}

interface PanelPos {
  top: number;
  left: number;
  right: number;
}

/**
 * GameMultiSelect — combobox-style multi-select for the seller wizard.
 *
 * The trigger is a single input box that shows the currently selected games
 * as removable chips. Clicking the box opens a popover with a scrollable
 * grid of game tiles (up to 8 per row on wide displays) — no category
 * filter, just one flat searchable list.
 *
 * The popover is rendered via `createPortal` into `document.body` so it
 * escapes the SectionCard's `backdrop-filter` stacking context — otherwise
 * the next-row cards in the wizard grid would sit on top of the dropdown.
 */
export function GameMultiSelect({
  value,
  onChange,
  max = 39,
}: GameMultiSelectProps) {
  const { games: dbGames, loading } = useDbGames();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [panelPos, setPanelPos] = useState<PanelPos | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // SSR safety — document.body only exists after hydration.
  useEffect(() => {
    setMounted(true);
  }, []);

  const all = useMemo<DisplayGame[]>(() => {
    if (dbGames.length > 0) {
      return dbGames.map((g) => ({
        slug: g.slug,
        name: pickGameName(g.name),
        publisher: g.publisher,
        accent: accentForCategory(g.category),
      }));
    }
    return localGames.map((g) => ({
      slug: g.slug,
      name: g.name,
      publisher: g.publisher,
      accent: g.accent,
    }));
  }, [dbGames]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.slug.includes(q) ||
        g.publisher?.toLowerCase().includes(q),
    );
  }, [all, query]);

  const selectedDetails = useMemo<DisplayGame[]>(
    () =>
      value
        .map((slug) => all.find((g) => g.slug === slug))
        .filter((g): g is DisplayGame => !!g),
    [value, all],
  );

  const totalSelected = value.length;

  // ── Anchor the portal-rendered popover to the trigger's screen position.
  useEffect(() => {
    if (!open) return;
    function updatePos() {
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setPanelPos({
        top: rect.bottom + 8,
        left: rect.left,
        right: window.innerWidth - rect.right,
      });
    }
    updatePos();
    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", updatePos, true);
    return () => {
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", updatePos, true);
    };
  }, [open]);

  // ── Close on outside click / Esc.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      const target = e.target as Node | null;
      const insideRoot =
        rootRef.current && target && rootRef.current.contains(target);
      const insidePopover =
        popoverRef.current && target && popoverRef.current.contains(target);
      if (!insideRoot && !insidePopover) closePopover();
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        closePopover();
        inputRef.current?.blur();
      }
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function openPopover() {
    setOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function closePopover() {
    setOpen(false);
    setQuery("");
  }

  function toggle(slug: string) {
    if (value.includes(slug)) {
      onChange(value.filter((s) => s !== slug));
      return;
    }
    if (value.length >= max) return;
    onChange([...value, slug]);
  }

  function remove(slug: string) {
    onChange(value.filter((s) => s !== slug));
  }

  function clearAll() {
    onChange([]);
  }

  function selectAllVisible() {
    const next = [...value];
    for (const g of filtered) {
      if (next.length >= max) break;
      if (!next.includes(g.slug)) next.push(g.slug);
    }
    onChange(next);
  }

  const placeholder =
    totalSelected === 0
      ? "Click to choose games…"
      : totalSelected >= max
      ? `Maximum ${max} reached`
      : "Search to add more…";

  return (
    <div ref={rootRef} className="relative">
      {/* Combobox trigger — input box that shows chips + search field. */}
      <div
        ref={triggerRef}
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={(e) => {
          // Don't reopen when the click target was a chip's remove button.
          const tag = (e.target as HTMLElement).closest("button");
          if (tag?.dataset.chipAction === "remove") return;
          openPopover();
        }}
        className={cn(
          "cursor-text rounded-xl border bg-[var(--color-bg-panel)]/60",
          "min-h-[56px] px-2.5 py-2 flex flex-wrap items-center gap-1.5",
          "transition-[border-color,box-shadow] duration-[var(--duration-normal)]",
          open
            ? "border-[var(--color-neon-cyan)] shadow-[0_0_0_3px_oklch(78%_0.18_200/15%)]"
            : totalSelected > 0
            ? "border-[var(--color-neon-cyan)]/40 hover:border-[var(--color-neon-cyan)]/60"
            : "border-[var(--color-border-subtle)] border-dashed hover:border-[var(--color-border-strong)]",
        )}
      >
        {selectedDetails.map((g) => (
          <span
            key={g.slug}
            className="inline-flex items-center gap-1.5 h-8 pl-2.5 pr-1.5 rounded-full border bg-[var(--color-bg-panel-elevated)] shrink-0"
            style={{
              borderColor: g.accent
                ? `${g.accent}66`
                : "var(--color-border-subtle)",
            }}
          >
            {g.accent && (
              <span
                aria-hidden
                className="size-2 rounded-full"
                style={{
                  background: g.accent,
                  boxShadow: `0 0 8px ${g.accent}`,
                }}
              />
            )}
            <span className="text-sm text-white font-medium max-w-[140px] truncate">
              {g.name}
            </span>
            <button
              type="button"
              data-chip-action="remove"
              onClick={(e) => {
                e.stopPropagation();
                remove(g.slug);
              }}
              aria-label={`Remove ${g.name}`}
              className="grid place-items-center size-5 rounded-full bg-white/5 text-white/70 hover:bg-[var(--color-danger)] hover:text-white transition-colors cursor-pointer"
            >
              <X className="size-3" />
            </button>
          </span>
        ))}

        <div className="flex items-center flex-1 min-w-[140px] gap-1.5">
          <Search className="size-4 text-white/40 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!open) setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            placeholder={placeholder}
            disabled={totalSelected >= max && !query}
            className="flex-1 min-w-0 bg-transparent outline-none text-sm text-white placeholder:text-white/45 disabled:text-white/45"
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-auto pl-2">
          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-white/55 tabular-nums whitespace-nowrap">
            {totalSelected} / {max}
          </span>
          <ChevronDown
            className={cn(
              "size-4 text-white/55 transition-transform shrink-0",
              open && "rotate-180",
            )}
          />
        </div>
      </div>

      {/* Popover — portaled to document.body so backdrop-filter parents
          don't trap it in their stacking context. */}
      {mounted &&
        open &&
        panelPos &&
        createPortal(
          <div
            ref={popoverRef}
            role="listbox"
            aria-label="Games"
            style={{
              position: "fixed",
              top: panelPos.top,
              left: panelPos.left,
              right: panelPos.right,
            }}
            className={cn(
              "z-[9999]",
              "rounded-xl border border-[var(--color-border-strong)]",
              "bg-[var(--color-bg-panel-elevated)] backdrop-blur-xl",
              "shadow-[0_24px_64px_rgb(0_0_0/45%)] overflow-hidden",
              "flex flex-col max-h-[60vh]",
            )}
          >
            {/* Game grid — denser breakpoints up to 8 cols on wide displays
                so all 39 games fit in ~5 rows without scrolling. */}
            <div className="flex-1 overflow-y-auto p-3">
              {filtered.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-sm text-white/55">
                  {loading
                    ? "Loading game catalogue…"
                    : `No games match “${query}”.`}
                </div>
              ) : (
                <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-2">
                  {filtered.map((g) => {
                    const active = value.includes(g.slug);
                    const disabled = !active && value.length >= max;
                    return (
                      <li key={g.slug}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => toggle(g.slug)}
                          disabled={disabled}
                          className={cn(
                            "relative w-full text-left px-2.5 py-2.5 rounded-lg border cursor-pointer select-none",
                            "transition-[border-color,transform,background-color,box-shadow] duration-[var(--duration-normal)]",
                            !disabled && "hover:-translate-y-0.5",
                            active
                              ? "border-[var(--color-neon-cyan)] bg-[var(--color-neon-cyan)]/5 shadow-[0_0_20px_oklch(78%_0.18_200/20%)]"
                              : disabled
                              ? "border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/30 opacity-40 cursor-not-allowed"
                              : "border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/60 hover:border-[var(--color-border-strong)]",
                          )}
                        >
                          <div className="flex items-center gap-2 pr-5">
                            {g.accent && (
                              <span
                                aria-hidden
                                className="size-2 rounded-full shrink-0"
                                style={{
                                  background: g.accent,
                                  boxShadow: active
                                    ? `0 0 8px ${g.accent}`
                                    : undefined,
                                }}
                              />
                            )}
                            <span className="text-xs font-semibold text-white truncate">
                              {g.name}
                            </span>
                          </div>
                          {g.publisher && (
                            <div className="mt-0.5 text-[9px] font-mono uppercase tracking-[0.15em] text-white/55 truncate">
                              {g.publisher}
                            </div>
                          )}
                          {active && (
                            <span
                              aria-hidden
                              className="absolute top-1 right-1 grid place-items-center size-4 rounded-md bg-[var(--color-neon-cyan)] text-[var(--color-text-inverse)]"
                            >
                              <Check className="size-2.5" />
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] px-3 py-2.5 bg-[var(--color-bg-panel)]/60">
              <div className="flex items-center gap-2 flex-wrap">
                {filtered.length > 0 && (
                  <button
                    type="button"
                    onClick={selectAllVisible}
                    disabled={value.length >= max}
                    className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border text-[11px] font-medium border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/60 text-white/80 hover:border-[var(--color-neon-cyan)]/50 hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <CheckCheck className="size-3" /> Select all (
                    {filtered.length})
                  </button>
                )}
                {totalSelected > 0 && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-[11px] font-medium text-white/60 hover:text-[var(--color-danger)] transition-colors cursor-pointer"
                  >
                    <Eraser className="size-3" /> Clear all
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={closePopover}
                className="inline-flex items-center justify-center h-8 px-4 rounded-md text-[11px] font-semibold bg-[var(--color-neon-cyan)] text-[var(--color-text-inverse)] hover:brightness-110 transition-[filter] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

/**
 * Soft mapping from DB category to a neon accent so the dot next to each
 * game tile / chip stays distinct. Category itself isn't surfaced in the
 * UI anymore — this is purely for color-coding.
 */
function accentForCategory(category: string | undefined | null): string | null {
  switch (category) {
    case "FPS":
      return "#ff4655";
    case "MOBA":
      return "#c89b3c";
    case "Gacha":
      return "#9c8cf0";
    case "MMORPG":
      return "#0078ff";
    case "Battle Royale":
      return "#00b4ff";
    case "Card":
      return "#f59e0b";
    case "Sandbox":
      return "#3fc7b6";
    case "Sports":
      return "#22d3ee";
    case "Strategy":
      return "#a855f7";
    case "Survival":
      return "#ef4444";
    case "Action":
      return "#ec4899";
    case "AR":
      return "#facc15";
    default:
      return null;
  }
}
