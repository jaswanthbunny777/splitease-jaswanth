import { useState, useMemo } from 'react';
import { ReceiptText, Trash2, AlertTriangle } from 'lucide-react';
import { formatDisplayDate, formatINR } from '../utils/currency';
import { getExpenseBreakdown } from '../utils/calculations';
import { CategoryIcon, CategoryBadge } from './CategoryBadge';
import ExpenseCard from './ExpenseCard';

function ExpenseList({ members, expenses, onDeleteExpense }) {
  const [expenseToDelete, setExpenseToDelete] = useState(null);

  const memberNameMap = useMemo(() => {
    const map = {};
    members.forEach((member) => {
      map[member.id] = member.name;
    });
    return map;
  }, [members]);

  // Sort newest expenses first (date descending, then createdAt descending)
  const sortedExpenses = useMemo(() => {
    return [...expenses].sort((a, b) => {
      if (a.date !== b.date) {
        return a.date < b.date ? 1 : -1;
      }
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }, [expenses]);

  const formatBreakdown = (expense) => {
    const { contributions, participants, sharesByMember } = getExpenseBreakdown(expense, members);

    const contributorItems = contributions.map((c) => ({
      memberId: c.memberId,
      name: memberNameMap[c.memberId] || 'Unknown',
      amountPaise: c.amountPaise,
    }));

    const shareItems = participants.map((memberId) => ({
      memberId,
      name: memberNameMap[memberId] || 'Unknown',
      amountPaise: sharesByMember[memberId] || 0,
    }));

    const contributorsDisplay =
      contributorItems.length === 1
        ? `${contributorItems[0].name} (${formatINR(contributorItems[0].amountPaise)})`
        : contributorItems
            .map((c) => `${c.name}: ${formatINR(c.amountPaise)}`)
            .join(', ');

    const sharesDisplay = shareItems
      .map((s) => `${s.name}: ${formatINR(s.amountPaise)}`)
      .join(', ');

    return {
      contributorItems,
      shareItems,
      contributorsDisplay,
      sharesDisplay,
    };
  };

  const confirmDelete = () => {
    if (expenseToDelete) {
      onDeleteExpense(expenseToDelete.id);
      setExpenseToDelete(null);
    }
  };

  return (
    <section className="card" aria-label="Expense history">
      <div className="card-header">
        <div className="card-title-group">
          <span className="card-icon-badge">
            <ReceiptText size={18} />
          </span>
          <div>
            <h2 className="card-title">Recorded Expenses</h2>
            <p className="card-subtitle">
              {sortedExpenses.length}{' '}
              {sortedExpenses.length === 1 ? 'transaction' : 'transactions'} • Sorted newest first
            </p>
          </div>
        </div>
      </div>

      {/* Inline Delete Confirmation Banner */}
      {expenseToDelete && (
        <div className="confirm-banner" role="alertdialog" aria-label="Confirm expense deletion">
          <div className="confirm-banner-text">
            <AlertTriangle size={18} />
            <span>
              Delete <strong>{expenseToDelete.description}</strong> (
              {formatINR(expenseToDelete.amountPaise)})? Balances will recalculate immediately.
            </span>
          </div>
          <div className="confirm-banner-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setExpenseToDelete(null)}
            >
              Cancel
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={confirmDelete}>
              Confirm Delete
            </button>
          </div>
        </div>
      )}

      {sortedExpenses.length === 0 ? (
        <div className="empty-notice">
          <div className="empty-notice-icon">
            <ReceiptText size={20} />
          </div>
          <strong>No expenses recorded yet</strong>
          <p>Add your first rent, utility bill, or grocery expense using the form above.</p>
        </div>
      ) : (
        <>
          {/* Desktop Transaction Table */}
          <div className="table-wrapper desktop-only-table">
            <table className="expense-table">
              <thead>
                <tr>
                  <th>Expense</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Contributors (Paid)</th>
                  <th>Split</th>
                  <th>Responsibilities (Shares)</th>
                  <th className="text-right">Total</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {sortedExpenses.map((expense) => {
                  const { contributorItems, shareItems } = formatBreakdown(expense);
                  return (
                    <tr key={expense.id}>
                      <td>
                        <div className="table-expense-cell">
                          <CategoryIcon category={expense.category} />
                          <span className="table-expense-desc">{expense.description}</span>
                        </div>
                      </td>
                      <td>
                        <CategoryBadge category={expense.category} />
                      </td>
                      <td className="text-muted">{formatDisplayDate(expense.date)}</td>
                      <td>
                        <div className="breakdown-chip-list">
                          {contributorItems.map((item) => (
                            <span key={item.memberId} className="payer-chip">
                              {item.name}: {formatINR(item.amountPaise)}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`split-badge ${
                            expense.splitType === 'custom' ? 'custom' : 'equal'
                          }`}
                        >
                          {expense.splitType === 'custom' ? 'Custom' : 'Equal'}
                        </span>
                      </td>
                      <td>
                        <div className="breakdown-chip-list">
                          {shareItems.map((item) => (
                            <span key={item.memberId} className="share-chip">
                              {item.name}: {formatINR(item.amountPaise)}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="text-right amount-cell">
                        {formatINR(expense.amountPaise)}
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          className="icon-btn icon-btn-danger"
                          onClick={() => setExpenseToDelete(expense)}
                          aria-label={`Delete ${expense.description}`}
                          title="Delete expense"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Cards */}
          <div className="mobile-only-cards">
            {sortedExpenses.map((expense) => {
              const { contributorsDisplay, sharesDisplay } = formatBreakdown(expense);
              return (
                <ExpenseCard
                  key={expense.id}
                  expense={expense}
                  contributorsDisplay={contributorsDisplay}
                  sharesDisplay={sharesDisplay}
                  onRequestDelete={setExpenseToDelete}
                />
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

export default ExpenseList;
