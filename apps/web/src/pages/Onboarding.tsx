import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import { TRADER_TYPES, TRADER_TYPE_LABELS, type TraderType } from '@solbrief/shared';
import { useUserStore } from '@/store/user';
import { updateUser } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

const TRADER_TYPE_DESCRIPTIONS: Record<TraderType, string> = {
  meme_trader: 'Track trending meme coins, social buzz, and viral token momentum.',
  token_hunter: 'Discover new launches, early movers, and promising new projects.',
  defi_trader: 'Monitor DeFi protocols, TVL changes, and yield opportunities.',
  whale_watcher: 'Follow large wallet movements and smart money flows.',
  airdrop_hunter: 'Find protocols with airdrop potential and points programs.',
};

export function Onboarding() {
  const { getToken } = useAuth();
  const navigate = useNavigate();
  const { updateTraderType, setNeedsOnboarding } = useUserStore();
  const [selectedType, setSelectedType] = useState<TraderType | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!selectedType) return;

    setIsSubmitting(true);
    try {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');

      await updateUser(token, { traderType: selectedType });
      updateTraderType(selectedType);
      setNeedsOnboarding(false);
      navigate('/dashboard');
    } catch (error) {
      console.error('Failed to update trader type:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-lg w-full space-y-10">
        {/* Header */}
        <div className="text-center">
          <img src="/logo.svg" alt="Solbrief" className="h-12 mx-auto mb-6" />
          <h1 className="text-3xl font-bold text-white">Welcome to Solbrief</h1>
          <p className="text-muted mt-3 text-lg">
            Choose your trading style to get personalized digests
          </p>
        </div>

        {/* Trader Type Selection */}
        <Card padding="lg" className="space-y-5">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 bg-surface rounded-2xl shadow-neu flex items-center justify-center">
              <svg className="w-6 h-6 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <h2 className="text-sm font-bold text-muted uppercase tracking-wider">
              Trading Style
            </h2>
          </div>
          <div className="space-y-3">
            {TRADER_TYPES.map((type) => {
              const isSelected = selectedType === type;
              return (
                <button
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className="w-full text-left"
                >
                  <div
                    className={`p-5 rounded-2xl transition-all duration-300 ${
                      isSelected
                        ? 'bg-surface shadow-neu-lg shadow-glow-accent'
                        : 'bg-background shadow-neu-inset-lg hover:shadow-neu-inset'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-white">
                        {TRADER_TYPE_LABELS[type]}
                      </h3>
                      {isSelected && (
                        <span className="text-xs px-3 py-1.5 bg-teal-500/25 rounded-xl text-teal-400 font-semibold">Selected</span>
                      )}
                    </div>
                    <p className="text-sm text-muted mt-2">
                      {TRADER_TYPE_DESCRIPTIONS[type]}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        <Button
          onClick={handleSubmit}
          disabled={!selectedType || isSubmitting}
          className="w-full"
          size="lg"
        >
          {isSubmitting ? 'Saving...' : 'Continue'}
        </Button>
      </div>
    </div>
  );
}
