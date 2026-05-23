-- G3MX Categories Catalog — Supabase schema + seed + FK migration
-- =========================================================
-- Run in Supabase Dashboard → SQL Editor → New Query → Paste → Run.
-- Idempotent: safe to re-run (CREATE IF NOT EXISTS + ON CONFLICT DO NOTHING).
--
-- Prerequisites: supabase/games.sql must already be applied.
--
-- This migration:
--   1) Creates public.categories with slug/name(JSONB)/icon/order metadata
--   2) Seeds the 12 categories that match the existing games.category values
--   3) Adds public.games.category_id UUID FK column (nullable, no cascade)
--   4) Backfills category_id from the legacy games.category TEXT column
--   5) Keeps the legacy `category` TEXT column for backward compat — the
--      app reads from BOTH during the Phase 1 → Phase 3 rollout. Once the
--      sidebar accordion is fully on category_id, a follow-up migration
--      can DROP that column.
-- =========================================================

CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,

  -- Multilingual names. en is required; zh_tw and id are optional.
  -- Frontend falls back to en when a locale key is missing.
  name JSONB NOT NULL,

  -- lucide-react icon name (PascalCase). Sidebar accordion looks this up
  -- against an explicit allow-list (see lib/categories/icons.ts). Adding a
  -- new icon name here requires extending that map — kept narrow on purpose
  -- so bundles stay tree-shakable and unknown names never silently render.
  icon_name TEXT,

  -- Optional accent colour (CSS oklch / hex). Drives the per-category glow
  -- in the sidebar accordion. NULL = use neutral theme.
  accent_color TEXT,

  -- Lower = earlier. The seed lays out the canonical Tier-1 ordering:
  -- FPS, MOBA, Battle Royale, Gacha, MMORPG, … long-tail genres last.
  display_order INT NOT NULL DEFAULT 100,

  is_active BOOLEAN NOT NULL DEFAULT true,

  -- Soft delete. Public read filters this; admin list still surfaces tombstones.
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_is_active     ON public.categories(is_active);
CREATE INDEX IF NOT EXISTS idx_categories_display_order ON public.categories(display_order);
CREATE INDEX IF NOT EXISTS idx_categories_slug          ON public.categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_deleted_at    ON public.categories(deleted_at);

-- updated_at trigger (mirrors games table)
CREATE OR REPLACE FUNCTION public.categories_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS categories_update_updated_at ON public.categories;
CREATE TRIGGER categories_update_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.categories_set_updated_at();

-- ── RLS ────────────────────────────────────────────────────────
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "categories: public read active" ON public.categories;
CREATE POLICY "categories: public read active" ON public.categories
  FOR SELECT
  USING (is_active = true AND deleted_at IS NULL);

-- Admin writes happen via the Next.js API using the service role key,
-- which bypasses RLS — no policies needed for INSERT/UPDATE/DELETE here.

-- ── Seed: 12 canonical categories ─────────────────────────────
-- Slugs are lowercase-with-hyphens. Matching against legacy `games.category`
-- TEXT values happens in the backfill below via LOWER(REPLACE(...)).
-- ON CONFLICT (slug) DO NOTHING keeps re-runs safe.

INSERT INTO public.categories (slug, name, icon_name, accent_color, display_order, is_active) VALUES
  ('fps',           '{"en":"FPS","zh_tw":"第一人稱射擊","zh_cn":"第一人称射击"}'::jsonb,           'Crosshair',  '#ff4655', 10, true),
  ('moba',          '{"en":"MOBA","zh_tw":"多人線上戰術","zh_cn":"多人在线战术"}'::jsonb,           'Swords',     '#9b59ff', 20, true),
  ('battle-royale', '{"en":"Battle Royale","zh_tw":"大逃殺","zh_cn":"大逃杀"}'::jsonb,             'Skull',      '#ff8a00', 30, true),
  ('gacha',         '{"en":"Gacha","zh_tw":"抽卡","zh_cn":"抽卡"}'::jsonb,                         'Sparkles',   '#ff5fa2', 40, true),
  ('mmorpg',        '{"en":"MMORPG","zh_tw":"大型多人線上角色扮演","zh_cn":"大型多人在线角色扮演"}'::jsonb, 'Castle',     '#ffb84d', 50, true),
  ('strategy',      '{"en":"Strategy","zh_tw":"策略","zh_cn":"策略"}'::jsonb,                       'Brain',      '#7c3aed', 60, true),
  ('sports',        '{"en":"Sports","zh_tw":"運動","zh_cn":"运动"}'::jsonb,                         'Trophy',     '#3b82f6', 70, true),
  ('card',          '{"en":"Card","zh_tw":"卡牌","zh_cn":"卡牌"}'::jsonb,                           'Layers',     '#06b6d4', 80, true),
  ('sandbox',       '{"en":"Sandbox","zh_tw":"沙盒","zh_cn":"沙盒"}'::jsonb,                        'Blocks',     '#22c55e', 90, true),
  ('survival',      '{"en":"Survival","zh_tw":"生存","zh_cn":"生存"}'::jsonb,                       'Flame',      '#f59e0b', 100, true),
  ('action',        '{"en":"Action","zh_tw":"動作","zh_cn":"动作"}'::jsonb,                         'Zap',        '#ef4444', 110, true),
  ('ar',            '{"en":"AR","zh_tw":"擴增實境","zh_cn":"增强现实"}'::jsonb,                     'Smartphone', '#10b981', 120, true)
ON CONFLICT (slug) DO NOTHING;

-- ── Add FK column on games ─────────────────────────────────────
-- Nullable so the migration is safe to apply before backfill completes,
-- and so future categoryless games (rare) don't break inserts.

ALTER TABLE public.games
  ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_games_category_id ON public.games(category_id);

-- ── Backfill games.category_id from the legacy TEXT column ─────
-- Mapping: legacy `category` text → slug. "Battle Royale" → "battle-royale".
-- Anything that doesn't match a seeded category stays NULL and surfaces
-- in the verification query below.

UPDATE public.games g
SET    category_id = c.id
FROM   public.categories c
WHERE  g.category_id IS NULL
  AND  c.slug = LOWER(REPLACE(g.category, ' ', '-'));

-- ── Verification (informational) ───────────────────────────────
-- Surfaces any rows that still have a NULL category_id so you can spot
-- typos in the legacy `category` column. Run on its own to inspect.
--
-- SELECT g.slug, g.category
-- FROM public.games g
-- WHERE g.category_id IS NULL
--   AND g.deleted_at IS NULL;
