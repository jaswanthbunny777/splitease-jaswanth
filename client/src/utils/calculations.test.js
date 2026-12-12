import { calculateMemberBalances, calculateSummary } from './calculations.js';
import { calculateSettlements } from './settlement.js';
import { toPaise } from './currency.js';

// Week 1 & Week 2 core calculation verification (CodGen Aman/Riya/Karan example + custom split & settlement)
const members = [
  { id: 'aman', name: 'Aman' },
  { id: 'riya', name: 'Riya' },
  { id: 'karan', name: 'Karan' },
];

const expenses = [
  {
    id: 'e1',
    description: 'Dinner',
    amountPaise: toPaise(900),
    contributions: [{ memberId: 'aman', amountPaise: toPaise(900) }],
    splitType: 'equal',
    participants: ['aman', 'riya', 'karan'],
  },
  {
    id: 'e2',
    description: 'Snacks',
    amountPaise: toPaise(300),
    contributions: [{ memberId: 'riya', amountPaise: toPaise(300) }],
    splitType: 'equal',
    participants: ['aman', 'riya', 'karan'],
  },
];

const balances = calculateMemberBalances(members, expenses);
const summary = calculateSummary(members, expenses, balances);
const settlements = calculateSettlements(balances);

const getBalance = (id) => balances.find((b) => b.id === id)?.netBalancePaise;

const checks = [
  ['total spending is 120000 paise (Rs 1200)', summary.totalSpendingPaise === 120000],
  ['average share is 40000 paise (Rs 400)', summary.averageSharePaise === 40000],
  ['Aman is owed 50000 paise (Rs 500)', getBalance('aman') === 50000],
  ['Riya owes 10000 paise (Rs 100)', getBalance('riya') === -10000],
  ['Karan owes 40000 paise (Rs 400)', getBalance('karan') === -40000],
  ['settlement suggests 2 transfers totaling Rs 500', settlements.length === 2 && settlements.reduce((s, x) => s + x.amountPaise, 0) === 50000],
];

// Verify partial settlement reduces net balances accurately
const settledBalances = calculateMemberBalances(members, expenses, [
  { id: 's1', fromId: 'karan', toId: 'aman', amountPaise: toPaise(400) },
]);
checks.push([
  'after Karan pays Aman Rs 400, Karan is settled (0) and Aman is owed Rs 100',
  settledBalances.find((b) => b.id === 'karan')?.netBalancePaise === 0 &&
    settledBalances.find((b) => b.id === 'aman')?.netBalancePaise === 10000,
]);

let failed = 0;
for (const [label, ok] of checks) {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + label);
  if (!ok) failed += 1;
}
process.exit(failed ? 1 : 0);
