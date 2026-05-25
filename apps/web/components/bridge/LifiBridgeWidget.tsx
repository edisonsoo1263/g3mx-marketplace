"use client";

import dynamic from "next/dynamic";
import type { WidgetConfig } from "@lifi/widget";

/**
 * LI.FI Bridge & Swap widget.
 *
 * Loaded via `next/dynamic` with `ssr: false` because the widget pulls in
 * a heavy MUI tree and depends on browser APIs (window, navigator). Mounting
 * on the server would either crash hydration or balloon the initial JS
 * payload for routes that don't need it.
 *
 * Consumes the app-wide wagmi + react-query providers (see
 * `app/providers.tsx`), so the wallet the user is already connected to
 * is the wallet the widget transacts with.
 *
 * Dependency setup:
 *   The widget pins `@mysten/sui@1.45.2` via the root pnpm.overrides so
 *   that the transitive `@lifi/sdk@3.16` (v1 Sui API) and the directly
 *   installed `@mysten/dapp-kit@^0.20` agree on a single Sui version.
 *   Bumping any of those to a newer line means re-checking the override.
 */
const LiFiWidget = dynamic(
  () => import("@lifi/widget").then((m) => m.LiFiWidget),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/40 h-[640px] animate-pulse" />
    ),
  },
);

/**
 * Widget chrome tuned to the G3MX dark palette. Primary aqua matches the
 * `.cta-explore` button, secondary neon-magenta matches the brand accent.
 */
const widgetConfig: Partial<WidgetConfig> = {
  integrator: "g3mx-marketplace",
  appearance: "dark",
  theme: {
    palette: {
      primary: { main: "#00e0c8" },
      secondary: { main: "#ff2bd6" },
      background: {
        paper: "#0f1115",
        default: "#0a0c10",
      },
    },
    shape: {
      borderRadius: 16,
      borderRadiusSecondary: 12,
    },
  },
  variant: "compact",
};

interface LifiBridgeWidgetProps {
  /**
   * Overrides for the default widget config. Useful for the modal shortcut
   * which may want a more constrained size.
   */
  configOverrides?: Partial<WidgetConfig>;
}

export function LifiBridgeWidget({ configOverrides }: LifiBridgeWidgetProps = {}) {
  const merged: Partial<WidgetConfig> = {
    ...widgetConfig,
    ...configOverrides,
    theme: {
      ...widgetConfig.theme,
      ...configOverrides?.theme,
    },
  };
  return (
    <LiFiWidget
      config={merged as WidgetConfig}
      integrator="g3mx-marketplace"
    />
  );
}
