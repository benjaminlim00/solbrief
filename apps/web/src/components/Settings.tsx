import { useState } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { TRADER_TYPES, TRADER_TYPE_LABELS, type TraderType } from '@solbrief/shared';
import { useUserStore } from '@/store/user';
import { updateUser } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Settings({ isOpen, onClose }: SettingsProps) {
  const { getToken, signOut } = useAuth();
  const { user: clerkUser } = useUser();
  const { user, updateTraderType } = useUserStore();
  const [selectedType, setSelectedType] = useState<TraderType | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleSaveTraderType = async () => {
    if (!selectedType || selectedType === user?.traderType) return;

    setIsSaving(true);
    try {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');

      await updateUser(token, { traderType: selectedType });
      updateTraderType(selectedType);
      setSelectedType(null);
    } catch (error) {
      console.error('Failed to update trader type:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = () => {
    signOut();
    onClose();
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-background shadow-neu-xl z-50 overflow-y-auto">
        <div className="p-5 sm:p-8 space-y-6 sm:space-y-8">
          {/* Header */}
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">Settings</h2>
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center text-muted hover:text-white rounded-lg hover:bg-surface transition-all duration-200"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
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
          </div>

          {/* Account */}
          <section className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-teal-500/10 rounded-xl flex items-center justify-center">
                <svg className="w-5 h-5 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Account
              </h3>
            </div>
            <Card>
              <div className="flex items-center gap-5">
                <div className="w-14 h-14 bg-gradient-to-br from-teal-500/30 to-teal-600/30 rounded-xl flex items-center justify-center text-lg font-bold text-white">
                  {clerkUser?.firstName?.[0] || clerkUser?.emailAddresses?.[0]?.emailAddress?.[0]?.toUpperCase() || 'U'}
                </div>
                <div>
                  <p className="font-semibold text-white">
                    {clerkUser?.firstName || 'User'}
                  </p>
                  <p className="text-sm text-muted mt-1">
                    {clerkUser?.emailAddresses?.[0]?.emailAddress}
                  </p>
                </div>
              </div>
            </Card>
          </section>

          {/* Subscription */}
          <section className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-teal-500/10 rounded-xl flex items-center justify-center">
                <svg className="w-5 h-5 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
              </div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Subscription
              </h3>
            </div>
            <Card>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-white text-lg capitalize">
                    {user?.subscriptionTier || 'Free'} Plan
                  </p>
                  {user?.subscriptionTier === 'free' && (
                    <p className="text-sm text-muted mt-1">
                      {5 - (user.watchlistUsage || 0)} watchlist digests remaining
                    </p>
                  )}
                </div>
                {user?.subscriptionTier === 'free' && (
                  <Button size="sm" disabled className="w-full sm:w-auto">
                    Upgrade (Coming Soon)
                  </Button>
                )}
              </div>
            </Card>
          </section>

          {/* Trader Type */}
          <section className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-teal-500/10 rounded-xl flex items-center justify-center">
                <svg className="w-5 h-5 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Trading Style
              </h3>
            </div>
            <div className="space-y-2">
              {TRADER_TYPES.map((type) => {
                const isSelected = selectedType === type;
                const isCurrent = user?.traderType === type;

                return (
                  <button
                    key={type}
                    onClick={() => setSelectedType(type)}
                    className="w-full text-left"
                  >
                    <div
                      className={`p-4 rounded-xl border transition-all duration-200 ${
                        isSelected
                          ? 'bg-teal-500/10 border-teal-500/50'
                          : isCurrent
                          ? 'bg-surface border-border/50'
                          : 'bg-background/50 border-border/30 hover:bg-background/80 hover:border-border/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-white">
                          {TRADER_TYPE_LABELS[type]}
                        </span>
                        {isCurrent && !selectedType && (
                          <span className="text-xs px-2 py-1 bg-gain/10 rounded-lg text-gain font-medium">Current</span>
                        )}
                        {isSelected && (
                          <span className="text-xs px-2 py-1 bg-teal-500/20 rounded-lg text-teal-400 font-medium">Selected</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            {selectedType && selectedType !== user?.traderType && (
              <Button
                onClick={handleSaveTraderType}
                disabled={isSaving}
                className="w-full"
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            )}
          </section>

          {/* Sign Out */}
          <section className="pt-4 border-t border-border/30">
            <button
              onClick={handleSignOut}
              className="w-full p-4 rounded-xl border border-border/30 text-muted hover:text-loss hover:border-loss/30 hover:bg-loss/5 transition-all duration-200 font-medium"
            >
              Sign Out
            </button>
          </section>
        </div>
      </div>
    </>
  );
}
