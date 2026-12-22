import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useAnimationControls,
} from 'framer-motion';
import { InvoiceFormState, ThemeId } from './types';
import { THEMES } from './themes';
import { CompilationPipelineView } from './CompilationPipelineView';
import { DashboardView } from './DashboardView';
import {
  Screen1FxCalculator,
  Screen2InvoiceDetails,
  Screen3PaymentMethod,
  Screen4Confirmation,
} from './Screens';

export type ShowcaseStage =
  | 'schema'
  | 'fx'
  | 'expand'
  | 'customize'
  | 'dashboard'
  | 'compile';

export interface InternationalInvoiceShowcaseProps {
  /** Initial stage to render on mount (defaults to `'schema'`) */
  initialStage?: ShowcaseStage;
  /** Whether automated cursor/pipeline playback starts automatically (defaults to `true`) */
  autoPlay?: boolean;
  /** Fired once the compilation pipeline finishes Step 4 (`<ZipfyInvoices/>`) */
  onComplete?: () => void;
  /** Optional wrapper classes for host layout integration */
  className?: string;
}
type BlurPhase = 'idle' | 'in' | 'out';

const INITIAL_FORM: InvoiceFormState = {
  sourceCurrency: 'USD',
  sourceAmount: 12500,
  invoiceDate: 'Sep 1, 2024',
  dueDate: 'Net 15',
  repeatInvoice: true,
  repeatFrequency: 'Monthly',
  payerMemo: 'Product design & eng retainer',
  attachmentName: null,
  acceptCreditCard: false,
  acceptInstantDebit: true,
  selectedRail: 'usd-ach',
  clientName: 'Jason Green',
  clientEmail: 'jason@green.com',
  clientCompany: 'Contractor · US Client',
  brlBankName: 'Itaú · Pix',
  brlAccountSummary: 'CNPJ ••.456/0001-•• · Ag 1234',
  referenceMemo: 'INV-2048 · via platform',
  fxNatureCode: 'Export of services',
  emailRecipients: ['jason@green.com'],
  invoiceSent: false,
};

// Deliberate, unhurried spring for smooth left-to-right unfolding
const SPRING_UNFOLD = {
  type: 'spring' as const,
  stiffness: 120,
  damping: 24,
  mass: 1.1,
};

const MERGED_CARD_SPRING = {
  type: 'spring' as const,
  stiffness: 190,
  damping: 26,
  mass: 0.95,
};

const ENTER_EASE = [0.22, 1, 0.36, 1] as const;

interface StepHeaderMeta {
  badge: string;
  title: string;
  subtitle: string;
}

const STEP_HEADERS: readonly StepHeaderMeta[] = [
  {
    badge: 'FX',
    title: '1. Amount & BRL FX',
    subtitle: 'Mid-market • 24h guaranteed',
  },
  {
    badge: 'IN',
    title: '2. Invoice Details',
    subtitle: 'INV-2048 • International',
  },
  {
    badge: 'BR',
    title: '3. Client & BRL Payout',
    subtitle: 'ACH / Wire → Pix BRL',
  },
  {
    badge: 'PX',
    title: '4. Sent & Pix Payout',
    subtitle: 'Receipt • 1 business day',
  },
];

// Card edge X positions for Zipfy 6px endpoint dots (336w cards + 16px gaps = 1392px)
const CONNECTOR_DOT_POSITIONS = [336, 352, 688, 704, 1040, 1056] as const;

export const InternationalInvoiceShowcase: React.FC<
  InternationalInvoiceShowcaseProps
> = ({
  initialStage = 'schema',
  autoPlay = true,
  onComplete,
  className = '',
}) => {
  const [stage, setStage] = useState<ShowcaseStage>(initialStage);
  const [activeSingleScreen, setActiveSingleScreen] = useState(0);
  const [selectedThemeId, setSelectedThemeId] =
    useState<ThemeId>('zipfy-default');
  const [appliedThemeId, setAppliedThemeId] =
    useState<ThemeId>('zipfy-default');
  const [blurPhase, setBlurPhase] = useState<BlurPhase>('idle');
  const [form, setForm] = useState<InvoiceFormState>(INITIAL_FORM);

  const card1PulseControls = useAnimationControls();
  const prevStageRef = useRef<ShowcaseStage>(stage);
  const blurTimersRef = useRef<number[]>([]);

  const isExpanded = stage === 'expand' || stage === 'customize';
  const isDashboard = stage === 'dashboard';
  const isCompile = stage === 'compile';
  const activeCardTheme =
    THEMES.find(
      (t) => t.id === (stage === 'customize' ? appliedThemeId : 'zipfy-default'),
    ) ?? THEMES[0];
  const cardLayout = activeCardTheme.layout;
  const isEditorial = cardLayout === 'editorial';

  useEffect(() => {
    return () => {
      blurTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Tactile outer-card pulse ONLY when morphing between Stage 0 (Schema) and Stage 1 (FX)
  useEffect(() => {
    const prev = prevStageRef.current;
    prevStageRef.current = stage;
    const isMorphTransition =
      (prev === 'schema' && stage === 'fx') ||
      (prev === 'fx' && stage === 'schema');

    if (isMorphTransition) {
      void card1PulseControls.start({
        scale: [1, 0.985, 1],
        transition: { duration: 0.36, ease: ENTER_EASE },
      });
    }
  }, [stage, card1PulseControls]);

  // Card-only blur-morph: blur(5px), scale(0.99), opacity 0.75 for 110ms -> swap theme/layout -> return over 200ms
  const handleSelectTheme = (nextId: ThemeId) => {
    if (nextId === selectedThemeId) return;

    blurTimersRef.current.forEach((id) => window.clearTimeout(id));
    blurTimersRef.current = [];

    setSelectedThemeId(nextId);
    setBlurPhase('in');

    const t1 = window.setTimeout(() => {
      setAppliedThemeId(nextId);
      setBlurPhase('out');
      const t2 = window.setTimeout(() => {
        setBlurPhase('idle');
      }, 200);
      blurTimersRef.current.push(t2);
    }, 110);
    blurTimersRef.current.push(t1);
  };

  const cardBlurStyle: React.CSSProperties =
    blurPhase === 'in'
      ? {
          filter: 'blur(5px)',
          transform: 'scale(0.99)',
          opacity: 0.75,
          transition:
            'filter 110ms ease-out, transform 110ms ease-out, opacity 110ms ease-out',
        }
      : blurPhase === 'out'
        ? {
            filter: 'blur(0px)',
            transform: 'scale(1)',
            opacity: 1,
            transition:
              'filter 200ms ease-out, transform 200ms ease-out, opacity 200ms ease-out',
          }
        : {
            filter: 'none',
            transform: 'none',
            opacity: 1,
          };

  const isSchemaMode = !isExpanded && stage === 'schema';
  const slot1ViewKey =
    isExpanded || stage === 'schema' || activeSingleScreen === 0
      ? 'morph'
      : `single-screen-${activeSingleScreen}`;

  const slot1HeaderMeta = isExpanded
    ? STEP_HEADERS[0]
    : STEP_HEADERS[activeSingleScreen] ?? STEP_HEADERS[0];

  const renderSlot1Body = () => {
    if (slot1ViewKey === 'morph') {
      return (
        <Screen1FxCalculator
          form={form}
          setForm={setForm}
          layout={cardLayout}
          mode={isSchemaMode ? 'schema' : 'fx'}
          onMorphToFx={() => {
            setActiveSingleScreen(0);
            setStage('fx');
          }}
          onNext={isExpanded ? undefined : () => setActiveSingleScreen(1)}
        />
      );
    }
    if (activeSingleScreen === 1) {
      return (
        <Screen2InvoiceDetails
          form={form}
          setForm={setForm}
          layout={cardLayout}
          onBack={() => setActiveSingleScreen(0)}
          onNext={() => setActiveSingleScreen(2)}
        />
      );
    }
    if (activeSingleScreen === 2) {
      return (
        <Screen3PaymentMethod
          form={form}
          setForm={setForm}
          layout={cardLayout}
          onBack={() => setActiveSingleScreen(1)}
          onNext={() => setActiveSingleScreen(3)}
        />
      );
    }
    return (
      <Screen4Confirmation
        form={form}
        setForm={setForm}
        layout={cardLayout}
        onBack={() => setActiveSingleScreen(2)}
      />
    );
  };

  const secondaryCards = [
    {
      id: 'card-2',
      meta: STEP_HEADERS[1],
      node: (
        <Screen2InvoiceDetails
          form={form}
          setForm={setForm}
          layout={cardLayout}
        />
      ),
    },
    {
      id: 'card-3',
      meta: STEP_HEADERS[2],
      node: (
        <Screen3PaymentMethod
          form={form}
          setForm={setForm}
          layout={cardLayout}
        />
      ),
    },
    {
      id: 'card-4',
      meta: STEP_HEADERS[3],
      node: (
        <Screen4Confirmation
          form={form}
          setForm={setForm}
          layout={cardLayout}
        />
      ),
    },
  ];

  // Zipfy source-matched header for Screens 2–4 (and single-card Screens 2–4)
  const renderCardHeader = (meta: StepHeaderMeta) => (
    <div
      className="mb-3 flex shrink-0 items-center justify-between border-b pb-2.5"
      style={{ borderColor: 'var(--card-border)' }}
    >
      <div className="flex min-w-0 items-center gap-2">
        {!isEditorial && (
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-[10px] font-bold tracking-tight"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-soft-border)',
              color: 'var(--accent-link)',
            }}
          >
            {meta.badge}
          </span>
        )}
        <div className="min-w-0">
          <div
            className={
              isEditorial
                ? 'truncate font-serif text-[14px] font-semibold leading-tight text-[var(--text-primary)]'
                : 'truncate text-xs font-semibold leading-tight text-[var(--text-primary)]'
            }
          >
            {meta.title}
          </div>
          <div className="truncate font-mono text-[10px] leading-tight text-[var(--text-muted)]">
            {meta.subtitle}
          </div>
        </div>
      </div>
      <span
        className={`h-2 w-2 shrink-0 ${isEditorial ? 'rounded-[2px]' : 'rounded-full'}`}
        style={{ backgroundColor: 'var(--accent-link)' }}
      />
    </div>
  );

  const renderMergedCard = () => (
    <div
      data-theme={activeCardTheme.id}
      className="group zipfy-invoice-card flex h-full w-full flex-col justify-between overflow-hidden border p-5"
      style={{
        ...activeCardTheme.vars,
        ...cardBlurStyle,
        backgroundColor: 'var(--card-bg)',
        borderColor: 'var(--card-border)',
        borderRadius: 'var(--card-radius)',
        boxShadow: 'var(--card-shadow)',
      }}
    >
      {slot1ViewKey === 'morph' ? (
        <div className="min-h-0 flex-1">{renderSlot1Body()}</div>
      ) : (
        <>
          {renderCardHeader(slot1HeaderMeta)}
          <div className="min-h-0 flex-1">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={slot1ViewKey}
                initial={{ opacity: 0, y: 12 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.24, ease: ENTER_EASE },
                }}
                exit={{
                  opacity: 0,
                  y: -10,
                  transition: { duration: 0.16, ease: 'easeIn' },
                }}
                className="h-full w-full"
              >
                {renderSlot1Body()}
              </motion.div>
            </AnimatePresence>
          </div>
        </>
      )}
    </div>
  );

  return (
    /* HOST SESSION: Permanently locked clean neutral Light Zipfy canvas (#FAFAFA) — never blurs */
    <div
      style={{
        backgroundColor: '#FAFAFA',
        backgroundImage:
          'linear-gradient(to right, rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.035) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
      }}
      className={`flex w-full flex-col justify-between overflow-hidden px-4 py-8 text-[#0F172A] ${className}`}
    >
      <div>
        {/* Top Stage Controls — Permanently Light Zipfy Host Style (#2563EB active pill) */}
        <div className="mx-auto mb-5 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white/95 px-4 py-2.5 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)] backdrop-blur-md">
          <span className="text-xs font-semibold text-[#0F172A]">
            International Invoice → Receive in BRL
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'schema', label: '0. Schema' },
                { id: 'fx', label: '1. Transmorph' },
                { id: 'expand', label: '2. Expand (4 Screens)' },
                { id: 'customize', label: '3. Clerk Theme Styles' },
                { id: 'dashboard', label: '4. Dashboard' },
                { id: 'compile', label: '5. Compile Pipeline' },
              ] as { id: ShowcaseStage; label: string }[]
            ).map((item) => {
              const active = stage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'schema' || item.id === 'fx') {
                      setActiveSingleScreen(0);
                    }
                    if (item.id === 'dashboard') {
                      setForm((prev) => ({
                        ...prev,
                        autoTaxMode: prev.autoTaxMode ?? 'control',
                        taxRate: prev.taxRate ?? 0.15,
                      }));
                    } else {
                      setForm((prev) => ({
                        ...prev,
                        autoTaxMode: undefined,
                        taxRate: undefined,
                      }));
                    }
                    setStage(item.id);
                  }}
                  className="cursor-pointer rounded-lg px-3 py-1 text-xs font-medium transition-colors"
                  style={{
                    backgroundColor: active ? '#2563EB' : 'transparent',
                    color: active ? '#FFFFFF' : '#475569',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Stage 3: Clerk-Style Theme Pill Switcher — Permanently Light Mode, Sharp & Stationary */}
        <div className="mb-5 flex h-10 items-center justify-center">
          <AnimatePresence initial={false}>
            {stage === 'customize' && (
              <motion.div
                key="theme-pills"
                initial={{ opacity: 0, y: -6 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.22, ease: ENTER_EASE },
                }}
                exit={{
                  opacity: 0,
                  y: -6,
                  transition: { duration: 0.16, ease: 'easeIn' },
                }}
                className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-[#E2E8F0] bg-white/95 px-2 py-1 shadow-[0_4px_16px_-4px_rgba(15,23,42,0.06)]"
              >
                {THEMES.map((theme) => {
                  const active = theme.id === selectedThemeId;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => handleSelectTheme(theme.id)}
                      className="shrink-0 cursor-pointer rounded-full px-3.5 py-1 text-xs font-medium transition-colors"
                      style={{
                        backgroundColor: active ? '#27272A' : '#F1F5F9',
                        color: active ? '#FFFFFF' : '#475569',
                        boxShadow: active
                          ? '0 1px 2px rgba(15,23,42,0.16)'
                          : 'none',
                      }}
                    >
                      {theme.name}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Main Stage: Left-to-Right Unfolding ([1] -> [2] -> [3] -> [4]) or Split-Pane Dashboard */}
      <LayoutGroup>
        <AnimatePresence mode="popLayout" initial={false}>
          {isCompile ? (
            <div key="compile-stage" className="w-full py-2">
              <CompilationPipelineView
                autoPlay={autoPlay}
                onComplete={onComplete}
                onBackToDashboard={() => setStage('dashboard')}
              />
            </div>
          ) : isDashboard ? (
            <div key="dashboard-stage" className="w-full py-2">
              <DashboardView
                form={form}
                setForm={setForm}
                activeCardTheme={activeCardTheme}
                renderMergedCard={renderMergedCard}
                autoPlay={autoPlay}
                onEnterCompile={() => setStage('compile')}
              />
            </div>
          ) : (
            <motion.div
              key="showcase-stage"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.22 } }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              className="w-full overflow-x-auto py-4 min-[1400px]:overflow-x-visible"
            >
              <div
                className={`relative mx-auto flex min-h-[504px] items-center justify-center gap-4 min-[1400px]:w-[1392px] ${
                  isExpanded ? 'w-[1392px]' : 'w-full'
                }`}
              >
                {/* Zipfy Settlement Connector Line (left-to-right, 1.5px #3B82F6 @ 45% + 6px #2563EB edge dots) */}
                <AnimatePresence>
                  {isExpanded && (
                    <>
                      <motion.div
                        key="connector-line"
                        aria-hidden="true"
                        initial={{ scaleX: 0, opacity: 0 }}
                        animate={{
                          scaleX: 1,
                          opacity: 0.45,
                          transition: { duration: 1.15, ease: ENTER_EASE },
                        }}
                        exit={{
                          scaleX: 0,
                          opacity: 0,
                          transition: { duration: 0.25, ease: 'easeIn' },
                        }}
                        className="pointer-events-none absolute left-[168px] right-[168px] top-1/2 z-0 h-[1.5px] -translate-y-1/2 rounded-full bg-[#3B82F6]"
                        style={{ originX: 0, transformOrigin: 'left center' }}
                      />

                      {CONNECTOR_DOT_POSITIONS.map((dotX, idx) => (
                        <motion.span
                          key={dotX}
                          aria-hidden="true"
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{
                            scale: 1,
                            opacity: 1,
                            transition: {
                              duration: 0.28,
                              delay: 0.2 + Math.floor(idx / 2) * 0.16,
                              ease: ENTER_EASE,
                            },
                          }}
                          exit={{
                            scale: 0,
                            opacity: 0,
                            transition: { duration: 0.15 },
                          }}
                          className="pointer-events-none absolute top-1/2 z-50 h-[6px] w-[6px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2563EB]"
                          style={{ left: `${dotX}px` }}
                        />
                      ))}
                    </>
                  )}
                </AnimatePresence>

                {/* SLOT 1 (Far-Left Anchor, z-40): Glides smoothly center -> leftmost slot -> Dashboard Right Canvas */}
                <motion.div
                  layout="position"
                  layoutId="merged-invoice-component"
                  animate={card1PulseControls}
                  transition={{
                    layout: isExpanded ? SPRING_UNFOLD : MERGED_CARD_SPRING,
                  }}
                  className="relative z-40 h-[480px] w-[336px] shrink-0"
                >
                  {renderMergedCard()}
                </motion.div>

                {/* SLOTS 2–4: Unfold smoothly left-to-right from underneath Step 1 (z-30, z-20, z-10) */}
                <AnimatePresence mode="popLayout">
                  {isExpanded &&
                    secondaryCards.map((card, idx) => {
                      const zClass =
                        idx === 0 ? 'z-30' : idx === 1 ? 'z-20' : 'z-10';
                      return (
                        <motion.div
                          key={card.id}
                          layout="position"
                          initial={{ opacity: 0, x: -48, scale: 0.96 }}
                          animate={{
                            opacity: 1,
                            x: 0,
                            scale: 1,
                            transition: {
                              ...SPRING_UNFOLD,
                              delay: 0.08 + idx * 0.14,
                            },
                          }}
                          exit={{
                            opacity: 0,
                            x: -36,
                            scale: 0.96,
                            transition: { duration: 0.22, ease: ENTER_EASE },
                          }}
                          transition={{ layout: SPRING_UNFOLD }}
                          className={`relative ${zClass} h-[480px] w-[336px] shrink-0`}
                        >
                          <div
                            data-theme={activeCardTheme.id}
                            className="group zipfy-invoice-card flex h-full w-full flex-col justify-between border p-5"
                            style={{
                              ...activeCardTheme.vars,
                              ...cardBlurStyle,
                              backgroundColor: 'var(--card-bg)',
                              borderColor: 'var(--card-border)',
                              borderRadius: 'var(--card-radius)',
                              boxShadow: 'var(--card-shadow)',
                            }}
                          >
                            {renderCardHeader(card.meta)}
                            <div className="min-h-0 flex-1">{card.node}</div>
                          </div>
                        </motion.div>
                      );
                    })}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </LayoutGroup>

      {/* Footer — Permanently Light Zipfy Host Style */}
      <div className="mt-4 text-center text-[11px] font-medium text-[#64748B]">
        Create &amp; send international invoices in USD/EUR/GBP/AUD · Receive
        directly in BRL via Pix
      </div>
    </div>
  );
};

export default InternationalInvoiceShowcase;
