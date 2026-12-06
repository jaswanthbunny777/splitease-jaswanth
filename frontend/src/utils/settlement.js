/**
 * Generates minimum-confusion settlement suggestions from a list of member balances.
 *
 * @param {Array} memberBalances
 * @param {'netBalancePaise' | 'baseBalancePaise'} balanceField
 * @returns {Array<{ key: string, pairKey: string, fromId: string, fromName: string, toId: string, toName: string, amountPaise: number }>}
 */
export function calculateSettlements(memberBalances, balanceField = 'netBalancePaise') {
  if (!Array.isArray(memberBalances) || memberBalances.length < 2) {
    return [];
  }

  const creditors = memberBalances
    .filter((member) => (member[balanceField] || 0) > 0)
    .map((member) => ({
      id: member.id,
      name: member.name,
      remainingPaise: member[balanceField],
    }))
    .sort((a, b) => b.remainingPaise - a.remainingPaise);

  const debtors = memberBalances
    .filter((member) => (member[balanceField] || 0) < 0)
    .map((member) => ({
      id: member.id,
      name: member.name,
      remainingPaise: Math.abs(member[balanceField]),
    }))
    .sort((a, b) => b.remainingPaise - a.remainingPaise);

  const suggestions = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];

    const paymentPaise = Math.min(debtor.remainingPaise, creditor.remainingPaise);

    if (paymentPaise > 0 && debtor.id !== creditor.id) {
      const pairKey = `${debtor.id}->${creditor.id}`;
      suggestions.push({
        key: `${pairKey}:${paymentPaise}`,
        pairKey,
        fromId: debtor.id,
        fromName: debtor.name,
        toId: creditor.id,
        toName: creditor.name,
        amountPaise: paymentPaise,
      });
    }

    debtor.remainingPaise -= paymentPaise;
    creditor.remainingPaise -= paymentPaise;

    if (debtor.remainingPaise === 0) {
      debtorIndex += 1;
    }
    if (creditor.remainingPaise === 0) {
      creditorIndex += 1;
    }
  }

  return suggestions;
}

/**
 * Builds the synchronized pairwise obligation ledger combining:
 * - Original obligations from expenses (before settlements)
 * - Completed & partial payments recorded so far
 * - Remaining outstanding obligations after settlements
 *
 * Every row reports:
 * - fromId, fromName (person who owes)
 * - toId, toName (person who receives)
 * - originalAmountPaise
 * - settledAmountPaise
 * - remainingAmountPaise
 * - status ('pending' | 'partial' | 'settled') and statusLabel
 */
export function buildSettlementLedger(memberBalances, settlementPayments = []) {
  if (!Array.isArray(memberBalances) || memberBalances.length < 2) {
    return {
      remainingSettlements: [],
      obligationRows: [],
    };
  }

  const memberNameMap = {};
  memberBalances.forEach((member) => {
    memberNameMap[member.id] = member.name;
  });

  const originalSuggestions = calculateSettlements(memberBalances, 'baseBalancePaise');
  const remainingSettlements = calculateSettlements(memberBalances, 'netBalancePaise');

  const originalByPair = {};
  originalSuggestions.forEach((item) => {
    originalByPair[item.pairKey] = (originalByPair[item.pairKey] || 0) + item.amountPaise;
  });

  const remainingByPair = {};
  remainingSettlements.forEach((item) => {
    remainingByPair[item.pairKey] = (remainingByPair[item.pairKey] || 0) + item.amountPaise;
  });

  const settledByPair = {};
  settlementPayments.forEach((payment) => {
    if (!payment || payment.amountPaise <= 0) return;
    if (!memberNameMap[payment.fromId] || !memberNameMap[payment.toId]) return;
    const pairKey = `${payment.fromId}->${payment.toId}`;
    settledByPair[pairKey] = (settledByPair[pairKey] || 0) + payment.amountPaise;
  });

  // Preserve deterministic order: remaining obligations first, then settled historical pairs
  const orderedPairKeys = [];
  const seenPairs = new Set();

  [...remainingSettlements, ...originalSuggestions].forEach((item) => {
    if (!seenPairs.has(item.pairKey)) {
      seenPairs.add(item.pairKey);
      orderedPairKeys.push(item.pairKey);
    }
  });

  Object.keys(settledByPair).forEach((pairKey) => {
    if (!seenPairs.has(pairKey)) {
      seenPairs.add(pairKey);
      orderedPairKeys.push(pairKey);
    }
  });

  const obligationRows = orderedPairKeys
    .map((pairKey) => {
      const [fromId, toId] = pairKey.split('->');
      const settledAmountPaise = settledByPair[pairKey] || 0;
      const remainingAmountPaise = remainingByPair[pairKey] || 0;
      const baseOriginal = originalByPair[pairKey] || 0;
      const originalAmountPaise = Math.max(baseOriginal, settledAmountPaise + remainingAmountPaise);

      let status = 'pending';
      let statusLabel = 'Pending';

      if (remainingAmountPaise === 0 && settledAmountPaise > 0) {
        status = 'settled';
        statusLabel = 'Fully Settled';
      } else if (remainingAmountPaise > 0 && settledAmountPaise > 0) {
        status = 'partial';
        statusLabel = 'Partially Settled';
      }

      return {
        pairKey,
        fromId,
        fromName: memberNameMap[fromId] || 'Unknown',
        toId,
        toName: memberNameMap[toId] || 'Unknown',
        originalAmountPaise,
        settledAmountPaise,
        remainingAmountPaise,
        status,
        statusLabel,
      };
    })
    .filter((row) => row.originalAmountPaise > 0);

  return {
    remainingSettlements,
    obligationRows,
  };
}

/**
 * Validates whether a requested settlement payment can be safely recorded
 * without causing duplicate processing or negative/overpaid balances.
 */
export function validateSettlementPayment(memberBalances, fromId, toId, amountPaise) {
  if (!fromId || !toId || fromId === toId) {
    return { valid: false, error: 'Payer and receiver must be two different members.' };
  }
  if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
    return { valid: false, error: 'Payment amount must be greater than ₹0.' };
  }

  const payer = memberBalances.find((m) => m.id === fromId);
  const receiver = memberBalances.find((m) => m.id === toId);

  if (!payer || !receiver) {
    return { valid: false, error: 'Selected members are not active in this group.' };
  }

  const payerDebtPaise = Math.max(0, -(payer.netBalancePaise || 0));
  const receiverCreditPaise = Math.max(0, receiver.netBalancePaise || 0);
  const maxAllowedPaise = Math.min(payerDebtPaise, receiverCreditPaise);

  if (maxAllowedPaise <= 0) {
    return {
      valid: false,
      error: 'This balance is already cleared. Duplicate payment was prevented.',
    };
  }

  if (amountPaise > maxAllowedPaise) {
    return {
      valid: false,
      error: 'Payment exceeds the remaining outstanding balance between these members.',
    };
  }

  return { valid: true, error: '' };
}
