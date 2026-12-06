// Shared application constants used across SplitEasy components

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'balances', label: 'Balances' },
  { id: 'settlement', label: 'Settlement' },
  { id: 'settings', label: 'Settings' },
];

export const EXPENSE_CATEGORIES = [
  'Rent',
  'Electricity',
  'Water',
  'Groceries',
  'Internet',
  'Maintenance',
  'Transportation',
  'Entertainment',
  'Other',
];

export const MAX_GROUP_MEMBERS = 6;
export const MIN_GROUP_MEMBERS = 2;

export const STORAGE_KEY = 'spliteasy_app_state_v1';

export const AVATAR_PALETTES = [
  { bg: '#dbeafe', text: '#1d4ed8', border: '#bfdbfe' },
  { bg: '#e0f2fe', text: '#0369a1', border: '#bae6fd' },
  { bg: '#ede9fe', text: '#5b21b6', border: '#ddd6fe' },
  { bg: '#dcfce7', text: '#15803d', border: '#bbf7d0' },
  { bg: '#fef3c7', text: '#b45309', border: '#fde68a' },
  { bg: '#fce7f3', text: '#be185d', border: '#fbcfe8' },
];
