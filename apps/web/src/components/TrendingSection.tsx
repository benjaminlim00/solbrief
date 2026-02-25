import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getTrending } from '@/lib/api';
import { TrendingCard } from '@/components/ui/TrendingCard';
import { Card } from '@/components/ui/Card';

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return isMobile;
}

type FilterType = 'all' | 'verified' | 'strict';

const FILTERS: { value: FilterType; label: string; tooltip?: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'verified', label: 'Verified', tooltip: 'Token metadata (name, symbol, logo) verified by Jupiter' },
  { value: 'strict', label: 'Strict', tooltip: 'Blue chip tokens - from Solana registry, community validated, sufficient liquidity' },
];

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${Math.floor(diffHours / 24)}d ago`;
}

export function TrendingSection() {
  const [filter, setFilter] = useState<FilterType>('all');
  const [page, setPage] = useState(0);
  const [hoveredFilter, setHoveredFilter] = useState<FilterType | null>(null);
  const isMobile = useIsMobile();
  const tokensPerPage = isMobile ? 4 : 8;

  const { data, isLoading, error } = useQuery({
    queryKey: ['trending'],
    queryFn: getTrending,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: true,
  });

  // Filter tokens based on selected filter
  const filteredTokens = (data?.tokens ?? []).filter((token) => {
    if (filter === 'all') return true;
    if (filter === 'verified') return token.tags.includes('verified');
    if (filter === 'strict') return token.tags.includes('strict');
    return true;
  });

  const totalPages = Math.ceil(filteredTokens.length / tokensPerPage);
  const startIndex = page * tokensPerPage;
  const visibleTokens = filteredTokens.slice(startIndex, startIndex + tokensPerPage);

  const canGoPrev = page > 0;
  const canGoNext = page < totalPages - 1;

  // Reset page when filter changes
  const handleFilterChange = (newFilter: FilterType) => {
    setFilter(newFilter);
    setPage(0);
  };

  // Reset page when screen size changes
  useEffect(() => {
    setPage(0);
  }, [isMobile]);

  return (
    <section>
      {/* Header - stacks on mobile */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-surface rounded-2xl shadow-neu flex items-center justify-center">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white">Trending Now</h2>
            <p className="text-xs sm:text-sm text-muted">Hot tokens in the last 24h</p>
          </div>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3">
          {/* Filter chips */}
          <div className="flex items-center gap-1">
            {FILTERS.map((f) => (
              <div key={f.value} className="relative">
                <button
                  onClick={() => handleFilterChange(f.value)}
                  onMouseEnter={() => f.tooltip && setHoveredFilter(f.value)}
                  onMouseLeave={() => setHoveredFilter(null)}
                  className={`px-2 sm:px-3 py-1 sm:py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    filter === f.value
                      ? 'bg-teal-500/20 text-teal-400 border border-teal-500/30'
                      : 'bg-surface text-muted hover:text-white border border-border/20 hover:border-border/40'
                  }`}
                >
                  {f.label}
                </button>
                {f.tooltip && hoveredFilter === f.value && (
                  <div className="absolute z-50 top-full right-0 sm:left-1/2 sm:-translate-x-1/2 mt-2 w-48 bg-surface border border-border/30 rounded-xl shadow-xl p-2.5">
                    <p className="text-xs text-gray-300">{f.tooltip}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
          {data?.updatedAt && (
            <span className="text-xs text-muted hidden sm:block">
              Updated {formatTimeAgo(data.updatedAt)}
            </span>
          )}
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                onClick={() => setPage((p) => p - 1)}
                disabled={!canGoPrev}
                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg bg-surface border border-border/20 text-muted hover:text-white hover:border-border/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                aria-label="Previous page"
              >
                <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <span className="text-xs text-muted min-w-[2.5rem] sm:min-w-[3rem] text-center">
                {page + 1}/{totalPages}
              </span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={!canGoNext}
                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg bg-surface border border-border/20 text-muted hover:text-white hover:border-border/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                aria-label="Next page"
              >
                <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: tokensPerPage }).map((_, i) => (
            <Card key={i} padding="sm">
              <div className="animate-pulse">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-border/30 rounded-xl" />
                  <div className="flex-1">
                    <div className="h-4 bg-border/30 rounded w-16 mb-2" />
                    <div className="h-3 bg-border/30 rounded w-24" />
                  </div>
                </div>
                <div className="flex justify-between mt-3 pt-3 border-t border-border/20">
                  <div className="h-4 bg-border/30 rounded w-16" />
                  <div className="h-3 bg-border/30 rounded w-12" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card>
          <div className="text-center py-8">
            <div className="w-12 h-12 bg-loss/10 rounded-xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-loss" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <p className="text-white font-medium mb-1">Failed to load trending</p>
            <p className="text-sm text-muted">Please try again later</p>
          </div>
        </Card>
      ) : visibleTokens.length === 0 ? (
        <Card>
          <div className="text-center py-8">
            <p className="text-white font-medium mb-1">No trending tokens</p>
            <p className="text-sm text-muted">Check back soon</p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {visibleTokens.map((token) => (
            <TrendingCard key={token.address} token={token} />
          ))}
          {/* Placeholder divs to prevent layout shift on last page */}
          {/* Height (162px) matches TrendingCard - use dev tools to find if it changes */}
          {visibleTokens.length < tokensPerPage &&
            Array.from({ length: tokensPerPage - visibleTokens.length }).map((_, i) => (
              <div key={`placeholder-${i}`} className="invisible" aria-hidden="true">
                <div className="bg-surface rounded-2xl p-4 h-[162px]" />
              </div>
            ))}
        </div>
      )}
    </section>
  );
}
