import { useState } from 'react';
import {
  PlusCircle,
  CheckCircle2,
  Users,
  SlidersHorizontal,
  AlertCircle,
  Wallet,
  X,
} from 'lucide-react';
import { EXPENSE_CATEGORIES, MIN_GROUP_MEMBERS } from '../utils/constants';
import { formatINR, getTodayDateString, toPaise } from '../utils/currency';

function ExpenseForm({ groupName, members, onAddExpense, onGoToGroup }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Rent');
  const [date, setDate] = useState(getTodayDateString);

  // Contributor state (independent of expense-sharing selection)
  const [contributorSelection, setContributorSelection] = useState(null);
  const [contributorAmounts, setContributorAmounts] = useState({});
  const [autoFillSingle, setAutoFillSingle] = useState(true);

  // Sharing / split state
  const [splitType, setSplitType] = useState('equal');
  const [customSelection, setCustomSelection] = useState(null);

  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasGroup = groupName.trim().length > 0 || members.length > 0;
  const canAddExpense = hasGroup && members.length >= MIN_GROUP_MEMBERS;

  const memberIds = members.map((m) => m.id);

  // Derive valid selected contributors (defaults to first member)
  const selectedContributorIds =
    contributorSelection === null
      ? memberIds.length > 0
        ? [memberIds[0]]
        : []
      : contributorSelection.filter((id) => memberIds.includes(id));

  // Derive valid selected participants for Custom Split (defaults to all members)
  const selectedParticipants =
    customSelection === null
      ? memberIds
      : customSelection.filter((id) => memberIds.includes(id));

  const expenseAmountPaise = toPaise(amount);

  // Resolve input string for each selected contributor
  const getContributorInputValue = (memberId) => {
    if (
      autoFillSingle &&
      selectedContributorIds.length === 1 &&
      selectedContributorIds[0] === memberId
    ) {
      return amount;
    }
    return contributorAmounts[memberId] ?? '';
  };

  // Compute live total contributions and remaining/excess paise
  const contributorPaiseMap = {};
  let totalContributedPaise = 0;
  selectedContributorIds.forEach((memberId) => {
    const rawVal = getContributorInputValue(memberId);
    const paise = toPaise(rawVal);
    contributorPaiseMap[memberId] = paise > 0 ? paise : 0;
    totalContributedPaise += contributorPaiseMap[memberId];
  });

  const differencePaise = expenseAmountPaise - totalContributedPaise;
  const isContributionMatched =
    expenseAmountPaise > 0 &&
    selectedContributorIds.length > 0 &&
    totalContributedPaise === expenseAmountPaise;

  const handleAmountChange = (value) => {
    setAmount(value);
    setSuccessMessage('');
    if (errors.amount || errors.contributions) {
      setErrors((prev) => ({ ...prev, amount: '', contributions: '' }));
    }
  };

  const toggleContributor = (memberId) => {
    setSuccessMessage('');
    const isSelected = selectedContributorIds.includes(memberId);
    let nextIds;

    if (isSelected) {
      nextIds = selectedContributorIds.filter((id) => id !== memberId);
      setContributorAmounts((prev) => {
        const copy = { ...prev };
        delete copy[memberId];
        return copy;
      });
    } else {
      nextIds = [...selectedContributorIds, memberId];
      // Preserve existing auto-filled single value when expanding from 1 to 2 contributors
      if (autoFillSingle && selectedContributorIds.length === 1) {
        const firstId = selectedContributorIds[0];
        setContributorAmounts((prev) => ({
          ...prev,
          [firstId]: amount,
        }));
      }
    }

    setAutoFillSingle(false);
    setContributorSelection(nextIds);
    if (errors.contributions) {
      setErrors((prev) => ({ ...prev, contributions: '' }));
    }
  };

  const handleContributorAmountChange = (memberId, value) => {
    setSuccessMessage('');
    setAutoFillSingle(false);
    setContributorAmounts((prev) => ({
      ...prev,
      [memberId]: value,
    }));
    if (errors.contributions) {
      setErrors((prev) => ({ ...prev, contributions: '' }));
    }
  };

  const handleFillRemainingForMember = (memberId) => {
    if (expenseAmountPaise <= 0) return;
    const othersTotalPaise = selectedContributorIds.reduce((sum, id) => {
      if (id === memberId) return sum;
      return sum + (contributorPaiseMap[id] || 0);
    }, 0);
    const remainingForThisMember = Math.max(0, expenseAmountPaise - othersTotalPaise);
    const formattedRupees = (remainingForThisMember / 100).toFixed(
      remainingForThisMember % 100 === 0 ? 0 : 2
    );
    setAutoFillSingle(false);
    setContributorAmounts((prev) => ({
      ...prev,
      [memberId]: formattedRupees,
    }));
    if (errors.contributions) {
      setErrors((prev) => ({ ...prev, contributions: '' }));
    }
  };

  const toggleParticipant = (memberId) => {
    setCustomSelection((prev) => {
      const current = prev === null ? memberIds : prev.filter((id) => memberIds.includes(id));
      return current.includes(memberId)
        ? current.filter((id) => id !== memberId)
        : [...current, memberId];
    });
    if (errors.participants) {
      setErrors((prev) => ({ ...prev, participants: '' }));
    }
  };

  const handleSelectAllParticipants = () => {
    const allSelected = memberIds.every((id) => selectedParticipants.includes(id));
    setCustomSelection(allSelected ? [] : memberIds);
    if (errors.participants) {
      setErrors((prev) => ({ ...prev, participants: '' }));
    }
  };

  const activeParticipantIds =
    splitType === 'equal' ? memberIds : selectedParticipants;
  const perPersonPreviewPaise =
    expenseAmountPaise > 0 && activeParticipantIds.length > 0
      ? Math.round(expenseAmountPaise / activeParticipantIds.length)
      : 0;

  const validate = () => {
    const nextErrors = {};
    if (!description.trim()) {
      nextErrors.description = 'Please enter an expense description.';
    }

    if (!amount.trim() || Number.isNaN(Number(amount)) || expenseAmountPaise <= 0) {
      nextErrors.amount = 'Enter a valid amount greater than ₹0.';
    }

    if (!date) {
      nextErrors.date = 'Select an expense date.';
    }

    if (selectedContributorIds.length === 0) {
      nextErrors.contributions = 'Select at least one contributor who paid for this expense.';
    } else if (expenseAmountPaise > 0) {
      const hasInvalidContrib = selectedContributorIds.some((id) => {
        const val = getContributorInputValue(id);
        return !String(val).trim() || Number.isNaN(Number(val)) || toPaise(val) <= 0;
      });
      if (hasInvalidContrib) {
        nextErrors.contributions =
          'Every selected contributor must have a contribution greater than ₹0 (or uncheck them).';
      } else if (totalContributedPaise !== expenseAmountPaise) {
        nextErrors.contributions = `Total contributions (${formatINR(
          totalContributedPaise
        )}) must equal expense amount (${formatINR(expenseAmountPaise)}).`;
      }
    }

    if (splitType === 'custom' && selectedParticipants.length === 0) {
      nextErrors.participants = 'Select at least one participant to share this expense.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setSuccessMessage('');
    setSubmitError('');

    if (!validate()) return;

    const contributions = selectedContributorIds
      .map((memberId) => ({
        memberId,
        amountPaise: contributorPaiseMap[memberId],
      }))
      .filter((c) => c.amountPaise > 0);

    const participants =
      splitType === 'equal'
        ? memberIds
        : members.filter((m) => selectedParticipants.includes(m.id)).map((m) => m.id);

    setIsSubmitting(true);
    const result = await onAddExpense({
      description: description.trim(),
      amountPaise: expenseAmountPaise,
      paidBy: contributions[0]?.memberId,
      contributions,
      category,
      date,
      splitType,
      participants,
    });
    setIsSubmitting(false);

    if (!result?.ok) {
      setSubmitError(result?.error || 'Could not save expense. Please try again.');
      return;
    }

    // Reset form fields cleanly
    setDescription('');
    setAmount('');
    setCategory('Rent');
    setDate(getTodayDateString());
    setContributorSelection(null);
    setContributorAmounts({});
    setAutoFillSingle(true);
    setSplitType('equal');
    setCustomSelection(null);
    setErrors({});
    setSuccessMessage('Expense saved to MongoDB and group balances updated!');
  };

  if (!canAddExpense) {
    return (
      <section className="card" aria-label="Add expense">
        <div className="card-header">
          <div className="card-title-group">
            <span className="card-icon-badge">
              <PlusCircle size={18} />
            </span>
            <div>
              <h2 className="card-title">Add Shared Expense</h2>
              <p className="card-subtitle">Record bills and split them fairly</p>
            </div>
          </div>
        </div>

        <div className="empty-notice">
          <div className="empty-notice-icon">
            <AlertCircle size={20} />
          </div>
          <strong>
            {!hasGroup
              ? 'Create a group first'
              : `Add at least ${MIN_GROUP_MEMBERS} group members`}
          </strong>
          <p>
            {!hasGroup
              ? 'You need an active group with at least 2 members before adding expenses.'
              : 'Expense splitting requires at least 2 members in the group.'}
          </p>
          {onGoToGroup && (
            <button type="button" className="btn btn-primary" onClick={onGoToGroup}>
              <Users size={16} />
              <span>Set Up Group</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  const allParticipantsSelected = memberIds.every((id) => selectedParticipants.includes(id));
  const selectedMemberNames = members
    .filter((m) => selectedParticipants.includes(m.id))
    .map((m) => m.name);

  return (
    <section className="card" aria-label="Add expense">
      <div className="card-header">
        <div className="card-title-group">
          <span className="card-icon-badge">
            <PlusCircle size={18} />
          </span>
          <div>
            <h2 className="card-title">Add Shared Expense</h2>
            <p className="card-subtitle">
              Record single or multiple contributors and choose how the cost is shared
            </p>
          </div>
        </div>
      </div>

      {successMessage && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={17} />
          <span>{successMessage}</span>
        </div>
      )}

      {submitError && (
        <div className="alert alert-warning" role="alert" style={{ marginBottom: '16px' }}>
          <AlertCircle size={17} />
          <span>{submitError}</span>
        </div>
      )}

      <form className="expense-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="form-field form-field-wide">
            <label className="form-label" htmlFor="expense-description">
              Description
            </label>
            <input
              id="expense-description"
              type="text"
              className={`form-input ${errors.description ? 'input-error' : ''}`}
              placeholder="e.g., Monthly Flat Rent, Electricity Bill, Groceries"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setSuccessMessage('');
                if (errors.description) setErrors((prev) => ({ ...prev, description: '' }));
              }}
            />
            {errors.description && <span className="form-error">{errors.description}</span>}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="expense-amount">
              Total Expense Amount (₹)
            </label>
            <input
              id="expense-amount"
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              className={`form-input ${errors.amount ? 'input-error' : ''}`}
              placeholder="e.g., 10000"
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
            />
            {errors.amount && <span className="form-error">{errors.amount}</span>}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="expense-category">
              Category
            </label>
            <select
              id="expense-category"
              className="form-input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="expense-date">
              Date
            </label>
            <input
              id="expense-date"
              type="date"
              className={`form-input ${errors.date ? 'input-error' : ''}`}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (errors.date) setErrors((prev) => ({ ...prev, date: '' }));
              }}
            />
            {errors.date && <span className="form-error">{errors.date}</span>}
          </div>
        </div>

        {/* Multi-Contributor Section */}
        <div className="contributors-box">
          <div className="contributors-header">
            <div>
              <span className="form-label inline-meta">
                <Wallet size={15} />
                <span>Contributors (Who Paid &amp; How Much)</span>
              </span>
              <p className="contributors-subtitle">
                Select one or multiple members who paid toward this expense.
              </p>
            </div>

            {expenseAmountPaise > 0 && (
              <span
                className={`pill ${
                  isContributionMatched
                    ? 'pill-green'
                    : differencePaise > 0
                      ? 'pill-amber'
                      : 'pill-red'
                }`}
              >
                {isContributionMatched
                  ? '✓ Matches expense total'
                  : differencePaise > 0
                    ? `${formatINR(differencePaise)} remaining`
                    : `${formatINR(Math.abs(differencePaise))} excess`}
              </span>
            )}
          </div>

          <div className="participants-checklist">
            {members.map((member) => {
              const isSelected = selectedContributorIds.includes(member.id);
              return (
                <label
                  key={member.id}
                  className={`participant-chip ${isSelected ? 'checked' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleContributor(member.id)}
                  />
                  <span>{member.name}</span>
                </label>
              );
            })}
          </div>

          {selectedContributorIds.length > 0 && (
            <div className="contributor-inputs-list">
              {selectedContributorIds.map((memberId) => {
                const member = members.find((m) => m.id === memberId);
                if (!member) return null;
                const val = getContributorInputValue(memberId);

                return (
                  <div key={memberId} className="contributor-row">
                    <span className="contributor-row-name">{member.name}</span>

                    <div className="contributor-row-controls">
                      <div className="rupee-input-wrap">
                        <span className="rupee-prefix">₹</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          inputMode="decimal"
                          className="form-input form-input-sm rupee-input"
                          placeholder="0"
                          aria-label={`Contribution by ${member.name}`}
                          value={val}
                          onChange={(e) =>
                            handleContributorAmountChange(memberId, e.target.value)
                          }
                        />
                      </div>

                      {expenseAmountPaise > 0 && !isContributionMatched && (
                        <button
                          type="button"
                          className="text-action-btn"
                          onClick={() => handleFillRemainingForMember(memberId)}
                        >
                          Fill Remaining
                        </button>
                      )}

                      {selectedContributorIds.length > 1 && (
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => toggleContributor(memberId)}
                          aria-label={`Remove ${member.name} as contributor`}
                          title="Remove contributor"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              <div className="contribution-summary-bar">
                <span>
                  Total Contributed: <strong>{formatINR(totalContributedPaise)}</strong>
                </span>
                <span>
                  Expense Total: <strong>{formatINR(expenseAmountPaise)}</strong>
                </span>
              </div>
            </div>
          )}

          {errors.contributions && <span className="form-error">{errors.contributions}</span>}
        </div>

        {/* Independent Expense Sharing Selector */}
        <div className="split-section">
          <div className="split-header">
            <span className="form-label">Expense Sharing (Who Bears the Cost)</span>
            {perPersonPreviewPaise > 0 && (
              <span className="split-preview-badge">
                ~{formatINR(perPersonPreviewPaise)} / person ({activeParticipantIds.length}{' '}
                {activeParticipantIds.length === 1 ? 'member' : 'members'})
              </span>
            )}
          </div>

          <div className="split-toggle-grid">
            <button
              type="button"
              className={`split-option-card ${splitType === 'equal' ? 'selected' : ''}`}
              onClick={() => {
                setSplitType('equal');
                setErrors((prev) => ({ ...prev, participants: '' }));
              }}
            >
              <Users size={18} />
              <div>
                <div className="split-option-title">Equal Split</div>
                <div className="split-option-desc">
                  Shared equally among all {members.length} members
                </div>
              </div>
            </button>

            <button
              type="button"
              className={`split-option-card ${splitType === 'custom' ? 'selected' : ''}`}
              onClick={() => setSplitType('custom')}
            >
              <SlidersHorizontal size={18} />
              <div>
                <div className="split-option-title">Custom Split</div>
                <div className="split-option-desc">
                  Choose exactly which members bear this expense
                </div>
              </div>
            </button>
          </div>

          {splitType === 'custom' && (
            <div className="participants-box">
              <div className="participants-box-header">
                <span className="participants-title">
                  Select Participants ({selectedMemberNames.length} of {members.length})
                </span>
                <button
                  type="button"
                  className="text-action-btn"
                  onClick={handleSelectAllParticipants}
                >
                  {allParticipantsSelected ? 'Clear All' : 'Select All'}
                </button>
              </div>

              <div className="participants-checklist">
                {members.map((member) => {
                  const isChecked = selectedParticipants.includes(member.id);
                  return (
                    <label
                      key={member.id}
                      className={`participant-chip ${isChecked ? 'checked' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleParticipant(member.id)}
                      />
                      <span>{member.name}</span>
                    </label>
                  );
                })}
              </div>

              {selectedMemberNames.length > 0 && (
                <p className="participants-summary">
                  Splitting equally among: <strong>{selectedMemberNames.join(', ')}</strong>
                </p>
              )}

              {errors.participants && <span className="form-error">{errors.participants}</span>}
            </div>
          )}
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSubmitting || (expenseAmountPaise > 0 && !isContributionMatched)}
          >
            <PlusCircle size={17} />
            <span>{isSubmitting ? 'Saving Expense...' : 'Add Expense'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}

export default ExpenseForm;
