import { TrendingUp, TrendingDown, CheckCircle2 } from 'lucide-react';
import { formatINR, getAvatarPalette, getInitials } from '../utils/currency';

function BalanceCard({ memberBalance }) {
  const {
    name,
    avatarIndex,
    totalPaidPaise,
    actualSharePaise,
    outgoingSettledPaise,
    incomingSettledPaise,
    netBalancePaise,
    status,
    statusLabel,
  } = memberBalance;

  const palette = getAvatarPalette(avatarIndex);
  const initials = getInitials(name);

  const StatusIcon =
    status === 'owed' ? TrendingUp : status === 'owe' ? TrendingDown : CheckCircle2;

  return (
    <article className={`balance-card balance-card-${status}`}>
      <div className="balance-card-top">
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
          <div>
            <h3 className="balance-member-name">{name}</h3>
            <span className={`status-badge status-badge-${status}`}>
              <StatusIcon size={13} />
              <span>{statusLabel}</span>
            </span>
          </div>
        </div>

        <div className={`net-balance-amount net-${status}`}>
          {formatINR(netBalancePaise, { showSign: true })}
        </div>
      </div>

      <div className="balance-breakdown">
        <div className="breakdown-item">
          <span className="breakdown-label">Contributed</span>
          <span className="breakdown-value">{formatINR(totalPaidPaise)}</span>
        </div>
        <div className="breakdown-item">
          <span className="breakdown-label">Responsibility</span>
          <span className="breakdown-value">{formatINR(actualSharePaise)}</span>
        </div>
        {outgoingSettledPaise > 0 && (
          <div className="breakdown-item">
            <span className="breakdown-label">Paid in Settlements</span>
            <span className="breakdown-value text-green">
              +{formatINR(outgoingSettledPaise)}
            </span>
          </div>
        )}
        {incomingSettledPaise > 0 && (
          <div className="breakdown-item">
            <span className="breakdown-label">Received in Settlements</span>
            <span className="breakdown-value text-blue">
              −{formatINR(incomingSettledPaise)}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}

export default BalanceCard;
