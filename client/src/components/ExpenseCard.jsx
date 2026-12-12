import { Trash2, Pencil, Calendar, Wallet, Users } from 'lucide-react';
import { formatDisplayDate, formatINR } from '../utils/currency';
import { CategoryIcon, CategoryBadge } from './CategoryBadge';

function ExpenseCard({
  expense,
  contributorsDisplay,
  sharesDisplay,
  onRequestEdit,
  onRequestDelete,
}) {
  return (
    <article className="expense-mobile-card">
      <div className="expense-mobile-top">
        <div className="expense-mobile-title-row">
          <CategoryIcon category={expense.category} />
          <div>
            <h3 className="expense-desc">{expense.description}</h3>
            <div className="expense-mobile-meta">
              <CategoryBadge category={expense.category} />
              <span className="meta-dot">•</span>
              <span className="inline-meta">
                <Calendar size={12} />
                {formatDisplayDate(expense.date)}
              </span>
            </div>
          </div>
        </div>

        <div className="expense-mobile-amount-col">
          <span className="expense-amount">{formatINR(expense.amountPaise)}</span>
          <span className={`split-badge ${expense.splitType === 'custom' ? 'custom' : 'equal'}`}>
            {expense.splitType === 'custom' ? 'Custom' : 'Equal'}
          </span>
        </div>
      </div>

      <div className="expense-mobile-bottom">
        <div className="expense-people-info">
          <span className="inline-meta">
            <Wallet size={13} />
            <span>
              Paid: <strong>{contributorsDisplay}</strong>
            </span>
          </span>
          <span className="inline-meta participants-line">
            <Users size={12} />
            <span>Shares: {sharesDisplay}</span>
          </span>
        </div>

        <div className="action-icon-group">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onRequestEdit(expense)}
            aria-label={`Edit ${expense.description}`}
            title="Edit expense"
          >
            <Pencil size={15} />
          </button>

          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={() => onRequestDelete(expense)}
            aria-label={`Delete ${expense.description}`}
            title="Delete expense"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

export default ExpenseCard;
