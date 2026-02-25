import type { ReactNode } from 'react';
import type { DigestContent, Insight, InsightType } from '@solbrief/shared';
import { Card } from './Card';
import { AnimatedItem } from './AnimatedItem';
import { SafetyBadge } from './SafetyBadge';

interface DigestCardProps {
  digest: DigestContent;
  title?: string;
}

function formatPriceChange(change: number | undefined): string {
  if (change === undefined) return '';
  const sign = change >= 0 ? '+' : '';
  return `${sign}${change.toFixed(1)}%`;
}

// Parses markdown links [text](url) and returns React elements
function parseMarkdownLinks(text: string): ReactNode {
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match;

  while ((match = linkRegex.exec(text)) !== null) {
    // Add text before the link
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    // Add the link
    parts.push(
      <a
        key={match.index}
        href={match[2]}
        target="_blank"
        rel="noopener noreferrer"
        className="text-teal-400 hover:text-teal-300 underline underline-offset-2"
      >
        {match[1]}
      </a>
    );
    lastIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

// Parses observation text to separate main content from citation
// Format: "[Observation] — [source name](url) ([time ago])"
function renderObservation(observation: string) {
  const separatorIndex = observation.indexOf(' — ');
  if (separatorIndex === -1) {
    return <span>{parseMarkdownLinks(observation)}</span>;
  }

  const content = observation.slice(0, separatorIndex);
  const citation = observation.slice(separatorIndex + 3); // skip " — "

  return (
    <>
      <span>{parseMarkdownLinks(content)}</span>
      <span className="text-muted text-xs ml-1">— {parseMarkdownLinks(citation)}</span>
    </>
  );
}

// Get styling for implication based on insight type
function getImplicationStyles(type: InsightType): { icon: ReactNode; bgClass: string; textClass: string } {
  switch (type) {
    case 'opportunity':
      return {
        icon: (
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
        ),
        bgClass: 'bg-gain/10',
        textClass: 'text-gain',
      };
    case 'risk':
      return {
        icon: (
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        ),
        bgClass: 'bg-loss/10',
        textClass: 'text-loss',
      };
    case 'neutral':
    default:
      return {
        icon: (
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        ),
        bgClass: 'bg-white/5',
        textClass: 'text-muted',
      };
  }
}

function InsightItem({ insight, index }: { insight: Insight; index: number }) {
  const { icon, bgClass, textClass } = getImplicationStyles(insight.type);

  return (
    <AnimatedItem delay={index * 0.1}>
      <li className="space-y-2">
        <div className="flex gap-3 text-sm text-gray-300 leading-relaxed">
          <span className="text-teal-400 shrink-0">•</span>
          <span>{renderObservation(insight.observation)}</span>
        </div>
        <div className={`ml-6 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium ${bgClass} ${textClass}`}>
          {icon}
          <span>{insight.implication}</span>
        </div>
      </li>
    </AnimatedItem>
  );
}

export function DigestCard({ digest, title }: DigestCardProps) {
  return (
    <Card padding='lg' className='space-y-8'>
      {title && <h2 className='text-xl font-bold text-white'>{title}</h2>}

      {/* Key Insights */}
      <div className='space-y-4'>
        <div className='flex items-center gap-3'>
          <div className='w-10 h-10 bg-teal-500/10 rounded-xl flex items-center justify-center'>
            <svg
              className='w-5 h-5 text-teal-400'
              fill='none'
              viewBox='0 0 24 24'
              stroke='currentColor'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={2}
                d='M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z'
              />
            </svg>
          </div>
          <h3 className='text-sm font-bold text-white uppercase tracking-wider'>
            Key Insights
          </h3>
        </div>
        <ul className='space-y-4 ml-[20px]'>
          {digest.insights.map((insight, i) => (
            <InsightItem key={i} insight={insight} index={i} />
          ))}
        </ul>
      </div>

      {/* Tokens to Watch */}
      {digest.tokensToWatch.length > 0 && (
        <div className='space-y-4'>
          <div className='flex items-center gap-3'>
            <div className='w-10 h-10 bg-teal-500/10 rounded-xl flex items-center justify-center'>
              <svg
                className='w-5 h-5 text-teal-400'
                fill='none'
                viewBox='0 0 24 24'
                stroke='currentColor'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M15 12a3 3 0 11-6 0 3 3 0 016 0z'
                />
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'
                />
              </svg>
            </div>
            <h3 className='text-sm font-bold text-white uppercase tracking-wider'>
              Tokens to Watch
            </h3>
          </div>
          <div className='space-y-3'>
            {digest.tokensToWatch.map((token, i) => {
              const isNew = token.priceChange24h === undefined;
              const hasValidAddress = !!token.address;
              const Wrapper = hasValidAddress ? 'a' : 'div';
              const wrapperProps = hasValidAddress
                ? {
                    href: `https://jup.ag/tokens/${token.address}`,
                    target: '_blank' as const,
                    rel: 'noopener noreferrer',
                  }
                : {};

              return (
                <AnimatedItem key={i} delay={i * 0.1}>
                  <Wrapper
                    {...wrapperProps}
                    className={`group flex items-center gap-3 sm:gap-4 p-3 sm:p-4 bg-background/50 rounded-xl border border-border/30 transition-all duration-200 ${
                      hasValidAddress ? 'hover:bg-background/80 hover:border-border/50 cursor-pointer' : ''
                    }`}
                  >
                    {/* Token Avatar */}
                    {token.logoUri ? (
                      <img
                        src={token.logoUri}
                        alt={token.symbol}
                        className='w-10 h-10 sm:w-12 sm:h-12 rounded-xl shrink-0'
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                          (
                            e.target as HTMLImageElement
                          ).nextElementSibling?.classList.remove("hidden");
                        }}
                      />
                    ) : null}
                    <div
                      className={`w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-teal-500/30 to-teal-600/30 rounded-xl flex items-center justify-center text-xs sm:text-sm font-bold text-white shrink-0 ${
                        token.logoUri ? "hidden" : ""
                      }`}
                    >
                      {token.symbol.slice(0, 2).toUpperCase()}
                    </div>

                    {/* Token Info */}
                    <div className='flex-1 min-w-0'>
                      <div className='flex items-center gap-2 flex-wrap'>
                        <span className='font-bold text-white'>
                          {token.symbol}
                        </span>
                        {token.isVerified !== undefined && (
                          <SafetyBadge
                            isVerified={token.isVerified}
                            organicScoreLabel={token.organicScoreLabel}
                            audit={token.audit}
                          />
                        )}
                        <span className='text-muted text-sm truncate'>
                          {token.name}
                        </span>
                      </div>
                      <p className='text-sm text-gray-400 mt-1'>
                        {token.reason}
                      </p>
                    </div>

                    {/* Price Change Badge */}
                    {isNew ? (
                      <div className='px-3 py-1.5 rounded-lg bg-orange-500/10 shrink-0'>
                        <span className='text-sm font-bold text-orange-400'>
                          NEW
                        </span>
                      </div>
                    ) : (
                      <div
                        className={`px-3 py-1.5 rounded-lg shrink-0 ${
                          token.priceChange24h! >= 0
                            ? "bg-gain/10"
                            : "bg-loss/10"
                        }`}
                      >
                        <span
                          className={`text-sm font-mono font-bold ${
                            token.priceChange24h! >= 0
                              ? "text-gain"
                              : "text-loss"
                          }`}
                        >
                          {formatPriceChange(token.priceChange24h)}
                        </span>
                      </div>
                    )}
                    {hasValidAddress && (
                      <svg
                        className='w-4 h-4 text-muted opacity-0 group-hover:opacity-100 transition-opacity shrink-0'
                        fill='none'
                        viewBox='0 0 24 24'
                        stroke='currentColor'
                      >
                        <path
                          strokeLinecap='round'
                          strokeLinejoin='round'
                          strokeWidth={2}
                          d='M9 5l7 7-7 7'
                        />
                      </svg>
                    )}
                  </Wrapper>
                </AnimatedItem>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-4 border-t border-border/30'>
        <div className='flex items-center gap-2'>
          <div className='w-2 h-2 bg-gain rounded-full animate-pulse' />
          <span className='text-xs text-muted'>AI-generated insights</span>
        </div>
        <p className='text-xs text-muted font-mono'>
          {new Date(digest.generatedAt).toLocaleString()}
        </p>
      </div>
    </Card>
  );
}
