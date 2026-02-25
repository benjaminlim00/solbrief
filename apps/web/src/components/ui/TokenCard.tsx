import type { WatchlistToken } from '@solbrief/shared';
import { Card } from './Card';

interface TokenCardProps {
  token: WatchlistToken;
  price: number | null;
  priceChange24h: number | null;
  logoUri: string | null;
  onRemove?: () => void;
}

function formatPrice(price: number): string {
  if (price >= 1) return `$${price.toFixed(2)}`;
  if (price >= 0.01) return `$${price.toFixed(4)}`;
  return `$${price.toFixed(6)}`;
}

function formatPriceChange(change: number | null): string {
  if (change === null) return '';
  const sign = change >= 0 ? '+' : '';
  return `${sign}${change.toFixed(2)}%`;
}

export function TokenCard({ token, price, priceChange24h, logoUri, onRemove }: TokenCardProps) {
  return (
    <Card padding="sm" className="flex items-center justify-between group hover:border-border/50 transition-all duration-200">
      <div className="flex items-center gap-4 min-w-0 flex-1">
        {/* Token Logo */}
        {logoUri ? (
          <img
            src={logoUri}
            alt={token.tokenSymbol}
            className="w-11 h-11 rounded-xl flex-shrink-0"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
              (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
            }}
          />
        ) : null}
        <div className={`w-11 h-11 bg-gradient-to-br from-teal-500/30 to-teal-600/30 rounded-xl flex items-center justify-center text-sm font-bold text-white flex-shrink-0 ${logoUri ? 'hidden' : ''}`}>
          {token.tokenSymbol.slice(0, 2).toUpperCase()}
        </div>

        {/* Token Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-white text-sm">{token.tokenSymbol}</p>
            {priceChange24h !== null && (
              <span className={`text-xs font-mono font-bold px-2 py-1 rounded-md ${
                priceChange24h >= 0
                  ? 'text-gain bg-gain/10'
                  : 'text-loss bg-loss/10'
              }`}>
                {formatPriceChange(priceChange24h)}
              </span>
            )}
          </div>
          <p className="text-xs text-muted truncate mt-0.5">
            {token.tokenName}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-shrink-0">
        {/* Price */}
        {price !== null && (
          <p className="text-sm font-mono font-semibold text-white">
            {formatPrice(price)}
          </p>
        )}

        {/* Remove Button */}
        {onRemove && (
          <button
            onClick={onRemove}
            className="w-8 h-8 flex items-center justify-center text-muted hover:text-loss hover:bg-loss/10 transition-all duration-200 rounded-lg sm:opacity-0 sm:group-hover:opacity-100"
            aria-label="Remove token"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>
    </Card>
  );
}
