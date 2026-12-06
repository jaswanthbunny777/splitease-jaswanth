import { useState, useRef, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Pencil,
  Check,
  X,
  AlertTriangle,
  Sparkles,
  Home,
  ArrowRight,
  Info,
} from 'lucide-react';
import { MAX_GROUP_MEMBERS, MIN_GROUP_MEMBERS } from '../utils/constants';
import { getExpenseContributions } from '../utils/calculations';
import MemberCard from './MemberCard';

function GroupSection({
  groupName,
  members,
  expenses,
  settlementPayments = [],
  setupPrompt = '',
  focusCounter = 0,
  onCreateGroup,
  onRenameGroup,
  onAddMember,
  onRemoveMember,
  onLoadDemoGroup,
  onGoToExpenses,
  onDismissSetupPrompt,
}) {
  const [newGroupInput, setNewGroupInput] = useState('');
  const [groupError, setGroupError] = useState('');

  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(groupName);

  const [memberInput, setMemberInput] = useState('');
  const [memberError, setMemberError] = useState('');
  const [warningMessage, setWarningMessage] = useState('');

  const sectionRef = useRef(null);
  const createGroupInputRef = useRef(null);
  const addMemberInputRef = useRef(null);

  const hasGroup = groupName.trim().length > 0;
  const isAtMaxMembers = members.length >= MAX_GROUP_MEMBERS;

  useEffect(() => {
    if (focusCounter === 0) return;
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const timer = window.setTimeout(() => {
      if (!hasGroup) {
        createGroupInputRef.current?.focus();
      } else {
        addMemberInputRef.current?.focus();
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [focusCounter, hasGroup]);

  const getMemberReferenceCount = (memberId) => {
    const expenseRefs = expenses.filter((expense) => {
      const contribs = getExpenseContributions(expense);
      const isContributor = contribs.some((c) => c.memberId === memberId);
      const isParticipant =
        Array.isArray(expense.participants) && expense.participants.includes(memberId);
      return isContributor || isParticipant;
    }).length;

    const settlementRefs = settlementPayments.filter(
      (payment) => payment.fromId === memberId || payment.toId === memberId
    ).length;

    return expenseRefs + settlementRefs;
  };

  const handleCreateSubmit = (event) => {
    event.preventDefault();
    const trimmed = newGroupInput.trim();
    if (!trimmed) {
      setGroupError('Please enter a group name (e.g., My Flat or Goa Trip).');
      return;
    }
    setGroupError('');
    onCreateGroup(trimmed);
    setNewGroupInput('');
  };

  const startEditingName = () => {
    setEditedName(groupName);
    setGroupError('');
    setIsEditingName(true);
  };

  const handleRenameSubmit = (event) => {
    event.preventDefault();
    const trimmed = editedName.trim();
    if (!trimmed) {
      setGroupError('Group name cannot be empty.');
      return;
    }
    onRenameGroup(trimmed);
    setGroupError('');
    setIsEditingName(false);
  };

  const handleAddMemberSubmit = (event) => {
    event.preventDefault();
    setWarningMessage('');
    const trimmed = memberInput.trim();

    if (!trimmed) {
      setMemberError('Member name cannot be empty.');
      return;
    }

    if (members.length >= MAX_GROUP_MEMBERS) {
      setMemberError(`Maximum ${MAX_GROUP_MEMBERS} members allowed in a group.`);
      return;
    }

    const isDuplicate = members.some(
      (member) => member.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (isDuplicate) {
      setMemberError(`"${trimmed}" is already in this group.`);
      return;
    }

    setMemberError('');
    onAddMember(trimmed);
    setMemberInput('');
  };

  const handleRemoveClick = (member) => {
    setMemberError('');
    const refCount = getMemberReferenceCount(member.id);
    if (refCount > 0) {
      setWarningMessage(
        `Cannot remove ${member.name} because they are linked to ${refCount} recorded ${
          refCount === 1 ? 'transaction' : 'transactions'
        }. Clear those records first to keep balances accurate.`
      );
      return;
    }
    setWarningMessage('');
    onRemoveMember(member.id);
  };

  // Empty state when no group exists yet
  if (!hasGroup) {
    return (
      <section
        id="group-management-section"
        ref={sectionRef}
        className="card group-setup-highlight"
        aria-label="Create group"
      >
        <div className="card-header">
          <div className="card-title-group">
            <span className="card-icon-badge">
              <Home size={18} />
            </span>
            <div>
              <h2 className="card-title">Create Your Expense Group</h2>
              <p className="card-subtitle">
                Start a shared flat, trip, or friends group (2 to 6 members)
              </p>
            </div>
          </div>
        </div>

        {setupPrompt && (
          <div className="info-callout" role="status">
            <Info size={16} />
            <span>{setupPrompt}</span>
            {onDismissSetupPrompt && (
              <button
                type="button"
                className="alert-close"
                onClick={onDismissSetupPrompt}
                aria-label="Dismiss message"
              >
                <X size={15} />
              </button>
            )}
          </div>
        )}

        <div className="empty-group-box">
          <div className="empty-notice-icon">
            <Users size={22} />
          </div>
          <h3>No active group yet</h3>
          <p className="muted-copy">
            Give your group a name below, or load optional sample roommates (Aman, Riya, and
            Karan) to explore SplitEasy right away.
          </p>

          <form className="inline-form group-create-form" onSubmit={handleCreateSubmit} noValidate>
            <input
              ref={createGroupInputRef}
              type="text"
              className="form-input"
              placeholder="Enter group name (e.g., My Flat)"
              value={newGroupInput}
              onChange={(e) => {
                setNewGroupInput(e.target.value);
                if (groupError) setGroupError('');
              }}
              aria-label="Group name"
            />
            <button type="submit" className="btn btn-primary">
              <Users size={16} />
              <span>Create Group</span>
            </button>
          </form>

          {groupError && <p className="form-error">{groupError}</p>}

          <div className="demo-divider">
            <span>or</span>
          </div>

          <button type="button" className="btn btn-secondary" onClick={onLoadDemoGroup}>
            <Sparkles size={16} />
            <span>Load Demo Group (Aman, Riya &amp; Karan)</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      id="group-management-section"
      ref={sectionRef}
      className="card"
      aria-label="Group management"
    >
      <div className="card-header group-card-header">
        <div className="card-title-group">
          <span className="card-icon-badge">
            <Users size={18} />
          </span>
          <div>
            {isEditingName ? (
              <form className="rename-form" onSubmit={handleRenameSubmit} noValidate>
                <input
                  type="text"
                  className="form-input form-input-sm"
                  value={editedName}
                  onChange={(e) => {
                    setEditedName(e.target.value);
                    if (groupError) setGroupError('');
                  }}
                  aria-label="Edit group name"
                  autoFocus
                />
                <button type="submit" className="icon-btn icon-btn-success" aria-label="Save name">
                  <Check size={16} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => {
                    setIsEditingName(false);
                    setGroupError('');
                  }}
                  aria-label="Cancel rename"
                >
                  <X size={16} />
                </button>
              </form>
            ) : (
              <div className="group-title-row">
                <h2 className="card-title">{groupName}</h2>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={startEditingName}
                  aria-label="Rename group"
                  title="Rename group"
                >
                  <Pencil size={14} />
                </button>
              </div>
            )}
            <p className="card-subtitle">
              {members.length} of {MAX_GROUP_MEMBERS} members added
              {members.length < MIN_GROUP_MEMBERS
                ? ` • Add at least ${MIN_GROUP_MEMBERS - members.length} more to split expenses`
                : ' • Ready for splitting'}
            </p>
          </div>
        </div>

        <span
          className={`pill ${members.length >= MIN_GROUP_MEMBERS ? 'pill-green' : 'pill-amber'}`}
        >
          {members.length >= MIN_GROUP_MEMBERS ? 'Active Group' : 'Needs 2+ Members'}
        </span>
      </div>

      {setupPrompt && members.length < MIN_GROUP_MEMBERS && (
        <div className="info-callout" role="status">
          <Info size={16} />
          <span>{setupPrompt}</span>
          {onDismissSetupPrompt && (
            <button
              type="button"
              className="alert-close"
              onClick={onDismissSetupPrompt}
              aria-label="Dismiss message"
            >
              <X size={15} />
            </button>
          )}
        </div>
      )}

      {groupError && (
        <p className="form-error" style={{ marginBottom: '12px' }}>
          {groupError}
        </p>
      )}

      {/* Add Member Form */}
      <form className="inline-form" onSubmit={handleAddMemberSubmit} noValidate>
        <input
          ref={addMemberInputRef}
          type="text"
          className="form-input"
          placeholder={
            isAtMaxMembers
              ? `Maximum ${MAX_GROUP_MEMBERS} members reached`
              : 'Add roommate or friend name (e.g., Rahul)'
          }
          value={memberInput}
          disabled={isAtMaxMembers}
          onChange={(e) => {
            setMemberInput(e.target.value);
            if (memberError) setMemberError('');
          }}
          aria-label="New member name"
        />
        <button type="submit" className="btn btn-primary" disabled={isAtMaxMembers}>
          <UserPlus size={16} />
          <span>Add Member</span>
        </button>
      </form>

      {memberError && <p className="form-error">{memberError}</p>}

      {warningMessage && (
        <div className="alert alert-warning" role="alert">
          <AlertTriangle size={17} />
          <span>{warningMessage}</span>
          <button
            type="button"
            className="alert-close"
            onClick={() => setWarningMessage('')}
            aria-label="Dismiss warning"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Member Avatar Grid */}
      {members.length === 0 ? (
        <div className="empty-notice" style={{ marginTop: '16px' }}>
          <strong>No members added yet</strong>
          <p>Add between 2 and 6 roommates or friends above to start recording expenses.</p>
        </div>
      ) : (
        <div className="members-grid">
          {members.map((member, index) => (
            <MemberCard
              key={member.id}
              member={member}
              index={index}
              expenseRefCount={getMemberReferenceCount(member.id)}
              onRemove={handleRemoveClick}
            />
          ))}
        </div>
      )}

      {members.length >= MIN_GROUP_MEMBERS && onGoToExpenses && (
        <div className="group-ready-bar">
          <span>Group is ready for shared expenses.</span>
          <button type="button" className="text-action-btn" onClick={onGoToExpenses}>
            <span>Add or View Expenses</span>
            <ArrowRight size={14} />
          </button>
        </div>
      )}
    </section>
  );
}

export default GroupSection;
