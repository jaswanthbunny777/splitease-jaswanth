import { IndianRupee, Scale, CheckCircle2, Clock } from 'lucide-react';
import { formatINR } from '../utils/currency';

function SummaryCards({ summary }) {
  const {
    totalSpendingPaise,
    totalExpensesCount,
    averageSharePaise,
    hasCustomSplits,
    outstandingBalancePaise,
    totalSettledPaise,
    completedPaymentsCount,
    clearedObligationsCount,
    pendingObligationsCount,
  } = summary;

  return (
    <section className="grid-4" aria-label="Dashboard summary">
      <article className="stat-card">
        <div className="stat-top">
          <span className="stat-label">Total Expenses</span>
          <span className="card-icon-badge">
            <IndianRupee size={18} />
          </span>
        </div>
        <div className="stat-value">{formatINR(totalSpendingPaise)}</div>
        <span className="stat-hint">
          {totalExpensesCount === 0
            ? 'No expenses recorded yet'
            : `${totalExpensesCount} ${totalExpensesCount === 1 ? 'entry' : 'entries'} • Avg ${formatINR(
                averageSharePaise
              )}/person${hasCustomSplits ? ' (equal ref)' : ''}`}
        </span>
      </article>

      <article className="stat-card">
        <div className="stat-top">
          <span className="stat-label">Outstanding Balances</span>
          <span className="card-icon-badge">
            <Scale size={18} />
          </span>
        </div>
        <div className="stat-value">{formatINR(outstandingBalancePaise)}</div>
        <span className="stat-hint">
          {totalExpensesCount === 0
            ? 'Add expenses to calculate'
            : outstandingBalancePaise === 0
              ? 'All group dues settled'
              : 'Remaining amount to be settled'}
        </span>
      </article>

      <article className="stat-card">
        <div className="stat-top">
          <span className="stat-label">Completed Settlements</span>
          <span className="card-icon-badge icon-badge-green">
            <CheckCircle2 size={18} />
          </span>
        </div>
        <div className="stat-value">{formatINR(totalSettledPaise)}</div>
        <span className="stat-hint">
          {completedPaymentsCount === 0
            ? 'No settlements recorded yet'
            : `${completedPaymentsCount} ${
                completedPaymentsCount === 1 ? 'payment' : 'payments'
              } • ${clearedObligationsCount} cleared`}
        </span>
      </article>

      <article className="stat-card">
        <div className="stat-top">
          <span className="stat-label">Pending Settlements</span>
          <span className="card-icon-badge icon-badge-amber">
            <Clock size={18} />
          </span>
        </div>
        <div className="stat-value">{pendingObligationsCount}</div>
        <span className="stat-hint">
          {pendingObligationsCount === 0
            ? 'No pending dues'
            : `${formatINR(outstandingBalancePaise)} awaiting payment`}
        </span>
      </article>
    </section>
  );
}

export default SummaryCards;
