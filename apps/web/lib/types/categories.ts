/**
 * Categories catalog — shared types between API, server helpers, and UI.
 * Matches the public.categories table in supabase/categories.sql.
 *
 * Categories are the parent in a Category → Games (1:N) relation. The
 * Sidebar accordion groups games by their category_id; the Boosts grid
 * uses categories as filter pills.
 */

import type { GameLocale } from "./games";

/** Reused so categories and games share a single locale vocabulary. */
export type CategoryLocale = GameLocale;

export type CategoryName = {
  en: string;
} & Partial<Record<Exclude<CategoryLocale, "en">, string>>;

export interface Category {
  id: string;
  slug: string;
  name: CategoryName;
  /**
   * lucide-react icon name (PascalCase). Looked up against the explicit
   * allow-list in lib/categories/icons.ts — unknown names render nothing.
   */
  icon_name: string | null;
  /** CSS color (hex or oklch). Drives the sidebar accordion accent glow. */
  accent_color: string | null;
  /** Lower = earlier in the sidebar / pill row. */
  display_order: number;
  is_active: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Shape accepted by POST /api/admin/categories (create) and PUT (update). */
export interface CategoryInput {
  slug: string;
  name: CategoryName;
  icon_name?: string | null;
  accent_color?: string | null;
  display_order?: number;
  is_active?: boolean;
}

/**
 * Picks the localized name for a category. Mirrors pickGameName(); when
 * the requested locale is missing, falls through to English — the only
 * locale guaranteed by the JSONB schema (see categories.sql).
 */
export function pickCategoryName(
  name: CategoryName,
  locale: CategoryLocale = "en",
): string {
  return name[locale] ?? name.en;
}
