"use client";

import { useEffect, useState } from "react";

const STORAGE = {
  picture: "g3mx_profile_picture",
  username: "g3mx_username",
  pictureSource: "g3mx_picture_source",
} as const;

/**
 * Custom event broadcast whenever the Settings page writes profile prefs.
 * The browser's `storage` event only fires cross-tab, so we use this for
 * same-tab updates (UserMenu reflecting changes from the Settings page).
 */
const PROFILE_UPDATED = "g3mx:profile-updated";

/**
 * Which source the user has chosen for their displayed profile picture.
 *  - "custom"   = file uploaded via the camera button in the hero
 *  - "twitter"  = use the X / Twitter OAuth avatar from their Privy account
 *  - "discord"  = use the Discord OAuth avatar
 *  - "google"   = use the Google OAuth avatar
 *  - "github"   = use the GitHub OAuth avatar
 *
 * Defaults to "custom" so existing uploaders see no behaviour change.
 */
export type PictureSource =
  | "custom"
  | "twitter"
  | "discord"
  | "google"
  | "github";

export interface ProfilePrefs {
  /** Data URL or null when no custom picture is uploaded. */
  pictureUrl: string | null;
  /** Custom display name set in Settings, or null when unset. */
  username: string | null;
  /** Which provider's avatar the user wants displayed. */
  pictureSource: PictureSource;
}

function readPrefs(): ProfilePrefs {
  if (typeof window === "undefined") {
    return { pictureUrl: null, username: null, pictureSource: "custom" };
  }
  try {
    const pictureUrl = window.localStorage.getItem(STORAGE.picture);
    const usernameRaw = window.localStorage.getItem(STORAGE.username);
    const username = usernameRaw && usernameRaw.trim() ? usernameRaw : null;
    const sourceRaw = window.localStorage.getItem(STORAGE.pictureSource);
    const pictureSource: PictureSource = isPictureSource(sourceRaw)
      ? sourceRaw
      : "custom";
    return { pictureUrl, username, pictureSource };
  } catch {
    return { pictureUrl: null, username: null, pictureSource: "custom" };
  }
}

function isPictureSource(value: string | null): value is PictureSource {
  return (
    value === "custom" ||
    value === "twitter" ||
    value === "discord" ||
    value === "google" ||
    value === "github"
  );
}

/**
 * Reads the user's saved profile picture, username, and picture-source from
 * localStorage. Re-renders when any of them changes, whether from this tab
 * (custom event) or another tab (storage event).
 */
export function useProfilePrefs(): ProfilePrefs {
  const [prefs, setPrefs] = useState<ProfilePrefs>(() => ({
    pictureUrl: null,
    username: null,
    pictureSource: "custom",
  }));

  useEffect(() => {
    setPrefs(readPrefs());

    function onSameTab() {
      setPrefs(readPrefs());
    }
    function onCrossTab(e: StorageEvent) {
      if (
        e.key === STORAGE.picture ||
        e.key === STORAGE.username ||
        e.key === STORAGE.pictureSource ||
        e.key === null
      ) {
        setPrefs(readPrefs());
      }
    }
    window.addEventListener(PROFILE_UPDATED, onSameTab);
    window.addEventListener("storage", onCrossTab);
    return () => {
      window.removeEventListener(PROFILE_UPDATED, onSameTab);
      window.removeEventListener("storage", onCrossTab);
    };
  }, []);

  return prefs;
}

/**
 * Called by the Settings page after it writes to localStorage so that other
 * components in the same tab pick up the change immediately.
 */
export function broadcastProfileUpdated(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PROFILE_UPDATED));
}

/**
 * Persists the user's chosen picture source. Settings UI calls this when the
 * user picks a different OAuth avatar (or "custom"), then broadcasts so the
 * banner and navbar avatar both refresh instantly.
 */
export function setPictureSourcePref(source: PictureSource): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE.pictureSource, source);
    broadcastProfileUpdated();
  } catch {
    // ignore — storage quota / private mode
  }
}

/**
 * Shape we read from `privyUser.linkedAccounts[i]`. Privy exposes provider-
 * specific shortcuts on `privyUser.twitter`, `.discord`, etc, but the actual
 * field names vary per provider, so we accept either casing.
 */
interface OAuthAccountLike {
  profilePictureUrl?: string | null;
  profile_picture_url?: string | null;
  username?: string | null;
}

interface PrivyUserLike {
  twitter?: OAuthAccountLike | null;
  discord?: OAuthAccountLike | null;
  google?: OAuthAccountLike | null;
  github?: OAuthAccountLike | null;
}

function oauthPictureUrl(account: OAuthAccountLike | null | undefined): string | null {
  if (!account) return null;
  return account.profilePictureUrl ?? account.profile_picture_url ?? null;
}

/**
 * Picture URL options the user can pick from, given their currently linked
 * OAuth providers. Always includes "custom" so the upload button still works.
 *
 * Components render this list as a radio group in Settings.
 */
export interface PictureOption {
  source: PictureSource;
  label: string;
  url: string | null;
}

export function listPictureOptions(
  privyUser: unknown,
  customPicture: string | null,
): PictureOption[] {
  const user = (privyUser ?? {}) as PrivyUserLike;
  return [
    { source: "custom", label: "Custom upload", url: customPicture },
    { source: "twitter", label: "X", url: oauthPictureUrl(user.twitter) },
    { source: "discord", label: "Discord", url: oauthPictureUrl(user.discord) },
    { source: "google", label: "Google", url: oauthPictureUrl(user.google) },
    { source: "github", label: "GitHub", url: oauthPictureUrl(user.github) },
  ];
}

/**
 * Resolves the picture URL that should actually be displayed, given the
 * user's source preference + the available OAuth avatars from Privy. Falls
 * back to the next available source if the preferred one isn't linked
 * (e.g. user picked "twitter" then unlinked their X account).
 */
export function resolveDisplayPicture(
  source: PictureSource,
  customPicture: string | null,
  privyUser: unknown,
): string | null {
  const user = (privyUser ?? {}) as PrivyUserLike;
  switch (source) {
    case "custom":
      return customPicture ?? oauthPictureUrl(user.twitter) ?? oauthPictureUrl(user.discord) ?? null;
    case "twitter":
      return oauthPictureUrl(user.twitter) ?? customPicture ?? null;
    case "discord":
      return oauthPictureUrl(user.discord) ?? customPicture ?? null;
    case "google":
      return oauthPictureUrl(user.google) ?? customPicture ?? null;
    case "github":
      return oauthPictureUrl(user.github) ?? customPicture ?? null;
    default:
      return customPicture ?? null;
  }
}

