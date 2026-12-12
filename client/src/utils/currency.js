import { AVATAR_PALETTES } from './constants.js';

/**
 * Converts a rupee amount (number or numeric string) into integer paise.
 * Using integer paise avoids JavaScript floating-point errors (e.g. 0.1 + 0.2 !== 0.3).
 */
export function toPaise(rupeesInput) {
  const num = typeof rupeesInput === 'string' ? Number(rupeesInput.trim()) : Number(rupeesInput);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

/**
 * Converts integer paise back to a rupee number.
 */
export function fromPaise(paise) {
  return Math.round(paise) / 100;
}

/**
 * Formats an integer paise amount in Indian Rupees (₹) using Indian number grouping.
 * Shows 2 decimal places only when paise is not a whole rupee.
 */
export function formatINR(paise, { showSign = false } = {}) {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  const isNegative = safePaise < 0;
  const absPaise = Math.abs(safePaise);
  const absRupees = absPaise / 100;
  const hasDecimals = absPaise % 100 !== 0;

  const formattedNumber = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(absRupees);

  if (safePaise === 0) {
    return '₹0';
  }

  if (isNegative) {
    return `-₹${formattedNumber}`;
  }

  return showSign ? `+₹${formattedNumber}` : `₹${formattedNumber}`;
}

/**
 * Generates up to 2 uppercase initials from a member's name.
 */
export function getInitials(name) {
  const cleaned = String(name || '').trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Picks a consistent soft color palette for a member avatar.
 */
export function getAvatarPalette(index) {
  return AVATAR_PALETTES[Math.abs(index) % AVATAR_PALETTES.length];
}

/**
 * Generates a unique, collision-resistant ID with a readable prefix.
 */
export function createUniqueId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into a readable Indian date (e.g. 05 Dec 2026).
 */
export function formatDisplayDate(dateString) {
  if (!dateString) return 'No date';
  const parsed = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Returns today's date in YYYY-MM-DD format for <input type="date">.
 */
export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
