"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, Zap } from "lucide-react";
import { BorderBeam } from "border-beam";
import { PixelBadge } from "@/components/ui/PixelBadge";
import { AnimatedText } from "@/components/ui/AnimatedText";
import SoftAurora from "@/components/ui/SoftAurora";
import { games } from "@/lib/data/catalog";
import { useLocale } from "@/hooks/useLocale";

/**
 * Hero — three-line headline + description + CTAs + supported-titles ticker.
 * Sits on top of a SoftAurora WebGL band backdrop.
 *
 * Contrast pass: description and supported-titles row use bright white tones
 * directly so the SoftAurora colors don't wash them out into illegible grey.
 */
export function Hero() {
  const { t } = useLocale();
  return (
    <section className="relative overflow-hidden pt-12 md:pt-20 pb-16 md:pb-24 isolate">
      {/* SoftAurora — WebGL band backdrop. Sits behind everything else. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 pointer-events-none motion-reduce:hidden"
      >
        <SoftAurora
          speed={0.55}
          scale={1.4}
          brightness={1.05}
          color1="#00f0ff"
          color2="#ff2bd6"
          bandHeight={0.45}
          bandSpread={1.05}
          colorSpeed={0.9}
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <PixelBadge tone="cyan">
            <Zap className="size-3" /> {t("hero.badge")}
          </PixelBadge>
        </motion.div>

        <h1
          className="mt-6 font-display font-black tracking-tight text-white"
          style={{ fontSize: "var(--text-hero)", lineHeight: 0.95 }}
        >
          <AnimatedText as="span" className="block">
            {t("hero.line1")}
          </AnimatedText>
          <AnimatedText
            as="span"
            className="block neon-text-cyan"
            stagger={0.06}
          >
            {t("hero.line2")}
          </AnimatedText>
          <AnimatedText
            as="span"
            className="block neon-text-magenta"
            stagger={0.06}
          >
            {t("hero.line3")}
          </AnimatedText>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-6 max-w-2xl text-white/90 leading-relaxed"
          style={{ fontSize: "var(--text-body)" }}
        >
          {t("hero.description")}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.55 }}
          className="mt-8 flex flex-col sm:flex-row gap-3"
        >
          {/* Explore More — solid aqua surface. Background gradient is
              inlined so styled-jsx scoping can't mask it. Full-width on
              mobile, content-width on sm+. */}
          <Link
            href="/boosts/games"
            aria-label={t("hero.cta.browse")}
            className="cta-explore group relative w-full sm:w-auto inline-flex items-center justify-center gap-2.5 h-14 px-8 rounded-full font-display font-bold text-lg cursor-pointer select-none tracking-tight overflow-hidden"
            style={{
              background: "linear-gradient(135deg, #00e0c8 0%, #00b8d4 100%)",
              color: "#04282b",
              boxShadow:
                "0 1px 0 0 rgba(255,255,255,0.6) inset," +
                "0 0 0 1px rgba(0,224,200,0.6)," +
                "0 12px 28px -10px rgba(0,184,212,0.7)," +
                "0 22px 48px -16px rgba(0,0,0,0.55)",
            }}
          >
            <span aria-hidden className="cta-explore-sheen" />
            <Zap className="relative size-5" strokeWidth={2.5} />
            <span className="relative">{t("hero.cta.browse")}</span>
            <ArrowRight
              className="relative size-5 transition-transform duration-300 group-hover:translate-x-1"
              strokeWidth={2.5}
            />
          </Link>

          {/* Browse Now — BorderBeam-wrapped pill. The wrapper takes the
              full width of its parent on mobile (so the beam doesn't run
              off into empty space beyond the inner button), and shrinks
              to content width on sm+ so the two CTAs sit side-by-side. */}
          <BorderBeam
            size="md"
            colorVariant="colorful"
            theme="dark"
            strength={0.9}
            className="hero-cta-aurora-wrap w-full sm:w-auto inline-flex cursor-pointer rounded-full select-none"
          >
            <Link
              href="/sell/onboarding"
              aria-label={t("hero.cta.sell")}
              className="group w-full inline-flex items-center justify-center gap-2.5 h-14 px-8 rounded-full font-display font-bold text-lg cursor-pointer select-none tracking-tight bg-[var(--color-bg-deep)] text-white hover:bg-[var(--color-bg-panel)] transition-colors"
            >
              <Sparkles className="size-5" strokeWidth={2.5} />
              <span>{t("hero.cta.sell")}</span>
            </Link>
          </BorderBeam>
        </motion.div>

        {/* Supported titles — ticker */}
        <div className="mt-12 md:mt-16 relative">
          <div className="text-xs font-mono uppercase tracking-[0.3em] text-white/80 mb-3">
            {t("hero.supportedTitles")}
          </div>
          <div className="overflow-hidden mask-fade-x">
            <div
              className="flex gap-3 whitespace-nowrap"
              style={{ animation: "ticker 30s linear infinite" }}
            >
              {[...games, ...games].map((g, i) => (
                <div
                  key={`${g.slug}-${i}`}
                  className="flex items-center gap-2 px-4 py-2 rounded-full border border-white/20 bg-[var(--color-bg-deep)]/80 backdrop-blur-md shadow-[0_4px_18px_rgb(0_0_0/30%)]"
                >
                  <span
                    aria-hidden
                    className="size-2 rounded-full shrink-0"
                    style={{
                      background: g.accent,
                      boxShadow: `0 0 8px ${g.accent}`,
                    }}
                  />
                  <span className="text-sm font-semibold text-white">
                    {g.name}
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-white/65">
                    {g.region}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Atmosphere blobs — soft color washes in the corners */}
      <div
        aria-hidden
        className="absolute right-[-20%] top-[-10%] size-[600px] rounded-full opacity-30 blur-3xl pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, var(--color-neon-magenta), transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="absolute left-[-10%] bottom-[-20%] size-[500px] rounded-full opacity-25 blur-3xl pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, var(--color-neon-cyan), transparent 70%)",
        }}
      />

      <style jsx>{`
        .mask-fade-x {
          mask-image: linear-gradient(
            to right,
            transparent,
            black 10%,
            black 90%,
            transparent
          );
        }

        /* Browse Now — the BorderBeam wrapper draws the animated ring. We
           just nudge the wrapper on hover for the same "lift" feel as the
           Explore More button. */
        .hero-cta-aurora-wrap {
          transition: transform 220ms cubic-bezier(0.16, 1, 0.3, 1);
        }
        .hero-cta-aurora-wrap:hover {
          transform: translateY(-2px);
        }
        .hero-cta-aurora-wrap:active {
          transform: translateY(0) scale(0.985);
        }
      `}</style>
    </section>
  );
}
