/**
 * Splits an integer paise amount evenly across an ordered list of participant IDs.
 * Any leftover paise (amountPaise % count) is distributed +1 paisa each to the first
 * `remainder` participants deterministically so the sum always equals amountPaise.
 *
 * @param {number} amountPaise - Total expense amount in integer paise
 * @param {string[]} participantIds - Ordered array of participating member IDs
 * @returns {Record<string, number>} Map of memberId -> share in integer paise
 */
export function splitAmountInPaise(amountPaise, participantIds) {
  const shares = {};
  if (!Array.isArray(participantIds) || participantIds.length === 0 || amountPaise <= 0) {
    return shares;
  }

  const count = participantIds.length;
  const baseShare = Math.floor(amountPaise / count);
  const remainder = amountPaise % count;

  participantIds.forEach((memberId, index) => {
    shares[memberId] = baseShare + (index < remainder ? 1 : 0);
  });

  return shares;
}

/**
 * Normalizes contributors for an expense, supporting both multi-contributor
 * `contributions` arrays and legacy single-payer `paidBy` records.
 *
 * @param {object} expense
 * @param {Set<string>} [validMemberIds]
 * @returns {{ memberId: string, amountPaise: number }[]}
 */
export function getExpenseContributions(expense, validMemberIds) {
  if (!expense || typeof expense !== 'object') return [];

  if (Array.isArray(expense.contributions) && expense.contributions.length > 0) {
    return expense.contributions
      .filter((entry) => {
        if (!entry || typeof entry.memberId !== 'string') return false;
        if (!Number.isFinite(entry.amountPaise) || entry.amountPaise <= 0) return false;
        return validMemberIds ? validMemberIds.has(entry.memberId) : true;
      })
      .map((entry) => ({
        memberId: entry.memberId,
        amountPaise: Math.round(entry.amountPaise),
      }));
  }

  if (typeof expense.paidBy === 'string' && expense.amountPaise > 0) {
    if (!validMemberIds || validMemberIds.has(expense.paidBy)) {
      return [
        {
          memberId: expense.paidBy,
          amountPaise: Math.round(expense.amountPaise),
        },
      ];
    }
  }

  return [];
}

/**
 * Returns the valid participant IDs responsible for bearing an expense.
 */
export function getExpenseParticipantIds(expense, members) {
  const validMemberIds = new Set(members.map((member) => member.id));
  const rawParticipants =
    Array.isArray(expense?.participants) && expense.participants.length > 0
      ? expense.participants
      : members.map((member) => member.id);

  return rawParticipants.filter((id) => validMemberIds.has(id));
}

/**
 * Computes per-member contributions and per-member responsibility shares
 * for a single expense. Used by ExpenseList/ExpenseCard and balance totals
 * so UI breakdown and calculation math share one source of truth.
 */
export function getExpenseBreakdown(expense, members) {
  const validMemberIds = new Set(members.map((member) => member.id));
  const contributions = getExpenseContributions(expense, validMemberIds);
  const participants = getExpenseParticipantIds(expense, members);
  const sharesByMember = splitAmountInPaise(Number(expense.amountPaise) || 0, participants);

  return {
    contributions,
    participants,
    sharesByMember,
  };
}

/**
 * Calculates individual member balances in integer paise using a single source of truth:
 *
 * - baseBalancePaise = totalPaidPaise - actualSharePaise
 * - netBalancePaise  = baseBalancePaise + outgoingSettledPaise - incomingSettledPaise
 *
 * Note:
 * - Positive netBalancePaise (> 0): Member should still receive money ("You are owed")
 * - Negative netBalancePaise (< 0): Member still owes money ("You owe")
 * - Zero netBalancePaise (=== 0): Member is settled ("Settled")
 */
export function calculateMemberBalances(members, expenses, settlementPayments = []) {
  const paidMap = {};
  const shareMap = {};
  const outgoingSettledMap = {};
  const incomingSettledMap = {};

  members.forEach((member) => {
    paidMap[member.id] = 0;
    shareMap[member.id] = 0;
    outgoingSettledMap[member.id] = 0;
    incomingSettledMap[member.id] = 0;
  });

  const validMemberIds = new Set(members.map((member) => member.id));

  expenses.forEach((expense) => {
    const amountPaise = Number(expense.amountPaise) || 0;
    if (amountPaise <= 0) return;

    // 1. Add actual contributions (supports multiple contributors + legacy paidBy)
    const contributions = getExpenseContributions(expense, validMemberIds);
    contributions.forEach(({ memberId, amountPaise: contribPaise }) => {
      paidMap[memberId] = (paidMap[memberId] || 0) + contribPaise;
    });

    // 2. Add expense responsibilities based on selected participants
    const participants = getExpenseParticipantIds(expense, members);
    if (participants.length === 0) return;

    const perExpenseShares = splitAmountInPaise(amountPaise, participants);
    Object.entries(perExpenseShares).forEach(([memberId, sharePaise]) => {
      shareMap[memberId] = (shareMap[memberId] || 0) + sharePaise;
    });
  });

  // 3. Apply completed (and partial) settlement payments
  if (Array.isArray(settlementPayments)) {
    settlementPayments.forEach((payment) => {
      if (!payment || typeof payment !== 'object') return;
      const amountPaise = Math.round(Number(payment.amountPaise) || 0);
      if (amountPaise <= 0) return;
      if (!validMemberIds.has(payment.fromId) || !validMemberIds.has(payment.toId)) return;
      if (payment.fromId === payment.toId) return;

      outgoingSettledMap[payment.fromId] += amountPaise;
      incomingSettledMap[payment.toId] += amountPaise;
    });
  }

  return members.map((member, index) => {
    const totalPaidPaise = paidMap[member.id] || 0;
    const actualSharePaise = shareMap[member.id] || 0;
    const baseBalancePaise = totalPaidPaise - actualSharePaise;
    const outgoingSettledPaise = outgoingSettledMap[member.id] || 0;
    const incomingSettledPaise = incomingSettledMap[member.id] || 0;
    const netBalancePaise = baseBalancePaise + outgoingSettledPaise - incomingSettledPaise;

    let status = 'settled';
    let statusLabel = 'Settled';
    if (netBalancePaise > 0) {
      status = 'owed';
      statusLabel = 'You are owed';
    } else if (netBalancePaise < 0) {
      status = 'owe';
      statusLabel = 'You owe';
    }

    return {
      ...member,
      avatarIndex: index,
      totalPaidPaise,
      actualSharePaise,
      baseBalancePaise,
      outgoingSettledPaise,
      incomingSettledPaise,
      netBalancePaise,
      status,
      statusLabel,
    };
  });
}

/**
 * Calculates synchronized dashboard & balance summary metrics in integer paise.
 */
export function calculateSummary(
  members,
  expenses,
  memberBalances = [],
  obligationRows = [],
  settlementPayments = []
) {
  const totalSpendingPaise = expenses.reduce((sum, expense) => sum + (expense.amountPaise || 0), 0);
  const totalExpensesCount = expenses.length;
  const memberCount = members.length;
  const averageSharePaise = memberCount > 0 ? Math.round(totalSpendingPaise / memberCount) : 0;
  const hasCustomSplits = expenses.some((expense) => expense.splitType === 'custom');

  const outstandingBalancePaise = memberBalances.reduce(
    (sum, member) => sum + Math.max(0, member.netBalancePaise || 0),
    0
  );

  const totalSettledPaise = settlementPayments.reduce(
    (sum, payment) => sum + (payment.amountPaise || 0),
    0
  );

  const clearedObligationsCount = obligationRows.filter((row) => row.status === 'settled').length;
  const pendingObligationsCount = obligationRows.filter(
    (row) => row.remainingAmountPaise > 0
  ).length;
  const completedPaymentsCount = settlementPayments.length;

  return {
    totalSpendingPaise,
    totalExpensesCount,
    memberCount,
    averageSharePaise,
    hasCustomSplits,
    outstandingBalancePaise,
    totalSettledPaise,
    clearedObligationsCount,
    pendingObligationsCount,
    completedPaymentsCount,
  };
}
