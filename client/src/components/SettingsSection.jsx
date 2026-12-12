import { useState } from 'react';
import {
  Settings as SettingsIcon,
  Database,
  Sparkles,
  Trash2,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  IndianRupee,
} from 'lucide-react';

function SettingsSection({
  groupName,
  memberCount,
  expenseCount,
  onLoadDemoWithExpenses,
  onClearExpenses,
  onResetAll,
}) {
  const [feedback, setFeedback] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [busyAction, setBusyAction] = useState('');

  const handleLoadDemo = async () => {
    if (busyAction) return;
    setErrorMessage('');
    setFeedback('');
    setBusyAction('demo');
    const result = await onLoadDemoWithExpenses();
    setBusyAction('');

    if (!result?.ok) {
      setErrorMessage(result?.error || 'Failed to load sample flat data.');
      return;
    }

    setConfirmReset(false);
    setFeedback('Loaded sample flat data into MongoDB (Aman, Riya, Karan + 3 sample bills).');
  };

  const handleClearExpenses = async () => {
    if (busyAction) return;
    setErrorMessage('');
    setFeedback('');
    setBusyAction('clear');
    const result = await onClearExpenses();
    setBusyAction('');

    if (!result?.ok) {
      setErrorMessage(result?.error || 'Failed to clear expenses.');
      return;
    }

    setConfirmReset(false);
    setFeedback('Cleared all expenses from MongoDB while keeping your group and members.');
  };

  const handleResetAll = async () => {
    if (busyAction) return;
    setErrorMessage('');
    setFeedback('');
    setBusyAction('reset');
    const result = await onResetAll();
    setBusyAction('');

    if (!result?.ok) {
      setErrorMessage(result?.error || 'Failed to reset MongoDB records.');
      return;
    }

    setConfirmReset(false);
    setFeedback('All group data, members, expenses, and settlements have been reset in MongoDB.');
  };

  return (
    <section className="card" aria-label="Settings and data management">
      <div className="card-header">
        <div className="card-title-group">
          <span className="card-icon-badge">
            <SettingsIcon size={18} />
          </span>
          <div>
            <h2 className="card-title">Settings &amp; Data Controls</h2>
            <p className="card-subtitle">
              Manage MongoDB database persistence, demo data, and currency settings
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="alert alert-success" role="status" style={{ marginBottom: '16px' }}>
          <CheckCircle2 size={17} />
          <span>{feedback}</span>
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-warning" role="alert" style={{ marginBottom: '16px' }}>
          <AlertTriangle size={17} />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="settings-grid">
        <div className="settings-panel">
          <div className="settings-panel-header">
            <IndianRupee size={18} className="text-blue" />
            <h3>Currency &amp; Precision</h3>
          </div>
          <p className="settings-desc">
            All amounts use <strong>Indian Rupees (₹ INR)</strong> with internal integer-paise
            calculations so splits and settlements remain exact to the paisa.
          </p>
        </div>

        <div className="settings-panel">
          <div className="settings-panel-header">
            <Database size={18} className="text-blue" />
            <h3>MongoDB Database Status</h3>
          </div>
          <p className="settings-desc">
            Active Group: <strong>{groupName || 'None'}</strong> ({memberCount} members,{' '}
            {expenseCount} expenses). Persisted in <strong>MongoDB</strong> via the Express REST
            API.
          </p>
        </div>
      </div>

      <div className="settings-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={Boolean(busyAction)}
          onClick={handleLoadDemo}
        >
          <Sparkles size={16} />
          <span>{busyAction === 'demo' ? 'Loading Sample Data...' : 'Load Sample Flat Data'}</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          disabled={expenseCount === 0 || Boolean(busyAction)}
          onClick={handleClearExpenses}
        >
          <Trash2 size={16} />
          <span>{busyAction === 'clear' ? 'Clearing...' : 'Clear All Expenses'}</span>
        </button>

        {!confirmReset ? (
          <button
            type="button"
            className="btn btn-danger-outline"
            disabled={Boolean(busyAction)}
            onClick={() => setConfirmReset(true)}
          >
            <RotateCcw size={16} />
            <span>Reset Everything</span>
          </button>
        ) : (
          <div className="inline-confirm-group">
            <button
              type="button"
              className="btn btn-danger"
              disabled={Boolean(busyAction)}
              onClick={handleResetAll}
            >
              {busyAction === 'reset' ? 'Resetting...' : 'Confirm Reset'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={Boolean(busyAction)}
              onClick={() => setConfirmReset(false)}
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default SettingsSection;
