"use client";

import { useQuery } from "@tanstack/react-query";
import { listPublicCategories } from "@/lib/api/categories-client";
import type { Category } from "@/lib/types/categories";

interface UseDbCategoriesResult {
  categories: Category[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * useDbCategories — fetches the categories catalogue from /api/categories.
 *
 * Backed by TanStack Query. The Sidebar accordion mounts on every page,
 * so without caching it would re-fetch on every navigation. With the
 * shared cache, the first page load fetches once and every subsequent
 * route change hydrates the accordion instantly.
 *
 * `activeOnly` defaults to true on the public Sidebar accordion because
 * users shouldn't see inactive categories. Admin surfaces flip it off.
 */
export function useDbCategories(opts?: {
  activeOnly?: boolean;
}): UseDbCategoriesResult {
  const activeOnly = opts?.activeOnly ?? true;

  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ["categories", { activeOnly }],
    queryFn: () => listPublicCategories({ activeOnly }),
    staleTime: 30_000,
  });

  return {
    categories: data ?? [],
    loading: isLoading,
    error: error instanceof Error ? error.message : null,
    refetch: () => {
      void refetch();
    },
  };
}
