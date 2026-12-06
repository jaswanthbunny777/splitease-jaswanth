import { STORAGE_KEY } from './constants.js';

const DEFAULT_STATE = {
  groupName: '',
  members: [],
  expenses: [],
  settlementPayments: [],
};

/**
 * Safely loads persisted SplitEasy state from browser localStorage.
 * Automatically migrates legacy single-payer (`paidBy`) expenses into
 * `contributions` so existing saved user data is never lost.
 */
export function loadAppState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return DEFAULT_STATE;
    }

    const groupName = typeof parsed.groupName === 'string' ? parsed.groupName : '';

    const members = Array.isArray(parsed.members)
      ? parsed.members.filter(
          (m) => m && typeof m.id === 'string' && typeof m.name === 'string' && m.name.trim() !== ''
        )
      : [];

    const validMemberIds = new Set(members.map((m) => m.id));

    const expenses = Array.isArray(parsed.expenses)
      ? parsed.expenses
          .map((e) => {
            if (!e || typeof e !== 'object') return null;
            if (typeof e.id !== 'string' || typeof e.description !== 'string') return null;
            if (!Number.isFinite(e.amountPaise) || e.amountPaise <= 0) return null;

            // Normalize multi-contributor array or migrate legacy paidBy
            let contributions = [];
            if (Array.isArray(e.contributions) && e.contributions.length > 0) {
              contributions = e.contributions
                .filter(
                  (c) =>
                    c &&
                    typeof c.memberId === 'string' &&
                    validMemberIds.has(c.memberId) &&
                    Number.isFinite(c.amountPaise) &&
                    c.amountPaise > 0
                )
                .map((c) => ({
                  memberId: c.memberId,
                  amountPaise: Math.round(c.amountPaise),
                }));
            } else if (typeof e.paidBy === 'string' && validMemberIds.has(e.paidBy)) {
              contributions = [{ memberId: e.paidBy, amountPaise: Math.round(e.amountPaise) }];
            }

            if (contributions.length === 0) return null;

            return {
              ...e,
              contributions,
              splitType: e.splitType === 'custom' ? 'custom' : 'equal',
              participants: Array.isArray(e.participants)
                ? e.participants.filter((id) => validMemberIds.has(id))
                : members.map((m) => m.id),
            };
          })
          .filter(Boolean)
      : [];

    const settlementPayments = Array.isArray(parsed.settlementPayments)
      ? parsed.settlementPayments.filter(
          (p) =>
            p &&
            typeof p === 'object' &&
            typeof p.id === 'string' &&
            validMemberIds.has(p.fromId) &&
            validMemberIds.has(p.toId) &&
            p.fromId !== p.toId &&
            Number.isFinite(p.amountPaise) &&
            p.amountPaise > 0
        )
      : [];

    return {
      groupName,
      members,
      expenses,
      settlementPayments,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

/**
 * Saves SplitEasy application state to browser localStorage.
 */
export function saveAppState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

/**
 * Removes saved SplitEasy data from localStorage.
 */
export function clearAppState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore errors gracefully
  }
}
