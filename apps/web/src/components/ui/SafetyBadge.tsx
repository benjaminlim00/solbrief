import { useState } from 'react';
import type { TokenAudit } from '@solbrief/shared';

interface SafetyBadgeProps {
  isVerified: boolean;
  organicScoreLabel?: 'high' | 'medium' | 'low' | null;
  audit?: TokenAudit | null;
}

type BadgeLevel = 'verified' | 'caution' | 'unknown';

function getBadgeLevel(
  isVerified: boolean,
  audit?: TokenAudit | null
): BadgeLevel {
  if (isVerified) return 'verified';
  if (audit?.mintAuthorityDisabled && audit?.freezeAuthorityDisabled) {
    return 'caution';
  }
  return 'unknown';
}

const BADGE_STYLES: Record<BadgeLevel, { bg: string; text: string; icon: string }> = {
  verified: {
    bg: 'bg-gain/20',
    text: 'text-gain',
    icon: '✓',
  },
  caution: {
    bg: 'bg-yellow-500/20',
    text: 'text-yellow-400',
    icon: '⚠',
  },
  unknown: {
    bg: 'bg-gray-500/20',
    text: 'text-gray-400',
    icon: '?',
  },
};

const BADGE_LABELS: Record<BadgeLevel, string> = {
  verified: 'Verified by Jupiter',
  caution: 'Not verified, but authorities disabled',
  unknown: 'Unverified token',
};

interface AuditLineProps {
  status: 'good' | 'caution' | 'bad' | 'unknown';
  label: string;
  description: string;
}

function AuditLine({ status, label, description }: AuditLineProps) {
  const icons = {
    good: { icon: '✓', color: 'text-gain' },
    caution: { icon: '⚠', color: 'text-yellow-400' },
    bad: { icon: '✗', color: 'text-loss' },
    unknown: { icon: '?', color: 'text-gray-500' },
  };

  const { icon, color } = icons[status];

  return (
    <div className="flex items-start gap-2">
      <span className={`${color} text-xs mt-0.5`}>{icon}</span>
      <div>
        <p className="text-white text-xs">{label}</p>
        <p className="text-gray-500 text-[10px]">{description}</p>
      </div>
    </div>
  );
}

function getAuthorityStatus(disabled?: boolean): 'good' | 'bad' | 'unknown' {
  if (disabled === undefined) return 'unknown';
  return disabled ? 'good' : 'bad';
}

function getLpBurnedStatus(percentage?: number): 'good' | 'caution' | 'bad' | 'unknown' {
  if (percentage === undefined) return 'unknown';
  if (percentage >= 80) return 'good';
  if (percentage >= 50) return 'caution';
  return 'bad';
}

function getTopHoldersStatus(percentage?: number): 'good' | 'caution' | 'bad' | 'unknown' {
  if (percentage === undefined) return 'unknown';
  if (percentage < 30) return 'good';
  if (percentage <= 50) return 'caution';
  return 'bad';
}

export function SafetyBadge({ isVerified, organicScoreLabel, audit }: SafetyBadgeProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const level = getBadgeLevel(isVerified, audit);
  const style = BADGE_STYLES[level];

  return (
    <div
      className="relative"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      {/* Badge */}
      <div
        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${style.bg} ${style.text} cursor-help`}
      >
        {style.icon}
      </div>

      {/* Tooltip */}
      {showTooltip && (
        <div className="absolute z-50 right-0 top-full mt-2 w-64 bg-surface border border-border/30 rounded-xl shadow-xl p-3 space-y-3">
          {/* Header */}
          <div className={`flex items-center gap-2 ${style.text}`}>
            <span className="text-sm font-bold">{style.icon}</span>
            <span className="text-sm font-medium">{BADGE_LABELS[level]}</span>
          </div>

          {/* Divider */}
          <div className="border-t border-border/30" />

          {/* Audit details */}
          <div className="space-y-2">
            <AuditLine
              status={getAuthorityStatus(audit?.mintAuthorityDisabled)}
              label={audit?.mintAuthorityDisabled ? 'Mint authority disabled' : audit?.mintAuthorityDisabled === false ? 'Mint authority enabled' : 'Mint authority unknown'}
              description="Can't create more tokens"
            />
            <AuditLine
              status={getAuthorityStatus(audit?.freezeAuthorityDisabled)}
              label={audit?.freezeAuthorityDisabled ? 'Freeze authority disabled' : audit?.freezeAuthorityDisabled === false ? 'Freeze authority enabled' : 'Freeze authority unknown'}
              description="Can't freeze your wallet"
            />
            {audit?.lpBurnedPercentage !== undefined && (
              <AuditLine
                status={getLpBurnedStatus(audit.lpBurnedPercentage)}
                label={`LP ${audit.lpBurnedPercentage.toFixed(0)}% burned`}
                description="Liquidity can't be pulled"
              />
            )}
            {audit?.topHoldersPercentage !== undefined && (
              <AuditLine
                status={getTopHoldersStatus(audit.topHoldersPercentage)}
                label={`Top holders: ${audit.topHoldersPercentage.toFixed(0)}%`}
                description="Concentrated ownership"
              />
            )}
          </div>

          {/* Organic score */}
          {organicScoreLabel && (
            <>
              <div className="border-t border-border/30" />
              <div className="text-xs text-gray-400">
                Organic score: <span className="text-white capitalize">{organicScoreLabel}</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
