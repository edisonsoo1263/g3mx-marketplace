import type { ServiceMode } from "@/lib/data/boostListings";
import type { QueueType, Region } from "@/lib/data/ranks";

/**
 * Mutable form state for the seller listing wizard. A subset of BoostListing
 * — fields that come from the booster (system-derived fields like rating,
 * orders count, rarity, hot are filled by the platform).
 */
export interface ListingDraft {
  /** Up to 39 game slugs the seller offers this service for. */
  games: string[];
  /** Free-form service label (sellers can pick a suggestion or type custom). */
  serviceType: string;
  title: string;
  description: string;
  /** Up to 10 data URLs (local preview). First entry is the grid thumbnail. */
  coverImages: string[];
  fromIdx: number;
  toIdx: number;
  region: Region;
  queueType: QueueType;
  priceUsd: number;
  etaHours: number;
  responseMinutes: number;
  /** Delivery mode — Discord Streaming, Offline-only, or both. */
  mode: ServiceMode;
  offlineMode: boolean;
  streamSession: boolean;
  priorityQueue: boolean;
}

/** v2: schema reshaped to multi-game + multi-image + free-form service type. */
export const DRAFT_STORAGE_KEY = "g3mx_listing_draft_v2";

export function emptyDraft(): ListingDraft {
  return {
    games: [],
    serviceType: "",
    title: "",
    description: "",
    coverImages: [],
    fromIdx: 0,
    toIdx: 4,
    region: "GLOBAL",
    queueType: "Solo/Duo",
    priceUsd: 0,
    etaHours: 24,
    responseMinutes: 5,
    mode: "both",
    offlineMode: false,
    streamSession: true,
    priorityQueue: false,
  };
}

export function loadDraft(): ListingDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return { ...emptyDraft(), ...parsed };
  } catch {
    return null;
  }
}

export function saveDraft(draft: ListingDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // localStorage may be full (cover image data URLs are heavy) — fail silent
  }
}

export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * True when this service type involves climbing a rank ladder. Matches the
 * suggested service-type chips that are inherently rank-based — sellers using
 * custom service labels can still toggle the rank range on manually.
 */
export function usesRankRange(serviceType: string): boolean {
  const s = serviceType.trim().toLowerCase();
  if (!s) return false;
  return (
    s === "rank boost" ||
    s === "placement matches" ||
    s === "win boost" ||
    s.includes("rank")
  );
}

// ── Validation ────────────────────────────────────────────────

export type StepId =
  | "games"
  | "service"
  | "title"
  | "cover"
  | "description"
  | "pricing"
  | "region"
  | "review";

export interface StepError {
  field: string;
  message: string;
}

export const MAX_GAMES = 39;
export const MAX_COVER_IMAGES = 10;
export const MAX_TITLE_LENGTH = 80;
export const MIN_DESCRIPTION_LENGTH = 30;
export const MAX_DESCRIPTION_LENGTH = 2000;

export function validateStep(step: StepId, draft: ListingDraft): StepError[] {
  const errors: StepError[] = [];
  switch (step) {
    case "games":
      if (draft.games.length === 0)
        errors.push({ field: "games", message: "Pick at least one game" });
      if (draft.games.length > MAX_GAMES)
        errors.push({
          field: "games",
          message: `You can list up to ${MAX_GAMES} games`,
        });
      break;
    case "service":
      if (draft.serviceType.trim().length < 3)
        errors.push({
          field: "serviceType",
          message: "Service type must be at least 3 characters",
        });
      if (draft.serviceType.length > 40)
        errors.push({
          field: "serviceType",
          message: "Keep service type under 40 characters",
        });
      break;
    case "title":
      if (draft.title.trim().length < 6)
        errors.push({ field: "title", message: "Title must be at least 6 characters" });
      if (draft.title.length > MAX_TITLE_LENGTH)
        errors.push({
          field: "title",
          message: `Keep title under ${MAX_TITLE_LENGTH} characters`,
        });
      break;
    case "cover":
      if (draft.coverImages.length === 0)
        errors.push({ field: "coverImages", message: "Add at least one cover image" });
      if (draft.coverImages.length > MAX_COVER_IMAGES)
        errors.push({
          field: "coverImages",
          message: `You can upload up to ${MAX_COVER_IMAGES} images`,
        });
      break;
    case "description":
      if (draft.description.trim().length < MIN_DESCRIPTION_LENGTH)
        errors.push({
          field: "description",
          message: `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters`,
        });
      if (draft.description.length > MAX_DESCRIPTION_LENGTH)
        errors.push({
          field: "description",
          message: `Keep description under ${MAX_DESCRIPTION_LENGTH} characters`,
        });
      break;
    case "pricing":
      if (draft.priceUsd <= 0)
        errors.push({ field: "priceUsd", message: "Price must be more than $0" });
      if (draft.priceUsd > 100_000)
        errors.push({ field: "priceUsd", message: "Price cap is $100,000" });
      if (draft.etaHours <= 0)
        errors.push({ field: "etaHours", message: "ETA must be more than 0 hours" });
      if (draft.responseMinutes <= 0)
        errors.push({
          field: "responseMinutes",
          message: "Reply time must be more than 0 minutes",
        });
      if (usesRankRange(draft.serviceType) && draft.toIdx <= draft.fromIdx)
        errors.push({
          field: "rankRange",
          message: "Desired rank must be higher than current",
        });
      break;
    case "region":
      // region + mode both have safe defaults — no required fields
      break;
    case "review":
      return [
        ...validateStep("games", draft),
        ...validateStep("service", draft),
        ...validateStep("title", draft),
        ...validateStep("cover", draft),
        ...validateStep("description", draft),
        ...validateStep("pricing", draft),
      ];
  }
  return errors;
}
