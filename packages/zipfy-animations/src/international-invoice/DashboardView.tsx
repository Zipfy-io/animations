import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimate } from 'framer-motion';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  FileText,
  FlaskConical,
  Loader2,
  Play,
  SlidersHorizontal,
  TrendingUp,
  Upload,
} from 'lucide-react';
import type { ThemePreset } from './themes';
import type { AutoTaxMode, InvoiceFormState } from './types';

const DASHBOARD_EASE = [0.22, 1, 0.36, 1] as const;

const MERGED_CARD_SPRING = {
  type: 'spring' as const,
  stiffness: 190,
  damping: 26,
  mass: 0.95,
};

type PublishPhase = 'idle' | 'packaging' | 'publishing' | 'published';

interface TaxVariantOption {
  id: AutoTaxMode;
  demoTarget: string;
  label: string;
  canvasPill: string;
  liftLabel: string;
}

const TAX_VARIANTS: TaxVariantOption[] = [
  {
    id: 'control',
    demoTarget: 'variant-control',
    label: 'Control (Manual)',
    canvasPill: 'Start · Control',
    liftLabel: 'Baseline',
  },
  {
    id: 'tax-customer',
    demoTarget: 'variant-a',
    label: 'Variant A (Tax Customer)',
    canvasPill: 'Start · Variant A · 50% traffic',
    liftLabel: '+5.8% Net Margin',
  },
  {
    id: 'auto-reserve',
    demoTarget: 'variant-b',
    label: 'Variant B (Auto-Reserve)',
    canvasPill: 'Start · Variant B · 50% traffic',
    liftLabel: '+9.4% Paid Conv.',
  },
];

interface TaxJurisdictionOption {
  id: string;
  demoTarget: string;
  label: string;
  rate: number;
}

const TAX_JURISDICTIONS: TaxJurisdictionOption[] = [
  {
    id: 'us-sales',
    demoTarget: 'tax-rule-option-us',
    label: 'US Customer · Auto Sales Tax (15%)',
    rate: 0.15,
  },
  {
    id: 'br-export',
    demoTarget: 'tax-rule-option-br',
    label: 'Brazil Export · ISS Exempt + IOF 0.38%',
    rate: 0.0038,
  },
  {
    id: 'eu-vat',
    demoTarget: 'tax-rule-option-eu',
    label: 'EU Client · VAT Reverse Charge',
    rate: 0,
  },
];

const WEBHOOK_URL = 'https://api.acme.com/tax-events';

export interface DashboardViewProps {
  form: InvoiceFormState;
  setForm: React.Dispatch<React.SetStateAction<InvoiceFormState>>;
  activeCardTheme: ThemePreset;
  renderMergedCard: () => React.ReactNode;
  onEnterCompile?: () => void;
  autoPlay?: boolean;
  className?: string;
}

const VerticalConnectorArrow: React.FC = () => (
  <div
    aria-hidden="true"
    className="flex flex-col items-center py-1 text-[#94A3B8]"
  >
    <div className="h-5 w-px bg-[#CBD5E1]" />
    <svg
      width="10"
      height="6"
      viewBox="0 0 10 6"
      fill="none"
      className="-mt-px text-[#94A3B8]"
    >
      <path
        d="M1 1L5 5L9 1"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </div>
);

export const DashboardView: React.FC<DashboardViewProps> = ({
  form,
  setForm,
  activeCardTheme,
  renderMergedCard,
  onEnterCompile,
  autoPlay = true,
  className = '',
}) => {
  const [editingRules, setEditingRules] = useState(false);
  const [jurisdictionId, setJurisdictionId] = useState('us-sales');
  const [jurisdictionOpen, setJurisdictionOpen] = useState(false);
  const [hoveredJurisdictionId, setHoveredJurisdictionId] = useState<
    string | null
  >(null);
  const [autoReserveToggle, setAutoReserveToggle] = useState(false);
  const [telemetryTab, setTelemetryTab] = useState<'webhooks' | 'ledger'>(
    'webhooks',
  );
  const [webhookEndpoint, setWebhookEndpoint] = useState(WEBHOOK_URL);
  const [webhookFocused, setWebhookFocused] = useState(false);
  const [showTsx, setShowTsx] = useState(false);
  const [testStatus, setTestStatus] = useState<'idle' | 'running' | 'passed'>(
    'idle',
  );
  const [publishPhase, setPublishPhase] = useState<PublishPhase>('idle');
  const [toastVisible, setToastVisible] = useState(false);
  const [preForkZoom, setPreForkZoom] = useState(false);
  const [demoActive, setDemoActive] = useState(autoPlay);
  const [ripple, setRipple] = useState<{
    x: number;
    y: number;
    key: number;
  } | null>(null);

  const [containerScope, animateCursor] = useAnimate();
  const demoCancelledRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const activeVariantId: AutoTaxMode = form.autoTaxMode ?? 'control';
  const activeVariant =
    TAX_VARIANTS.find((v) => v.id === activeVariantId) ?? TAX_VARIANTS[0];
  const activeJurisdiction =
    TAX_JURISDICTIONS.find((j) => j.id === jurisdictionId) ??
    TAX_JURISDICTIONS[0];

  useEffect(() => {
    return () => {
      demoCancelledRef.current = true;
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const selectVariant = useCallback(
    (mode: AutoTaxMode) => {
      setForm((prev) => ({
        ...prev,
        autoTaxMode: mode,
        taxRate: prev.taxRate ?? activeJurisdiction.rate,
      }));
    },
    [setForm, activeJurisdiction.rate],
  );

  const selectJurisdiction = useCallback(
    (opt: TaxJurisdictionOption) => {
      setJurisdictionId(opt.id);
      setJurisdictionOpen(false);
      setHoveredJurisdictionId(null);
      setForm((prev) => ({
        ...prev,
        taxRate: opt.rate,
      }));
    },
    [setForm],
  );

  const handleRunTest = () => {
    if (testStatus === 'running') return;
    setTestStatus('running');
    const t = window.setTimeout(() => {
      setTestStatus('passed');
      const t2 = window.setTimeout(() => setTestStatus('idle'), 2200);
      timersRef.current.push(t2);
    }, 650);
    timersRef.current.push(t);
  };

  const handlePublish = useCallback(() => {
    clearTimers();
    setToastVisible(true);
    setPublishPhase('packaging');
    setPreForkZoom(true);

    const t1 = window.setTimeout(() => {
      setPublishPhase('publishing');
    }, 450);

    const t2 = window.setTimeout(() => {
      setPublishPhase('published');
      if (onEnterCompile) {
        onEnterCompile();
      }
    }, 1050);

    const t3 = window.setTimeout(() => {
      setToastVisible(false);
    }, 3400);

    timersRef.current.push(t1, t2, t3);
  }, [onEnterCompile]);

  // Scripted macOS cursor + live typing playback targeting [data-demo-target]
  useEffect(() => {
    if (!demoActive) return;
    demoCancelledRef.current = false;

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timersRef.current.push(id);
      });

    const getCenter = (target: string) => {
      const root = containerScope.current as HTMLElement | null;
      if (!root) return null;
      const el = root.querySelector(
        `[data-demo-target="${target}"]`,
      ) as HTMLElement | null;
      if (!el) return null;
      const rootRect = root.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const scaleX = root.offsetWidth > 0 ? rootRect.width / root.offsetWidth : 1;
      const scaleY = root.offsetHeight > 0 ? rootRect.height / root.offsetHeight : 1;
      return {
        x: (elRect.left - rootRect.left + elRect.width / 2) / scaleX,
        y: (elRect.top - rootRect.top + elRect.height / 2) / scaleY,
      };
    };

    const moveTo = async (target: string, duration = 0.45) => {
      if (demoCancelledRef.current) return null;
      const pos = getCenter(target);
      if (!pos) return null;
      await animateCursor(
        '[data-demo-cursor]',
        { x: pos.x, y: pos.y, opacity: 1 },
        { duration, ease: DASHBOARD_EASE },
      );
      return pos;
    };

    const clickAt = async (pos: { x: number; y: number } | null) => {
      if (demoCancelledRef.current || !pos) return;
      setRipple({ x: pos.x, y: pos.y, key: Date.now() });
      await animateCursor(
        '[data-demo-cursor]',
        { scale: 0.85 },
        { duration: 0.08 },
      );
      await animateCursor(
        '[data-demo-cursor]',
        { scale: 1 },
        { duration: 0.12 },
      );
    };

    const runScript = async () => {
      await sleep(500);
      if (demoCancelledRef.current) return;

      // 1. (~0.8s) Select Variant A (Tax Customer)
      const p1 = await moveTo('variant-a', 0.48);
      if (demoCancelledRef.current) return;
      await clickAt(p1);
      selectVariant('tax-customer');

      await sleep(950);
      if (demoCancelledRef.current) return;

      // 2. (~2.1s) Select Variant B (Auto-Reserve)
      const p2 = await moveTo('variant-b', 0.42);
      if (demoCancelledRef.current) return;
      await clickAt(p2);
      selectVariant('auto-reserve');

      await sleep(900);
      if (demoCancelledRef.current) return;

      // 3. (~3.4s) Open Tax Jurisdiction Dropdown & select Brazil Export
      const p3 = await moveTo('tax-rule-select', 0.44);
      if (demoCancelledRef.current) return;
      await clickAt(p3);
      setJurisdictionOpen(true);
      await sleep(220);
      if (demoCancelledRef.current) return;

      const p3b = await moveTo('tax-rule-option-br', 0.35);
      if (demoCancelledRef.current) return;
      setHoveredJurisdictionId('br-export');
      await sleep(220);
      if (demoCancelledRef.current) return;
      await clickAt(p3b);
      selectJurisdiction(TAX_JURISDICTIONS[1]);

      await sleep(320);
      if (demoCancelledRef.current) return;

      // 3b. Cursor clicks Auto-allocate to Tax Reserve toggle to turn it blue
      const pToggle = await moveTo('auto-reserve-toggle', 0.38);
      if (demoCancelledRef.current) return;
      await clickAt(pToggle);
      setAutoReserveToggle(true);

      await sleep(420);
      if (demoCancelledRef.current) return;

      // 4. Move straight to top-right Publish button & click (webhook URL already populated)
      const p5 = await moveTo('publish-btn', 0.52);
      if (demoCancelledRef.current) return;
      await clickAt(p5);
      handlePublish();

      await sleep(1600);
      if (demoCancelledRef.current) return;
      await animateCursor(
        '[data-demo-cursor]',
        { opacity: 0 },
        { duration: 0.3 },
      );
      setDemoActive(false);
    };

    void runScript();
  }, [
    demoActive,
    animateCursor,
    containerScope,
    selectVariant,
    selectJurisdiction,
    handlePublish,
  ]);

  useEffect(() => {
    if (autoPlay) setDemoActive(true);
  }, [autoPlay]);

  const yieldToUser = () => {
    if (!demoActive) return;
    demoCancelledRef.current = true;
    setDemoActive(false);
    void animateCursor(
      '[data-demo-cursor]',
      { opacity: 0 },
      { duration: 0.15 },
    );
  };

  const isPublished = publishPhase === 'published';

  const generatedTsxSnippet = `<InternationalInvoice
  experiment="auto-tax-ab-v1"
  variant="${activeVariant.id}"
  jurisdiction="${activeJurisdiction.id}"
  taxRate={${activeJurisdiction.rate}}
  autoReserve={${autoReserveToggle}}
  webhook="${webhookEndpoint || WEBHOOK_URL}"
/>`;

  return (
    <motion.div
      ref={containerScope}
      key="dashboard-shell"
      onPointerDown={yieldToUser}
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{
        opacity: 1,
        scale: 1,
        transition: { duration: 0.35, ease: DASHBOARD_EASE },
      }}
      exit={{
        opacity: 0,
        scale: 0.97,
        transition: { duration: 0.22, ease: 'easeIn' },
      }}
      className={`relative mx-auto w-full max-w-6xl ${className}`}
    >
      {/* Click Ripple */}
      <AnimatePresence>
        {ripple && (
          <motion.span
            key={ripple.key}
            aria-hidden="true"
            initial={{ scale: 0.3, opacity: 0.65 }}
            animate={{ scale: 2.1, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="pointer-events-none absolute left-0 top-0 z-50 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2563EB]/30 ring-2 ring-[#2563EB]/40"
            style={{ left: ripple.x, top: ripple.y }}
          />
        )}
      </AnimatePresence>

      {/* Scripted macOS Cursor */}
      <motion.div
        data-demo-cursor
        aria-hidden="true"
        initial={{ x: 520, y: 260, opacity: 0 }}
        className="pointer-events-none absolute left-0 top-0 z-50"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          className="drop-shadow-md"
        >
          <path
            d="M4 3L19 11L12 13L9 20L4 3Z"
            fill="#0F172A"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      </motion.div>

      {/* Floating Packaging / Publish Status Card (Top-Right) */}
      <AnimatePresence>
        {toastVisible && (
          <motion.div
            key="packaging-toast"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: { duration: 0.24, ease: DASHBOARD_EASE },
            }}
            exit={{
              opacity: 0,
              y: -8,
              scale: 0.97,
              transition: { duration: 0.18, ease: 'easeIn' },
            }}
            className="absolute right-6 top-16 z-50 w-[340px] rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3.5 shadow-[0_20px_50px_-12px_rgba(15,23,42,0.18)]"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {isPublished ? (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                ) : (
                  <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
                )}
                <span className="text-xs font-semibold text-[#0F172A]">
                  {isPublished ? 'Published' : 'Packaging for Production'}
                </span>
              </div>
              <span className="font-mono text-[11px] font-medium text-[#64748B]">
                V1.0.0
              </span>
            </div>

            <div className="mt-2.5 space-y-1 font-mono text-[11px]">
              <div className="flex items-center gap-1.5 text-[#94A3B8]">
                <Check className="h-3 w-3 shrink-0 text-emerald-500" />
                <span className="truncate">Auto-tax A/B rules bundled</span>
              </div>

              <div className="flex items-center gap-1.5 text-[#0F172A]">
                {isPublished ? (
                  <>
                    <Check className="h-3 w-3 shrink-0 text-emerald-500" />
                    <span>Live in codebase · &lt;InternationalInvoice /&gt;</span>
                  </>
                ) : (
                  <span className="pl-4 text-[#334155]">
                    {publishPhase === 'packaging'
                      ? 'Bundling tax webhooks & FX rules...'
                      : 'Publishing to codebase...'}
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Outer Soft-Tinted Bezel (Uncropped pull-back while Packaging Popup floats out) */}
      <motion.div
        animate={
          preForkZoom
            ? { scale: 0.96, opacity: 0.85 }
            : { scale: 1, opacity: 1 }
        }
        transition={{ duration: 0.45, ease: DASHBOARD_EASE }}
        className="rounded-2xl border border-[#E2E8F0] bg-[#F1F5F9]/80 p-4"
      >
        {/* Inner White App Window */}
        <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xl">
          {/* Top Header Bar */}
          <div className="flex h-12 items-center justify-between border-b border-[#E2E8F0] bg-white px-4">
            {/* Left: Breadcrumb + Status Pill */}
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="font-medium text-[#64748B]">Invoices</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
              <span className="truncate font-semibold text-[#0F172A]">
                International BRL Flow
              </span>
              <span
                className={`ml-1.5 inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  isPublished
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-amber-200 bg-amber-50 text-amber-700'
                }`}
              >
                {isPublished ? (
                  <>
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Live · v1.0.0
                  </>
                ) : (
                  <>
                    <FileText className="h-3 w-3" />
                    Draft
                  </>
                )}
              </span>
            </div>

            {/* Right: Run a test + Primary Publish Button */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleRunTest}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F8FAFC]"
              >
                {testStatus === 'running' ? (
                  <Loader2 className="h-3 w-3 animate-spin text-[#2563EB]" />
                ) : testStatus === 'passed' ? (
                  <Check className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Play className="h-3 w-3 text-[#64748B]" />
                )}
                {testStatus === 'running'
                  ? 'Testing...'
                  : testStatus === 'passed'
                    ? 'Test passed'
                    : 'Run a test'}
              </button>

              <button
                type="button"
                data-demo-target="publish-btn"
                onClick={handlePublish}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8] active:scale-[0.98]"
              >
                <Upload className="h-3.5 w-3.5" />
                {publishPhase === 'packaging' || publishPhase === 'publishing'
                  ? 'Publishing...'
                  : isPublished
                    ? 'Published'
                    : 'Publish'}
              </button>
            </div>
          </div>

          {/* Split-Pane Body: Left - Panel | Right - Canvas */}
          <div className="flex min-h-[640px] flex-col lg:flex-row">
            {/* LEFT PANEL (38%, min 320px) */}
            <motion.aside
              initial={{ x: -20, opacity: 0 }}
              animate={{
                x: 0,
                opacity: 1,
                transition: { duration: 0.35, ease: DASHBOARD_EASE },
              }}
              className="flex w-full shrink-0 flex-col border-b border-[#E2E8F0] bg-white lg:w-[38%] lg:min-w-[320px] lg:border-b-0 lg:border-r"
            >
              {/* Left Subheader */}
              <div className="flex h-11 items-center justify-between border-b border-[#E2E8F0] px-5">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#64748B]" />
                  <span className="text-xs font-semibold text-[#0F172A]">
                    Configure auto-tax A/B test
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingRules((v) => !v)}
                  className="cursor-pointer rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#334155] transition-colors hover:bg-[#F8FAFC]"
                >
                  {editingRules ? 'Done' : 'Edit rules'}
                </button>
              </div>

              {/* Left Controls Body */}
              <div className="flex-1 space-y-5 p-5">
                {/* Section 1: Experiment Details */}
                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-[96px_1fr] items-center gap-2">
                    <span className="text-[#64748B]">Component</span>
                    <span className="font-mono text-[11px] font-semibold text-[#0F172A]">
                      &lt;InternationalInvoice /&gt;
                    </span>
                  </div>
                  <div className="grid grid-cols-[96px_1fr] items-start gap-2">
                    <span className="text-[#64748B]">Hypothesis</span>
                    <span className="font-medium leading-snug text-[#0F172A]">
                      Auto-tax pass-through vs. settlement reserve
                    </span>
                  </div>
                </div>

                {/* Section 2: Auto-Tax Variants (3-tab segmented control) */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0F172A]">
                      Auto-Tax Variants
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#2563EB]">
                      <FlaskConical className="h-3 w-3" />
                      50 / 50 split
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#F1F5F9] p-1">
                    {TAX_VARIANTS.map((variant) => {
                      const active = activeVariantId === variant.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          data-demo-target={variant.demoTarget}
                          onClick={() => selectVariant(variant.id)}
                          className={`cursor-pointer rounded-md px-1.5 py-1.5 text-[10.5px] font-medium leading-tight transition-all ${
                            active
                              ? 'bg-white text-[#0F172A] shadow-sm'
                              : 'text-[#64748B] hover:text-[#0F172A]'
                          }`}
                        >
                          {variant.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section 3: Experiment Readout & Tax Rule Dropdown */}
                <div className="space-y-2.5 text-xs">
                  <div className="grid grid-cols-[110px_1fr] items-center gap-2">
                    <span className="text-[#64748B]">Primary metric</span>
                    <span className="font-medium text-[#0F172A]">
                      Invoice Paid Rate &amp; Net Margin
                    </span>
                  </div>

                  <div className="grid grid-cols-[110px_1fr] items-center gap-2">
                    <span className="text-[#64748B]">Observed lift</span>
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <TrendingUp className="h-3 w-3" />
                        {activeVariant.liftLabel}
                      </span>
                    </div>
                  </div>

                  {/* Custom Tax Jurisdiction Dropdown */}
                  <div className="relative pt-0.5">
                    <label className="mb-1 block text-[11px] font-medium text-[#64748B]">
                      Tax jurisdiction
                    </label>
                    <button
                      type="button"
                      data-demo-target="tax-rule-select"
                      onClick={() => setJurisdictionOpen((o) => !o)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-lg border bg-white px-2.5 py-1.5 text-left text-xs font-medium text-[#0F172A] transition-colors ${
                        jurisdictionOpen
                          ? 'border-[#2563EB] ring-2 ring-[#2563EB]/15'
                          : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                      }`}
                    >
                      <span className="truncate">
                        {activeJurisdiction.label}
                      </span>
                      <ChevronDown
                        className={`ml-2 h-3.5 w-3.5 shrink-0 text-[#64748B] transition-transform ${
                          jurisdictionOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {jurisdictionOpen && (
                      <div className="absolute left-0 right-0 top-[62px] z-30 overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-lg">
                        {TAX_JURISDICTIONS.map((opt) => {
                          const selected = opt.id === jurisdictionId;
                          const hovered = hoveredJurisdictionId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-demo-target={opt.demoTarget}
                              onClick={() => selectJurisdiction(opt)}
                              className={`flex w-full cursor-pointer items-center justify-between px-2.5 py-2 text-left text-xs transition-colors ${
                                hovered || selected
                                  ? 'bg-[#EFF6FF] font-medium text-[#1D4ED8]'
                                  : 'text-[#334155] hover:bg-[#F8FAFC]'
                              }`}
                            >
                              <span className="truncate">{opt.label}</span>
                              {selected && (
                                <Check className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Auto-allocate to Tax Reserve Toggle */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-medium text-[#334155]">
                      Auto-allocate to Tax Reserve
                    </span>
                    <button
                      type="button"
                      role="switch"
                      data-demo-target="auto-reserve-toggle"
                      aria-checked={autoReserveToggle}
                      onClick={() => setAutoReserveToggle((v) => !v)}
                      className="relative h-4 w-8 cursor-pointer rounded-full transition-colors"
                      style={{
                        backgroundColor: autoReserveToggle
                          ? '#2563EB'
                          : '#CBD5E1',
                      }}
                    >
                      <span
                        className={`absolute left-0 top-0.5 h-3 w-3 rounded-full bg-white shadow transition-transform duration-150 ${
                          autoReserveToggle
                            ? 'translate-x-[18px]'
                            : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Section 4: Tax Telemetry & Webhooks */}
                <div>
                  <div className="mb-2 text-xs font-semibold text-[#0F172A]">
                    Tax Telemetry &amp; Webhooks
                  </div>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#F1F5F9] p-1">
                    <button
                      type="button"
                      onClick={() => setTelemetryTab('webhooks')}
                      className={`cursor-pointer rounded-md px-2 py-1.5 text-[11px] font-medium transition-all ${
                        telemetryTab === 'webhooks'
                          ? 'bg-white text-[#0F172A] shadow-sm'
                          : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      Live Webhooks
                    </button>
                    <button
                      type="button"
                      onClick={() => setTelemetryTab('ledger')}
                      className={`cursor-pointer rounded-md px-2 py-1.5 text-[11px] font-medium transition-all ${
                        telemetryTab === 'ledger'
                          ? 'bg-white text-[#0F172A] shadow-sm'
                          : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      Tax Ledger Sync
                    </button>
                  </div>

                  <div
                    className={`mt-2.5 rounded-lg border bg-white px-2.5 py-1.5 transition-all ${
                      webhookFocused
                        ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20'
                        : 'border-[#E2E8F0]'
                    }`}
                  >
                    <input
                      type="text"
                      data-demo-target="webhook-input"
                      aria-label="Webhook endpoint"
                      placeholder="https://api.acme.com/tax-events"
                      value={webhookEndpoint}
                      onFocus={() => setWebhookFocused(true)}
                      onBlur={() => setWebhookFocused(false)}
                      onChange={(e) => setWebhookEndpoint(e.target.value)}
                      className="w-full bg-transparent font-mono text-[11px] text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
                    />
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {['tax.calculated', 'tax.reserved', 'pix.settled'].map(
                      (evt) => (
                        <span
                          key={evt}
                          className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#475569]"
                        >
                          {evt}
                        </span>
                      ),
                    )}
                  </div>
                </div>
              </div>
            </motion.aside>

            {/* RIGHT CANVAS (Locked Zipfy Default Theme) */}
            <div className="flex flex-1 flex-col bg-[#FAFAFA]">
              {/* Right Subheader */}
              <div className="flex h-11 items-center justify-between border-b border-[#E2E8F0] bg-white px-5">
                <span className="text-xs font-semibold text-[#0F172A]">
                  Canvas
                </span>
                <button
                  type="button"
                  onClick={() => setShowTsx((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#334155] transition-colors hover:bg-[#F8FAFC]"
                >
                  <Code2 className="h-3 w-3 text-[#64748B]" />
                  {showTsx ? 'Edit content' : 'View TSX'}
                </button>
              </div>

              {/* Dot-Grid Workspace */}
              <div
                className="flex flex-1 flex-col items-center justify-center p-6"
                style={{
                  backgroundImage:
                    'radial-gradient(#CBD5E1 1px, transparent 1px)',
                  backgroundSize: '16px 16px',
                }}
              >
                {showTsx ? (
                  <div className="w-full max-w-md overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#0F172A] p-4 text-left shadow-lg">
                    <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
                      <span className="font-mono text-[11px] font-medium text-slate-300">
                        InternationalInvoice.tsx
                      </span>
                      <span className="rounded bg-blue-500/20 px-1.5 py-0.5 font-mono text-[10px] text-blue-300">
                        {activeVariant.id}
                      </span>
                    </div>
                    <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-emerald-300">
                      <code>{generatedTsxSnippet}</code>
                    </pre>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    {/* Dynamic Start Pill */}
                    <div className="rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1 text-xs font-medium text-[#475569] shadow-sm">
                      {activeVariant.canvasPill}
                    </div>

                    <VerticalConnectorArrow />

                    {/* Merged <InternationalInvoice /> Component (Shared-Element Glide Target) */}
                    <motion.div
                      layoutId="merged-invoice-component"
                      transition={{ layout: MERGED_CARD_SPRING }}
                      data-theme={activeCardTheme.id}
                      className="relative z-10 h-[480px] w-[336px] shrink-0"
                    >
                      {renderMergedCard()}
                    </motion.div>

                    <VerticalConnectorArrow />

                    {/* End / Pix BRL Settled Pill */}
                    <div className="rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1 text-xs font-medium text-[#475569] shadow-sm">
                      Pix BRL Settled
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
