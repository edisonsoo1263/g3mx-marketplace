"use client";

import {
  type ChangeEvent,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePrivy } from "@privy-io/react-auth";
import {
  ArrowDownToLine,
  BadgeCheck,
  Camera,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  ListOrdered,
  Lock,
  Package,
  Plus,
  Settings as SettingsIcon,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import { DiscordIcon, XIcon } from "@/components/ui/BrandIcons";
import {
  UsdtCircleColorful,
  UsdcCircleColorful,
  BaseCircleColorful,
} from "@ant-design/web3-icons";
import { useRouter } from "next/navigation";
import { BorderBeam } from "border-beam";
import { Navbar } from "@/components/layout/Navbar";
import { OrdersPanel } from "@/components/account/OrdersPanel";
import { ListingsPanel } from "@/components/account/ListingsPanel";
import { Footer } from "@/components/sections/Footer";
import { Button } from "@/components/ui/Button";
import { useAuth, type UnifiedUser } from "@/hooks/useAuth";
import { getAddressExplorerUrl } from "@/lib/auth/wagmi";
import { useLocale } from "@/hooks/useLocale";
import {
  broadcastProfileUpdated,
  listPictureOptions,
  resolveDisplayPicture,
  setPictureSourcePref,
  useProfilePrefs,
  type PictureSource,
} from "@/hooks/useProfilePrefs";
import { LOCALE_META, SUPPORTED_LOCALES, type Locale } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils/cn";

const STORAGE = {
  picture: "g3mx_profile_picture",
  username: "g3mx_username",
  email: "g3mx_email_pref",
  phone: "g3mx_phone",
  locale: "g3mx_locale",
  mfa: "g3mx_mfa_enabled",
  joinDate: "g3mx_join_date",
} as const;

const PICTURE_MAX_BYTES = 2 * 1024 * 1024; // 2 MB

const SECURITY_ANCHOR = "settings-security";

// ─── Profile-picture source picker ──────────────────────────────────────
//
// Renders a row of buttons — one per available avatar source (custom upload
// + each linked OAuth provider that exposes a profile picture). Clicking a
// button persists the preference and broadcasts so the hero avatar + nav
// avatar update instantly. Hidden entirely when the user has only "custom"
// available (no OAuth providers linked yet) — nothing to pick from.

function PictureSourcePicker() {
  const { user: privyUser } = usePrivy();
  const { pictureUrl: customPicture, pictureSource } = useProfilePrefs();
  const options = listPictureOptions(privyUser, customPicture).filter(
    (opt) => opt.url || opt.source === "custom",
  );
  // No linked OAuth → only "custom" remains → picker adds no value, hide it.
  if (options.length <= 1) return null;

  function pick(source: PictureSource) {
    setPictureSourcePref(source);
    showSettingsToast("Profile picture updated");
  }

  return (
    <div>
      <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 mb-2">
        Profile picture
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = opt.source === pictureSource;
          return (
            <button
              key={opt.source}
              type="button"
              onClick={() => pick(opt.source)}
              aria-pressed={active}
              className={cn(
                "inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full border-2 cursor-pointer transition-[border-color,background-color] duration-150",
                active
                  ? "border-[var(--color-neon-cyan)] bg-[var(--color-neon-cyan)]/10"
                  : "border-[var(--color-border-subtle)] bg-[var(--color-bg-panel-elevated)]/40 hover:border-[var(--color-border-strong)]",
              )}
            >
              <span className="size-7 rounded-full overflow-hidden bg-[var(--color-bg-panel-elevated)] shrink-0">
                {opt.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={opt.url}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="w-full h-full grid place-items-center text-[10px] font-bold text-white/55">
                    {opt.label.charAt(0)}
                  </span>
                )}
              </span>
              <span className="text-xs font-semibold text-white">
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Settings toast ──────────────────────────────────────────────────────
//
// Lightweight, dependency-free toast system scoped to the settings page.
// Trigger from anywhere in this file via `showSettingsToast("Username
// updated")`; render <SettingsToastHost/> once near the top of the
// SettingsBody tree to receive + display the messages.

const SETTINGS_TOAST_EVENT = "g3mx:settings-toast";

type ToastTone = "success" | "error";
interface ToastDetail {
  message: string;
  tone: ToastTone;
}

function showSettingsToast(
  message: string,
  tone: ToastTone = "success",
): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<ToastDetail>(SETTINGS_TOAST_EVENT, {
      detail: { message, tone },
    }),
  );
}

function SettingsToastHost() {
  const [toast, setToast] = useState<ToastDetail | null>(null);
  useEffect(() => {
    let dismissTimer: ReturnType<typeof setTimeout> | undefined;
    function onToast(e: Event) {
      const detail = (e as CustomEvent<ToastDetail>).detail;
      if (!detail || typeof detail.message !== "string" || !detail.message) {
        return;
      }
      setToast(detail);
      if (dismissTimer) clearTimeout(dismissTimer);
      dismissTimer = setTimeout(() => {
        setToast((current) =>
          current && current.message === detail.message ? null : current,
        );
      }, 2800);
    }
    window.addEventListener(SETTINGS_TOAST_EVENT, onToast);
    return () => {
      window.removeEventListener(SETTINGS_TOAST_EVENT, onToast);
      if (dismissTimer) clearTimeout(dismissTimer);
    };
  }, []);

  if (!toast) return null;
  const isError = toast.tone === "error";
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "fixed top-20 left-1/2 -translate-x-1/2 z-[70] flex items-center gap-2 rounded-full border bg-[var(--color-bg-panel-elevated)]/95 backdrop-blur px-4 py-2.5 shadow-[0_8px_32px_oklch(0%_0_0/40%)] animate-in fade-in slide-in-from-top-2 duration-200",
        isError
          ? "border-[var(--color-danger)]/40"
          : "border-[var(--color-success)]/40",
      )}
    >
      <CheckCircle2
        className={cn(
          "size-4 shrink-0",
          isError
            ? "text-[var(--color-danger)] rotate-45"
            : "text-[var(--color-success)]",
        )}
      />
      <span className="text-sm font-medium text-white">{toast.message}</span>
    </div>
  );
}

export default function AccountSettingsPage() {
  const { user, isReady, isAuthenticated, loginWithWallet } = useAuth();

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 md:py-10 space-y-6">
        {!isReady ? (
          <SkeletonState />
        ) : !isAuthenticated || !user ? (
          <ConnectGate onConnect={() => loginWithWallet().catch(() => undefined)} />
        ) : (
          <SettingsBody user={user} />
        )}
      </main>
      <Footer />
    </>
  );
}

// ─── Main body — only rendered when authenticated ──────────────────────

type TabId = "settings" | "orders" | "listings" | "wallet";

function SettingsBody({ user }: { user: UnifiedUser }) {
  const privyConfigured = Boolean(process.env.NEXT_PUBLIC_PRIVY_APP_ID);
  const privy = usePrivy();

  // Default to the Settings tab — that's what the sidebar entry advertises.
  // Switching tabs swaps the content panel without leaving the page.
  const [tab, setTab] = useState<TabId>("settings");

  // MFA status now comes from Privy itself — `user.mfaMethods` contains the
  // user's enrolled methods (passkey/totp/sms). Previous localStorage-only
  // toggle was a mock and never actually enforced MFA at login. Reading from
  // Privy ensures the UI reflects the real authentication posture.
  const mfaMethods =
    ((privy.user as { mfaMethods?: string[] } | null)?.mfaMethods ?? []);
  const mfaEnabled = mfaMethods.length > 0;

  async function handleEnableMfa() {
    if (typeof privy.linkPasskey !== "function") {
      showSettingsToast(
        "MFA setup not available — enable Passkey in your Privy dashboard",
        "error",
      );
      return;
    }
    try {
      await privy.linkPasskey();
      showSettingsToast("MFA enabled via passkey");
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err ?? "");
      if (raw.toLowerCase().includes("exit") || raw.toLowerCase().includes("cancel")) {
        // user dismissed Privy's enrollment modal — no need to alarm them
        return;
      }
      showSettingsToast(
        `MFA setup failed: ${raw || "try again"}`,
        "error",
      );
    }
  }

  return (
    <div className="space-y-6">
      <SettingsToastHost />
      <ProfileBanner user={user} />
      <AccountTabs active={tab} onChange={setTab} />

      {tab === "orders" && <OrdersPanel />}
      {tab === "listings" && <ListingsPanel />}
      {tab === "wallet" && <WalletPanel user={user} />}
      {tab === "settings" && (
        <SettingsTabContent
          user={user}
          mfaEnabled={mfaEnabled}
          onEnableMfa={handleEnableMfa}
          privyConfigured={privyConfigured}
        />
      )}
    </div>
  );
}

function SettingsTabContent({
  user,
  mfaEnabled,
  onEnableMfa,
  privyConfigured,
}: {
  user: UnifiedUser;
  mfaEnabled: boolean;
  onEnableMfa: () => void;
  privyConfigured: boolean;
}) {
  return (
    <div className="space-y-6">
      {/* Top row: Personal Information (left, wider) + Wallet Info (right).
          Personal Information folds in MFA, Username, Email, Phone, X,
          Discord, and the Referral link as inline rows — the connected-
          accounts card and the standalone referral card are no longer
          needed because their content lives here. */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-5">
        <PersonalInfoCard
          user={user}
          mfaEnabled={mfaEnabled}
          onEnableMfa={onEnableMfa}
          privyConfigured={privyConfigured}
        />
        <WalletInfoCard user={user} />
      </div>

      {/* Language stays as a full-width card below — keeps the locale
          switcher accessible without crowding the profile column. */}
      <LanguageSection />

      {/* Standalone Security card removed — MFA enable/disable lives at
          the top of PersonalInfoCard now to avoid duplicating the same
          control on the same page. */}
    </div>
  );
}

// ─── Profile banner (top-of-page hero) ─────────────────────────────────

function ProfileBanner({ user }: { user: UnifiedUser }) {
  const [pictureUrl, setPictureUrl] = useState<string | null>(null);
  const [joinDate, setJoinDate] = useState<string | null>(null);
  const [pictureError, setPictureError] = useState<string | null>(null);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Read the user's local username override + picture source so the banner
  // stays in sync with edits made in the PersonalInfoCard below — fixes the
  // bug where saving a new username updated the form but not the big name.
  const { username: localUsername, pictureSource } = useProfilePrefs();
  const { user: privyUser } = usePrivy();
  // Resolve the actual avatar to display: custom upload, or the OAuth pic
  // the user picked in the picture-source picker (Discord / X / Google).
  const effectivePictureUrl = resolveDisplayPicture(
    pictureSource,
    pictureUrl,
    privyUser,
  );

  useEffect(() => {
    try {
      setPictureUrl(localStorage.getItem(STORAGE.picture));
      let stored = localStorage.getItem(STORAGE.joinDate);
      if (!stored) {
        stored = new Date().toISOString();
        localStorage.setItem(STORAGE.joinDate, stored);
      }
      setJoinDate(stored);
    } catch {
      // ignore
    }
  }, []);

  function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPictureError(null);

    if (!file.type.startsWith("image/")) {
      setPictureError("Please select an image file.");
      return;
    }
    if (file.size > PICTURE_MAX_BYTES) {
      setPictureError("Image must be under 2 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      try {
        localStorage.setItem(STORAGE.picture, dataUrl);
        setPictureUrl(dataUrl);
        broadcastProfileUpdated();
      } catch {
        setPictureError("Could not save image — storage full.");
      }
    };
    reader.onerror = () => setPictureError("Could not read this image.");
    reader.readAsDataURL(file);
  }

  function buildProfileUrl(): string {
    if (typeof window === "undefined") return "";
    const handle =
      localUsername?.replace(/\s+/g, "_").toLowerCase() ??
      user.displayName?.replace(/\s+/g, "_").toLowerCase() ??
      (user.walletAddress ? user.walletAddress.slice(2, 10) : "operative");
    return `${window.location.origin}/user/${handle}`;
  }

  function copyProfileLink() {
    const url = buildProfileUrl();
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(url).then(() => {
        setShareMenuOpen(false);
        showSettingsToast("Profile link copied");
      });
    }
  }

  function shareToTwitter() {
    if (typeof window === "undefined") return;
    const url = buildProfileUrl();
    const text = `Check out my G3MX profile`;
    const intent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    window.open(intent, "_blank", "noopener,noreferrer");
    setShareMenuOpen(false);
  }

  const displayName =
    localUsername ??
    user.displayName ??
    (user.walletAddress
      ? `${user.walletAddress.slice(0, 6)}…${user.walletAddress.slice(-4)}`
      : user.email?.split("@")[0] ?? "Operative");

  const avatarFallback = (localUsername ?? user.displayName ?? user.id)
    .slice(0, 1)
    .toUpperCase();
  const seed = hash(user.id);

  return (
    <section
      aria-label="Profile header"
      className="relative rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]"
    >
      {/* Atmospheric banner backdrop — overflow-hidden here (not on the
          outer section) so the rounded corners + gradient stay contained,
          while popovers like the Share menu can still break out below. */}
      <div aria-hidden className="relative h-44 sm:h-56 overflow-hidden rounded-t-2xl">
        <div
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(ellipse at 15% 20%, oklch(70% 0.28 340 / 35%) 0%, transparent 55%),
              radial-gradient(ellipse at 85% 70%, oklch(78% 0.18 200 / 38%) 0%, transparent 55%),
              radial-gradient(ellipse at 50% 100%, oklch(62% 0.26 295 / 28%) 0%, transparent 60%),
              linear-gradient(135deg, oklch(18% 0.04 280) 0%, oklch(15% 0.06 200) 60%, oklch(20% 0.05 340) 100%)
            `,
          }}
        />
        {/* Grid scanlines */}
        <div
          aria-hidden
          className="absolute inset-0 opacity-25 mix-blend-overlay"
          style={{
            backgroundImage: `
              linear-gradient(to right, oklch(78% 0.18 200 / 18%) 1px, transparent 1px),
              linear-gradient(to bottom, oklch(78% 0.18 200 / 18%) 1px, transparent 1px)
            `,
            backgroundSize: "44px 44px",
            maskImage: "linear-gradient(to bottom, black, transparent 85%)",
          }}
        />
        {/* Bottom fade */}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-24"
          style={{
            background:
              "linear-gradient(to bottom, transparent, var(--color-bg-panel))",
          }}
        />
      </div>

      {/* Foreground content */}
      <div className="relative -mt-12 sm:-mt-16 px-5 sm:px-8 pb-6 sm:pb-8">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-6">
          {/* Avatar with camera button */}
          <div className="relative shrink-0">
            <div
              className="size-24 sm:size-28 rounded-full overflow-hidden border-4 border-[var(--color-bg-panel)] bg-[var(--color-bg-panel-elevated)] shadow-[0_8px_32px_oklch(0%_0_0/50%)]"
              style={
                !effectivePictureUrl
                  ? {
                      background: `conic-gradient(from ${seed % 360}deg at 50% 50%, oklch(78% 0.18 200), oklch(70% 0.28 340), oklch(62% 0.26 295), oklch(78% 0.18 200))`,
                    }
                  : undefined
              }
            >
              {effectivePictureUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={effectivePictureUrl}
                  alt="Profile picture"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full grid place-items-center">
                  <span className="font-display text-4xl font-black text-white drop-shadow">
                    {avatarFallback}
                  </span>
                </div>
              )}
            </div>

            <label
              htmlFor="profile-picture-input"
              aria-label="Change profile picture"
              className="absolute -bottom-1 -right-1 grid place-items-center size-9 rounded-full border-2 border-[var(--color-bg-panel)] bg-[var(--color-bg-panel-elevated)] text-white hover:text-[var(--color-neon-cyan)] hover:border-[var(--color-neon-cyan)]/60 cursor-pointer transition-colors"
            >
              <Camera className="size-4" />
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="sr-only"
              id="profile-picture-input"
            />
          </div>

          {/* Name + meta */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                className="font-display font-black tracking-tight text-white truncate"
                style={{ fontSize: "var(--text-h1)", lineHeight: 1.05 }}
              >
                {displayName}
              </h1>
              <LinkXBadge />
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShareMenuOpen((open) => !open)}
                  aria-label="Share profile"
                  aria-expanded={shareMenuOpen}
                  aria-haspopup="menu"
                  className="grid place-items-center size-9 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-panel-elevated)]/70 text-white hover:text-[var(--color-neon-cyan)] hover:border-[var(--color-neon-cyan)]/50 cursor-pointer transition-colors"
                >
                  <Share2 className="size-4" />
                </button>
                {shareMenuOpen && (
                  <>
                    <div
                      aria-hidden
                      onClick={() => setShareMenuOpen(false)}
                      className="fixed inset-0 z-40"
                    />
                    <div
                      role="menu"
                      className="absolute top-full right-0 mt-2 z-50 min-w-[200px] rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg-panel-elevated)] shadow-[0_12px_40px_oklch(0%_0_0/55%)] overflow-hidden"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={shareToTwitter}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-white text-left hover:bg-[var(--color-bg-panel)]/60 cursor-pointer transition-colors"
                      >
                        <XIcon className="size-4 shrink-0" />
                        Share to X
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={copyProfileLink}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-white text-left border-t border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-panel)]/60 cursor-pointer transition-colors"
                      >
                        <Copy className="size-4 shrink-0" />
                        Copy profile link
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/55">
              <span className="font-mono uppercase tracking-[0.2em]">
                Join date
              </span>
              <span className="text-white/80 font-mono tabular-nums">
                {formatJoinDate(joinDate)}
              </span>
            </div>
            {pictureError && (
              <p className="mt-2 text-xs text-[var(--color-danger)]">
                {pictureError}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function LinkXBadge() {
  const privy = usePrivy();
  const privyUser = privy.user as
    | (typeof privy.user & {
        twitter?: { username?: string | null } | null;
      })
    | null;

  const username = privyUser?.twitter?.username ?? null;

  if (username) {
    return (
      <span className="inline-flex items-center gap-1.5 h-7 pl-2 pr-3 rounded-full bg-white text-[var(--color-text-inverse)] text-xs font-semibold">
        <XIcon className="size-3.5" />@{username}
      </span>
    );
  }

  async function handleLinkX() {
    if (!privy.linkTwitter) {
      showSettingsToast("X linking not available — check Privy config", "error");
      return;
    }
    try {
      await privy.linkTwitter();
      showSettingsToast("X account linked");
    } catch (err) {
      // Privy throws a string-like reason for "user_exited", config errors,
      // or upstream X OAuth failures. Surface a friendlier message instead of
      // Privy's own "Authentication failed" red-circle modal.
      const raw = err instanceof Error ? err.message : String(err ?? "");
      const friendly = raw.toLowerCase().includes("exit")
        ? "X link cancelled"
        : raw.toLowerCase().includes("already")
          ? "This X account is already linked elsewhere"
          : "X link failed — check your X app config in Privy dashboard";
      showSettingsToast(friendly, "error");
    }
  }

  return (
    <button
      type="button"
      onClick={() => {
        void handleLinkX();
      }}
      className="inline-flex items-center gap-1.5 h-7 pl-2.5 pr-3 rounded-full bg-white text-[var(--color-text-inverse)] text-xs font-semibold hover:brightness-95 active:scale-[0.98] cursor-pointer transition-[filter,transform]"
    >
      Link <XIcon className="size-3.5" />
    </button>
  );
}

function formatJoinDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

// ─── Tabs ──────────────────────────────────────────────────────────────

interface TabItem {
  id: TabId;
  /** i18n dictionary key — resolved at render time via useLocale().t(). */
  labelKey: string;
  icon: ComponentType<{ className?: string }>;
}

const TABS: TabItem[] = [
  { id: "orders", labelKey: "account.tab.orders", icon: Package },
  { id: "listings", labelKey: "account.tab.listings", icon: ListOrdered },
  { id: "wallet", labelKey: "account.tab.wallet", icon: Wallet },
  { id: "settings", labelKey: "account.tab.settings", icon: SettingsIcon },
];

function AccountTabs({
  active,
  onChange,
}: {
  active: TabId;
  onChange: (id: TabId) => void;
}) {
  const { t } = useLocale();
  return (
    <nav
      aria-label="Account sections"
      className="border-b border-[var(--color-border-subtle)]"
    >
      <ul className="flex items-center gap-1 sm:gap-3 overflow-x-auto -mb-px">
        {TABS.map((tab) => {
          const isActive = active === tab.id;
          const Icon = tab.icon;
          return (
            <li key={tab.id} className="shrink-0">
              <button
                type="button"
                onClick={() => onChange(tab.id)}
                aria-selected={isActive}
                role="tab"
                className={cn(
                  "inline-flex items-center gap-2 px-3 sm:px-4 py-3 text-sm font-medium border-b-2 cursor-pointer transition-colors",
                  isActive
                    ? "border-[var(--color-neon-cyan)] text-white"
                    : "border-transparent text-white/55 hover:text-white",
                )}
              >
                <Icon
                  className={cn(
                    "size-4",
                    isActive && "text-[var(--color-neon-cyan)]",
                  )}
                />
                {t(tab.labelKey)}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// ─── Wallet tab content ────────────────────────────────────────────────

function WalletPanel({ user }: { user: UnifiedUser }) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-5">
        <WalletInfoCard user={user} />
        <WalletStatsCard />
      </div>
      <WalletActivityCard />
    </div>
  );
}

function WalletStatsCard() {
  const { t } = useLocale();
  return (
    <section className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/70 p-5 sm:p-6">
      <header className="mb-5">
        <h2 className="font-display text-xl font-bold text-white tracking-tight">
          {t("settings.wallet.lifetimeStats")}
        </h2>
        <p className="text-xs text-white/55 mt-0.5">
          {t("settings.wallet.lifetimeStatsSub")}
        </p>
      </header>
      <div className="grid grid-cols-2 gap-3">
        <WalletStat label={t("settings.wallet.totalToppedUp")} value="$0.00" />
        <WalletStat label={t("settings.wallet.totalWithdrawn")} value="$0.00" />
        <WalletStat label={t("settings.wallet.boostsPurchased")} value="0" />
        <WalletStat
          label={t("settings.wallet.earnedFromSales")}
          value="$0.00"
          tone="amber"
        />
      </div>
    </section>
  );
}

function WalletStat({
  label,
  value,
  tone = "cyan",
}: {
  label: string;
  value: string;
  tone?: "cyan" | "amber";
}) {
  const accent =
    tone === "amber"
      ? "var(--color-neon-amber)"
      : "var(--color-neon-cyan)";
  return (
    <div className="rounded-xl border border-white/10 bg-[var(--color-bg-panel-elevated)]/40 p-3.5">
      <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55">
        {label}
      </div>
      <div
        className="mt-1 font-display text-xl font-bold tabular-nums"
        style={{ color: accent }}
      >
        {value}
      </div>
    </div>
  );
}

function WalletActivityCard() {
  const { t } = useLocale();
  return (
    <section className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/70 p-5 sm:p-6">
      <header className="mb-4 flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display text-xl font-bold text-white tracking-tight">
            {t("settings.wallet.recentActivity")}
          </h2>
          <p className="text-xs text-white/55 mt-0.5">
            {t("settings.wallet.recentActivitySub")}
          </p>
        </div>
      </header>
      <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg-panel-elevated)]/40 p-8 text-center">
        <div className="mx-auto grid place-items-center size-11 rounded-full bg-[var(--color-bg-deep)] border border-[var(--color-border-subtle)] mb-3">
          <Wallet className="size-5 text-[var(--color-neon-cyan)]" />
        </div>
        <p className="text-sm font-semibold text-white">
          {t("settings.wallet.noTransactions")}
        </p>
        <p className="mt-1 text-xs text-white/60 max-w-sm mx-auto">
          {t("settings.wallet.noTransactionsHelp")}
        </p>
      </div>
    </section>
  );
}

// ─── Personal Information card ─────────────────────────────────────────

function PersonalInfoCard({
  user,
  mfaEnabled,
  onEnableMfa,
  privyConfigured,
}: {
  user: UnifiedUser;
  mfaEnabled: boolean;
  onEnableMfa: () => void;
  privyConfigured: boolean;
}) {
  const { t } = useLocale();
  const privy = usePrivy();
  // Privy keeps verified phone + email as part of the user record once a
  // user completes the linkPhone / linkEmail flow. Prefer those values for
  // display because they're the authoritative source — the local input is
  // only a fallback for unverified scratch text.
  const privyPhone =
    (privy.user as { phone?: { number?: string } | null } | null)?.phone
      ?.number ?? null;
  const privyEmail =
    (privy.user as { email?: { address?: string } | null } | null)?.email
      ?.address ?? null;
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [editingUsername, setEditingUsername] = useState(false);
  const [savedField, setSavedField] = useState<string | null>(null);

  useEffect(() => {
    try {
      setUsername(
        localStorage.getItem(STORAGE.username) ?? user.displayName ?? "",
      );
      setEmail(localStorage.getItem(STORAGE.email) ?? user.email ?? "");
      setPhone(localStorage.getItem(STORAGE.phone) ?? "");
    } catch {
      // ignore
    }
  }, [user.displayName, user.email]);

  // Effective values shown in the form — Privy-verified data wins when
  // present, scratch local input wins when the user hasn't linked yet.
  const displayEmail = privyEmail ?? email;
  const displayPhone = privyPhone ?? phone;

  function flash(field: string) {
    setSavedField(field);
    setTimeout(() => setSavedField((c) => (c === field ? null : c)), 1500);
  }

  function saveUsername() {
    try {
      localStorage.setItem(STORAGE.username, username.trim());
      broadcastProfileUpdated();
      flash("username");
      showSettingsToast("Username updated");
      setEditingUsername(false);
    } catch {
      // ignore
    }
  }

  function saveEmail(next: string) {
    try {
      localStorage.setItem(STORAGE.email, next.trim());
      setEmail(next.trim());
      flash("email");
      showSettingsToast("Email updated");
    } catch {
      // ignore
    }
  }

  function savePhone(next: string) {
    try {
      localStorage.setItem(STORAGE.phone, next.trim());
      setPhone(next.trim());
      flash("phone");
      showSettingsToast("Phone number updated");
    } catch {
      // ignore
    }
  }

  return (
    <section className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/70 p-5 sm:p-6 personal-info-card">
      <header className="mb-5">
        <h2 className="font-display text-xl font-bold text-white tracking-tight">
          {t("settings.personalInfo.title")}
        </h2>
      </header>

      {/* MFA enable callout — only when disabled */}
      {!mfaEnabled && (
        <div className="mb-5 rounded-xl border border-[var(--color-neon-amber)]/40 bg-[var(--color-neon-amber)]/8 p-4">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[var(--color-neon-amber)] font-bold text-sm">
                <ShieldCheck className="size-4 shrink-0" />
                {t("settings.mfa.title")}
              </div>
              <p className="mt-1.5 text-xs text-white/65 leading-relaxed max-w-md">
                {t("settings.mfa.description")}
              </p>
            </div>
            <button
              type="button"
              onClick={onEnableMfa}
              className="shrink-0 inline-flex items-center justify-center h-9 px-4 rounded-full border border-[var(--color-neon-amber)]/60 bg-[var(--color-neon-amber)]/10 text-xs font-bold text-[var(--color-neon-amber)] hover:bg-[var(--color-neon-amber)]/20 cursor-pointer transition-colors"
            >
              {t("settings.mfa.enable")}
            </button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {/* Profile picture source — lets the user pick which OAuth provider's
            avatar shows everywhere (Discord, X, Google, etc), or fall back to
            their custom upload. Fixes the "Discord login shows my X PFP" bug
            without forcing each provider into a separate G3MX account. */}
        <PictureSourcePicker />

        {/* Username — editable inline. Saved to localStorage and broadcast
            so the navbar avatar/menu pick it up. */}
        <FieldRow
          label={t("settings.field.username")}
          action={
            editingUsername ? (
              <div className="flex items-center gap-1.5">
                <PillAction
                  variant="ghost"
                  onClick={() => setEditingUsername(false)}
                >
                  {t("settings.action.cancel")}
                </PillAction>
                <PillAction variant="primary" onClick={saveUsername}>
                  {t("settings.action.save")}
                </PillAction>
              </div>
            ) : (
              <PillAction onClick={() => setEditingUsername(true)}>
                {t("settings.action.edit")}
              </PillAction>
            )
          }
        >
          {editingUsername ? (
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={32}
              placeholder="operative_001"
              autoFocus
              className="personal-input"
            />
          ) : (
            <div className="personal-readout">
              {username || t("settings.action.notSet")}
            </div>
          )}
        </FieldRow>

        {/* Email — empty state shows "Add your email" + Link. Privy's
            linkEmail flow handles verification, otherwise we just persist
            the typed value locally. */}
        <LinkableInputRow
          label={t("settings.field.email")}
          type="email"
          placeholder={t("settings.field.emailPlaceholder")}
          value={displayEmail}
          onSubmit={saveEmail}
          saved={savedField === "email"}
          privyConfigured={privyConfigured}
          privyAction="email"
        />

        {/* Phone — uses Privy's linkPhone modal (international SMS-OTP) when
            Privy is configured, falls back to inline edit otherwise. */}
        <LinkableInputRow
          label={t("settings.field.phone")}
          type="tel"
          placeholder={t("settings.field.phonePlaceholder")}
          value={displayPhone}
          onSubmit={savePhone}
          saved={savedField === "phone"}
          privyConfigured={privyConfigured}
          privyAction="phone"
        />

        {/* X (Twitter) — inline brand row that doubles as the Connected
            Accounts entry. */}
        <BrandLinkRow
          label={t("settings.connected.x")}
          icon={XIcon}
          iconBackground="#0f1419"
          iconColor="#ffffff"
          placeholder={t("settings.connected.xPlaceholder")}
          privyConfigured={privyConfigured}
          privyAction="twitter"
        />

        {/* Discord — same pattern. */}
        <BrandLinkRow
          label={t("settings.connected.discord")}
          icon={DiscordIcon}
          iconBackground="#5865f2"
          iconColor="#ffffff"
          placeholder={t("settings.connected.discordPlaceholder")}
          privyConfigured={privyConfigured}
          privyAction="discord"
        />

        {/* Nested Referral panel — amber-tinted card folded into the
            Personal Info column so it sits next to the social fields. */}
        <ReferralPanel user={user} />
      </div>

      <style jsx>{`
        .personal-info-card :global(.personal-input),
        .personal-info-card :global(.personal-readout) {
          width: 100%;
          height: 2.75rem;
          padding: 0 0.875rem;
          border-radius: 0.5rem;
          background: var(--color-bg-deep);
          border: 1px solid var(--color-border-subtle);
          color: white;
          font-size: 0.9rem;
          display: flex;
          align-items: center;
          transition:
            border-color 200ms ease,
            box-shadow 200ms ease;
        }
        .personal-info-card :global(.personal-input:hover),
        .personal-info-card :global(.personal-readout:hover) {
          border-color: var(--color-border-strong);
        }
        .personal-info-card :global(.personal-input:focus) {
          outline: none;
          border-color: var(--color-neon-cyan);
          box-shadow: 0 0 0 3px oklch(78% 0.18 200 / 18%);
        }
        .personal-info-card :global(.personal-input::placeholder) {
          color: rgba(255, 255, 255, 0.35);
        }
      `}</style>
    </section>
  );
}

// ─── Personal-info inline atoms ────────────────────────────────────────

function FieldRow({
  label,
  action,
  children,
}: {
  label: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-bold text-white">{label}</label>
      <div className="flex items-stretch gap-2">
        <div className="flex-1 min-w-0">{children}</div>
        {action && <div className="shrink-0 flex items-center">{action}</div>}
      </div>
    </div>
  );
}

function PillAction({
  children,
  onClick,
  variant = "default",
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  variant?: "default" | "primary" | "ghost";
  disabled?: boolean;
}) {
  const base =
    "inline-flex items-center justify-center h-11 px-4 rounded-full text-xs font-bold cursor-pointer select-none transition-[border-color,background-color,color,filter] disabled:opacity-50 disabled:cursor-not-allowed";
  const variants: Record<typeof variant, string> = {
    default:
      "border border-[var(--color-border-strong)] bg-[var(--color-bg-panel-elevated)]/70 text-white hover:text-[var(--color-neon-cyan)] hover:border-[var(--color-neon-cyan)]/60",
    primary:
      "bg-[var(--color-neon-cyan)] text-[var(--color-text-inverse)] hover:brightness-110",
    ghost:
      "border border-white/15 text-white/80 hover:text-white hover:border-white/35",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(base, variants[variant])}
    >
      {children}
    </button>
  );
}

/**
 * Link-style email / phone row. When `privyAction` is set + the matching
 * Privy method exists, clicking "Link" opens Privy's hosted OTP/verification
 * modal (which handles international phone formatting + SMS delivery for
 * us). Otherwise falls back to inline editable text — used for non-Privy
 * deployments and as a graceful degradation when Privy hasn't enabled that
 * login method in its dashboard.
 */
function LinkableInputRow({
  label,
  type,
  placeholder,
  value,
  onSubmit,
  saved,
  privyConfigured,
  privyAction,
}: {
  label: string;
  type: "email" | "tel";
  placeholder: string;
  value: string;
  onSubmit: (next: string) => void;
  saved: boolean;
  privyConfigured?: boolean;
  privyAction?: "email" | "phone";
}) {
  const { t } = useLocale();
  const privy = usePrivy();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  async function handleLink() {
    if (privyConfigured && privyAction === "phone" && typeof privy.linkPhone === "function") {
      try {
        await privy.linkPhone();
        showSettingsToast("Phone linked");
        return;
      } catch (err) {
        const raw = err instanceof Error ? err.message : String(err ?? "");
        if (raw.toLowerCase().includes("exit") || raw.toLowerCase().includes("cancel")) {
          return; // user dismissed Privy's modal — silent
        }
        showSettingsToast(
          `Phone link failed: ${raw || "try again"}`,
          "error",
        );
        return;
      }
    }
    if (privyConfigured && privyAction === "email" && typeof privy.linkEmail === "function") {
      try {
        await privy.linkEmail();
        showSettingsToast("Email linked");
        return;
      } catch (err) {
        const raw = err instanceof Error ? err.message : String(err ?? "");
        if (raw.toLowerCase().includes("exit") || raw.toLowerCase().includes("cancel")) {
          return;
        }
        showSettingsToast(
          `Email link failed: ${raw || "try again"}`,
          "error",
        );
        return;
      }
    }
    // Fallback: legacy inline edit + localStorage persistence.
    setEditing(true);
  }

  if (editing) {
    return (
      <FieldRow
        label={label}
        action={
          <div className="flex items-center gap-1.5">
            <PillAction
              variant="ghost"
              onClick={() => {
                setDraft(value);
                setEditing(false);
              }}
            >
              {t("settings.action.cancel")}
            </PillAction>
            <PillAction
              variant="primary"
              onClick={() => {
                onSubmit(draft);
                setEditing(false);
              }}
            >
              {t("settings.action.save")}
            </PillAction>
          </div>
        }
      >
        <input
          type={type}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          autoFocus
          className="personal-input"
        />
      </FieldRow>
    );
  }

  return (
    <FieldRow
      label={label}
      action={
        <PillAction onClick={handleLink}>
          {value ? t("settings.action.edit") : t("settings.action.link")}
        </PillAction>
      }
    >
      <div className="personal-readout">
        <span className={value ? "text-white" : "text-white/40"}>
          {value || placeholder}
        </span>
        {saved && (
          <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-[0.2em] text-[var(--color-success)]">
            <CheckCircle2 className="size-3.5" />
            {t("settings.action.saved")}
          </span>
        )}
      </div>
    </FieldRow>
  );
}

/**
 * Brand link row — used for X and Discord. Shows the brand icon inside a
 * dark capsule on the left of the readout, with a "Link" pill button on
 * the right that calls the matching Privy link method.
 */
function BrandLinkRow({
  label,
  icon: Icon,
  iconBackground,
  iconColor,
  placeholder,
  privyConfigured,
  privyAction,
}: {
  label: string;
  icon: ComponentType<{ className?: string; style?: CSSProperties }>;
  iconBackground: string;
  iconColor: string;
  placeholder: string;
  privyConfigured: boolean;
  privyAction: "twitter" | "discord";
}) {
  const { t } = useLocale();
  return (
    <FieldRow
      label={label}
      action={
        privyConfigured ? (
          <BrandLinkAction action={privyAction} />
        ) : (
          <PillAction onClick={() => undefined} disabled>
            {t("settings.action.link")}
          </PillAction>
        )
      }
    >
      <div className="personal-readout gap-3">
        <span
          aria-hidden
          className="grid place-items-center size-7 rounded-md shrink-0"
          style={{ background: iconBackground }}
        >
          <Icon className="size-4" style={{ color: iconColor }} />
        </span>
        <span className="text-white/45 truncate">{placeholder}</span>
      </div>
    </FieldRow>
  );
}

function BrandLinkAction({
  action,
}: {
  action: "twitter" | "discord";
}) {
  const { t } = useLocale();
  const privy = usePrivy();
  const privyUser = privy.user as
    | (typeof privy.user & {
        twitter?: { username?: string | null; subject?: string } | null;
        discord?: { username?: string | null; subject?: string } | null;
      })
    | null;
  const username =
    action === "twitter"
      ? (privyUser?.twitter?.username ?? null)
      : (privyUser?.discord?.username ?? null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleClick() {
    setErrorMessage(null);
    try {
      const linkFn =
        action === "twitter" ? privy.linkTwitter : privy.linkDiscord;
      if (typeof linkFn !== "function") {
        setErrorMessage(
          action === "discord"
            ? "Discord linking isn't enabled in this Privy app yet. Turn on Discord in dashboard.privy.io → Login methods."
            : "X linking isn't enabled in this Privy app yet.",
        );
        return;
      }
      await linkFn();
    } catch (err) {
      // Surface the real Privy error so we can see why linking didn't open.
      setErrorMessage(
        err instanceof Error ? err.message : String(err),
      );
    }
  }

  if (username) {
    return (
      <PillAction
        variant="ghost"
        onClick={async () => {
          try {
            if (action === "twitter") {
              const subject = privyUser?.twitter?.subject;
              if (subject) await privy.unlinkTwitter?.(subject);
            } else {
              const subject = privyUser?.discord?.subject;
              if (subject) await privy.unlinkDiscord?.(subject);
            }
          } catch {
            // ignore
          }
        }}
      >
        {t("settings.action.unlink")}
      </PillAction>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <PillAction onClick={handleClick}>{t("settings.action.link")}</PillAction>
      {errorMessage && (
        <span className="text-[10px] text-[var(--color-danger)] max-w-[14rem] text-right leading-tight">
          {errorMessage}
        </span>
      )}
    </div>
  );
}

/** Nested amber-tinted referral card folded inside Personal Info. */
function ReferralPanel({ user }: { user: UnifiedUser }) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);

  const refUrl = useMemo(() => {
    const wallet = user.walletAddress;
    const handle =
      user.displayName?.replace(/\s+/g, "_") ??
      (wallet ? wallet.slice(2, 10) : user.email?.split("@")[0] ?? "operative");
    const baseUrl = (
      process.env.NEXT_PUBLIC_APP_URL ?? "https://g3mx.xyz"
    ).replace(/\/+$/, "");
    return `${baseUrl}/ref/${handle.toLowerCase()}`;
  }, [user.displayName, user.email, user.walletAddress]);

  const refDisplay = refUrl.replace(/^https?:\/\//, "");

  function copy() {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    void navigator.clipboard.writeText(refUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <div className="mt-2 rounded-2xl border border-[var(--color-neon-amber)]/40 bg-[var(--color-neon-amber)]/5 p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles className="size-4 text-[var(--color-neon-amber)] shrink-0" />
        <h3 className="text-base font-bold text-white">
          {t("settings.referral.title")}
        </h3>
      </div>
      <p className="text-xs text-white/65 mb-3">
        {t("settings.referral.tagline")}
      </p>

      <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-white/15 bg-[var(--color-bg-deep)]">
        <span className="text-sm font-mono text-white truncate flex-1">
          {refDisplay}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? "Copied" : "Copy referral link"}
          className="inline-flex items-center justify-center size-8 rounded-md text-white/70 hover:text-white hover:bg-white/5 cursor-pointer transition-colors shrink-0"
        >
          {copied ? (
            <CheckCircle2 className="size-4 text-[var(--color-success)]" />
          ) : (
            <Copy className="size-4" />
          )}
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-white/65">
        <span className="inline-flex items-center gap-1.5">
          {t("settings.referral.totalInvitedUser")}
          <span
            aria-hidden
            className="grid place-items-center size-3.5 rounded-full bg-white/10 text-white/60 text-[9px]"
            title="Counts referrals who completed their first boost."
          >
            i
          </span>
          <span className="font-mono font-bold text-white tabular-nums ml-1">0</span>
        </span>
      </div>
    </div>
  );
}

// ─── Wallet Info card ──────────────────────────────────────────────────

function WalletInfoCard({ user }: { user: UnifiedUser }) {
  const { t } = useLocale();
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const wallet = user.walletAddress;

  const short = useMemo(() => {
    if (!wallet) return null;
    return `${wallet.slice(0, 6)}…${wallet.slice(-4)}`;
  }, [wallet]);

  function copyAddress() {
    if (!wallet || typeof navigator === "undefined" || !navigator.clipboard) return;
    void navigator.clipboard.writeText(wallet).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  function openExplorer() {
    if (!wallet || typeof window === "undefined") return;
    window.open(getAddressExplorerUrl(wallet), "_blank", "noopener");
  }

  return (
    <section className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/70 p-5 sm:p-6 flex flex-col">
      <header className="mb-5 flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-white tracking-tight">
          {t("settings.wallet.title")}
        </h2>
        <span
          className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-[#0052ff]/15 border border-[#0052ff]/45 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#7aa6ff]"
          title={t("settings.wallet.baseAddressTip")}
        >
          <BaseCircleColorful className="size-3.5" /> Base
        </span>
      </header>

      <div className="rounded-xl border border-white/10 bg-[var(--color-bg-panel-elevated)]/40 p-4 space-y-4 flex-1">
        {/* Wallet address row */}
        <div className="flex items-center gap-3">
          <div className="grid place-items-center size-10 rounded-lg shrink-0 bg-[#0052ff]/15 border border-[#0052ff]/45 overflow-hidden">
            <BaseCircleColorful className="size-7" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.2em] text-white/55">
              {t("settings.wallet.baseAddress")}
              <span
                className="grid place-items-center size-3.5 rounded-full bg-white/10 text-white/60 text-[9px]"
                title={t("settings.wallet.baseAddressTip")}
              >
                i
              </span>
            </div>
            <div className="mt-0.5 font-mono text-sm text-white truncate">
              {short ?? t("settings.wallet.noLinked")}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={copyAddress}
              disabled={!wallet}
              aria-label={copied ? "Copied" : "Copy wallet address"}
              className="grid place-items-center size-8 rounded-md text-white/65 hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              {copied ? (
                <CheckCircle2 className="size-4 text-[var(--color-success)]" />
              ) : (
                <Copy className="size-4" />
              )}
            </button>
            <button
              type="button"
              onClick={openExplorer}
              disabled={!wallet}
              aria-label="Open in block explorer"
              className="grid place-items-center size-8 rounded-md text-white/65 hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ExternalLink className="size-4" />
            </button>
          </div>
        </div>

        <div className="h-px bg-white/8" />

        {/* Balances — USDT, USDC, Base ETH. Icons via @ant-design/web3-icons. */}
        <div className="space-y-2.5">
          <TokenRow
            label="USDT"
            amount="0.0"
            accent="#26a17b"
            Icon={UsdtCircleColorful}
          />
          <TokenRow
            label="USDC"
            amount="0.0"
            accent="#2775ca"
            Icon={UsdcCircleColorful}
          />
          <TokenRow
            label="Base"
            amount="0.0"
            accent="#0052ff"
            Icon={BaseCircleColorful}
          />
        </div>

        {/* Top Up / Withdraw — sit immediately under the balances list so
            they're a single visual block. Top Up gets a BorderBeam so it
            reads as the primary action. */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <BorderBeam
            size="sm"
            colorVariant="colorful"
            theme="dark"
            strength={0.85}
            className="inline-flex cursor-pointer rounded-full select-none hover:-translate-y-0.5 active:translate-y-0 transition-transform"
          >
            <button
              type="button"
              onClick={() => router.push("/account/wallet")}
              className={cn(
                "flex w-full items-center justify-center gap-2 h-11 px-5 rounded-full cursor-pointer",
                "text-sm font-semibold text-[var(--color-text-inverse)]",
                "bg-[var(--color-neon-cyan)]",
                "transition-[filter,background-color] duration-[var(--duration-normal)]",
                "hover:brightness-110 active:scale-[0.98]",
              )}
            >
              <Plus className="size-4 shrink-0" strokeWidth={2.5} />
              <span>{t("settings.wallet.topUp")}</span>
            </button>
          </BorderBeam>
          <button
            type="button"
            onClick={() => router.push("/account/wallet")}
            className={cn(
              "flex items-center justify-center gap-2 h-11 px-5 rounded-full cursor-pointer",
              "text-sm font-semibold text-white",
              "border border-[var(--color-border-strong)] bg-[var(--color-bg-panel)]/80 backdrop-blur",
              "transition-[border-color,box-shadow,background-color] duration-[var(--duration-normal)]",
              "hover:border-[var(--color-neon-cyan)] hover:shadow-[0_0_0_4px_oklch(78%_0.18_200/15%),0_0_36px_oklch(78%_0.18_200/35%)]",
            )}
          >
            <ArrowDownToLine className="size-4 shrink-0" strokeWidth={2.5} />
            <span>{t("settings.wallet.withdraw")}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

function TokenRow({
  label,
  amount,
  Icon,
}: {
  label: string;
  amount: string;
  accent?: string;
  Icon: ComponentType<{ className?: string; style?: CSSProperties }>;
}) {
  return (
    <div className="flex items-center gap-3">
      {/* No wrapper ring — the Colorful variants from @ant-design/web3-icons
          are already full-bleed circular brand marks. Adding a colored
          background ring clashes with the icon's own color. */}
      <Icon className="size-8 shrink-0" />
      <div className="flex-1 min-w-0 flex items-baseline gap-1.5">
        <span className="font-mono tabular-nums text-base text-white">
          {amount}
        </span>
        <span className="text-xs font-mono font-semibold uppercase tracking-[0.15em] text-white/55">
          {label}
        </span>
      </div>
    </div>
  );
}

// ─── Language ──────────────────────────────────────────────────────────

function LanguageSection() {
  const { locale, setLocale, t } = useLocale();

  return (
    <SettingsCard
      title={t("settings.languages.title")}
      subtitle={t("settings.languages.subtitle")}
      icon={Globe}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {SUPPORTED_LOCALES.map((code) => {
          const meta = LOCALE_META[code];
          const active = locale === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => setLocale(code as Locale)}
              aria-pressed={active}
              className={cn(
                "flex items-center gap-3 px-3.5 py-3 rounded-xl text-left cursor-pointer",
                "border transition-[border-color,background-color,transform]",
                active
                  ? "border-[var(--color-neon-cyan)] bg-[var(--color-neon-cyan)]/10"
                  : "border-white/10 bg-[var(--color-bg-panel-elevated)]/40 hover:border-white/30 hover:-translate-y-0.5",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "grid place-items-center size-10 rounded-lg font-display font-bold shrink-0",
                  active
                    ? "bg-[var(--color-neon-cyan)]/20 text-[var(--color-neon-cyan)]"
                    : "bg-[var(--color-bg-deep)] text-white/80",
                )}
              >
                {meta.badge}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-white">{meta.label}</div>
                <div className="text-[11px] text-white/55">{meta.sub}</div>
              </div>
              {active && (
                <CheckCircle2 className="size-4 text-[var(--color-neon-cyan)] shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </SettingsCard>
  );
}

// ─── Security (MFA) ────────────────────────────────────────────────────

function SecuritySection({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: () => void;
}) {
  const { t } = useLocale();
  const privy = usePrivy();

  async function handleToggle() {
    // When turning MFA ON, kick off Privy's passkey enrollment flow if
    // available. The local toggle still flips so the UI reflects intent;
    // the linked passkey/email/SMS is what actually enforces MFA at login.
    if (!enabled && typeof privy.linkPasskey === "function") {
      try {
        await privy.linkPasskey();
      } catch {
        // user cancelled the modal — leave the toggle to the user's intent
      }
    }
    onToggle();
  }

  return (
    <SettingsCard
      anchor={SECURITY_ANCHOR}
      title={t("settings.security.title")}
      subtitle={t("settings.security.subtitle")}
      icon={ShieldCheck}
    >
      <div className="rounded-xl border border-white/10 bg-[var(--color-bg-panel-elevated)]/40 p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-white">
                {t("settings.mfa.heading")}
              </span>
              {enabled && (
                <span className="inline-flex items-center gap-1 px-1.5 h-5 rounded text-[10px] font-mono uppercase tracking-[0.18em] bg-[var(--color-success)]/15 text-[var(--color-success)] border border-[var(--color-success)]/40">
                  <BadgeCheck className="size-3" /> {t("settings.mfa.active")}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-white/65 leading-relaxed max-w-md">
              {enabled ? t("settings.mfa.onText") : t("settings.mfa.offText")}
            </p>
          </div>
          <Toggle
            on={enabled}
            onChange={() => void handleToggle()}
            ariaLabel={t("settings.mfa.heading")}
          />
        </div>
      </div>

      <div className="mt-3 flex items-start gap-2 text-xs text-white/55 px-1">
        <Lock className="size-3.5 mt-0.5 text-white/40 shrink-0" />
        <p className="leading-relaxed">
          Your wallet signature already protects on-chain actions. MFA covers
          off-chain account changes — password resets, payout addresses, and
          identity edits.
        </p>
      </div>
    </SettingsCard>
  );
}

function Toggle({
  on,
  onChange,
  ariaLabel,
}: {
  on: boolean;
  onChange: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      onClick={onChange}
      className={cn(
        "relative h-7 w-12 rounded-full cursor-pointer shrink-0 transition-colors",
        on
          ? "bg-[var(--color-neon-cyan)] shadow-[var(--shadow-glow-cyan)]"
          : "bg-white/12",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-1 left-1 size-5 rounded-full bg-white shadow",
          "transition-transform duration-200 ease-[var(--ease-out-expo)]",
          on ? "translate-x-5" : "translate-x-0",
        )}
      />
    </button>
  );
}

// ─── Reusable card + states ────────────────────────────────────────────

function SettingsCard({
  title,
  subtitle,
  icon: Icon,
  anchor,
  children,
}: {
  title: string;
  subtitle?: string;
  icon: ComponentType<{ className?: string }>;
  anchor?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={anchor}
      className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/70 p-5 sm:p-6 scroll-mt-24"
    >
      <header className="flex items-start gap-3 mb-5">
        <span
          aria-hidden
          className="grid place-items-center size-9 rounded-lg bg-[var(--color-neon-cyan)]/12 border border-[var(--color-neon-cyan)]/30 shrink-0"
        >
          <Icon className="size-4 text-[var(--color-neon-cyan)]" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold text-white tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-white/60 mt-0.5">{subtitle}</p>
          )}
        </div>
      </header>
      <div>{children}</div>
    </section>
  );
}

function SkeletonState() {
  return (
    <div className="space-y-5">
      <div className="h-64 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/40 animate-pulse" />
      <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-5">
        <div className="h-72 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/40 animate-pulse" />
        <div className="h-72 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/40 animate-pulse" />
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-32 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/40 animate-pulse"
        />
      ))}
    </div>
  );
}

function ConnectGate({ onConnect }: { onConnect: () => void }) {
  return (
    <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/60 p-10 md:p-14 text-center max-w-2xl mx-auto">
      <div className="mx-auto grid place-items-center size-14 rounded-full bg-[var(--color-bg-panel-elevated)] border border-[var(--color-border-subtle)] mb-5">
        <Lock className="size-6 text-[var(--color-neon-cyan)]" />
      </div>
      <h2 className="font-display text-2xl font-bold text-white">
        Sign in to manage settings
      </h2>
      <p className="mt-2 text-white/70 max-w-md mx-auto">
        Your profile, identity, and connected accounts are tied to your wallet
        or social login.
      </p>
      <div className="mt-7">
        <Button size="lg" onClick={onConnect}>
          Connect wallet or social
        </Button>
      </div>
    </div>
  );
}

// ─── Helpers ───────────────────────────────────────────────────────────

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
