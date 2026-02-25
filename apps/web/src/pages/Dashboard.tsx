import { useState } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TRADER_TYPE_LABELS } from '@solbrief/shared';
import { useUserStore } from '@/store/user';
import { useWatchlistStore } from '@/store/watchlist';
import {
  getUser,
  createUser,
  getWatchlist,
  getDigest,
  getDigestHistory,
  getDigestByDate,
  getWatchlistDigest,
  generateWatchlistDigest,
  addToWatchlist,
  removeFromWatchlist,
} from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { DigestCard } from '@/components/ui/DigestCard';
import { Settings } from '@/components/Settings';
import { TrendingSection } from '@/components/TrendingSection';
import { AddTokenModal } from '@/components/AddTokenModal';
import type { JupiterToken } from '@solbrief/shared';

function formatDateLabel(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function Dashboard() {
  const { getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const queryClient = useQueryClient();
  const { user, setUser, setNeedsOnboarding } = useUserStore();
  const { tokens, setTokens, addToken, removeToken } = useWatchlistStore();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAddTokenOpen, setIsAddTokenOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null); // null = today

  // Fetch user
  const { isLoading: isLoadingUser } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');
      try {
        const userData = await getUser(token);
        setUser(userData);
        return userData;
      } catch {
        // User doesn't exist, create them
        const email = clerkUser?.primaryEmailAddress?.emailAddress || '';
        const userData = await createUser(token, email);
        setUser(userData);
        setNeedsOnboarding(true);
        return userData;
      }
    },
    enabled: !!clerkUser,
  });

  // Fetch watchlist
  const { isLoading: isLoadingWatchlist } = useQuery({
    queryKey: ['watchlist'],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');
      const watchlist = await getWatchlist(token);
      setTokens(watchlist);
      return watchlist;
    },
    enabled: !!user,
  });

  // Fetch historical dates
  const { data: digestDates } = useQuery({
    queryKey: ['digestHistory', user?.traderType],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');
      return getDigestHistory(token);
    },
    enabled: !!user,
  });

  // Fetch base digest (today or historical)
  const { data: digest, isLoading: isLoadingDigest } = useQuery({
    queryKey: ['digest', user?.traderType, selectedDate],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');
      if (selectedDate) {
        return getDigestByDate(token, selectedDate);
      }
      return getDigest(token);
    },
    enabled: !!user,
  });

  // Fetch watchlist digest
  const { data: watchlistDigest, isLoading: isLoadingWatchlistDigest } = useQuery({
    queryKey: ['watchlistDigest', user?.traderType],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');
      return getWatchlistDigest(token);
    },
    enabled: !!user && tokens.length > 0,
  });

  // Generate watchlist digest mutation
  const generateDigestMutation = useMutation({
    mutationFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');
      return generateWatchlistDigest(token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watchlistDigest', user?.traderType] });
    },
    onError: (error) => {
      console.error('Failed to generate digest:', error);
      alert(`Failed to generate digest: ${error.message}`);
    },
  });

  // Add to watchlist mutation
  const addToWatchlistMutation = useMutation({
    mutationFn: async (tokenData: JupiterToken) => {
      const authToken = await getToken();
      if (!authToken) throw new Error('Not authenticated');
      return addToWatchlist(authToken, {
        tokenAddress: tokenData.address,
        tokenSymbol: tokenData.symbol,
        tokenName: tokenData.name,
      });
    },
    onSuccess: (newToken) => {
      addToken(newToken);
      setIsAddTokenOpen(false);
    },
  });

  // Remove from watchlist mutation
  const removeFromWatchlistMutation = useMutation({
    mutationFn: async (tokenAddress: string) => {
      const authToken = await getToken();
      if (!authToken) throw new Error('Not authenticated');
      await removeFromWatchlist(authToken, tokenAddress);
      return tokenAddress;
    },
    onSuccess: (tokenAddress) => {
      removeToken(tokenAddress);
    },
  });

  if (isLoadingUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-6">
          <img src="/logo.svg" alt="Solbrief" className="h-11" />
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-400 font-medium">Loading your dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  // Compact watchlist chips for Watchlist Digest header
  const maxVisibleChips = 5;
  const visibleTokens = tokens.slice(0, maxVisibleChips);
  const overflowCount = tokens.length - maxVisibleChips;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 flex items-center justify-between">
          <img src="/logo.svg" alt="Solbrief" className="h-10 sm:h-11" />
          <div className="flex items-center gap-4">
            {user && (
              <div className="hidden sm:flex items-center gap-3 px-5 py-3 bg-surface shadow-neu rounded-2xl">
                <div className="w-2.5 h-2.5 bg-gain rounded-full" />
                <span className="text-sm text-gray-300 font-medium">
                  {TRADER_TYPE_LABELS[user.traderType]}
                </span>
              </div>
            )}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="w-12 h-12 flex items-center justify-center text-muted hover:text-white bg-surface shadow-neu hover:shadow-neu-lg rounded-2xl transition-all duration-200"
              aria-label="Settings"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Trending Section - Full Width at Top */}
        <TrendingSection />

        {/* Two Column Grid: Today's Digest | Watchlist Digest */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Today's Digest */}
          <section>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-surface rounded-2xl shadow-neu flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-bold text-white truncate">
                    {selectedDate ? formatDateLabel(selectedDate) : "Today's Digest"}
                  </h2>
                  <p className="text-xs sm:text-sm text-muted hidden sm:block">AI-curated insights for your trading style</p>
                </div>
              </div>
              {/* Date Navigation */}
              {digestDates && digestDates.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const currentIndex = selectedDate
                        ? digestDates.indexOf(selectedDate)
                        : -1;
                      if (currentIndex < digestDates.length - 1) {
                        setSelectedDate(digestDates[currentIndex + 1]);
                      }
                    }}
                    disabled={
                      selectedDate === digestDates[digestDates.length - 1]
                    }
                    className="w-8 h-8 flex items-center justify-center text-muted hover:text-white bg-surface rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    aria-label="Previous digest"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <button
                    onClick={() => {
                      if (selectedDate) {
                        const currentIndex = digestDates.indexOf(selectedDate);
                        if (currentIndex === 0) {
                          setSelectedDate(null); // Go to today
                        } else if (currentIndex > 0) {
                          setSelectedDate(digestDates[currentIndex - 1]);
                        }
                      }
                    }}
                    disabled={!selectedDate}
                    className="w-8 h-8 flex items-center justify-center text-muted hover:text-white bg-surface rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    aria-label="Next digest"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
            {isLoadingDigest ? (
              <Card>
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-border/30 rounded w-3/4" />
                  <div className="h-4 bg-border/30 rounded w-1/2" />
                  <div className="h-4 bg-border/30 rounded w-2/3" />
                </div>
              </Card>
            ) : digest ? (
              <DigestCard digest={digest} />
            ) : (
              <Card>
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-teal-500/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <svg className="w-6 h-6 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <p className="text-white font-medium mb-1">No digest available yet</p>
                  <p className="text-sm text-muted">Check back soon!</p>
                </div>
              </Card>
            )}
          </section>

          {/* Watchlist Digest */}
          <section>
            <div className="flex flex-col gap-4 mb-5">
              {/* Header Row */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-surface rounded-2xl shadow-neu flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5 sm:w-6 sm:h-6 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg sm:text-xl font-bold text-white">Watchlist Digest</h2>
                    <p className="text-xs sm:text-sm text-muted hidden sm:block">Personalized insights</p>
                  </div>
                </div>
                {tokens.length > 0 && !watchlistDigest && !generateDigestMutation.isPending && (
                  <Button
                    onClick={() => generateDigestMutation.mutate()}
                    disabled={generateDigestMutation.isPending}
                    className="flex-shrink-0"
                  >
                    Generate Digest
                  </Button>
                )}
              </div>

              {/* Compact Watchlist Chips */}
              {!isLoadingWatchlist && (
                <div className="flex flex-wrap items-center gap-2">
                  {visibleTokens.map((token) => (
                    <div
                      key={token.id}
                      className="group flex items-center gap-2 px-3 py-1.5 bg-surface rounded-full border border-border/20 hover:border-border/40 transition-colors"
                    >
                      {token.logoUri ? (
                        <img
                          src={token.logoUri}
                          alt={token.tokenSymbol}
                          className="w-5 h-5 rounded-full"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-5 h-5 bg-gradient-to-br from-teal-500/30 to-teal-600/30 rounded-full flex items-center justify-center text-[10px] font-bold text-white">
                          {token.tokenSymbol.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <span className="text-sm font-medium text-white">{token.tokenSymbol}</span>
                      <button
                        onClick={() => removeFromWatchlistMutation.mutate(token.tokenAddress)}
                        className="w-4 h-4 flex items-center justify-center text-muted hover:text-loss opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-label={`Remove ${token.tokenSymbol}`}
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                  {overflowCount > 0 && (
                    <span className="text-sm text-muted px-2">+{overflowCount} more</span>
                  )}
                  <button
                    onClick={() => setIsAddTokenOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 rounded-full border border-teal-500/20 hover:border-teal-500/40 transition-colors text-sm font-medium"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Add
                  </button>
                </div>
              )}
            </div>

            {isLoadingWatchlist ? (
              <Card>
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-border/30 rounded w-3/4" />
                  <div className="h-4 bg-border/30 rounded w-1/2" />
                </div>
              </Card>
            ) : tokens.length === 0 ? (
              <Card>
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-teal-500/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <svg className="w-6 h-6 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                  </div>
                  <p className="text-white font-medium mb-1">No tokens in watchlist</p>
                  <p className="text-sm text-muted mb-4">
                    Add tokens to get personalized insights
                  </p>
                  <Button onClick={() => setIsAddTokenOpen(true)}>
                    Add Your First Token
                  </Button>
                </div>
              </Card>
            ) : isLoadingWatchlistDigest ? (
              <Card>
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-border/30 rounded w-3/4" />
                  <div className="h-4 bg-border/30 rounded w-1/2" />
                </div>
              </Card>
            ) : generateDigestMutation.isPending ? (
              <Card>
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-teal-500/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <svg className="w-6 h-6 text-teal-400 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                  </div>
                  <p className="text-white font-medium mb-2">Generating your digest...</p>
                  <p className="text-sm text-muted mb-4">
                    AI is searching the web for the latest news
                  </p>
                  <div className="inline-flex items-center gap-2">
                    <div className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <p className="text-xs text-muted mt-4">This may take 30-60 seconds</p>
                </div>
              </Card>
            ) : watchlistDigest ? (
              <DigestCard digest={watchlistDigest} />
            ) : (
              <Card>
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-teal-500/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <svg className="w-6 h-6 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <p className="text-white font-medium mb-1">Generate your personalized digest</p>
                  <p className="text-sm text-muted mb-4">
                    Get AI-powered insights for your watchlist tokens
                  </p>
                  {user?.subscriptionTier === 'free' && (
                    <p className="text-xs text-gray-400">
                      {user.isAdmin ? (
                        <span className="text-teal-400 font-medium">(ADMIN MODE ON)</span>
                      ) : (
                        `${5 - (user.watchlistUsage || 0)} of 5 free digests remaining`
                      )}
                    </p>
                  )}
                </div>
              </Card>
            )}
          </section>
        </div>
      </main>

      <Settings isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      <AddTokenModal
        isOpen={isAddTokenOpen}
        onClose={() => setIsAddTokenOpen(false)}
        onAdd={(token) => addToWatchlistMutation.mutate(token)}
        isAdding={addToWatchlistMutation.isPending}
      />
    </div>
  );
}
