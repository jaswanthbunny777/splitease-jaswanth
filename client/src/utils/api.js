import { fromPaise, getTodayDateString, toPaise } from './currency.js';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(
  /\/+$/,
  ''
);

async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new Error(
      `Cannot connect to SplitEasy backend at ${API_BASE_URL}. Ensure the Express server and MongoDB are running.`
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.message || `Request failed with status ${response.status}.`;
    throw new Error(message);
  }

  return data;
}

function toDateInputString(rawDate) {
  if (!rawDate) return getTodayDateString();
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return getTodayDateString();
  return parsed.toISOString().slice(0, 10);
}

export function normalizePerson(doc) {
  return {
    id: String(doc._id || doc.id),
    name: doc.name,
  };
}

export function normalizeExpense(doc) {
  const paidById =
    typeof doc.paidBy === 'object' && doc.paidBy !== null
      ? String(doc.paidBy._id || doc.paidBy.id)
      : String(doc.paidBy);

  const amountPaise = toPaise(doc.amount);

  const contributions =
    Array.isArray(doc.contributions) && doc.contributions.length > 0
      ? doc.contributions.map((entry) => ({
          memberId:
            typeof entry.memberId === 'object' && entry.memberId !== null
              ? String(entry.memberId._id || entry.memberId.id)
              : String(entry.memberId),
          amountPaise: toPaise(entry.amount),
        }))
      : [{ memberId: paidById, amountPaise }];

  const participants = Array.isArray(doc.participants)
    ? doc.participants.map((id) =>
        typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id)
      )
    : [];

  return {
    id: String(doc._id || doc.id),
    description: doc.description,
    amountPaise,
    paidBy: paidById,
    paidByName: typeof doc.paidBy === 'object' && doc.paidBy !== null ? doc.paidBy.name : '',
    contributions,
    category: doc.category || 'Other',
    date: toDateInputString(doc.date),
    splitType: doc.splitType === 'custom' ? 'custom' : 'equal',
    participants,
    createdAt: doc.createdAt ? new Date(doc.createdAt).getTime() : Date.now(),
  };
}

export function normalizeSettlement(doc) {
  return {
    id: String(doc._id || doc.id),
    fromId: String(doc.fromId),
    toId: String(doc.toId),
    amountPaise: toPaise(doc.amount),
    date: toDateInputString(doc.date),
    createdAt: doc.createdAt ? new Date(doc.createdAt).getTime() : Date.now(),
  };
}

function serializeExpenseInput(expenseInput) {
  const amountRupees = fromPaise(expenseInput.amountPaise);
  const contributions = Array.isArray(expenseInput.contributions)
    ? expenseInput.contributions.map((c) => ({
        memberId: c.memberId,
        amount: fromPaise(c.amountPaise),
      }))
    : undefined;

  const paidBy =
    expenseInput.paidBy || (contributions && contributions[0]?.memberId) || undefined;

  return {
    description: expenseInput.description,
    amount: amountRupees,
    paidBy,
    date: expenseInput.date,
    category: expenseInput.category,
    splitType: expenseInput.splitType || 'equal',
    contributions,
    participants: Array.isArray(expenseInput.participants) ? expenseInput.participants : [],
  };
}

export async function fetchPeople() {
  const list = await apiRequest('/api/people');
  return Array.isArray(list) ? list.map(normalizePerson) : [];
}

export async function addPersonApi(name) {
  const created = await apiRequest('/api/people', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
  return normalizePerson(created);
}

export async function deletePersonApi(id) {
  return apiRequest(`/api/people/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchExpenses() {
  const list = await apiRequest('/api/expenses');
  return Array.isArray(list) ? list.map(normalizeExpense) : [];
}

export async function createExpenseApi(expenseInput) {
  const created = await apiRequest('/api/expenses', {
    method: 'POST',
    body: JSON.stringify(serializeExpenseInput(expenseInput)),
  });
  return normalizeExpense(created);
}

export async function updateExpenseApi(id, expenseInput) {
  const updated = await apiRequest(`/api/expenses/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(serializeExpenseInput(expenseInput)),
  });
  return normalizeExpense(updated);
}

export async function deleteExpenseApi(id) {
  return apiRequest(`/api/expenses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchGroupState() {
  const state = await apiRequest('/api/group');
  return {
    groupName: typeof state?.groupName === 'string' ? state.groupName : '',
    settlementPayments: Array.isArray(state?.settlementPayments)
      ? state.settlementPayments.map(normalizeSettlement)
      : [],
  };
}

export async function updateGroupNameApi(groupName) {
  const state = await apiRequest('/api/group', {
    method: 'PUT',
    body: JSON.stringify({ groupName }),
  });
  return {
    groupName: typeof state?.groupName === 'string' ? state.groupName : '',
    settlementPayments: Array.isArray(state?.settlementPayments)
      ? state.settlementPayments.map(normalizeSettlement)
      : [],
  };
}

export async function recordSettlementApi({ fromId, toId, amountPaise, date }) {
  const created = await apiRequest('/api/group/settlements', {
    method: 'POST',
    body: JSON.stringify({
      fromId,
      toId,
      amount: fromPaise(amountPaise),
      date,
    }),
  });
  return normalizeSettlement(created);
}

export async function clearExpensesApi() {
  return apiRequest('/api/group/expenses', {
    method: 'DELETE',
  });
}

export async function resetAllDataApi() {
  return apiRequest('/api/group/reset', {
    method: 'POST',
  });
}
