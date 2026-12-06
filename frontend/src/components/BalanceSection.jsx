import { Scale, Users, ArrowRight } from 'lucide-react';
import { MIN_GROUP_MEMBERS } from '../utils/constants';
import { formatINR } from '../utils/currency';
import BalanceCard from './BalanceCard';

function BalanceSection({ memberBalances, obligationRows = [], expenseCount }) {
  return (
    <section className="card" aria-label="Individual balances">
      <div className="card-header">
        <div className="card-title-group">
          <span className="card-icon-badge">
            <Scale size={18} />
          </span>
          <div>
            <h2 className="card-title">Individual Balances &amp; Dues</h2>
            <p className="card-subtitle">
              Net Balance = Contributions − Responsibility + Paid Settlements − Received Settlements
            </p>
          </div>
        </div>
      </div>

      {memberBalances.length < MIN_GROUP_MEMBERS ? (
        <div className="empty-notice">
          <div className="empty-notice-icon">
            <Users size={20} />
          </div>
          <strong>Add at least {MIN_GROUP_MEMBERS} group members</strong>
          <p>
            Individual contributions, responsibilities, and net balances appear once your group has
            2+ members.
          </p>
        </div>
      ) : (
        <>
          <div className="balances-grid">
            {memberBalances.map((memberBalance) => (
              <BalanceCard key={memberBalance.id} memberBalance={memberBalance} />
            ))}
          </div>

          {obligationRows.length > 0 && (
            <div className="pairwise-ledger">
              <h3 className="subsection-title">Who Owes Whom (Settlement Breakdown)</h3>

              {/* Desktop Table */}
              <div className="table-wrapper desktop-only-table">
                <table className="expense-table">
                  <thead>
                    <tr>
                      <th>Owes</th>
                      <th>Receives</th>
                      <th className="text-right">Original Amount</th>
                      <th className="text-right">Settled</th>
                      <th className="text-right">Remaining</th>
                      <th className="text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {obligationRows.map((row) => (
                      <tr key={row.pairKey}>
                        <td className="debtor-name font-semibold">{row.fromName}</td>
                        <td className="creditor-name font-semibold">{row.toName}</td>
                        <td className="text-right">{formatINR(row.originalAmountPaise)}</td>
                        <td className="text-right text-green">
                          {formatINR(row.settledAmountPaise)}
                        </td>
                        <td className="text-right amount-cell">
                          {formatINR(row.remainingAmountPaise)}
                        </td>
                        <td className="text-right">
                          <span className={`settlement-status-pill status-${row.status}`}>
                            {row.statusLabel}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="mobile-only-cards">
                {obligationRows.map((row) => (
                  <div key={row.pairKey} className="obligation-mobile-card">
                    <div className="obligation-mobile-top">
                      <span className="inline-meta">
                        <strong className="debtor-name">{row.fromName}</strong>
                        <ArrowRight size={14} />
                        <strong className="creditor-name">{row.toName}</strong>
                      </span>
                      <span className={`settlement-status-pill status-${row.status}`}>
                        {row.statusLabel}
                      </span>
                    </div>
                    <div className="obligation-mobile-grid">
                      <div>
                        <span className="breakdown-label">Original</span>
                        <div className="breakdown-value">
                          {formatINR(row.originalAmountPaise)}
                        </div>
                      </div>
                      <div>
                        <span className="breakdown-label">Settled</span>
                        <div className="breakdown-value text-green">
                          {formatINR(row.settledAmountPaise)}
                        </div>
                      </div>
                      <div>
                        <span className="breakdown-label">Remaining</span>
                        <div className="breakdown-value">
                          {formatINR(row.remainingAmountPaise)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {expenseCount === 0 && (
            <p className="subtle-footer-note">
              All members are currently settled at ₹0. Record an expense to see live balance updates.
            </p>
          )}
        </>
      )}
    </section>
  );
}

export default BalanceSection;
