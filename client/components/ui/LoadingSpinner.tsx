'use client';

import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  size?: number;
  className?: string;
  text?: string;
}

export function LoadingSpinner({ size = 24, className = '', text }: LoadingSpinnerProps) {
  return (
    <div className={`loading-spinner ${className}`}>
      <Loader2 size={size} className="spin" />
      {text && <span className="loading-text">{text}</span>}
    </div>
  );
}