import { type ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const baseStyles =
    'relative overflow-hidden inline-flex items-center justify-center font-semibold rounded-2xl transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-gradient-to-b from-teal-500 to-teal-600 text-gray-900 font-bold shadow-[6px_6px_12px_rgba(0,0,0,0.5),-4px_-4px_8px_rgba(255,255,255,0.05),inset_0_1px_0_rgba(255,255,255,0.2),inset_0_-1px_0_rgba(0,0,0,0.1)] hover:from-teal-400 hover:to-teal-500 hover:shadow-[8px_8px_16px_rgba(0,0,0,0.5),-6px_-6px_12px_rgba(255,255,255,0.05),0_0_20px_rgba(45,212,191,0.4),inset_0_1px_0_rgba(255,255,255,0.2)] hover:scale-[1.02] active:shadow-[inset_4px_4px_8px_rgba(0,0,0,0.3),inset_-2px_-2px_4px_rgba(255,255,255,0.1)] active:scale-[0.98]',
    secondary: 'bg-surface text-white shadow-neu hover:shadow-neu-lg active:shadow-neu-inset',
    ghost: 'text-muted hover:text-white hover:bg-surface/50',
  };

  const sizes = {
    sm: 'px-5 py-2.5 text-sm',
    md: 'px-6 py-3 text-sm',
    lg: 'px-8 py-4 text-base',
  };

  // Primary and secondary get highlight overlay
  const showHighlight = variant === 'primary' || variant === 'secondary';

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {showHighlight && (
        <span className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/[0.08] to-transparent pointer-events-none" />
      )}
      <span className="relative">{children}</span>
    </button>
  );
}
