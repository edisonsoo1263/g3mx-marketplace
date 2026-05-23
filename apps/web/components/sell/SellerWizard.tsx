"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Gamepad2,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Clock,
  MessageCircle,
  ArrowRight,
  PlusCircle,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/Button";
import { MultiImageDrop } from "@/components/sell/MultiImageDrop";
import { GameMultiSelect } from "@/components/sell/GameMultiSelect";
import { BoostCard } from "@/components/boosts/BoostCard";
import {
  emptyDraft,
  loadDraft,
  saveDraft,
  clearDraft,
  validateStep,
  usesRankRange,
  MAX_TITLE_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MIN_DESCRIPTION_LENGTH,
  type ListingDraft,
  type StepError,
} from "@/lib/sell/draft";
import {
  suggestedServiceTypes,
  type BoostListing,
} from "@/lib/data/boostListings";
import {
  addPublishedListing,
  generateListingId,
} from "@/lib/data/userListings";
import {
  getLadder,
  hasLadder,
  regions,
  type Region,
  type RankTier,
} from "@/lib/data/ranks";
import type { UnifiedUser } from "@/hooks/useAuth";

interface SellerWizardProps {
  user: UnifiedUser;
}

/**
 * SellerWizard — single-page listing form.
 *
 * Three sections:
 *   1. Games (combobox multi-select)
 *   2. Listing details (service, title, covers, description, price/ETA, region)
 *   3. Review (live preview + publish)
 *
 * Validation runs on Publish. Errors appear inline next to each field; the
 * first failing section is scrolled into view.
 */
export function SellerWizard({ user }: SellerWizardProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<ListingDraft>(() => emptyDraft());
  const [errors, setErrors] = useState<StepError[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [published, setPublished] = useState(false);

  // Scroll anchors. Only two now — Games stands alone and everything else
  // lives inside the Listing-details card.
  const gamesRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = loadDraft();
    if (saved) setDraft(saved);
  }, []);

  useEffect(() => {
    saveDraft(draft);
  }, [draft]);

  function patch(p: Partial<ListingDraft>) {
    setDraft((d) => ({ ...d, ...p }));
  }

  function errorFor(field: string): string | undefined {
    return errors.find((e) => e.field === field)?.message;
  }

  async function publish() {
    const allErrors = validateStep("review", draft);
    setErrors(allErrors);
    if (allErrors.length > 0) {
      const first = allErrors[0]!.field;
      const anchor =
        first === "games" ? gamesRef.current : detailsRef.current;
      anchor?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSubmitting(true);
    const listing: BoostListing = {
      ...buildPreview(draft, user),
      id: generateListingId(),
    };
    const ok = await addPublishedListing(listing);
    setSubmitting(false);
    if (!ok) {
      setErrors([
        {
          field: "submit",
          message:
            "Couldn't save your listing. Check your connection and try again.",
        },
      ]);
      return;
    }
    clearDraft();
    setPublished(true);
  }

  if (published) {
    return <PublishedConfirmation onView={() => router.push("/boosts")} />;
  }

  const previewListing = buildPreview(draft, user);

  return (
    <div className="space-y-5">
      {/* ── 1. Games ─────────────────────────────────────────── */}
      <SectionCard
        innerRef={gamesRef}
        index={1}
        icon={Gamepad2}
        title="Games"
        meta={`${draft.games.length} / 39 selected`}
      >
        <GameMultiSelect
          value={draft.games}
          onChange={(games) => {
            const primary = games[0];
            if (primary && hasLadder(primary)) {
              const ladder = getLadder(primary);
              const fromIdx = Math.min(draft.fromIdx, ladder.tiers.length - 1);
              const toIdx = Math.min(draft.toIdx, ladder.tiers.length - 1);
              patch({ games, fromIdx, toIdx });
            } else {
              patch({ games });
            }
          }}
        />
        {errorFor("games") && <InlineError message={errorFor("games")!} />}
      </SectionCard>

      {/* ── 2. Listing details ──────────────────────────────── */}
      <SectionCard
        innerRef={detailsRef}
        index={2}
        icon={FileText}
        title="Listing details"
      >
        <ListingDetailsFields
          draft={draft}
          patch={patch}
          errorFor={errorFor}
        />
      </SectionCard>

      {/* ── 3. Review ────────────────────────────────────────── */}
      <SectionCard
        index={3}
        icon={CheckCircle2}
        title="Review"
        meta="Buyers see this in the marketplace"
      >
        <div className="flex justify-center">
          <div className="w-full max-w-xs">
            <BoostCard listing={previewListing} linkable={false} />
          </div>
        </div>
      </SectionCard>

      {/* ── Errors + Publish ─────────────────────────────────── */}
      {errors.length > 0 && <ErrorBanner errors={errors} />}

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-3 pt-2">
        <Button
          size="lg"
          onClick={publish}
          loading={submitting}
          className="w-full sm:w-auto"
        >
          <Sparkles className="size-4" />{" "}
          {submitting ? "Publishing…" : "Publish listing"}
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}

// ── Listing details (combined section 2–7) ────────────────────

function ListingDetailsFields({
  draft,
  patch,
  errorFor,
}: {
  draft: ListingDraft;
  patch: (p: Partial<ListingDraft>) => void;
  errorFor: (field: string) => string | undefined;
}) {
  const primary = draft.games[0] ?? "valorant";
  const showRanks = usesRankRange(draft.serviceType) && hasLadder(primary);
  const ladder = getLadder(primary);
  const fromTier = ladder.tiers[draft.fromIdx];
  const toTier = ladder.tiers[draft.toIdx];

  function setFrom(i: number) {
    patch({ fromIdx: i, toIdx: Math.max(i, draft.toIdx) });
  }
  function setTo(i: number) {
    patch({ fromIdx: Math.min(i, draft.fromIdx), toIdx: i });
  }

  return (
    <div className="space-y-6">
      {/* Row 1 — Service type + Title */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Service type */}
        <div>
          <Field
            label="Service type"
            hint={`${draft.serviceType.length}/40`}
            error={errorFor("serviceType")}
          >
            <input
              type="text"
              value={draft.serviceType}
              maxLength={40}
              onChange={(e) => patch({ serviceType: e.target.value })}
              placeholder="e.g. Rank Boost, Coaching, Daily Quest Carry…"
              className={cn(
                "w-full h-12 px-4 rounded-lg outline-none text-base text-white placeholder:text-white/40",
                "border bg-[var(--color-bg-panel)]/60 transition-[border-color,box-shadow]",
                errorFor("serviceType")
                  ? "border-[var(--color-danger)] focus:shadow-[0_0_0_3px_oklch(65%_0.24_25/15%)]"
                  : "border-[var(--color-border-subtle)] focus:border-[var(--color-neon-magenta)] focus:shadow-[0_0_0_3px_oklch(70%_0.28_340/15%)]",
              )}
            />
          </Field>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {suggestedServiceTypes.map((s) => {
              const active =
                s.toLowerCase() === draft.serviceType.trim().toLowerCase();
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => patch({ serviceType: s })}
                  className={cn(
                    "inline-flex items-center gap-1 h-7 px-2.5 rounded-full border cursor-pointer select-none",
                    "text-xs font-medium transition-[border-color,background-color,transform]",
                    "hover:-translate-y-0.5",
                    active
                      ? "border-[var(--color-neon-magenta)] bg-[var(--color-neon-magenta)]/10 text-white"
                      : "border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/60 text-white/80 hover:border-[var(--color-border-strong)] hover:text-white",
                  )}
                >
                  {active && <CheckCircle2 className="size-3" />}
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        {/* Title */}
        <Field
          label="Listing title"
          hint={`${draft.title.length}/${MAX_TITLE_LENGTH}`}
          error={errorFor("title")}
        >
          <input
            type="text"
            value={draft.title}
            maxLength={MAX_TITLE_LENGTH}
            onChange={(e) => patch({ title: e.target.value })}
            placeholder='e.g. "Iron → Diamond · Stream-along"'
            className={cn(
              "w-full h-12 px-4 rounded-lg outline-none text-base text-white placeholder:text-white/40",
              "border bg-[var(--color-bg-panel)]/60 transition-[border-color,box-shadow]",
              errorFor("title")
                ? "border-[var(--color-danger)] focus:shadow-[0_0_0_3px_oklch(65%_0.24_25/15%)]"
                : "border-[var(--color-border-subtle)] focus:border-[var(--color-neon-cyan)] focus:shadow-[0_0_0_3px_oklch(78%_0.18_200/15%)]",
            )}
          />
        </Field>
      </div>

      {/* Row 2 — Cover images (full width) */}
      <Field
        label={`Cover images · ${draft.coverImages.length} / 10`}
        error={errorFor("coverImages")}
      >
        <MultiImageDrop
          value={draft.coverImages}
          onChange={(coverImages) => patch({ coverImages })}
        />
      </Field>

      {/* Row 3 — Description */}
      <Field
        label="Description"
        hint={`${draft.description.length} chars · min ${MIN_DESCRIPTION_LENGTH}, max ${MAX_DESCRIPTION_LENGTH}`}
        error={errorFor("description")}
      >
        <textarea
          value={draft.description}
          onChange={(e) => patch({ description: e.target.value })}
          rows={6}
          maxLength={MAX_DESCRIPTION_LENGTH}
          placeholder="What's included, your guarantees, schedule, win-rate, anything that sets your boost apart."
          className={cn(
            "w-full px-4 py-3 rounded-lg outline-none text-base text-white placeholder:text-white/40",
            "border bg-[var(--color-bg-panel)]/60 resize-y min-h-[160px]",
            "transition-[border-color,box-shadow]",
            errorFor("description")
              ? "border-[var(--color-danger)] focus:shadow-[0_0_0_3px_oklch(65%_0.24_25/15%)]"
              : "border-[var(--color-border-subtle)] focus:border-[var(--color-neon-cyan)] focus:shadow-[0_0_0_3px_oklch(78%_0.18_200/15%)]",
          )}
        />
      </Field>

      {/* Row 4 — Rank range (only when service is rank-based) */}
      {showRanks && fromTier && toTier && (
        <Field
          label={`Rank range · ${primary}`}
          error={errorFor("rankRange")}
        >
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/60 p-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <RankPreview label="From" tier={fromTier} />
              <RankPreview label="To" tier={toTier} highlighted />
            </div>
            <RankRow
              label="Current rank"
              tiers={ladder.tiers}
              selectedIdx={draft.fromIdx}
              otherIdx={draft.toIdx}
              mode="from"
              onPick={setFrom}
            />
            <RankRow
              label="Target rank"
              tiers={ladder.tiers}
              selectedIdx={draft.toIdx}
              otherIdx={draft.fromIdx}
              mode="to"
              onPick={setTo}
            />
          </div>
        </Field>
      )}

      {/* Row 5 — Price, ETA, Reply (3-col on md+) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Field label="Price (USD)" error={errorFor("priceUsd")}>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/60 text-base font-mono">
              $
            </span>
            <input
              type="number"
              min={0}
              step="0.01"
              value={draft.priceUsd || ""}
              onChange={(e) =>
                patch({ priceUsd: Number(e.target.value) || 0 })
              }
              placeholder="0"
              className={cn(
                "w-full h-12 pl-8 pr-4 rounded-lg outline-none text-base text-white tabular-nums",
                "border bg-[var(--color-bg-panel)]/60 transition-[border-color,box-shadow]",
                errorFor("priceUsd")
                  ? "border-[var(--color-danger)] focus:shadow-[0_0_0_3px_oklch(65%_0.24_25/15%)]"
                  : "border-[var(--color-border-subtle)] focus:border-[var(--color-neon-cyan)] focus:shadow-[0_0_0_3px_oklch(78%_0.18_200/15%)]",
              )}
            />
          </div>
        </Field>

        <Field
          label="ETA (hours)"
          hint={`≈ ${formatEta(draft.etaHours)}`}
          error={errorFor("etaHours")}
          icon={<Clock className="size-3.5" />}
        >
          <input
            type="number"
            min={1}
            max={720}
            step={1}
            value={draft.etaHours || ""}
            onChange={(e) => patch({ etaHours: Number(e.target.value) || 0 })}
            placeholder="24"
            className={cn(
              "w-full h-12 px-4 rounded-lg outline-none text-base text-white tabular-nums",
              "border bg-[var(--color-bg-panel)]/60 transition-[border-color,box-shadow]",
              errorFor("etaHours")
                ? "border-[var(--color-danger)] focus:shadow-[0_0_0_3px_oklch(65%_0.24_25/15%)]"
                : "border-[var(--color-border-subtle)] focus:border-[var(--color-neon-cyan)] focus:shadow-[0_0_0_3px_oklch(78%_0.18_200/15%)]",
            )}
          />
        </Field>

        <Field
          label="Reply time (min)"
          error={errorFor("responseMinutes")}
          icon={<MessageCircle className="size-3.5" />}
        >
          <input
            type="number"
            min={1}
            max={1440}
            step={1}
            value={draft.responseMinutes || ""}
            onChange={(e) =>
              patch({ responseMinutes: Number(e.target.value) || 0 })
            }
            placeholder="5"
            className={cn(
              "w-full h-12 px-4 rounded-lg outline-none text-base text-white tabular-nums",
              "border bg-[var(--color-bg-panel)]/60 transition-[border-color,box-shadow]",
              errorFor("responseMinutes")
                ? "border-[var(--color-danger)] focus:shadow-[0_0_0_3px_oklch(65%_0.24_25/15%)]"
                : "border-[var(--color-border-subtle)] focus:border-[var(--color-neon-cyan)] focus:shadow-[0_0_0_3px_oklch(78%_0.18_200/15%)]",
            )}
          />
        </Field>
      </div>

      {/* Row 6 — Region (optional). Queue type and delivery mode are
          intentionally hidden — they keep their defaults in the draft. */}
      <Field label="Region (optional)">
        <div className="flex flex-wrap gap-2">
          {regions.map((r) => (
            <PillToggle
              key={r}
              active={draft.region === r}
              onClick={() => patch({ region: r as Region })}
            >
              {r}
            </PillToggle>
          ))}
        </div>
      </Field>
    </div>
  );
}

// ── Section card ───────────────────────────────────────────────

function SectionCard({
  innerRef,
  index,
  icon: Icon,
  title,
  meta,
  className,
  children,
}: {
  innerRef?: React.RefObject<HTMLDivElement | null>;
  index: number;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  meta?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      ref={innerRef}
      className={cn(
        "rounded-2xl border border-[var(--color-border-subtle)]",
        "bg-[var(--color-bg-panel)]/40 backdrop-blur-sm",
        "p-4 sm:p-5 lg:p-6 space-y-4 scroll-mt-24",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--color-border-subtle)]">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={cn(
              "shrink-0 inline-flex items-center justify-center size-8 rounded-lg",
              "bg-[var(--color-neon-cyan)]/10 border border-[var(--color-neon-cyan)]/30",
              "text-[var(--color-neon-cyan)]",
            )}
          >
            <Icon className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-white/55">
              Step {index}
            </div>
            <h2 className="font-display text-lg font-bold text-white leading-tight truncate">
              {title}
            </h2>
          </div>
        </div>
        {meta && (
          <span className="shrink-0 text-[11px] font-mono uppercase tracking-[0.2em] text-white/55">
            {meta}
          </span>
        )}
      </header>
      <div>{children}</div>
    </section>
  );
}

// ── Errors ─────────────────────────────────────────────────────

function ErrorBanner({ errors }: { errors: StepError[] }) {
  return (
    <div className="rounded-xl border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 p-4">
      <div className="flex items-center gap-2 mb-2">
        <AlertCircle className="size-4 text-[var(--color-danger)]" />
        <span className="text-sm font-semibold text-white">
          Fix the following before publishing
        </span>
      </div>
      <ul className="text-xs text-white/80 list-disc pl-5 space-y-1">
        {errors.map((e, i) => (
          <li key={`${e.field}-${i}`}>{e.message}</li>
        ))}
      </ul>
    </div>
  );
}

function InlineError({ message }: { message: string }) {
  return (
    <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--color-danger)]">
      <AlertCircle className="size-3" />
      <span>{message}</span>
    </div>
  );
}

// ── Rank UI primitives ─────────────────────────────────────────

function RankPreview({
  label,
  tier,
  highlighted,
}: {
  label: string;
  tier: RankTier;
  highlighted?: boolean;
}) {
  return (
    <div
      className="rounded-lg p-3 border bg-[var(--color-bg-panel-elevated)]/50"
      style={{
        borderColor: highlighted ? tier.accent : "var(--color-border-subtle)",
        boxShadow: highlighted ? `0 0 24px ${tier.accent}30` : undefined,
      }}
    >
      <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-white/60">
        {label}
      </div>
      <div className="mt-1.5 flex items-center gap-2.5">
        <span
          className="size-3 rounded-full"
          style={{
            background: tier.accent,
            boxShadow: `0 0 10px ${tier.accent}`,
          }}
        />
        <span
          className="text-base font-display font-bold"
          style={{ color: tier.accent }}
        >
          {tier.label}
        </span>
      </div>
    </div>
  );
}

interface RankRowProps {
  label: string;
  tiers: RankTier[];
  selectedIdx: number;
  otherIdx: number;
  mode: "from" | "to";
  onPick: (idx: number) => void;
}

function RankRow({
  label,
  tiers,
  selectedIdx,
  otherIdx,
  mode,
  onPick,
}: RankRowProps) {
  return (
    <div>
      <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-white/60 mb-1.5">
        {label}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {tiers.map((t, i) => {
          const active = i === selectedIdx;
          const inRange = mode === "from" ? i <= otherIdx : i >= otherIdx;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onPick(i)}
              className={cn(
                "px-2.5 py-1.5 rounded text-xs font-mono uppercase tracking-wider cursor-pointer select-none",
                "border transition-all duration-150",
                active
                  ? "text-white"
                  : inRange
                  ? "text-white/80 hover:text-white"
                  : "text-white/40 hover:text-white/70",
              )}
              style={
                active
                  ? {
                      borderColor: t.accent,
                      background: `${t.accent}1f`,
                      boxShadow: `0 0 12px ${t.accent}55`,
                    }
                  : {
                      borderColor: "var(--color-border-subtle)",
                      background: inRange
                        ? "var(--color-bg-panel-elevated)"
                        : "var(--color-bg-panel)",
                    }
              }
            >
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-1.5 rounded-full"
                  style={{ background: t.accent }}
                />
                {t.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Pill toggle ────────────────────────────────────────────────

function PillToggle({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "px-3.5 h-10 rounded-full border cursor-pointer select-none",
        "text-sm font-medium transition-[border-color,background-color,color,transform]",
        "hover:-translate-y-0.5",
        active
          ? "border-[var(--color-neon-cyan)] bg-[var(--color-neon-cyan)]/10 text-white"
          : "border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/60 text-white/80 hover:border-[var(--color-border-strong)] hover:text-white",
      )}
    >
      {children}
    </button>
  );
}

// ── Field wrapper ──────────────────────────────────────────────

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

function Field({ label, hint, error, icon, children }: FieldProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="flex items-center gap-1.5 text-sm font-semibold text-white">
          {icon}
          {label}
        </label>
        {hint && (
          <span className="text-[11px] font-mono text-white/50">{hint}</span>
        )}
      </div>
      {children}
      {error && (
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--color-danger)]">
          <AlertCircle className="size-3" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

// ── Preview builder + helpers ──────────────────────────────────

function buildPreview(draft: ListingDraft, user: UnifiedUser): BoostListing {
  const primary = draft.games[0] ?? "valorant";
  const ladder = getLadder(primary);
  const fromTier = ladder.tiers[draft.fromIdx];
  const toTier = ladder.tiers[draft.toIdx];
  const handle =
    user.displayName?.replace(/\s+/g, "_").toUpperCase() ??
    (user.walletAddress
      ? `OP_${user.walletAddress.slice(2, 8).toUpperCase()}`
      : "NEW_BOOSTER");
  return {
    id: "preview",
    game: primary,
    games: draft.games.length > 0 ? draft.games : [primary],
    serviceType: draft.serviceType || "Boost Service",
    title: draft.title || "Your boost listing",
    description: draft.description,
    coverImages: draft.coverImages,
    fromRankId: fromTier?.id ?? "",
    toRankId: toTier?.id ?? "",
    fromIdx: draft.fromIdx,
    toIdx: draft.toIdx,
    region: draft.region,
    queueType: draft.queueType,
    priceUsd: draft.priceUsd,
    etaHours: draft.etaHours,
    responseMinutes: draft.responseMinutes,
    boosterTag: handle,
    boosterAvatarSeed: user.id,
    boosterRating: 5.0,
    ordersCompleted: 0,
    rarity: "rare",
    hot: false,
    mode: draft.mode,
    options: {
      offlineMode: draft.offlineMode,
      streamSession: draft.streamSession,
      priorityQueue: draft.priorityQueue,
    },
  };
}

function formatEta(hours: number): string {
  if (hours <= 0) return "—";
  if (hours < 24) return `${hours}h`;
  const d = Math.round(hours / 24);
  return `${d}d`;
}

// ── Published confirmation ─────────────────────────────────────

function PublishedConfirmation({ onView }: { onView: () => void }) {
  return (
    <div className="rounded-2xl border border-[var(--color-success)]/40 bg-[var(--color-success)]/5 p-10 text-center">
      <div className="mx-auto grid place-items-center size-14 rounded-full bg-[var(--color-success)]/15 mb-4">
        <CheckCircle2 className="size-7 text-[var(--color-success)]" />
      </div>
      <h2 className="font-display text-2xl font-bold text-white">
        Listing published
      </h2>
      <p className="mt-2 text-white/70 max-w-md mx-auto">
        Your listing is live on the marketplace.
      </p>
      <div className="mt-6 flex flex-wrap gap-3 justify-center">
        <Button size="md" onClick={onView}>
          View on marketplace <ArrowRight className="size-4" />
        </Button>
        <Button
          size="md"
          variant="ghost"
          onClick={() => window.location.reload()}
        >
          <PlusCircle className="size-4" /> Create another
        </Button>
      </div>
    </div>
  );
}
