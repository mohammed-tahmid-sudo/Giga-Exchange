const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Group an integer with thousands separators. */
function group(n: string): string {
  return n.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Format minor units (cents) as a Taka amount, e.g. 100000 -> "৳1,000.00".
 */
export function formatTaka(cents: number, withSymbol = true): string {
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const major = group(String(Math.floor(abs / 100)));
  const minor = String(abs % 100).padStart(2, '0');
  const body = `${major}.${minor}`;
  return `${negative ? '-' : ''}${withSymbol ? '৳' : ''}${body}`;
}

/** Format an amount string like "25.50" as "৳25.50". */
export function formatAmount(amount: string | number, withSymbol = true): string {
  const value = typeof amount === 'number' ? amount * 100 : Math.round(parseFloat(amount) * 100);
  if (!Number.isFinite(value)) return withSymbol ? '৳0.00' : '0.00';
  return formatTaka(value, withSymbol);
}

/** "+15550000001" -> "+15550000001" (kept as-is; used for display chips). */
export function prettyPhone(phone: string): string {
  return phone || '';
}

/** Format an ISO timestamp like "2026-12-07T18:47:03Z" -> "07 Dec, 6:47 PM". */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = String(d.getDate()).padStart(2, '0');
  const month = MONTHS[d.getMonth()] || '';
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${day} ${month}, ${hours}:${minutes} ${ampm}`;
}

/** "2026-12-07T18:47:03Z" -> "7 Dec 2026" */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** The one and only phone rule: exactly 11 digits, starting with 01. */
export const PHONE_HINT = 'Enter an 11-digit number starting with 01';

/**
 * Normalize a phone input. Valid numbers are exactly 11 digits beginning
 * with 01 (e.g. 01712345678). Returns "+01712345678" or null when invalid.
 */
export function normalizePhone(raw: string): string | null {
  let value = (raw || '').trim();
  if (!value) return null;
  if (value.startsWith('+')) value = value.slice(1);
  value = value.replace(/[\s\-().]/g, '');
  if (!/^01\d{9}$/.test(value)) return null;
  return `+${value}`;
}

/** Quick client-side check mirroring the backend rule (>= 8 chars). */
export function validatePassword(pw: string): string | null {
  if (!pw) return 'Password is required';
  if (pw.length < 8) return 'Password must be at least 8 characters long';
  return null;
}

/** Validate a transfer amount string ("10", "10.5", "10.55"). */
export function validateAmount(raw: string): string | null {
  const value = (raw || '').trim();
  if (!value) return 'Amount is required';
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return 'Enter a valid amount (max 2 decimal places)';
  if (parseFloat(value) <= 0) return 'Amount must be greater than zero';
  return null;
}

/** Generate a client-side idempotency key for transfers. */
export function makeIdempotencyKey(): string {
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
