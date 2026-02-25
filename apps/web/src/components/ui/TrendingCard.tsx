import { useState } from 'react';
import type { TrendingToken, BuzzLevel } from '@solbrief/shared';
import { SafetyBadge } from './SafetyBadge';

const BUZZ_STYLES: Record<BuzzLevel, { icon: string; color: string; label: string; description: string }> = {
  hot: { icon: '🔥', color: 'text-orange-400', label: 'Hot on X', description: 'High social activity in the last 24h' },
  warm: { icon: '💬', color: 'text-yellow-400', label: 'Active on X', description: 'Moderate social activity in the last 24h' },
  quiet: { icon: '😴', color: 'text-gray-500', label: 'Quiet on X', description: 'Low social activity in the last 24h' },
};

interface TrendingCardProps {
  token: TrendingToken;
}

function formatPrice(price: number): string {
  if (price >= 1) return `$${price.toFixed(2)}`;
  if (price >= 0.01) return `$${price.toFixed(4)}`;
  if (price >= 0.0001) return `$${price.toFixed(6)}`;
  return `$${price.toExponential(2)}`;
}

function formatVolume(volume: number): string {
  if (volume >= 1_000_000_000) return `$${(volume / 1_000_000_000).toFixed(1)}B`;
  if (volume >= 1_000_000) return `$${(volume / 1_000_000).toFixed(1)}M`;
  if (volume >= 1_000) return `$${(volume / 1_000).toFixed(1)}K`;
  return `$${volume.toFixed(0)}`;
}

function formatPriceChange(change: number): string {
  const sign = change >= 0 ? '+' : '';
  return `${sign}${change.toFixed(1)}%`;
}

export function TrendingCard({ token }: TrendingCardProps) {
  const [showBuzzTooltip, setShowBuzzTooltip] = useState(false);
  const jupiterTokenUrl = `https://jup.ag/tokens/${token.address}`;
  const jupiterSwapUrl = `https://jup.ag/swap/SOL-${token.address}`;

  return (
    <div className="bg-surface rounded-2xl p-4 shadow-neu hover:shadow-neu-lg transition-all duration-200 group">
      <div className="flex items-start gap-3">
        {/* Token Logo */}
        {token.logoURI ? (
          <img
            src={token.logoURI}
            alt={token.symbol}
            className="w-10 h-10 rounded-xl flex-shrink-0"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
              (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
            }}
          />
        ) : null}
        <div
          className={`w-10 h-10 bg-gradient-to-br from-teal-500/30 to-teal-600/30 rounded-xl flex items-center justify-center text-xs font-bold text-white flex-shrink-0 ${token.logoURI ? 'hidden' : ''}`}
        >
          {token.symbol.slice(0, 2).toUpperCase()}
        </div>

        {/* Token Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-white text-sm truncate">
                {token.symbol}
              </span>
              <SafetyBadge
                isVerified={token.isVerified}
                organicScoreLabel={token.organicScoreLabel}
                audit={token.audit}
              />
            </div>
            <span
              className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                token.priceChange24h >= 0
                  ? 'text-gain bg-gain/10'
                  : 'text-loss bg-loss/10'
              }`}
            >
              {formatPriceChange(token.priceChange24h)}
            </span>
          </div>
          <p className="text-xs text-muted truncate mt-0.5">{token.name}</p>
        </div>
      </div>

      {/* Price, Volume, and Social Buzz */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/20">
        <span className="text-sm font-mono font-semibold text-white">
          {formatPrice(token.price)}
        </span>
        <div className="flex items-center gap-3">
          {token.socialBuzz && (
            <div
              className="relative"
              onMouseEnter={() => setShowBuzzTooltip(true)}
              onMouseLeave={() => setShowBuzzTooltip(false)}
            >
              <span className={`text-xs cursor-help ${BUZZ_STYLES[token.socialBuzz.level].color}`}>
                {BUZZ_STYLES[token.socialBuzz.level].icon}
              </span>
              {showBuzzTooltip && (
                <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-44 bg-surface border border-border/30 rounded-xl shadow-xl p-3">
                  <div className={`flex items-center gap-2 ${BUZZ_STYLES[token.socialBuzz.level].color}`}>
                    <span>{BUZZ_STYLES[token.socialBuzz.level].icon}</span>
                    <span className="text-sm font-medium">{BUZZ_STYLES[token.socialBuzz.level].label}</span>
                  </div>
                  <p className="text-gray-400 text-xs mt-1">
                    {BUZZ_STYLES[token.socialBuzz.level].description}
                  </p>
                  <p className="text-gray-500 text-[10px] mt-1">
                    ~{token.socialBuzz.recentMentions} mentions on X
                  </p>
                </div>
              )}
            </div>
          )}
          <span className="text-xs text-muted">
            Vol {formatVolume(token.volume24h)}
          </span>
        </div>
      </div>

      {/* Action buttons */}
      <div className="mt-3 flex gap-2">
        <a
          href={jupiterTokenUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-background/50 hover:bg-background/80 border border-border/30 rounded-xl text-xs text-muted hover:text-white transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Info</span>
        </a>
        <a
          href={jupiterSwapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-teal-500/20 hover:bg-teal-500/30 border border-teal-500/30 rounded-xl text-xs text-teal-400 hover:text-teal-300 font-medium transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
          </svg>
          <span>Swap</span>
        </a>
      </div>
    </div>
  );
}
