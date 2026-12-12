import { useState, useMemo } from 'react';
import {
  ReceiptText,
  Trash2,
  Pencil,
  AlertTriangle,
  CheckCircle2,
  ArrowUpDown,
  X,
} from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../utils/constants';
import { formatDisplayDate, formatINR, fromPaise, toPaise } from '../utils/currency';
import { getExpenseBreakdown } from '../utils/calculations';
import { CategoryIcon, CategoryBadge } from './CategoryBadge';
import ExpenseCard from './ExpenseCard';

function ExpenseList({ members, expenses, onUpdateExpense, onDeleteExpense }) {
  const [sortOrder, setSortOrder] = useState('newest');
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [listError, setListError] = useState('');
  const [listSuccess, setListSuccess] = useState('');

  // Edit expense state (PUT /api/expenses/:id)
  const [editingExpense, setEditingExpense] = useState(null);
  const [editDescription, setEditDescription] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editPaidBy, setEditPaidBy] = useState('');
  const [editCategory, setEditCategory] = useState('Other');
  const [editDate, setEditDate] = useState('');
  const [editSplitType, setEditSplitType] = useState('equal');
  const [editParticipants, setEditParticipants] = useState([]);
  const [editError, setEditError] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const memberNameMap = useMemo(() => {
    const map = {};
    members.forEach((member) => {
      map[member.id] = member.name;
    });
    return map;
  }, [members]);

  // Sort expenses by date (newest-first by default, toggleable to oldest-first)
  const sortedExpenses = useMemo(() => {
    return [...expenses].sort((a, b) => {
      if (a.date !== b.date) {
        return sortOrder === 'newest'
          ? a.date < b.date
            ? 1
            : -1
          : a.date > b.date
            ? 1
            : -1;
      }
      return sortOrder === 'newest'
        ? (b.createdAt || 0) - (a.createdAt || 0)
        : (a.createdAt || 0) - (b.createdAt || 0);
    });
  }, [expenses, sortOrder]);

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

  const openEditForm = (expense) => {
    setExpenseToDelete(null);
    setListError('');
    setListSuccess('');
    setEditError('');

    const primaryPayer =
      expense.paidBy || expense.contributions?.[0]?.memberId || members[0]?.id || '';
    const amountNum = fromPaise(expense.amountPaise);
    const activeParticipants =
      Array.isArray(expense.participants) && expense.participants.length > 0
        ? expense.participants
        : members.map((m) => m.id);

    setEditingExpense(expense);
    setEditDescription(expense.description);
    setEditAmount(String(amountNum));
    setEditPaidBy(primaryPayer);
    setEditCategory(expense.category || 'Other');
    setEditDate(expense.date || '');
    setEditSplitType(expense.splitType === 'custom' ? 'custom' : 'equal');
    setEditParticipants(activeParticipants);
  };

  const cancelEdit = () => {
    setEditingExpense(null);
    setEditError('');
  };

  const toggleEditParticipant = (memberId) => {
    setEditParticipants((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    if (!editingExpense || isSavingEdit) return;

    setEditError('');
    const trimmedDesc = editDescription.trim();
    const amountPaise = toPaise(editAmount);

    if (!trimmedDesc) {
      setEditError('Please enter an expense description.');
      return;
    }
    if (!String(editAmount).trim() || Number.isNaN(Number(editAmount)) || amountPaise <= 0) {
      setEditError('Enter a valid amount greater than ₹0.');
      return;
    }
    if (!editPaidBy) {
      setEditError('Select who paid for this expense.');
      return;
    }
    if (!editDate) {
      setEditError('Select an expense date.');
      return;
    }
    if (editSplitType === 'custom' && editParticipants.length === 0) {
      setEditError('Select at least one participant for a custom split.');
      return;
    }

    const participants =
      editSplitType === 'equal' ? members.map((m) => m.id) : editParticipants;

    setIsSavingEdit(true);
    const result = await onUpdateExpense(editingExpense.id, {
      description: trimmedDesc,
      amountPaise,
      paidBy: editPaidBy,
      contributions: [{ memberId: editPaidBy, amountPaise }],
      category: editCategory,
      date: editDate,
      splitType: editSplitType,
      participants,
    });
    setIsSavingEdit(false);

    if (!result?.ok) {
      setEditError(result?.error || 'Could not update expense.');
      return;
    }

    setEditingExpense(null);
    setListSuccess(`Updated "${trimmedDesc}" and recalculated balances.`);
  };

  const confirmDelete = async () => {
    if (!expenseToDelete || isDeleting) return;
    setListError('');
    setListSuccess('');
    setIsDeleting(true);
    const result = await onDeleteExpense(expenseToDelete.id);
    setIsDeleting(false);

    if (!result?.ok) {
      setListError(result?.error || 'Could not delete expense.');
      return;
    }

    if (editingExpense?.id === expenseToDelete.id) {
      setEditingExpense(null);
    }
    setListSuccess(`Deleted "${expenseToDelete.description}".`);
    setExpenseToDelete(null);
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
              {sortedExpenses.length === 1 ? 'transaction' : 'transactions'} •{' '}
              {sortOrder === 'newest' ? 'Sorted newest first' : 'Sorted oldest first'}
            </p>
          </div>
        </div>

        {sortedExpenses.length > 0 && (
          <div className="sort-control">
            <ArrowUpDown size={14} className="text-muted" aria-hidden="true" />
            <label htmlFor="expense-sort-select" className="sr-only">
              Sort expenses by date
            </label>
            <select
              id="expense-sort-select"
              className="form-input form-input-sm sort-select"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        )}
      </div>

      {listSuccess && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={17} />
          <span>{listSuccess}</span>
          <button
            type="button"
            className="alert-close"
            onClick={() => setListSuccess('')}
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {listError && (
        <div className="alert alert-warning" role="alert" style={{ marginBottom: '16px' }}>
          <AlertTriangle size={17} />
          <span>{listError}</span>
        </div>
      )}

      {/* Inline Edit Expense Panel (PUT /api/expenses/:id) */}
      {editingExpense && (
        <form
          className="edit-expense-panel"
          onSubmit={handleEditSubmit}
          noValidate
          aria-label="Edit expense"
        >
          <div className="edit-panel-header">
            <h3>Edit Expense: {editingExpense.description}</h3>
            <button
              type="button"
              className="icon-btn"
              onClick={cancelEdit}
              disabled={isSavingEdit}
              aria-label="Close edit form"
            >
              <X size={16} />
            </button>
          </div>

          {editError && (
            <div className="alert alert-warning" role="alert" style={{ marginBottom: '12px' }}>
              <AlertTriangle size={16} />
              <span>{editError}</span>
            </div>
          )}

          <div className="form-grid">
            <div className="form-field form-field-wide">
              <label className="form-label" htmlFor="edit-expense-description">
                Description
              </label>
              <input
                id="edit-expense-description"
                type="text"
                className="form-input"
                value={editDescription}
                disabled={isSavingEdit}
                onChange={(e) => setEditDescription(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="edit-expense-amount">
                Amount (₹)
              </label>
              <input
                id="edit-expense-amount"
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                className="form-input"
                value={editAmount}
                disabled={isSavingEdit}
                onChange={(e) => setEditAmount(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="edit-expense-paid-by">
                Paid By
              </label>
              <select
                id="edit-expense-paid-by"
                className="form-input"
                value={editPaidBy}
                disabled={isSavingEdit}
                onChange={(e) => setEditPaidBy(e.target.value)}
              >
                <option value="">Select member...</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="edit-expense-category">
                Category
              </label>
              <select
                id="edit-expense-category"
                className="form-input"
                value={editCategory}
                disabled={isSavingEdit}
                onChange={(e) => setEditCategory(e.target.value)}
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="edit-expense-date">
                Date
              </label>
              <input
                id="edit-expense-date"
                type="date"
                className="form-input"
                value={editDate}
                disabled={isSavingEdit}
                onChange={(e) => setEditDate(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="edit-expense-split">
                Split Type
              </label>
              <select
                id="edit-expense-split"
                className="form-input"
                value={editSplitType}
                disabled={isSavingEdit}
                onChange={(e) => setEditSplitType(e.target.value)}
              >
                <option value="equal">Equal Split (All Members)</option>
                <option value="custom">Custom Split (Selected)</option>
              </select>
            </div>
          </div>

          {editSplitType === 'custom' && (
            <div className="participants-box" style={{ marginTop: '12px' }}>
              <div className="participants-box-header">
                <span className="participants-title">Select Participants</span>
              </div>
              <div className="participants-checklist">
                {members.map((member) => {
                  const isChecked = editParticipants.includes(member.id);
                  return (
                    <label
                      key={member.id}
                      className={`participant-chip ${isChecked ? 'checked' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={isSavingEdit}
                        onChange={() => toggleEditParticipant(member.id)}
                      />
                      <span>{member.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="confirm-banner-actions" style={{ marginTop: '14px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={cancelEdit}
              disabled={isSavingEdit}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={isSavingEdit}>
              {isSavingEdit ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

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
              disabled={isDeleting}
              onClick={() => setExpenseToDelete(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={isDeleting}
              onClick={confirmDelete}
            >
              {isDeleting ? 'Deleting...' : 'Confirm Delete'}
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
                  <th className="text-right">Actions</th>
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
                        <div className="action-icon-group action-icon-group-right">
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => openEditForm(expense)}
                            aria-label={`Edit ${expense.description}`}
                            title="Edit expense"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            onClick={() => {
                              setEditingExpense(null);
                              setExpenseToDelete(expense);
                            }}
                            aria-label={`Delete ${expense.description}`}
                            title="Delete expense"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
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
                  onRequestEdit={openEditForm}
                  onRequestDelete={(item) => {
                    setEditingExpense(null);
                    setExpenseToDelete(item);
                  }}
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
