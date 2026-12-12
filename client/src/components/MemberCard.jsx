import { Trash2, Receipt } from 'lucide-react';
import { getInitials, getAvatarPalette } from '../utils/currency';

function MemberCard({ member, index, expenseRefCount, onRemove }) {
  const palette = getAvatarPalette(index);
  const initials = getInitials(member.name);

  return (
    <div className="member-card">
      <div className="member-card-left">
        <div
          className="avatar-circle"
          style={{
            backgroundColor: palette.bg,
            color: palette.text,
            borderColor: palette.border,
          }}
          aria-hidden="true"
        >
          {initials}
        </div>
        <div className="member-info">
          <div className="member-name">{member.name}</div>
          <div className="member-meta">
            <Receipt size={12} />
            <span>
              {expenseRefCount === 0
                ? 'No expenses linked'
                : `${expenseRefCount} ${expenseRefCount === 1 ? 'expense' : 'expenses'} linked`}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        className="icon-btn icon-btn-danger"
        onClick={() => onRemove(member)}
        aria-label={`Remove ${member.name}`}
        title={
          expenseRefCount > 0
            ? `${member.name} is linked to ${expenseRefCount} expense(s)`
            : `Remove ${member.name}`
        }
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}

export default MemberCard;
