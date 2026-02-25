import { type InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({
  label,
  error,
  className = '',
  id,
  ...props
}: InputProps) {
  return (
    <div className="space-y-2">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-gray-300">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full px-5 py-4 bg-background shadow-neu-inset rounded-2xl text-white placeholder-muted outline-none focus:shadow-[inset_6px_6px_12px_#0d0d1a,inset_-6px_-6px_12px_#2d2d4a,0_0_20px_rgba(139,92,246,0.3)] transition-all duration-200 ${
          error ? 'shadow-[inset_6px_6px_12px_#0d0d1a,inset_-6px_-6px_12px_#2d2d4a,0_0_15px_rgba(239,68,68,0.4)]' : ''
        } ${className}`}
        {...props}
      />
      {error && <p className="text-sm text-loss">{error}</p>}
    </div>
  );
}
