import { Sparkles, Users, Receipt, PlusCircle } from 'lucide-react';

function DashboardHeader({ groupName, memberCount, expenseCount, onAddExpenseClick }) {
  const displayGroup = groupName?.trim() || 'No Group Selected';

  return (
    <section className="hero-banner" aria-label="Welcome summary">
      <div className="hero-content">
        <span className="hero-badge">
          <Sparkles size={14} />
          <span>Active Group: {displayGroup}</span>
        </span>

        <h1 className="hero-title">
          {groupName?.trim() ? `Welcome to ${groupName}!` : 'Welcome to SplitEasy!'}
        </h1>

        <p className="hero-description">
          Manage your shared household rent, utility bills, groceries, and group expenses
          without the confusion.
        </p>

        <div className="hero-meta">
          <span className="hero-meta-chip">
            <Users size={15} />
            <span>
              {memberCount} {memberCount === 1 ? 'Member' : 'Members'}
            </span>
          </span>
          <span className="hero-meta-chip">
            <Receipt size={15} />
            <span>
              {expenseCount} {expenseCount === 1 ? 'Expense' : 'Expenses'} Recorded
            </span>
          </span>
        </div>
      </div>

      <div className="hero-actions">
        <button type="button" className="btn btn-hero" onClick={onAddExpenseClick}>
          <PlusCircle size={18} />
          <span>Add Expense</span>
        </button>
      </div>
    </section>
  );
}

export default DashboardHeader;
