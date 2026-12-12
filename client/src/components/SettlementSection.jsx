import { useState, useMemo } from 'react';
import {
  ArrowRightLeft,
  ArrowRight,
  CheckCircle2,
  History,
  Check,
  AlertCircle,
} from 'lucide-react';
import { formatDisplayDate, formatINR, toPaise } from '../utils/currency';
import { MIN_GROUP_MEMBERS } from '../utils/constants';

function SettlementSection({
  members,
  obligationRows,
  settlementPayments,
  memberCount,
  expenseCount,
  onRecordSettlement,
}) {
  const [partialInputs, setPartialInputs] = useState({});
  const [openPartialKey, setOpenPartialKey] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [paymentSuccess, setPaymentSuccess] = useState('');
  const [isRecording, setIsRecording] = useState(false);

  const memberNameMap = useMemo(() => {
    const map = {};
    members.forEach((member) => {
      map[member.id] = member.name;
    });
    return map;
  }, [members]);

  const pendingOrPartialRows = obligationRows.filter((row) => row.remainingAmountPaise > 0);
  const clearedRows = obligationRows.filter((row) => row.status === 'settled');

  const sortedHistory = useMemo(() => {
    return [...settlementPayments].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [settlementPayments]);

  const handleMarkFullPaid = async (row) => {
    if (isRecording) return;
    setPaymentError('');
    setIsRecording(true);
    const result = await onRecordSettlement(row.fromId, row.toId, row.remainingAmountPaise);
    setIsRecording(false);
    if (!result.ok) {
      setPaymentError(result.error);
      setPaymentSuccess('');
      return;
    }
    setOpenPartialKey('');
    setPartialInputs((prev) => {
      const next = { ...prev };
      delete next[row.pairKey];
      return next;
    });
    setPaymentSuccess(
      `Recorded ${formatINR(row.remainingAmountPaise)} from ${row.fromName} to ${row.toName}. Balances updated!`
    );
  };

  const handlePartialSubmit = async (event, row) => {
    event.preventDefault();
    if (isRecording) return;
    setPaymentError('');
    setPaymentSuccess('');

    const rawAmount = partialInputs[row.pairKey] || '';
    const amountPaise = toPaise(rawAmount);

    if (!String(rawAmount).trim() || Number.isNaN(Number(rawAmount)) || amountPaise <= 0) {
      setPaymentError('Enter a valid partial settlement amount greater than ₹0.');
      return;
    }

    if (amountPaise > row.remainingAmountPaise) {
      setPaymentError(
        `Partial payment cannot exceed remaining balance (${formatINR(row.remainingAmountPaise)}).`
      );
      return;
    }

    setIsRecording(true);
    const result = await onRecordSettlement(row.fromId, row.toId, amountPaise);
    setIsRecording(false);
    if (!result.ok) {
      setPaymentError(result.error);
      return;
    }

    setOpenPartialKey('');
    setPartialInputs((prev) => {
      const next = { ...prev };
      delete next[row.pairKey];
      return next;
    });
    setPaymentSuccess(
      `Recorded partial payment of ${formatINR(amountPaise)} from ${row.fromName} to ${
        row.toName
      }.`
    );
  };

  return (
    <section className="card" aria-label="Settlement processing and history">
      <div className="card-header">
        <div className="card-title-group">
          <span className="card-icon-badge">
            <ArrowRightLeft size={18} />
          </span>
          <div>
            <h2 className="card-title">Settlements &amp; Payment Tracking</h2>
            <p className="card-subtitle">
              Record full or partial payments to update group balances immediately
            </p>
          </div>
        </div>

        {obligationRows.length > 0 && (
          <span className="pill pill-blue">
            {clearedRows.length} cleared &bull; {pendingOrPartialRows.length} pending
          </span>
        )}
      </div>

      {paymentError && (
        <div className="alert alert-warning" role="alert" style={{ marginBottom: '14px' }}>
          <AlertCircle size={17} />
          <span>{paymentError}</span>
        </div>
      )}

      {paymentSuccess && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={17} />
          <span>{paymentSuccess}</span>
        </div>
      )}

      {memberCount < MIN_GROUP_MEMBERS ? (
        <div className="empty-notice">
          <div className="empty-notice-icon">
            <ArrowRightLeft size={20} />
          </div>
          <strong>Need at least {MIN_GROUP_MEMBERS} members</strong>
          <p>Add 2 to 6 members and record expenses to generate settlement suggestions.</p>
        </div>
      ) : pendingOrPartialRows.length === 0 ? (
        <div className="settled-banner">
          <div className="settled-banner-icon">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <h3>{expenseCount === 0 ? 'No Settlements Needed Yet' : 'Everyone Is Settled!'}</h3>
            <p>
              {expenseCount === 0
                ? 'Once expenses are added, SplitEasy will calculate who should pay whom.'
                : 'All outstanding balances have been cleared. Completed settlements remain in history below.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="settlement-list">
          {pendingOrPartialRows.map((row) => {
            const isPartialOpen = openPartialKey === row.pairKey;
            return (
              <article key={row.pairKey} className="settlement-card">
                <div className="settlement-card-main">
                  <div className="settlement-parties">
                    <div className="settlement-role">
                      <span className="settlement-role-label">Pays</span>
                      <span className="settlement-person debtor-name">{row.fromName}</span>
                    </div>

                    <span className="settlement-arrow" aria-hidden="true">
                      <ArrowRight size={18} />
                    </span>

                    <div className="settlement-role">
                      <span className="settlement-role-label">Receives</span>
                      <span className="settlement-person creditor-name">{row.toName}</span>
                    </div>

                    <span className={`settlement-status-pill status-${row.status}`}>
                      {row.statusLabel}
                    </span>
                  </div>

                  <div className="settlement-right">
                    <div className="settlement-amounts-summary">
                      <div className="settlement-amount-group">
                        <span className="settlement-role-label">Remaining Due</span>
                        <span className="settlement-amount">
                          {formatINR(row.remainingAmountPaise)}
                        </span>
                      </div>
                      {row.settledAmountPaise > 0 && (
                        <span className="settlement-sub-meta">
                          Original: {formatINR(row.originalAmountPaise)} • Paid:{' '}
                          {formatINR(row.settledAmountPaise)}
                        </span>
                      )}
                    </div>

                    <div className="settlement-btn-group">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={isRecording}
                        onClick={() => handleMarkFullPaid(row)}
                      >
                        <Check size={14} />
                        <span>Mark Paid</span>
                      </button>

                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={isRecording}
                        onClick={() => {
                          setPaymentError('');
                          setOpenPartialKey(isPartialOpen ? '' : row.pairKey);
                        }}
                      >
                        <span>{isPartialOpen ? 'Cancel' : 'Partial Pay'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {isPartialOpen && (
                  <form
                    className="partial-pay-form"
                    onSubmit={(e) => handlePartialSubmit(e, row)}
                    noValidate
                  >
                    <label className="form-label" htmlFor={`partial-${row.pairKey}`}>
                      Enter partial amount (max {formatINR(row.remainingAmountPaise)}):
                    </label>
                    <div className="partial-pay-controls">
                      <div className="rupee-input-wrap">
                        <span className="rupee-prefix">₹</span>
                        <input
                          id={`partial-${row.pairKey}`}
                          type="number"
                          min="0.01"
                          step="0.01"
                          inputMode="decimal"
                          className="form-input form-input-sm rupee-input"
                          placeholder="e.g., 1000"
                          value={partialInputs[row.pairKey] || ''}
                          onChange={(e) =>
                            setPartialInputs((prev) => ({
                              ...prev,
                              [row.pairKey]: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <button type="submit" className="btn btn-primary btn-sm" disabled={isRecording}>
                        {isRecording ? 'Saving...' : 'Record Partial Payment'}
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Cleared Obligations Summary */}
      {clearedRows.length > 0 && (
        <div className="cleared-section">
          <h3 className="subsection-title">Cleared Obligations</h3>
          <div className="cleared-list">
            {clearedRows.map((row) => (
              <div key={row.pairKey} className="settlement-card is-settled">
                <div className="settlement-parties">
                  <span className="settlement-person debtor-name">{row.fromName}</span>
                  <span className="settlement-arrow" aria-hidden="true">
                    <ArrowRight size={16} />
                  </span>
                  <span className="settlement-person creditor-name">{row.toName}</span>
                </div>
                <div className="settlement-right">
                  <span className="settlement-amount">
                    {formatINR(row.originalAmountPaise)}
                  </span>
                  <span className="settlement-status-pill status-settled">
                    Fully Settled (Cleared)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Persistent Settlement History */}
      {sortedHistory.length > 0 && (
        <div className="settlement-history-section">
          <div className="history-header">
            <History size={16} className="text-blue" />
            <h3 className="subsection-title" style={{ margin: 0 }}>
              Settlement History ({sortedHistory.length})
            </h3>
          </div>
          <div className="history-list">
            {sortedHistory.map((payment) => {
              const fromName = memberNameMap[payment.fromId] || 'Unknown';
              const toName = memberNameMap[payment.toId] || 'Unknown';
              return (
                <div key={payment.id} className="history-item">
                  <div className="history-item-main">
                    <CheckCircle2 size={16} className="text-green" />
                    <span>
                      <strong>{fromName}</strong> paid <strong>{toName}</strong>
                    </span>
                    <span className="text-muted">&bull; {formatDisplayDate(payment.date)}</span>
                  </div>
                  <span className="history-amount">{formatINR(payment.amountPaise)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export default SettlementSection;
