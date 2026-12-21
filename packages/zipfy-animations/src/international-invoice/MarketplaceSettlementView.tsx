import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

export const MarketplaceSettlementView: React.FC<{
  onMorphToWise: () => void;
}> = ({ onMorphToWise }) => {
  return (
    <div className="relative mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-6 md:grid-cols-3">
      {/* Left Column: Invoice & Contract */}
      <motion.div
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -24, scale: 0.96 }}
        transition={{ duration: 0.35 }}
        className="space-y-3 rounded-2xl border p-4"
        style={{
          backgroundColor: 'var(--card-bg)',
          borderColor: 'var(--card-border)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          FX Invoicing Flow
        </div>
        <div className="text-sm font-semibold">Invoice #INV-2048 - US Client</div>
        <div className="flex justify-between text-xs text-[var(--text-secondary)]">
          <span>Gross invoice</span>
          <span className="font-semibold tabular-nums">$12,500.00</span>
        </div>
        <div className="flex justify-between text-xs text-[var(--text-secondary)]">
          <span>Net settled to balance</span>
          <span
            className="font-semibold tabular-nums"
            style={{ color: 'var(--accent-primary)' }}
          >
            $12,300.00
          </span>
        </div>
      </motion.div>

      {/* Center Column: Central Component that Morphs into Wise Swap */}
      <motion.div
        layoutId="hero-payment-card"
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 rounded-2xl border p-6 shadow-lg"
        style={{
          backgroundColor: 'var(--card-bg)',
          borderColor: 'var(--card-border)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="text-xs font-medium text-[var(--text-secondary)]">
          Marketplace Account
        </div>
        <div className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
          $100,712.54
        </div>

        <div
          className="my-4 space-y-2 border-y py-3 text-xs"
          style={{ borderColor: 'var(--card-border)' }}
        >
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Incoming Invoice</span>
            <span className="tabular-nums text-[var(--rate-highlight)]">
              +$12,300.00
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Platform Fee (5%)</span>
            <span className="tabular-nums">$615.00 reserved</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Net Settled</span>
            <span className="font-semibold tabular-nums">$9,742.46</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onMorphToWise}
          className="flex w-full items-center justify-center gap-2 py-2.5 text-xs font-semibold transition-transform active:scale-95"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-primary-text)',
            borderRadius: 'var(--btn-radius)',
          }}
        >
          Convert &amp; Invoice in BRL
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </motion.div>

      {/* Right Column: Payouts */}
      <motion.div
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 24, scale: 0.96 }}
        transition={{ duration: 0.35 }}
        className="space-y-3 rounded-2xl border p-4"
        style={{
          backgroundColor: 'var(--card-bg)',
          borderColor: 'var(--card-border)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium">Customer Payout</span>
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-primary)',
            }}
          >
            Settled
          </span>
        </div>
        <div className="text-lg font-semibold tabular-nums">$9,742.46</div>
        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>Tax Reserve</span>
          <span className="tabular-nums">$1,845.00</span>
        </div>
      </motion.div>
    </div>
  );
};
