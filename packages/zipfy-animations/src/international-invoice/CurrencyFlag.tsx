import React from 'react';
import type { SourceCurrency } from './types';

export const CurrencyFlag: React.FC<{ currency: SourceCurrency | 'BRL' }> = ({
  currency,
}) => {
  switch (currency) {
    case 'USD':
      return (
        <span className="inline-flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border border-black/10 text-[11px] bg-blue-900">
          <svg viewBox="0 0 24 24" className="h-full w-full">
            <rect width="24" height="24" fill="#B22234" />
            <path
              d="M0 4h24M0 9h24M0 14h24M0 19h24"
              stroke="#fff"
              strokeWidth="2.2"
            />
            <rect width="11" height="12" fill="#3C3B6E" />
          </svg>
        </span>
      );
    case 'BRL':
      return (
        <span className="inline-flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border border-black/10">
          <svg viewBox="0 0 24 24" className="h-full w-full">
            <rect width="24" height="24" fill="#009B3A" />
            <polygon points="12,3 21,12 12,21 3,12" fill="#FEDF00" />
            <circle cx="12" cy="12" r="4.2" fill="#002776" />
          </svg>
        </span>
      );
    case 'EUR':
      return (
        <span className="inline-flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border border-black/10">
          <svg viewBox="0 0 24 24" className="h-full w-full">
            <rect width="24" height="24" fill="#003399" />
            <circle
              cx="12"
              cy="12"
              r="6"
              fill="none"
              stroke="#FFCC00"
              strokeWidth="1.6"
              strokeDasharray="1.5 2.4"
            />
          </svg>
        </span>
      );
    case 'GBP':
      return (
        <span className="inline-flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border border-black/10">
          <svg viewBox="0 0 24 24" className="h-full w-full">
            <rect width="24" height="24" fill="#012169" />
            <path d="M0 0l24 24M24 0L0 24" stroke="#fff" strokeWidth="4" />
            <path d="M0 0l24 24M24 0L0 24" stroke="#C8102E" strokeWidth="1.8" />
            <path d="M12 0v24M0 12h24" stroke="#fff" strokeWidth="6" />
            <path d="M12 0v24M0 12h24" stroke="#C8102E" strokeWidth="3.2" />
          </svg>
        </span>
      );
    case 'AUD':
      return (
        <span className="inline-flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border border-black/10">
          <svg viewBox="0 0 24 24" className="h-full w-full">
            <rect width="24" height="24" fill="#00008B" />
            <rect width="11" height="11" fill="#012169" />
            <path d="M5.5 0v11M0 5.5h11" stroke="#fff" strokeWidth="2.5" />
            <path d="M5.5 0v11M0 5.5h11" stroke="#E4002B" strokeWidth="1.3" />
            <circle cx="17" cy="15" r="1.4" fill="#fff" />
            <circle cx="18" cy="7" r="1.1" fill="#fff" />
          </svg>
        </span>
      );
  }
};
