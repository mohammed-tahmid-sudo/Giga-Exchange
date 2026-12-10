import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

/**
 * Resolves the backend API base URL.
 *
 * `.env` is the source of truth: EXPO_PUBLIC_API_URL always wins when the app
 * starts/reloads. A URL entered in the app (Profile -> Backend settings, or the
 * button on the login/register screens) is a TEMPORARY session override — it is
 * deliberately NOT persisted, so a bad value can never get stuck across loads.
 *
 * Resolution:
 *   1. Session URL set in the app (not persisted, cleared on reload)
 *   2. On a PRODUCTION WEB build (npm run web): same-origin
 *      (window.location.origin) — the build is served together with an /api
 *      reverse proxy (scripts/serve-web.js) that forwards to
 *      EXPO_PUBLIC_API_URL, so there is no CORS involved.
 *   3. EXPO_PUBLIC_API_URL from the .env file at the project root (baked in
 *      at bundle time) — used by Android/iOS and by `expo start --web`
 *      (dev has no proxy, so it talks to the backend directly).
 *   4. localhost fallback
 *
 * Every value from sources 1 and 3 passes through normalizeUrl() so that
 * "almost right" URLs still work.
 */

/** Key used by older app versions to persist an override. Purged on launch. */
const LEGACY_OVERRIDE_KEY = 'tp.apiOverride.v1';

let overrideUrl: string | null = null;

function clean(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

/**
 * Normalizes a backend URL so "almost right" values still work:
 *  - adds http:// when the scheme is missing (bare host / IP / localhost)
 *  - adds :8000 when an **http://** URL has no explicit port
 *  - https:// URLs are left exactly as written: `https://host` (no port) is
 *    valid — it means TLS on port 443 via `tailscale funnel`, which the
 *    festival backend exposes as https://Alhumdulillah.tail8ec982.ts.net
 *
 * Examples:
 *   Alhumdulillah.tail8ec982.ts.net         -> http://Alhumdulillah.tail8ec982.ts.net:8000
 *   https://Alhumdulillah.tail8ec982.ts.net -> unchanged (Funnel / TLS on 443)
 *   100.64.0.5                              -> http://100.64.0.5:8000
 *   localhost                               -> http://localhost:8000
 */
export function normalizeUrl(raw?: string): string {
  let v = clean(raw ?? '');
  if (!v) return 'http://localhost:8000';
  if (!/^https?:\/\//i.test(v)) v = `http://${v}`;
  const isHttp = /^http:\/\//i.test(v);
  const hasPort = /^https?:\/\/[^/:]+:\d+/i.test(v);
  const hasPath = /^https?:\/\/[^/]+\/./i.test(v);
  if (isHttp && !hasPort && !hasPath) v = `${v}:8000`;
  return v;
}

/** The URL baked into this build (from .env), normalized. */
const ENV_URL = normalizeUrl(process.env.EXPO_PUBLIC_API_URL);

/** The .env URL — the value that always wins after a reload. */
export function getDefaultApiUrl(): string {
  return ENV_URL;
}

/** The URL currently in use (session override if set, otherwise the baked default). */
export function getApiUrl(): string {
  if (overrideUrl) return overrideUrl;
  // Production web builds are served by scripts/serve-web.js, which proxies
  // /api/* to EXPO_PUBLIC_API_URL. Going through the same origin avoids CORS.
  // In dev (`expo start --web`) there is no proxy, so use the .env URL.
  if (
    !__DEV__ &&
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    window.location?.origin
  ) {
    const origin = window.location.origin.replace(/\/+$/, '');
    if (origin.startsWith('http')) return origin;
  }
  return ENV_URL;
}

/** True when a session override is active. */
export function hasApiOverride(): boolean {
  return overrideUrl !== null;
}

/**
 * Drop the override persisted by older app versions. `.env` is authoritative
 * now, so a stale saved URL must never be loaded again. Best-effort.
 */
export async function clearLegacyApiOverride(): Promise<void> {
  overrideUrl = null;
  try {
    await AsyncStorage.removeItem(LEGACY_OVERRIDE_KEY);
  } catch {
    // storage may be unavailable — nothing to migrate then
  }
}

/** Apply a backend URL for the current session only (not persisted). */
export async function saveApiOverride(url: string): Promise<void> {
  overrideUrl = normalizeUrl(url);
}

/** Remove the session override; the next getApiUrl() returns the .env default. */
export async function clearApiOverride(): Promise<void> {
  overrideUrl = null;
}
