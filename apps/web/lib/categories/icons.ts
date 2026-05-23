/**
 * Explicit allow-list mapping the public.categories.icon_name TEXT column
 * to lucide-react components. Kept narrow on purpose:
 *
 *   1. Tree-shaking — only the icons we actually use ship in the bundle.
 *   2. Type safety — `categoryIconFor("Foo")` returns undefined, never a
 *      blank slot, so the caller can decide how to render missing names.
 *   3. Predictability — adding a new icon requires extending this map, so
 *      a typo in Supabase can never silently render an unknown component.
 *
 * Seed icons live in supabase/categories.sql. To add one:
 *   - Append the lucide-react import below
 *   - Add the PascalCase name as a key in CATEGORY_ICON_MAP
 *   - Update the category row in Supabase to point at the new name
 */

import {
  Blocks,
  Brain,
  Castle,
  Crosshair,
  Flame,
  Gamepad2,
  Layers,
  Skull,
  Smartphone,
  Sparkles,
  Swords,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react";

const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  Crosshair,
  Swords,
  Skull,
  Sparkles,
  Castle,
  Brain,
  Trophy,
  Layers,
  Blocks,
  Flame,
  Zap,
  Smartphone,
};

/**
 * Look up a category icon by its DB icon_name. Returns undefined when the
 * name is null or not in the allow-list — the caller decides whether to
 * render a generic placeholder or skip rendering an icon entirely.
 */
export function categoryIconFor(name: string | null | undefined): LucideIcon | undefined {
  if (!name) return undefined;
  return CATEGORY_ICON_MAP[name];
}

/**
 * The generic gamepad icon. Exported so the accordion can render a single
 * consistent placeholder for categories whose icon_name doesn't resolve,
 * rather than each call site picking its own substitute.
 */
export const GENERIC_CATEGORY_ICON: LucideIcon = Gamepad2;
