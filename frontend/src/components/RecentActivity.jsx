import { useMemo } from 'react';
import { Clock, ArrowUpRight } from 'lucide-react';
import { formatDisplayDate, formatINR } from '../utils/currency';
import { getExpenseContributions } from '../utils/calculations';
import { CategoryIcon } from './CategoryBadge';

function RecentActivity({ members, expenses, onViewAll }) {
  const memberNameMap = useMemo(() => {
    const map = {};
    members.forEach((member) => {
      map[member.id] = member.name;
    });
    return map;
  }, [members]);

  const recentExpenses = useMemo(() => {
    return [...expenses]
      .sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? 1 : -1;
        return (b.createdAt || 0) - (a.createdAt || 0);
      })
      .slice(0, 5);
  }, [expenses]);

  const formatContributorsSummary = (expense) => {
    const contribs = getExpenseContributions(expense);
    if (contribs.length === 0) return 'Unknown';
    if (contribs.length === 1) {
      return memberNameMap[contribs[0].memberId] || 'Unknown';
    }
    return contribs
      .map((c) => `${memberNameMap[c.memberId] || 'Unknown'} (${formatINR(c.amountPaise)})`)
      .join(', ');
  };

  return (
    <section className="card" aria-label="Recent activity">
      <div className="card-header">
        <div className="card-title-group">
          <span className="card-icon-badge">
            <Clock size={18} />
          </span>
          <div>
            <h2 className="card-title">Recent Activity</h2>
            <p className="card-subtitle">Latest shared payments in this group</p>
          </div>
        </div>

        {expenses.length > 0 && onViewAll && (
          <button type="button" className="text-action-btn" onClick={onViewAll}>
            <span>View all</span>
            <ArrowUpRight size={14} />
          </button>
        )}
      </div>

      {recentExpenses.length === 0 ? (
        <div className="empty-notice">
          <div className="empty-notice-icon">
            <Clock size={20} />
          </div>
          <strong>No recent activity</strong>
          <p>Your latest shared expenses will appear here as soon as you add one.</p>
        </div>
      ) : (
        <div className="activity-list">
          {recentExpenses.map((expense) => (
            <div key={expense.id} className="activity-item">
              <div className="activity-left">
                <CategoryIcon category={expense.category} />
                <div>
                  <div className="activity-title">{expense.description}</div>
                  <div className="activity-meta">
                    Paid by <strong>{formatContributorsSummary(expense)}</strong> •{' '}
                    {expense.category} • {formatDisplayDate(expense.date)}
                  </div>
                </div>
              </div>
              <div className="activity-amount">{formatINR(expense.amountPaise)}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default RecentActivity;
