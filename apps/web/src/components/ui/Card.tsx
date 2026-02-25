import { type HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'elevated' | 'inset';
}

export function Card({
  children,
  padding = 'md',
  variant = 'default',
  className = '',
  ...props
}: CardProps) {
  const paddings = {
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };

  const variants = {
    default: 'bg-surface shadow-neu-lg',
    elevated: 'bg-surface-elevated shadow-neu-xl',
    inset: 'bg-background shadow-neu-inset-lg',
  };

  // Inset variant doesn't get the highlight overlay (it's a "well" not raised)
  const showHighlight = variant !== 'inset';

  return (
    <div
      className={`relative overflow-hidden rounded-3xl transition-all duration-300 ${variants[variant]} ${paddings[padding]} ${className}`}
      {...props}
    >
      {showHighlight && (
        <div className="absolute inset-0 rounded-3xl bg-gradient-to-b from-white/[0.03] to-transparent pointer-events-none z-0" />
      )}
      {children}
    </div>
  );
}
