"use client";

import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  Trophy,
  Gamepad2,
  Wallet,
  Sparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/sections/Footer";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils/cn";

/**
 * Boosts Introduction page — the new /boosts entry surface.
 *
 * Structure:
 *   1. Hero          — eyebrow + headline + subtitle + dual CTA
 *   2. Stats strip   — 3 trust signals (games, escrow, fee)
 *   3. How it works  — 3-step path to a purchase
 *   4. Final CTA     — repeat the primary action at the bottom
 *
 * Content lives entirely in dictionaries.ts (boostsIntro.*). The page
 * is presentational — no data fetching beyond the locale hook.
 *
 * The actual game grid lives at /boosts/games. The legacy state-driven
 * single-page experience that used to live at /boosts has been split:
 *   - Game picker  → /boosts/games
 *   - Per-game     → /boosts/games/[slug]
 *   - Listing PDP  → /boosts/[id]   (unchanged)
 */
export default function BoostsIntroductionPage() {
  const { t } = useLocale();
  const reduced = useReducedMotion();

  const fadeUp = {
    hidden: { opacity: 0, y: 16 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <>
      <Navbar />
      <main>
        {/* ── Hero ─────────────────────────────────────────────── */}
        <section
          className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-16 md:pt-24 pb-12 md:pb-16 text-center"
          aria-labelledby="intro-heading"
        >
          {/* Decorative ambient glow */}
          <span
            aria-hidden
            className="absolute -top-12 left-1/2 -translate-x-1/2 size-[420px] rounded-full pointer-events-none blur-3xl opacity-30"
            style={{ background: "var(--color-neon-cyan)" }}
          />
          <span
            aria-hidden
            className="absolute top-24 left-[12%] size-48 rounded-full pointer-events-none blur-3xl opacity-25"
            style={{ background: "var(--color-neon-magenta)" }}
          />

          <motion.div
            variants={fadeUp}
            initial={reduced ? false : "hidden"}
            animate="visible"
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative"
          >
            <div className="inline-flex items-center gap-2 px-3 h-7 rounded-full bg-[var(--color-neon-cyan)]/10 border border-[var(--color-neon-cyan)]/30 text-[10px] font-mono uppercase tracking-[0.3em] text-[var(--color-neon-cyan)]">
              <Sparkles className="size-3" aria-hidden />
              {t("boostsIntro.eyebrow")}
            </div>
            <h1
              id="intro-heading"
              className="mt-5 font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-white leading-[1.05] tracking-tight"
            >
              {t("boostsIntro.title")}
            </h1>
            <p className="mt-5 mx-auto max-w-2xl text-base md:text-lg text-white/70 leading-relaxed">
              {t("boostsIntro.subtitle")}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/boosts/games"
                aria-label={t("boostsIntro.cta.browse")}
                className="cta-explore group relative inline-flex items-center justify-center gap-2.5 h-14 px-8 rounded-full font-display font-bold text-lg cursor-pointer select-none tracking-tight overflow-hidden"
              >
                <span aria-hidden className="cta-explore-sheen" />
                <Zap className="relative size-5" strokeWidth={2.5} />
                <span className="relative">
                  {t("boostsIntro.cta.browse")}
                </span>
                <ArrowRight
                  className="relative size-5 transition-transform duration-300 group-hover:translate-x-1"
                  strokeWidth={2.5}
                />
              </Link>
              <Link
                href="/sell/onboarding"
                aria-label={t("boostsIntro.cta.list")}
              >
                <Button variant="secondary" size="lg">
                  {t("boostsIntro.cta.list")}
                </Button>
              </Link>
            </div>
          </motion.div>
        </section>

        {/* ── Stats strip ──────────────────────────────────────── */}
        <section
          className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pb-12"
          aria-label="Marketplace stats"
        >
          <dl className="grid grid-cols-3 gap-3 md:gap-6 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/60 backdrop-blur-md p-4 md:p-6">
            <Stat
              value="39"
              label={t("boostsIntro.stat.games")}
              icon={Gamepad2}
              accent="cyan"
            />
            <Stat
              value="72h"
              label={t("boostsIntro.stat.escrow")}
              icon={ShieldCheck}
              accent="magenta"
            />
            <Stat
              value="1%"
              label={t("boostsIntro.stat.fee")}
              icon={Wallet}
              accent="amber"
            />
          </dl>
        </section>

        {/* ── How it works ─────────────────────────────────────── */}
        <section
          className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 md:py-20"
          aria-labelledby="how-heading"
        >
          <header className="mb-8 md:mb-10 text-center">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/45 mb-2">
              How it works
            </div>
            <h2
              id="how-heading"
              className="font-display text-2xl md:text-3xl lg:text-4xl font-black text-white"
            >
              Three steps to climb
            </h2>
          </header>

          <ol
            role="list"
            className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6"
          >
            <Step
              n={1}
              icon={Gamepad2}
              title={t("boostsIntro.step1.title")}
              body={t("boostsIntro.step1.body")}
              reduced={!!reduced}
            />
            <Step
              n={2}
              icon={Trophy}
              title={t("boostsIntro.step2.title")}
              body={t("boostsIntro.step2.body")}
              reduced={!!reduced}
            />
            <Step
              n={3}
              icon={ShieldCheck}
              title={t("boostsIntro.step3.title")}
              body={t("boostsIntro.step3.body")}
              reduced={!!reduced}
            />
          </ol>
        </section>

        {/* ── Final CTA ────────────────────────────────────────── */}
        <section
          className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pb-20 md:pb-28 text-center"
          aria-label="Final call to action"
        >
          <div className="rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-bg-panel)] p-8 md:p-10 relative overflow-hidden">
            <span
              aria-hidden
              className="absolute -top-12 -right-12 size-40 rounded-full pointer-events-none blur-2xl opacity-40"
              style={{ background: "var(--color-neon-cyan)" }}
            />
            <h3 className="relative font-display text-2xl md:text-3xl font-bold text-white">
              Ready to climb?
            </h3>
            <p className="relative mt-2 text-sm md:text-base text-white/65">
              Browse live listings from verified pros.
            </p>
            <div className="relative mt-6 flex justify-center">
              <Link
                href="/boosts/games"
                aria-label={t("boostsIntro.cta.browse")}
                className="cta-explore group relative inline-flex items-center justify-center gap-2.5 h-14 px-8 rounded-full font-display font-bold text-lg cursor-pointer select-none tracking-tight overflow-hidden"
              >
                <span aria-hidden className="cta-explore-sheen" />
                <Zap className="relative size-5" strokeWidth={2.5} />
                <span className="relative">
                  {t("boostsIntro.cta.browse")}
                </span>
                <ArrowRight
                  className="relative size-5 transition-transform duration-300 group-hover:translate-x-1"
                  strokeWidth={2.5}
                />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

// ── Atoms ───────────────────────────────────────────────────────

interface StatProps {
  value: string;
  label: string;
  icon: LucideIcon;
  accent: "cyan" | "magenta" | "amber";
}

function Stat({ value, label, icon: Icon, accent }: StatProps) {
  const accentVar =
    accent === "cyan"
      ? "var(--color-neon-cyan)"
      : accent === "magenta"
        ? "var(--color-neon-magenta)"
        : "var(--color-neon-amber)";
  return (
    <div className="flex flex-col items-center text-center gap-1.5">
      <Icon
        aria-hidden
        className="size-5 md:size-6"
        style={{ color: accentVar }}
      />
      <dt className="text-[10px] md:text-[11px] font-mono uppercase tracking-[0.18em] text-white/55 order-2">
        {label}
      </dt>
      <dd
        className="font-display text-2xl md:text-4xl font-black text-white tabular-nums leading-none order-1"
        style={{ textShadow: `0 0 24px ${accentVar}66` }}
      >
        {value}
      </dd>
    </div>
  );
}

interface StepProps {
  n: number;
  icon: LucideIcon;
  title: string;
  body: string;
  reduced: boolean;
}

function Step({ n, icon: Icon, title, body, reduced }: StepProps) {
  return (
    <motion.li
      initial={reduced ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{
        duration: 0.5,
        delay: reduced ? 0 : (n - 1) * 0.08,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={cn(
        "relative rounded-2xl border border-[var(--color-border-subtle)]",
        "bg-[var(--color-bg-panel)]/70 backdrop-blur-sm p-6 md:p-7",
        "transition-[border-color,transform] duration-[var(--duration-normal)]",
        "hover:border-[var(--color-neon-cyan)]/40 hover:-translate-y-0.5",
      )}
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden
          className="grid place-items-center size-11 rounded-xl shrink-0"
          style={{
            background:
              "linear-gradient(135deg, var(--color-neon-cyan), var(--color-neon-violet))",
            color: "var(--color-text-inverse)",
            boxShadow: "0 0 18px oklch(78% 0.18 200 / 40%)",
          }}
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[var(--color-neon-cyan)]">
            Step {n}
          </div>
          <h3 className="mt-1 font-display text-lg md:text-xl font-bold text-white leading-tight">
            {title}
          </h3>
        </div>
      </div>
      <p className="mt-4 text-sm md:text-[15px] text-white/65 leading-relaxed">
        {body}
      </p>
    </motion.li>
  );
}
