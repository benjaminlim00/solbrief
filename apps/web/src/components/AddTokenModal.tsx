import { useState, useEffect } from 'react';
import { searchTokens } from '@/lib/api';
import type { JupiterToken } from '@solbrief/shared';

interface AddTokenModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (token: JupiterToken) => void;
  isAdding: boolean;
}

export function AddTokenModal({ isOpen, onClose, onAdd, isAdding }: AddTokenModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<JupiterToken[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults([]);
    }
  }, [isOpen]);

  // Debounced search
  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      return;
    }

    const debounce = setTimeout(async () => {
      setIsSearching(true);
      try {
        const tokens = await searchTokens(query);
        setResults(tokens);
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(debounce);
  }, [query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-surface rounded-3xl shadow-neu-xl w-full max-w-md max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-border/20">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white">Add Token</h3>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center text-muted hover:text-white hover:bg-background/50 rounded-lg transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Search Input */}
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search by name or symbol..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-background border border-border/30 rounded-xl text-white placeholder-muted focus:outline-none focus:border-teal-500/50 transition-colors"
              autoFocus
            />
          </div>
        </div>

        {/* Results */}
        <div
          className="max-h-80 overflow-y-auto"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: 'rgba(255,255,255,0.2) transparent',
          }}
        >
          {isSearching ? (
            <div className="p-8 text-center">
              <div className="w-6 h-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-muted">Searching...</p>
            </div>
          ) : results.length > 0 ? (
            <div className="p-2">
              {results.map((token) => (
                <button
                  key={token.address}
                  onClick={() => onAdd(token)}
                  disabled={isAdding}
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-background/50 rounded-xl text-left transition-colors disabled:opacity-50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {token.logoURI ? (
                      <img
                        src={token.logoURI}
                        alt={token.symbol}
                        className="w-10 h-10 rounded-xl flex-shrink-0"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-10 h-10 bg-gradient-to-br from-teal-500/30 to-teal-600/30 rounded-xl flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                        {token.symbol.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-white text-sm">{token.symbol}</p>
                      <p className="text-xs text-muted truncate">{token.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                    <span
                      className={`text-xs font-mono font-medium px-1.5 py-0.5 rounded ${
                        token.priceChange24h >= 0
                          ? 'text-gain bg-gain/10'
                          : 'text-loss bg-loss/10'
                      }`}
                    >
                      {token.priceChange24h >= 0 ? '+' : ''}
                      {token.priceChange24h.toFixed(1)}%
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : query.length >= 2 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-muted">No tokens found</p>
            </div>
          ) : (
            <div className="p-8 text-center">
              <p className="text-sm text-muted">Type to search for tokens</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
