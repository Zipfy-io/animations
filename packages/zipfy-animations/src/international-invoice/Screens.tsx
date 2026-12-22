import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import {
  ChevronDown,
  Upload,
  Send,
  FileDown,
  X,
  Check,
  Building2,
  Landmark,
} from 'lucide-react';
import {
  CURRENCY_SYMBOLS,
  InvoiceFormState,
  PAYMENT_RAILS,
  SourceCurrency,
  ThemeLayout,
  calculateFxSettlement,
  invertBrlToSourceAmount,
} from './types';
import { CurrencyFlag } from './CurrencyFlag';

export interface ScreenProps {
  form: InvoiceFormState;
  setForm: React.Dispatch<React.SetStateAction<InvoiceFormState>>;
  layout?: ThemeLayout;
  /** 'schema' renders exact Marketplace Account SQL card; 'fx' morphs smoothly into 1. Amount & BRL FX */
  mode?: 'schema' | 'fx';
  onMorphToFx?: () => void;
  onNext?: () => void;
  onBack?: () => void;
}

const ENTER_EASE = [0.22, 1, 0.36, 1] as const;
const MORPH_SPRING = {
  type: 'spring' as const,
  stiffness: 170,
  damping: 24,
};

const SCRAMBLE_GLYPHS = '0123456789#¤§◊$0123456789';

function scrambleValue(target: string, progress: number, tick: number): string {
  if (progress >= 1) return target;
  const lockedCount = Math.floor(progress * target.length);
  let out = '';
  for (let i = 0; i < target.length; i++) {
    const ch = target[i];
    if (i < lockedCount || ch === ',' || ch === '.' || ch === ' ') {
      out += ch;
    } else {
      const idx = (tick * 7 + i * 13 + target.charCodeAt(i)) % SCRAMBLE_GLYPHS.length;
      out += SCRAMBLE_GLYPHS[idx];
    }
  }
  return out;
}

function useTokenScramble(
  target: string,
  active: boolean,
  durationMs: number,
  delayMs: number,
  triggerKey: number,
): string {
  const [display, setDisplay] = useState(target);
  const lastTriggerRef = useRef(triggerKey);

  useEffect(() => {
    if (!active || triggerKey === 0 || triggerKey === lastTriggerRef.current) {
      setDisplay(target);
      return;
    }
    lastTriggerRef.current = triggerKey;

    let tickCount = 0;
    let intervalId = 0;
    const delayTimer = window.setTimeout(() => {
      const totalTicks = Math.max(1, Math.round(durationMs / 40));
      setDisplay(scrambleValue(target, 0, 0));
      intervalId = window.setInterval(() => {
        tickCount += 1;
        const p = Math.min(1, tickCount / totalTicks);
        setDisplay(scrambleValue(target, p, tickCount));
        if (p >= 1) {
          window.clearInterval(intervalId);
        }
      }, 40);
    }, delayMs);

    return () => {
      window.clearTimeout(delayTimer);
      window.clearInterval(intervalId);
    };
  }, [active, triggerKey, target, durationMs, delayMs]);

  return display;
}

interface SqlLedgerRow {
  k: string;
  v: string;
  mono?: boolean;
  bold?: boolean;
  positive?: boolean;
  scaffolding?: boolean;
  dividerBefore?: 'dotted' | 'hairline';
}

const SQL_LEDGER_ROWS: readonly SqlLedgerRow[] = [
  { k: 'account_number', v: '•••• 8241', mono: true, scaffolding: true },
  { k: 'routing_number', v: '021000021', mono: true, scaffolding: true },
  {
    k: 'Opening Balance',
    v: '$100,000.00',
    scaffolding: true,
    dividerBefore: 'dotted',
  },
  { k: 'Incoming Invoice', v: '+$12,300.00', positive: true },
  {
    k: 'New Account Balance',
    v: '$112,300.00',
    bold: true,
    scaffolding: true,
    dividerBefore: 'hairline',
  },
  { k: 'Platform Fee (5%)', v: '-$615.00' },
  { k: 'Platform Consumption', v: '-$97.54' },
  { k: 'Auto Taxes (15%)', v: '-$1,845.00' },
  {
    k: 'Net Settled',
    v: '$9,742.46',
    bold: true,
    dividerBefore: 'hairline',
  },
  { k: 'currency', v: 'USD', mono: true, scaffolding: true },
  {
    k: 'account_type',
    v: 'Checking (Operating)',
    mono: true,
    scaffolding: true,
  },
];

const formatMoney = (value: number) =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const parseAmountInput = (raw: string): number => {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'CL';

const PillMetadataBar: React.FC = () => (
  <div
    className="mt-2 flex shrink-0 items-center justify-between border-t pt-2 text-[10px] font-medium"
    style={{ borderColor: 'var(--card-border)', color: 'var(--text-muted)' }}
  >
    <span>Secured FX · Pix BRL</span>
    <span>24h Rate</span>
  </div>
);

/* ============================================================================
 * SCREEN 1: Unified Persistent Schema <-> FX Calculator Morph (<LayoutGroup id="schema-morph">)
 *   - 0. Schema: Exact Marketplace Account SQL ledger card
 *   - 1. Transmorph: 850ms 4-phase physical morph with shared layoutId anchors,
 *     vertical SQL row collapse, live number rolls, top-to-bottom shimmer, and CTA sheen
 *   - Reverse (1 -> 0): Smooth reversal back to full SQL table
 * ============================================================================ */
export const Screen1FxCalculator: React.FC<ScreenProps> = ({
  form,
  setForm,
  layout = 'classic',
  mode = 'fx',
  onMorphToFx,
  onNext,
}) => {
  const [sourceDraft, setSourceDraft] = useState<string | null>(null);
  const [brlDraft, setBrlDraft] = useState<string | null>(null);
  const [morphRunId, setMorphRunId] = useState(0);
  const [beamVisible, setBeamVisible] = useState(false);
  const prevModeRef = useRef(mode);

  const isSchema = mode === 'schema';
  const isEditorial = layout === 'editorial';
  const isPill = layout === 'pill';

  useEffect(() => {
    if (prevModeRef.current === 'schema' && mode === 'fx') {
      setMorphRunId((n) => n + 1);
      setBeamVisible(true);
    } else if (mode === 'schema') {
      setBeamVisible(false);
    }
    prevModeRef.current = mode;
  }, [mode]);

  const {
    fxRate,
    zipfyFee,
    exchangeFee,
    platformFee,
    platformConsumption,
    autoTaxes,
    netConverted,
    brlAmount,
  } = calculateFxSettlement(
    form.sourceAmount,
    form.sourceCurrency,
    form.autoTaxMode,
    form.taxRate,
  );

  const displayClientPays =
    form.autoTaxMode === 'tax-customer'
      ? form.sourceAmount + autoTaxes
      : form.sourceAmount;

  // 40ms-tick token scrambles during SQL Decrypt & Contract morph (50ms -> 420ms)
  const morphActive = !isSchema && morphRunId > 0;
  const scrambledSource = useTokenScramble(
    formatMoney(displayClientPays),
    morphActive,
    340,
    60,
    morphRunId,
  );
  const scrambledZipfyFee = useTokenScramble(
    `${formatMoney(zipfyFee)} ${form.sourceCurrency}`,
    morphActive,
    300,
    120,
    morphRunId,
  );
  const scrambledPlatformFee = useTokenScramble(
    `${formatMoney(platformFee)} ${form.sourceCurrency}`,
    morphActive,
    300,
    150,
    morphRunId,
  );
  const scrambledRate = useTokenScramble(
    fxRate.toFixed(4),
    morphActive,
    320,
    190,
    morphRunId,
  );
  const scrambledBrl = useTokenScramble(
    formatMoney(brlAmount),
    morphActive,
    340,
    430,
    morphRunId,
  );

  const handleSourceChange = (raw: string) => {
    setSourceDraft(raw);
    const num = parseAmountInput(raw);
    setForm((prev) => ({ ...prev, sourceAmount: num }));
  };

  const handleBrlChange = (raw: string) => {
    setBrlDraft(raw);
    const targetBrl = parseAmountInput(raw);
    const impliedSource = invertBrlToSourceAmount(
      targetBrl,
      form.sourceCurrency,
    );
    setForm((prev) => ({ ...prev, sourceAmount: impliedSource }));
  };

  const fxTimelineRows = [
    {
      sym: '−',
      left: scrambledZipfyFee,
      right: 'Zipfy fee (0.79%)',
      bold: false,
      positive: false,
      dividerBefore: false,
    },
    {
      sym: '−',
      left: `${formatMoney(exchangeFee)} ${form.sourceCurrency}`,
      right: 'Exchange fees (0.81%)',
      bold: false,
      positive: false,
      dividerBefore: false,
    },
    {
      sym: '−',
      left: scrambledPlatformFee,
      right: 'Platform fee (5%)',
      bold: false,
      positive: false,
      dividerBefore: false,
    },
    {
      sym: '−',
      left: `${formatMoney(platformConsumption)} ${form.sourceCurrency}`,
      right: 'Platform consumption',
      bold: false,
      positive: false,
      dividerBefore: false,
    },
    {
      sym: form.autoTaxMode === 'tax-customer' ? '+' : '−',
      left: `${formatMoney(autoTaxes)} ${form.sourceCurrency}`,
      right:
        form.autoTaxMode !== undefined
          ? 'Auto-tax (customer)'
          : 'Auto taxes (15%)',
      bold: false,
      positive: form.autoTaxMode === 'tax-customer',
      dividerBefore: false,
    },
    {
      sym: '=',
      left: `${formatMoney(netConverted)} ${form.sourceCurrency}`,
      right: 'Net settled (USD)',
      bold: true,
      positive: false,
      dividerBefore: true,
    },
    {
      sym: '×',
      left: scrambledRate,
      right: 'Guaranteed rate (24h)',
      bold: true,
      positive: true,
      dividerBefore: false,
    },
  ];

  // Shared persistent header inside Card 1 (morphs [Bank][EM] Marketplace Account <-> [FX] 1. Amount & BRL FX)
  const cardHeader = (
    <div
      onClick={isSchema ? onMorphToFx : undefined}
      className={`mb-3 flex shrink-0 items-center justify-between border-b pb-2.5 ${
        isSchema ? 'cursor-pointer' : ''
      }`}
      style={{ borderColor: isSchema ? '#E2E8F0' : 'var(--card-border)' }}
    >
      <div className="flex min-w-0 items-center gap-2">
        {(!isEditorial || isSchema) && (
          <motion.span
            layoutId="morph-header-badge"
            transition={MORPH_SPRING}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-[10px] font-bold tracking-tight"
            style={{
              backgroundColor: isSchema ? '#F1F5F9' : 'var(--accent-soft)',
              borderColor: isSchema
                ? 'transparent'
                : 'var(--accent-soft-border)',
              color: isSchema ? '#64748B' : 'var(--accent-link)',
            }}
          >
            {isSchema ? <Landmark className="h-3.5 w-3.5" /> : 'FX'}
          </motion.span>
        )}

        <AnimatePresence initial={false}>
          {isSchema && (
            <motion.span
              key="em-badge"
              initial={{ opacity: 0, scale: 0.6, width: 0 }}
              animate={{
                opacity: 1,
                scale: 1,
                width: 24,
                transition: { duration: 0.22, ease: ENTER_EASE },
              }}
              exit={{
                opacity: 0,
                scale: 0.6,
                width: 0,
                marginRight: -8,
                transition: { duration: 0.2, ease: 'easeIn' },
              }}
              className="flex h-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#CBD5E1]/60 text-[10px] font-semibold text-[#475569]"
            >
              EM
            </motion.span>
          )}
        </AnimatePresence>

        <div className="min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={isSchema ? 'schema-title' : 'fx-title'}
              initial={{ opacity: 0, y: -4 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: 0.22, ease: ENTER_EASE },
              }}
              exit={{
                opacity: 0,
                y: 4,
                transition: { duration: 0.12, ease: 'easeIn' },
              }}
            >
              <div
                className={
                  isSchema
                    ? 'truncate text-[13px] font-semibold leading-tight text-[#0F172A]'
                    : isEditorial
                      ? 'truncate font-serif text-[14px] font-semibold leading-tight text-[var(--text-primary)]'
                      : 'truncate text-xs font-semibold leading-tight text-[var(--text-primary)]'
                }
              >
                {isSchema ? 'Marketplace Account' : '1. Amount & BRL FX'}
              </div>
              <div
                className={
                  isSchema
                    ? 'truncate text-[10.5px] leading-tight text-[#64748B]'
                    : 'truncate font-mono text-[10px] leading-tight text-[var(--text-muted)]'
                }
              >
                {isSchema
                  ? 'Ex. Marketplace • Primary Operating'
                  : 'Mid-market • 24h guaranteed'}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {!isSchema && (
          <motion.span
            key="fx-dot"
            initial={{ scale: 0, opacity: 0 }}
            animate={{
              scale: 1,
              opacity: 1,
              transition: { duration: 0.22, delay: 0.1, ease: ENTER_EASE },
            }}
            exit={{ scale: 0, opacity: 0, transition: { duration: 0.14 } }}
            className={`h-2 w-2 shrink-0 ${
              isEditorial ? 'rounded-[2px]' : 'rounded-full'
            }`}
            style={{ backgroundColor: 'var(--accent-link)' }}
          />
        )}
      </AnimatePresence>
    </div>
  );

  // Editorial layout (Stage 3 Mocha Light / Mocha Dark)
  if (!isSchema && isEditorial) {
    return (
      <LayoutGroup id="schema-to-fx">
        <div className="flex h-full flex-col text-[var(--text-primary)]">
          {cardHeader}
          <div className="flex min-h-0 flex-1 flex-col justify-between">
            <div className="space-y-2.5">
              <div>
                <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Client pays (Invoice amount)
                </label>
                <div
                  className="flex items-center justify-between border px-3 py-1.5"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    borderColor: 'var(--input-border)',
                    borderRadius: 'var(--input-radius)',
                  }}
                >
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label="Client pays invoice amount"
                    value={
                      sourceDraft !== null
                        ? sourceDraft
                        : formatMoney(form.sourceAmount)
                    }
                    onFocus={() =>
                      setSourceDraft(
                        form.sourceAmount ? String(form.sourceAmount) : '',
                      )
                    }
                    onBlur={() => setSourceDraft(null)}
                    onChange={(e) => handleSourceChange(e.target.value)}
                    className="w-full min-w-0 bg-transparent text-[17px] font-semibold leading-tight tabular-nums outline-none"
                  />
                  <div className="relative flex shrink-0 items-center gap-1.5 pl-2">
                    <CurrencyFlag currency={form.sourceCurrency} />
                    <select
                      aria-label="Invoice Currency"
                      value={form.sourceCurrency}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          sourceCurrency: e.target.value as SourceCurrency,
                        }))
                      }
                      className="cursor-pointer appearance-none bg-transparent pr-4 text-xs font-semibold outline-none"
                    >
                      {(['USD', 'EUR', 'GBP', 'AUD'] as SourceCurrency[]).map(
                        (c) => (
                          <option key={c} value={c} className="text-black">
                            {c}
                          </option>
                        ),
                      )}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  </div>
                </div>
              </div>

              <div
                className="divide-y overflow-hidden border text-[10.5px]"
                style={{
                  borderColor: 'var(--card-border)',
                  borderRadius: 'var(--input-radius)',
                  backgroundColor: 'var(--surface-bg)',
                }}
              >
                {[
                  {
                    label: 'Zipfy (0.79%) + FX (0.81%)',
                    value: `-${formatMoney(zipfyFee + exchangeFee)} ${form.sourceCurrency}`,
                  },
                  {
                    label: 'Platform (5%) + Usage',
                    value: `-${formatMoney(platformFee + platformConsumption)} ${form.sourceCurrency}`,
                  },
                  {
                    label: 'Auto taxes (15%)',
                    value: `-${formatMoney(autoTaxes)} ${form.sourceCurrency}`,
                  },
                  {
                    label: 'Net settled (USD)',
                    value: `${formatMoney(netConverted)} ${form.sourceCurrency}`,
                    bold: true,
                  },
                  {
                    label: 'Guaranteed rate (24h)',
                    value: fxRate.toFixed(4),
                    positive: true,
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between px-2.5 py-1"
                    style={{ borderColor: 'var(--card-border)' }}
                  >
                    <span className="text-[var(--text-secondary)]">
                      {row.label}
                    </span>
                    <span
                      className={`tabular-nums ${
                        row.bold || row.positive
                          ? 'font-semibold'
                          : 'font-medium'
                      }`}
                      style={
                        row.positive
                          ? { color: 'var(--positive-fx)' }
                          : undefined
                      }
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={onNext}
                className="h-9 w-full cursor-pointer text-xs font-semibold tracking-wide transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-text)',
                  borderRadius: 'var(--btn-radius)',
                }}
              >
                Get started
              </button>
            </div>

            <div
              className="border px-3 py-2"
              style={{
                backgroundColor: 'var(--surface-bg)',
                borderColor: 'var(--card-border)',
                borderRadius: 'var(--input-radius)',
              }}
            >
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  You receive in Reais
                </label>
                <span
                  className="text-[10px] font-semibold"
                  style={{ color: 'var(--positive-fx)' }}
                >
                  Pix · Instant
                </span>
              </div>
              <div className="flex items-center justify-between">
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label="You receive directly in Reais"
                  value={brlDraft !== null ? brlDraft : formatMoney(brlAmount)}
                  onFocus={() =>
                    setBrlDraft(brlAmount ? String(brlAmount) : '')
                  }
                  onBlur={() => setBrlDraft(null)}
                  onChange={(e) => handleBrlChange(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-base font-semibold leading-tight tabular-nums outline-none"
                />
                <div className="flex shrink-0 items-center gap-1.5 pl-2">
                  <CurrencyFlag currency="BRL" />
                  <span className="text-xs font-semibold">BRL</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </LayoutGroup>
    );
  }

  // Persistent single-tree SQL Decrypt & Contract morph (<LayoutGroup id="schema-to-fx">)
  return (
    <LayoutGroup id="schema-to-fx">
      <div
        role={isSchema ? 'button' : undefined}
        tabIndex={isSchema ? 0 : undefined}
        aria-label={
          isSchema
            ? 'Transform Marketplace Account schema into BRL FX Invoice'
            : undefined
        }
        onClick={isSchema ? onMorphToFx : undefined}
        onKeyDown={
          isSchema
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onMorphToFx?.();
                }
              }
            : undefined
        }
        className={`relative flex h-full flex-col text-[var(--text-primary)] outline-none ${
          isSchema ? 'cursor-pointer' : ''
        }`}
      >
        {/* Phase 1 (0ms -> 450ms): Luminous 2px #2563EB -> #10B981 scanline + 20px trailing frosted band */}
        {!isSchema && beamVisible && (
          <motion.div
            key={`decrypt-beam-${morphRunId}`}
            aria-hidden="true"
            initial={{ top: '-22px', opacity: 0 }}
            animate={{ top: '100%', opacity: [0, 1, 1, 0] }}
            transition={{ duration: 0.45, ease: ENTER_EASE }}
            onAnimationComplete={() => setBeamVisible(false)}
            className="pointer-events-none absolute -inset-x-5 z-30"
          >
            {/* 20px trailing frosted blur strip behind the beam */}
            <div
              className="h-[20px] w-full"
              style={{
                backdropFilter: 'blur(4px)',
                WebkitBackdropFilter: 'blur(4px)',
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(239,246,255,0.58) 65%, rgba(16,185,129,0.16) 100%)',
              }}
            />
            {/* Crisp 2px #2563EB -> #10B981 luminous beam */}
            <div
              className="h-[2px] w-full"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #2563EB 25%, #10B981 75%, transparent 100%)',
                boxShadow: '0 0 12px 2px rgba(37, 99, 235, 0.42)',
              }}
            />
          </motion.div>
        )}

        {cardHeader}

        <div className="flex min-h-0 flex-1 flex-col justify-between">
          <div className={isSchema ? 'flex flex-1 flex-col' : ''}>
            {/* Shared Anchor 2: Balance: $100,000.00 <-> Client pays (2,500.00 USD) */}
            <motion.div
              layout="position"
              layoutId="morph-amount-box"
              transition={MORPH_SPRING}
            >
              {!isSchema && (
                <motion.div
                  initial={morphRunId > 0 ? { opacity: 0, y: -4 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: 0.08, ease: ENTER_EASE }}
                  className="mb-1 flex items-center justify-between"
                >
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)]">
                    Client pays (Invoice amount)
                  </label>
                  {isPill && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-link)',
                      }}
                    >
                      {form.sourceCurrency} → BRL
                    </span>
                  )}
                </motion.div>
              )}

              <motion.div
                layout
                transition={MORPH_SPRING}
                className={
                  isSchema
                    ? 'mb-3 flex items-center justify-between'
                    : `flex items-center justify-between border py-1.5 focus-within:ring-2 focus-within:ring-[var(--accent-link)]/25 ${
                        isPill ? 'px-4' : 'px-3'
                      }`
                }
                style={
                  isSchema
                    ? { backgroundColor: 'transparent', borderColor: 'transparent' }
                    : {
                        backgroundColor: 'var(--input-bg)',
                        borderColor: 'var(--input-border)',
                        borderRadius: 'var(--input-radius)',
                      }
                }
              >
                {isSchema ? (
                  <div className="text-[18px] font-bold tracking-tight tabular-nums text-[#0F172A]">
                    Balance: $100,000.00
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label="Client pays invoice amount"
                      value={
                        sourceDraft !== null ? sourceDraft : scrambledSource
                      }
                      onFocus={() =>
                        setSourceDraft(
                          form.sourceAmount ? String(form.sourceAmount) : '',
                        )
                      }
                      onBlur={() => setSourceDraft(null)}
                      onChange={(e) => handleSourceChange(e.target.value)}
                      className="w-full min-w-0 bg-transparent text-[17px] font-semibold leading-tight tabular-nums outline-none"
                    />
                    <motion.div
                      initial={morphRunId > 0 ? { opacity: 0, x: 12 } : false}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.28,
                        delay: morphRunId > 0 ? 0.14 : 0,
                        ease: ENTER_EASE,
                      }}
                      className="relative flex shrink-0 items-center gap-1.5 pl-2"
                    >
                      <CurrencyFlag currency={form.sourceCurrency} />
                      <select
                        aria-label="Invoice Currency"
                        value={form.sourceCurrency}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            sourceCurrency: e.target.value as SourceCurrency,
                          }))
                        }
                        className="cursor-pointer appearance-none bg-transparent pr-4 text-xs font-semibold outline-none"
                      >
                        {(['USD', 'EUR', 'GBP', 'AUD'] as SourceCurrency[]).map(
                          (c) => (
                            <option key={c} value={c} className="text-black">
                              {c}
                            </option>
                          ),
                        )}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-[var(--text-secondary)]" />
                    </motion.div>
                  </>
                )}
              </motion.div>
            </motion.div>

            {/* Phase 3 (120ms -> 600ms): Physical #F8FAFC Box Contraction via layoutId="morph-inset-box" */}
            <motion.div
              layout
              layoutId="morph-inset-box"
              transition={MORPH_SPRING}
              className={`relative overflow-hidden border text-[10.5px] ${
                isSchema
                  ? 'flex-1 rounded-lg p-3'
                  : isPill
                    ? 'my-1.5 rounded-2xl p-2'
                    : 'my-2 rounded-lg p-2'
              }`}
              style={{
                backgroundColor: isSchema ? '#F8FAFC' : 'var(--surface-bg)',
                borderColor: isSchema ? '#E2E8F0' : 'var(--card-border)',
              }}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                {isSchema ? (
                  <motion.div
                    key="sql-rows"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, transition: { duration: 0.2 } }}
                    exit={{ opacity: 0, transition: { duration: 0.22 } }}
                    className="space-y-1 leading-4"
                  >
                    {SQL_LEDGER_ROWS.map((row, idx) => (
                      <motion.div
                        key={row.k}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          transition: {
                            duration: 0.22,
                            delay: 0.06 + idx * 0.02,
                            ease: ENTER_EASE,
                          },
                        }}
                        exit={{
                          opacity: 0,
                          height: 0,
                          marginTop: 0,
                          marginBottom: 0,
                          transition: {
                            duration: row.scaffolding ? 0.24 : 0.18,
                            ease: [0.4, 0, 0.2, 1],
                          },
                        }}
                        className="overflow-hidden"
                      >
                        {row.dividerBefore === 'dotted' && (
                          <div className="my-1 border-t border-dotted border-[#CBD5E1]" />
                        )}
                        {row.dividerBefore === 'hairline' && (
                          <div className="my-1 border-t border-[#E2E8F0]" />
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={
                              row.mono
                                ? 'truncate font-mono text-[10.5px] text-[#64748B]'
                                : row.bold
                                  ? 'truncate font-semibold text-[#0F172A]'
                                  : 'truncate text-[#475569]'
                            }
                          >
                            {row.k}
                          </span>
                          <span
                            className={`shrink-0 tabular-nums ${
                              row.mono
                                ? 'font-mono text-[10.5px] font-medium text-[#0F172A]'
                                : row.positive
                                  ? 'font-semibold text-[#16A34A]'
                                  : row.bold
                                    ? 'font-semibold text-[#0F172A]'
                                    : 'font-medium text-[#0F172A]'
                            }`}
                          >
                            {row.v}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                ) : (
                  <motion.div
                    key="fx-rows"
                    initial={{ opacity: 0 }}
                    animate={{
                      opacity: 1,
                      transition: {
                        duration: 0.2,
                        delay: morphRunId > 0 ? 0.16 : 0,
                      },
                    }}
                    exit={{ opacity: 0, transition: { duration: 0.14 } }}
                    className="relative space-y-1 leading-tight"
                  >
                    <div
                      className="pointer-events-none absolute bottom-2 left-[7px] top-2 w-px"
                      style={{ backgroundColor: 'var(--card-border)' }}
                    />

                    {fxTimelineRows.map((row, idx) => (
                      <React.Fragment key={row.right}>
                        {row.dividerBefore && (
                          <div
                            className="my-1 ml-6 h-px"
                            style={{ backgroundColor: 'var(--card-border)' }}
                          />
                        )}
                        <motion.div
                          initial={
                            morphRunId > 0 ? { opacity: 0, y: 6 } : false
                          }
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.22,
                            delay: morphRunId > 0 ? 0.18 + idx * 0.03 : 0,
                            ease: ENTER_EASE,
                          }}
                          className="relative flex items-center gap-2"
                        >
                          <motion.span
                            initial={morphRunId > 0 ? { scale: 0.4 } : false}
                            animate={{ scale: 1 }}
                            transition={{
                              type: 'spring',
                              stiffness: 320,
                              damping: 20,
                              delay: morphRunId > 0 ? 0.2 + idx * 0.035 : 0,
                            }}
                            className={`z-10 flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full border text-[9px] ${
                              row.bold ? 'font-bold' : ''
                            }`}
                            style={{
                              backgroundColor: 'var(--card-bg)',
                              borderColor: 'var(--card-border)',
                              color: row.bold
                                ? 'var(--text-primary)'
                                : 'var(--text-muted)',
                            }}
                          >
                            {row.sym}
                          </motion.span>
                          <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                            <span
                              className={`tabular-nums ${
                                row.bold ? 'font-semibold' : 'font-medium'
                              } ${
                                row.positive
                                  ? 'underline underline-offset-2'
                                  : ''
                              }`}
                              style={
                                row.positive
                                  ? { color: 'var(--positive-fx)' }
                                  : undefined
                              }
                            >
                              {row.left}
                            </span>
                            <span
                              className={`truncate ${
                                row.positive
                                  ? 'font-medium underline underline-offset-2'
                                  : 'text-[var(--text-secondary)]'
                              }`}
                              style={
                                row.positive
                                  ? { color: 'var(--positive-fx)' }
                                  : undefined
                              }
                            >
                              {row.right}
                            </span>
                          </div>
                        </motion.div>
                      </React.Fragment>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Phase 4A (420ms -> 780ms): BRL destination extrudes from below + 40ms-tick decrypt lock */}
            <AnimatePresence initial={false}>
              {!isSchema && (
                <motion.div
                  key="brl-output"
                  initial={
                    morphRunId > 0 ? { opacity: 0, y: 20 } : false
                  }
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: 0.34,
                      delay: morphRunId > 0 ? 0.42 : 0,
                      ease: ENTER_EASE,
                    },
                  }}
                  exit={{
                    opacity: 0,
                    y: 14,
                    transition: { duration: 0.18, ease: 'easeIn' },
                  }}
                >
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                    You receive directly in Reais
                  </label>
                  <div
                    className={`flex items-center justify-between border py-1.5 focus-within:ring-2 focus-within:ring-[var(--accent-link)]/25 ${
                      isPill ? 'px-4' : 'px-3'
                    }`}
                    style={{
                      backgroundColor: 'var(--input-bg)',
                      borderColor: 'var(--input-border)',
                      borderRadius: 'var(--input-radius)',
                    }}
                  >
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label="You receive directly in Reais"
                      value={brlDraft !== null ? brlDraft : scrambledBrl}
                      onFocus={() =>
                        setBrlDraft(brlAmount ? String(brlAmount) : '')
                      }
                      onBlur={() => setBrlDraft(null)}
                      onChange={(e) => handleBrlChange(e.target.value)}
                      className="w-full min-w-0 bg-transparent text-[17px] font-semibold leading-tight tabular-nums outline-none"
                    />
                    <motion.div
                      initial={morphRunId > 0 ? { scale: 0.75 } : false}
                      animate={{
                        scale: morphRunId > 0 ? [0.75, 1.08, 1] : 1,
                      }}
                      transition={{
                        duration: 0.34,
                        delay: morphRunId > 0 ? 0.48 : 0,
                        ease: ENTER_EASE,
                      }}
                      className="flex shrink-0 items-center gap-1.5 pl-2"
                    >
                      <CurrencyFlag currency="BRL" />
                      <span className="text-xs font-semibold">BRL</span>
                    </motion.div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Phase 4B (490ms -> 850ms): Get started extrudes 70ms later + diagonal light sheen */}
          <AnimatePresence initial={false}>
            {!isSchema && (
              <motion.div
                key="cta-footer"
                initial={morphRunId > 0 ? { opacity: 0, y: 20 } : false}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: {
                    duration: 0.34,
                    delay: morphRunId > 0 ? 0.49 : 0,
                    ease: ENTER_EASE,
                  },
                }}
                exit={{
                  opacity: 0,
                  y: 12,
                  transition: { duration: 0.18, ease: 'easeIn' },
                }}
              >
                <button
                  type="button"
                  onClick={onNext}
                  className={`relative w-full cursor-pointer overflow-hidden text-xs font-semibold transition-transform active:scale-[0.98] ${
                    isPill ? 'mt-2 h-9' : 'mt-2.5 h-9'
                  }`}
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-text)',
                    borderRadius: 'var(--btn-radius)',
                  }}
                >
                  <span className="relative z-10">Get started</span>
                  {morphRunId > 0 && (
                    <motion.span
                      key={`sheen-${morphRunId}`}
                      aria-hidden="true"
                      initial={{ x: '-130%' }}
                      animate={{ x: '230%' }}
                      transition={{
                        duration: 0.45,
                        delay: 0.78,
                        ease: ENTER_EASE,
                      }}
                      className="pointer-events-none absolute inset-y-0 left-0 w-1/2"
                      style={{
                        background:
                          'linear-gradient(110deg, transparent 15%, rgba(255,255,255,0.44) 50%, transparent 85%)',
                      }}
                    />
                  )}
                </button>
                {isPill && <PillMetadataBar />}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </LayoutGroup>
  );
};

/* ============================================================================
 * SCREEN 2: Invoice Details (Zipfy Inset Payment Box + Blue Toggle)
 * ============================================================================ */
export const Screen2InvoiceDetails: React.FC<ScreenProps> = ({
  form,
  setForm,
  layout = 'classic',
  onNext,
  onBack,
}) => {
  const isEditorial = layout === 'editorial';
  const isPill = layout === 'pill';

  return (
    <div className="flex h-full flex-col justify-between text-[var(--text-primary)]">
      <div>
        {isEditorial ? (
          <div
            className="divide-y overflow-hidden border text-xs"
            style={{
              borderColor: 'var(--card-border)',
              borderRadius: 'var(--input-radius)',
              backgroundColor: 'var(--surface-bg)',
            }}
          >
            <div
              className="flex items-center justify-between px-2.5 py-1.5"
              style={{ borderColor: 'var(--card-border)' }}
            >
              <span className="text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                Invoice date
              </span>
              <div className="relative flex items-center">
                <select
                  aria-label="Invoice date"
                  value={form.invoiceDate}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, invoiceDate: e.target.value }))
                  }
                  className="cursor-pointer appearance-none bg-transparent pr-4 text-right text-xs font-medium outline-none"
                >
                  <option className="text-black">Sep 1, 2024</option>
                  <option className="text-black">Oct 1, 2024</option>
                  <option className="text-black">Dec 21, 2026</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-0 h-3 w-3 text-[var(--text-secondary)]" />
              </div>
            </div>
            <div
              className="flex items-center justify-between px-2.5 py-1.5"
              style={{ borderColor: 'var(--card-border)' }}
            >
              <span className="text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                Due date
              </span>
              <div className="relative flex items-center">
                <select
                  aria-label="Due date"
                  value={form.dueDate}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, dueDate: e.target.value }))
                  }
                  className="cursor-pointer appearance-none bg-transparent pr-4 text-right text-xs font-medium outline-none"
                >
                  <option className="text-black">Net 15</option>
                  <option className="text-black">Net 30</option>
                  <option className="text-black">On receipt</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-0 h-3 w-3 text-[var(--text-secondary)]" />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                Invoice date
              </label>
              <div className="relative">
                <select
                  value={form.invoiceDate}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, invoiceDate: e.target.value }))
                  }
                  className={`w-full cursor-pointer appearance-none border py-1.5 pr-6 text-xs outline-none focus:ring-2 focus:ring-[var(--accent-link)]/25 ${
                    isPill ? 'px-3' : 'px-2.5'
                  }`}
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    borderColor: 'var(--input-border)',
                    borderRadius: 'var(--input-radius)',
                  }}
                >
                  <option className="text-black">Sep 1, 2024</option>
                  <option className="text-black">Oct 1, 2024</option>
                  <option className="text-black">Dec 21, 2026</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-2 h-3.5 w-3.5 text-[var(--text-secondary)]" />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                Due date
              </label>
              <div className="relative">
                <select
                  value={form.dueDate}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, dueDate: e.target.value }))
                  }
                  className={`w-full cursor-pointer appearance-none border py-1.5 pr-6 text-xs outline-none focus:ring-2 focus:ring-[var(--accent-link)]/25 ${
                    isPill ? 'px-3' : 'px-2.5'
                  }`}
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    borderColor: 'var(--input-border)',
                    borderRadius: 'var(--input-radius)',
                  }}
                >
                  <option className="text-black">Net 15</option>
                  <option className="text-black">Net 30</option>
                  <option className="text-black">On receipt</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-2 h-3.5 w-3.5 text-[var(--text-secondary)]" />
              </div>
            </div>
          </div>
        )}

        {/* Zipfy Auto-allocate-style Blue Toggle */}
        <div
          className={`flex items-center justify-between ${
            isPill ? 'my-2' : 'my-2.5'
          }`}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={form.repeatInvoice}
              onClick={() =>
                setForm((p) => ({ ...p, repeatInvoice: !p.repeatInvoice }))
              }
              className="relative h-4 w-8 cursor-pointer rounded-full"
              style={{
                backgroundColor: form.repeatInvoice
                  ? 'var(--accent-primary)'
                  : 'var(--card-border)',
              }}
            >
              <span
                className={`absolute left-0 top-0.5 h-3 w-3 rounded-full shadow transition-transform duration-150 ${
                  form.repeatInvoice ? 'translate-x-[18px]' : 'translate-x-0.5'
                }`}
                style={{
                  backgroundColor: form.repeatInvoice
                    ? 'var(--accent-primary-text)'
                    : '#FFFFFF',
                }}
              />
            </button>
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Repeat this invoice
            </span>
          </div>
          {isPill && (
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-link)',
              }}
            >
              {form.dueDate}
            </span>
          )}
        </div>

        {/* Memo */}
        <div>
          <label
            className={`mb-1 block font-medium text-[var(--text-secondary)] ${
              isEditorial
                ? 'text-[10px] uppercase tracking-[0.06em]'
                : 'text-[11px]'
            }`}
          >
            Payer memo
          </label>
          <textarea
            rows={isPill ? 1 : 2}
            value={form.payerMemo}
            onChange={(e) =>
              setForm((p) => ({ ...p, payerMemo: e.target.value }))
            }
            className={`w-full resize-none border py-1.5 text-xs outline-none focus:ring-2 focus:ring-[var(--accent-link)]/25 ${
              isPill ? 'px-3.5' : 'px-2.5'
            }`}
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--input-border)',
              borderRadius: isPill ? '16px' : 'var(--input-radius)',
            }}
          />
          <button
            type="button"
            onClick={() =>
              setForm((p) => ({
                ...p,
                attachmentName: p.attachmentName ? null : 'Contract_SOW.pdf',
              }))
            }
            className="mt-1 inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium"
            style={{ color: 'var(--accent-link)' }}
          >
            {form.attachmentName
              ? `Attached: ${form.attachmentName}`
              : 'Upload attachment'}
            <Upload className="h-3 w-3" />
          </button>
        </div>

        {/* Zipfy Nested #F8FAFC Payment Methods Inset Box */}
        <div
          className={`border p-2.5 ${
            isPill ? 'mt-2 rounded-2xl' : 'mt-2.5 rounded-lg'
          }`}
          style={{
            backgroundColor: 'var(--surface-bg)',
            borderColor: 'var(--card-border)',
          }}
        >
          <div className="text-xs font-semibold">Payment methods</div>
          <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
            ACH, Wire &amp; SEPA{' '}
            <span
              className="font-semibold"
              style={{ color: 'var(--positive-fx)' }}
            >
              settle directly into BRL
            </span>
            .
          </p>

          <div className="mt-2 space-y-1.5 text-xs">
            <label className="flex cursor-pointer items-center justify-between">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.acceptCreditCard}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      acceptCreditCard: e.target.checked,
                    }))
                  }
                  style={{ accentColor: 'var(--accent-link)' }}
                  className="h-3.5 w-3.5 rounded"
                />
                <span className="text-[var(--text-secondary)]">
                  Accept credit cards
                </span>
              </span>
              <span
                className="rounded border px-1.5 py-0.5 text-[10px] font-medium"
                style={{
                  backgroundColor: 'var(--neutral-badge-bg)',
                  color: 'var(--neutral-badge-text)',
                  borderColor: 'var(--neutral-badge-border)',
                }}
              >
                2.9% fee
              </span>
            </label>

            <label className="flex cursor-pointer items-center justify-between">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.acceptInstantDebit}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      acceptInstantDebit: e.target.checked,
                    }))
                  }
                  style={{ accentColor: 'var(--accent-link)' }}
                  className="h-3.5 w-3.5 rounded"
                />
                <span className="text-[var(--text-secondary)]">
                  Accept ACH debit
                </span>
              </span>
              <span
                className="rounded border px-1.5 py-0.5 text-[10px] font-medium"
                style={{
                  backgroundColor: 'var(--positive-soft)',
                  color: 'var(--positive-fx)',
                  borderColor: 'var(--positive-border)',
                }}
              >
                Included
              </span>
            </label>
          </div>
        </div>
      </div>

      <div>
        <div className="mt-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="h-9 cursor-pointer border px-4 text-xs font-medium transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--btn-secondary-bg)',
              borderColor: 'var(--btn-secondary-border)',
              color: 'var(--btn-secondary-text)',
              borderRadius: 'var(--btn-radius)',
            }}
          >
            Back
          </button>
          <button
            type="button"
            onClick={onNext}
            className={`h-9 cursor-pointer px-5 text-xs font-semibold transition-transform active:scale-[0.98] ${
              isEditorial ? 'flex-1' : ''
            }`}
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
              borderRadius: 'var(--btn-radius)',
            }}
          >
            Next
          </button>
        </div>
        {isPill && <PillMetadataBar />}
      </div>
    </div>
  );
};

/* ============================================================================
 * SCREEN 3: Client & BRL Payout Method
 *   Zipfy Default / Classic: #F8FAFC inset cards matching Customer Payout / Tax Reserve
 *   Editorial: text-only editorial rows (no avatars/icons), full-width Next
 *   Pill: side-by-side 2-column tile grid + top-right pill + metadata footer
 * ============================================================================ */
export const Screen3PaymentMethod: React.FC<ScreenProps> = ({
  form,
  setForm,
  layout = 'classic',
  onNext,
  onBack,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const isEditorial = layout === 'editorial';
  const isPill = layout === 'pill';

  const currentRail =
    PAYMENT_RAILS.find((r) => r.id === form.selectedRail) ?? PAYMENT_RAILS[0];
  const clientRails = PAYMENT_RAILS.filter((r) => r.group === 'client');
  const brazilRails = PAYMENT_RAILS.filter((r) => r.group === 'brazil');

  const toggleClient = () =>
    setForm((p) => ({
      ...p,
      clientName: p.clientName === 'Jason Green' ? 'Elena Vance' : 'Jason Green',
    }));

  const toggleBank = () =>
    setForm((p) => ({
      ...p,
      brlBankName:
        p.brlBankName === 'Itaú · Pix' ? 'Nubank PJ · Pix' : 'Itaú · Pix',
    }));

  return (
    <div className="relative flex h-full flex-col justify-between text-[var(--text-primary)]">
      <div>
        <div className="relative">
          <div className="mb-1 flex items-center justify-between">
            <label
              className={`block font-medium text-[var(--text-secondary)] ${
                isEditorial
                  ? 'text-[10px] uppercase tracking-[0.06em]'
                  : 'text-[11px]'
              }`}
            >
              Collection &amp; BRL rail
            </label>
            {isPill && (
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-link)',
                }}
              >
                Pix · BRL
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setDropdownOpen((o) => !o)}
            className={`flex w-full cursor-pointer items-center justify-between border py-2 text-left text-xs font-medium outline-none focus:ring-2 focus:ring-[var(--accent-link)]/25 ${
              isPill ? 'px-3.5' : 'px-3'
            }`}
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: dropdownOpen
                ? 'var(--accent-link)'
                : 'var(--input-border)',
              borderRadius: 'var(--input-radius)',
            }}
          >
            <span>{currentRail.label}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[var(--text-secondary)] transition-transform duration-150 ${
                dropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            {currentRail.helper}
          </p>

          {dropdownOpen && (
            <div
              className="absolute left-0 right-0 top-[54px] z-20 overflow-hidden border shadow-lg"
              style={{
                backgroundColor: 'var(--card-bg)',
                borderColor: 'var(--card-border)',
                borderTopColor: 'var(--accent-link)',
                borderTopWidth: '2px',
                borderRadius: isPill ? '14px' : 'var(--input-radius)',
              }}
            >
              {clientRails.map((rail) => (
                <button
                  key={rail.id}
                  type="button"
                  onClick={() => {
                    setForm((p) => ({ ...p, selectedRail: rail.id }));
                    setDropdownOpen(false);
                  }}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-[var(--surface-bg)]"
                >
                  <span className="truncate font-medium">{rail.label}</span>
                  <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
                    {rail.eta}
                  </span>
                </button>
              ))}
              <div
                className="border-t px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                style={{ borderColor: 'var(--card-border)' }}
              >
                Receive in Brazil (BRL)
              </div>
              {brazilRails.map((rail) => (
                <button
                  key={rail.id}
                  type="button"
                  onClick={() => {
                    setForm((p) => ({ ...p, selectedRail: rail.id }));
                    setDropdownOpen(false);
                  }}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-[var(--surface-bg)]"
                >
                  <span className="truncate font-medium">{rail.label}</span>
                  <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
                    {rail.eta}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Layout C (Wise Emerald): Side-by-side 2-column tile grid */}
        {isPill ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div
              className="flex flex-col justify-between rounded-2xl border p-3"
              style={{
                backgroundColor: 'var(--surface-bg)',
                borderColor: 'var(--card-border)',
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-link)',
                  }}
                >
                  {getInitials(form.clientName)}
                </span>
                <button
                  type="button"
                  onClick={toggleClient}
                  className="cursor-pointer text-[11px] font-semibold"
                  style={{ color: 'var(--accent-link)' }}
                >
                  Edit
                </button>
              </div>
              <div className="mt-3">
                <div className="text-[10px] font-medium text-[var(--text-muted)]">
                  Client (Payer)
                </div>
                <div className="truncate text-xs font-semibold">
                  {form.clientName}
                </div>
                <div className="truncate text-[10px] text-[var(--text-secondary)]">
                  US Client
                </div>
              </div>
            </div>

            <div
              className="flex flex-col justify-between rounded-2xl border p-3"
              style={{
                backgroundColor: 'var(--surface-bg)',
                borderColor: 'var(--card-border)',
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-link)',
                  }}
                >
                  <Building2 className="h-3 w-3" />
                </span>
                <button
                  type="button"
                  onClick={toggleBank}
                  className="cursor-pointer text-[11px] font-semibold"
                  style={{ color: 'var(--accent-link)' }}
                >
                  Edit
                </button>
              </div>
              <div className="mt-3">
                <div className="text-[10px] font-medium text-[var(--text-muted)]">
                  Receive BRL
                </div>
                <div className="truncate text-xs font-semibold">
                  {form.brlBankName}
                </div>
                <div className="truncate font-mono text-[10px] tabular-nums text-[var(--text-secondary)]">
                  CNPJ ••.456/0001
                </div>
              </div>
            </div>
          </div>
        ) : isEditorial ? (
          /* Layout B (Mocha Editorial): Text-only rows (NO circular avatars/icons) */
          <div
            className="mt-3 divide-y overflow-hidden border"
            style={{
              borderColor: 'var(--card-border)',
              borderRadius: 'var(--input-radius)',
              backgroundColor: 'var(--surface-bg)',
            }}
          >
            <div
              className="flex items-center justify-between px-3 py-2.5"
              style={{ borderColor: 'var(--card-border)' }}
            >
              <div className="min-w-0">
                <div className="text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Client (Payer)
                </div>
                <div className="mt-0.5 truncate text-xs font-semibold">
                  {form.clientName}
                </div>
                <div className="truncate text-[11px] text-[var(--text-secondary)]">
                  {form.clientCompany}
                </div>
              </div>
              <button
                type="button"
                onClick={toggleClient}
                className="shrink-0 cursor-pointer pl-2 text-xs font-medium underline underline-offset-2"
                style={{ color: 'var(--accent-link)' }}
              >
                Edit
              </button>
            </div>

            <div
              className="flex items-center justify-between px-3 py-2.5"
              style={{ borderColor: 'var(--card-border)' }}
            >
              <div className="min-w-0">
                <div className="text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Receive in Reais (BRL)
                </div>
                <div className="mt-0.5 truncate text-xs font-semibold">
                  {form.brlBankName}
                </div>
                <div className="truncate font-mono text-[10.5px] tabular-nums text-[var(--text-secondary)]">
                  {form.brlAccountSummary}
                </div>
              </div>
              <button
                type="button"
                onClick={toggleBank}
                className="shrink-0 cursor-pointer pl-2 text-xs font-medium underline underline-offset-2"
                style={{ color: 'var(--accent-link)' }}
              >
                Edit
              </button>
            </div>
          </div>
        ) : (
          /* Layout A (Zipfy Default / Mercury Dark): Nested #F8FAFC inset cards */
          <>
            <div className="mt-3">
              <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                Client (Payer)
              </label>
              <div
                className="flex items-center justify-between rounded-lg border px-3 py-2.5"
                style={{
                  backgroundColor: 'var(--surface-bg)',
                  borderColor: 'var(--card-border)',
                }}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent-soft-border)',
                      color: 'var(--accent-link)',
                    }}
                  >
                    {getInitials(form.clientName)}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">
                      {form.clientName}
                    </div>
                    <div className="truncate text-[11px] text-[var(--text-secondary)]">
                      {form.clientCompany}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleClient}
                  className="shrink-0 cursor-pointer pl-2 text-xs font-medium"
                  style={{ color: 'var(--accent-link)' }}
                >
                  Edit
                </button>
              </div>
            </div>

            <div className="mt-3">
              <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                Receive in Reais (BRL)
              </label>
              <div
                className="flex items-center justify-between rounded-lg border px-3 py-2.5"
                style={{
                  backgroundColor: 'var(--surface-bg)',
                  borderColor: 'var(--card-border)',
                }}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent-soft-border)',
                      color: 'var(--accent-link)',
                    }}
                  >
                    <Building2 className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">
                      {form.brlBankName}
                    </div>
                    <div className="truncate font-mono text-[10.5px] tabular-nums text-[var(--text-secondary)]">
                      {form.brlAccountSummary}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleBank}
                  className="shrink-0 cursor-pointer pl-2 text-xs font-medium"
                  style={{ color: 'var(--accent-link)' }}
                >
                  Edit
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <div>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="h-9 cursor-pointer border px-4 text-xs font-medium transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--btn-secondary-bg)',
              borderColor: 'var(--btn-secondary-border)',
              color: 'var(--btn-secondary-text)',
              borderRadius: 'var(--btn-radius)',
            }}
          >
            Back
          </button>
          <button
            type="button"
            onClick={onNext}
            className={`h-9 cursor-pointer px-5 text-xs font-semibold transition-transform active:scale-[0.98] ${
              isEditorial ? 'flex-1' : ''
            }`}
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
              borderRadius: 'var(--btn-radius)',
            }}
          >
            Next
          </button>
        </div>
        {isPill && <PillMetadataBar />}
      </div>
    </div>
  );
};

/* ============================================================================
 * SCREEN 4: Invoice Sent & Pix Confirmation (Zipfy Inset Receipt + Pix Ready Pill)
 * ============================================================================ */
export const Screen4Confirmation: React.FC<ScreenProps> = ({
  form,
  setForm,
  layout = 'classic',
  onBack,
}) => {
  const [newEmail, setNewEmail] = useState('');
  const isEditorial = layout === 'editorial';
  const isPill = layout === 'pill';

  const { totalFees, netConverted, brlAmount } = calculateFxSettlement(
    form.sourceAmount,
    form.sourceCurrency,
  );
  const symbol = CURRENCY_SYMBOLS[form.sourceCurrency];

  const addEmail = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && newEmail.trim().includes('@')) {
      e.preventDefault();
      const cleaned = newEmail.trim();
      if (!form.emailRecipients.includes(cleaned)) {
        setForm((p) => ({
          ...p,
          emailRecipients: [...p.emailRecipients, cleaned],
        }));
      }
      setNewEmail('');
    }
  };

  const removeEmail = (email: string) => {
    setForm((p) => ({
      ...p,
      emailRecipients: p.emailRecipients.filter((item) => item !== email),
    }));
  };

  return (
    <div className="flex h-full flex-col justify-between text-[var(--text-primary)]">
      <div>
        <div className="flex items-start justify-between gap-2">
          <h3
            className={`text-[15px] font-semibold leading-snug tracking-tight ${
              isEditorial ? 'font-serif text-[17px]' : ''
            }`}
          >
            You&apos;ve sent an international invoice
          </h3>
          {isPill && (
            <span
              className="mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-link)',
              }}
            >
              1 biz day
            </span>
          )}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          Funds convert and arrive via Pix within 1 business day.
        </p>

        {/* Zipfy Inset #F8FAFC Receipt Card (mirrors US INVOICE #2048 · ACH Ready) */}
        <div
          className={`mt-3 border p-3 ${isPill ? 'rounded-2xl' : 'rounded-lg'}`}
          style={{
            backgroundColor: 'var(--surface-bg)',
            borderColor: 'var(--card-border)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="font-mono text-[10.5px] font-medium text-[var(--text-secondary)]">
                INV-2048
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">·</span>
              <span className="truncate text-[11px] font-medium text-[var(--text-secondary)]">
                {form.clientName}
              </span>
            </div>
            <span
              className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
              style={{
                backgroundColor: 'var(--positive-soft)',
                color: 'var(--positive-fx)',
                borderColor: 'var(--positive-border)',
              }}
            >
              Pix Ready
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-[20px] font-semibold leading-tight tracking-tight tabular-nums">
                {symbol}
                {formatMoney(form.sourceAmount)} {form.sourceCurrency}
              </div>
              <div className="mt-0.5 truncate text-[10.5px] tabular-nums text-[var(--text-secondary)]">
                −{symbol}
                {formatMoney(totalFees)} discounts · Net {symbol}
                {formatMoney(netConverted)}
              </div>
              <div
                className="mt-0.5 text-xs font-semibold tabular-nums"
                style={{ color: 'var(--positive-fx)' }}
              >
                → R$ {formatMoney(brlAmount)} BRL via Pix
              </div>
            </div>
            <button
              type="button"
              title="Download Invoice PDF"
              aria-label="Download Invoice PDF"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border hover:bg-[var(--card-bg)]"
              style={{
                backgroundColor: 'var(--card-bg)',
                borderColor: 'var(--card-border)',
                borderRadius: isPill ? '9999px' : 'var(--input-radius)',
              }}
            >
              <FileDown className="h-4 w-4 text-[var(--text-secondary)]" />
            </button>
          </div>
        </div>

        <div className="mt-3">
          <label
            className={`mb-1 block font-medium text-[var(--text-secondary)] ${
              isEditorial
                ? 'text-[10px] uppercase tracking-[0.06em]'
                : 'text-[11px]'
            }`}
          >
            Email receipt to
          </label>
          <div
            className={`flex flex-wrap items-center gap-1.5 border py-1.5 focus-within:ring-2 focus-within:ring-[var(--accent-link)]/25 ${
              isPill ? 'px-3' : 'px-2.5'
            }`}
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--input-border)',
              borderRadius: isPill ? '9999px' : 'var(--input-radius)',
            }}
          >
            {form.emailRecipients.map((email) => (
              <span
                key={email}
                className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-medium ${
                  isPill ? 'rounded-full' : 'rounded-md'
                }`}
                style={{
                  backgroundColor: 'var(--neutral-badge-bg)',
                  color: 'var(--neutral-badge-text)',
                  borderColor: 'var(--neutral-badge-border)',
                }}
              >
                {email}
                <button
                  type="button"
                  aria-label={`Remove ${email}`}
                  onClick={() => removeEmail(email)}
                  className="cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              onKeyDown={addEmail}
              placeholder="Add email + Enter"
              className="min-w-[85px] flex-1 bg-transparent text-xs outline-none"
            />
          </div>
        </div>
      </div>

      <div>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="h-9 cursor-pointer border px-3.5 text-xs font-medium transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--btn-secondary-bg)',
                borderColor: 'var(--btn-secondary-border)',
                color: 'var(--btn-secondary-text)',
                borderRadius: 'var(--btn-radius)',
              }}
            >
              Back
            </button>
            {!isEditorial && (
              <span className="text-[11px] text-[var(--text-muted)]">
                {form.emailRecipients.length}{' '}
                {form.emailRecipients.length === 1 ? 'email' : 'emails'}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              setForm((p) => ({ ...p, invoiceSent: !p.invoiceSent }))
            }
            className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 px-4 text-xs font-semibold transition-transform active:scale-95 ${
              isEditorial ? 'flex-1' : ''
            }`}
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
              borderRadius: 'var(--btn-radius)',
            }}
          >
            {form.invoiceSent ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Sent
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                Send
              </>
            )}
          </button>
        </div>
        {isPill && <PillMetadataBar />}
      </div>
    </div>
  );
};
