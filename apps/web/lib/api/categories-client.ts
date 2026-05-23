"use client";

import type { Category, CategoryInput } from "@/lib/types/categories";

/**
 * Client-side helpers for the categories API.
 *
 * Mirrors lib/api/games-client.ts:
 *   - Public (no auth)      — used by the Sidebar accordion and Boosts pills
 *   - Admin (Privy bearer)  — reserved for /admin/categories (not built yet)
 *
 * All helpers return parsed JSON or throw with a useful error message.
 */

async function jsonOrThrow<T>(res: Response): Promise<T> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // body stays null
  }
  if (!res.ok) {
    const msg =
      (body as { error?: string } | null)?.error ??
      `Request failed with ${res.status}`;
    throw new Error(msg);
  }
  return body as T;
}

function authHeader(token: string | null): HeadersInit {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ── Public ────────────────────────────────────────────────────

export async function listPublicCategories(opts?: {
  activeOnly?: boolean;
}): Promise<Category[]> {
  const sp = new URLSearchParams();
  if (opts?.activeOnly) sp.set("active", "1");
  const qs = sp.toString();
  const res = await fetch(`/api/categories${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  });
  return (await jsonOrThrow<{ categories: Category[] }>(res)).categories;
}

// ── Admin (token required) ────────────────────────────────────
//
// Routes below assume /api/admin/categories endpoints exist. Stubs are
// included so the rest of the app can be type-checked without a half-
// finished admin surface — implementation lands when the admin UI does.

export async function listAllCategories(
  token: string,
  opts?: { includeDeleted?: boolean },
): Promise<Category[]> {
  const sp = new URLSearchParams();
  if (opts?.includeDeleted) sp.set("include_deleted", "1");
  const qs = sp.toString();
  const res = await fetch(`/api/admin/categories${qs ? `?${qs}` : ""}`, {
    headers: authHeader(token),
    cache: "no-store",
  });
  return (await jsonOrThrow<{ categories: Category[] }>(res)).categories;
}

export async function createCategory(
  token: string,
  input: CategoryInput,
): Promise<Category> {
  const res = await fetch("/api/admin/categories", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeader(token),
    },
    body: JSON.stringify(input),
  });
  return (await jsonOrThrow<{ category: Category }>(res)).category;
}

export async function updateCategory(
  token: string,
  id: string,
  patch: Partial<CategoryInput>,
): Promise<Category> {
  const res = await fetch(`/api/admin/categories/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...authHeader(token),
    },
    body: JSON.stringify(patch),
  });
  return (await jsonOrThrow<{ category: Category }>(res)).category;
}

export async function deleteCategory(
  token: string,
  id: string,
  hard = false,
): Promise<void> {
  const res = await fetch(
    `/api/admin/categories/${id}${hard ? "?hard=1" : ""}`,
    {
      method: "DELETE",
      headers: authHeader(token),
    },
  );
  await jsonOrThrow<{ ok?: boolean; category?: Category }>(res);
}
