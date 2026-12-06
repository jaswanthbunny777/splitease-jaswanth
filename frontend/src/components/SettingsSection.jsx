import { useState } from 'react';
import {
  Settings as SettingsIcon,
  Database,
  Sparkles,
  Trash2,
  RotateCcw,
  CheckCircle2,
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
  const [confirmReset, setConfirmReset] = useState(false);

  const handleLoadDemo = () => {
    onLoadDemoWithExpenses();
    setConfirmReset(false);
    setFeedback('Loaded sample flat data (Aman, Riya, Karan + 3 sample bills).');
  };

  const handleClearExpenses = () => {
    onClearExpenses();
    setConfirmReset(false);
    setFeedback('Cleared all expenses while keeping your group and members.');
  };

  const handleResetAll = () => {
    onResetAll();
    setConfirmReset(false);
    setFeedback('All group data and localStorage records have been cleared.');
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
              Manage browser localStorage persistence, demo data, and currency settings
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
            <h3>Browser Storage Status</h3>
          </div>
          <p className="settings-desc">
            Active Group: <strong>{groupName || 'None'}</strong> ({memberCount} members,{' '}
            {expenseCount} expenses). Saved automatically in <code>localStorage</code>.
          </p>
        </div>
      </div>

      <div className="settings-actions">
        <button type="button" className="btn btn-secondary" onClick={handleLoadDemo}>
          <Sparkles size={16} />
          <span>Load Sample Flat Data</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          disabled={expenseCount === 0}
          onClick={handleClearExpenses}
        >
          <Trash2 size={16} />
          <span>Clear All Expenses</span>
        </button>

        {!confirmReset ? (
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => setConfirmReset(true)}
          >
            <RotateCcw size={16} />
            <span>Reset Everything</span>
          </button>
        ) : (
          <div className="inline-confirm-group">
            <button type="button" className="btn btn-danger" onClick={handleResetAll}>
              Confirm Reset
            </button>
            <button
              type="button"
              className="btn btn-secondary"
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
