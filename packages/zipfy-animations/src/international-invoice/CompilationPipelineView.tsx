import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Code2,
  Loader2,
  Play,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { ZipfyInvoicesCapsule } from './ZipfyInvoicesCapsule';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const STAGE_W = 1280;
const STAGE_H = 460;
const TRACK_Y = 326;
const ORIGIN_FOCUS_X = STAGE_W / 2;

const DASH_W = 490;
const DASH_RIGHT_X = 400;
const DASH_LEFT_X = DASH_RIGHT_X - DASH_W; // -90

const ITEM_GAP = 32;
const PACKAGING_W = 244;
const STEP_W = 244;
const HERO_W = 340;

const PACKAGING_LEFT = DASH_RIGHT_X + ITEM_GAP; // 432
const PACKAGING_DOT_X = PACKAGING_LEFT + PACKAGING_W / 2; // 554

const STEP_COUNT = 4;
const STEP1_COL_START = PACKAGING_LEFT + PACKAGING_W + ITEM_GAP; // 708
const COL_WIDTHS = [STEP_W, STEP_W, STEP_W, HERO_W]; // 244, 244, 244, 340
const getColLeftX = (idx: number) => {
  let x = STEP1_COL_START;
  for (let i = 0; i < idx; i++) {
    x += COL_WIDTHS[i] + ITEM_GAP;
  }
  return x;
};
const getDotCenterX = (idx: number) => getColLeftX(idx) + COL_WIDTHS[idx] / 2;

const HERO_LEFT_X = getColLeftX(STEP_COUNT - 1); // 1536
const HERO_RIGHT_X = HERO_LEFT_X + HERO_W; // 1876
const RIGHT_BLEED_EXTENSION = 1100;
const TRACK_WIDTH = HERO_RIGHT_X + RIGHT_BLEED_EXTENSION + 200;
const LAST_DOT_X = getDotCenterX(STEP_COUNT - 1); // 1706

type DotStatus = 'pending' | 'spinning' | 'done';

const STEP_LABELS = [
  '1. Zipfying the component',
  '2. Preparing the styles',
  '3. Running tests & deploying backend',
  '4. Compiling your custom embeddable component',
] as const;

export interface CompilationPipelineViewProps {
  onBackToDashboard?: () => void;
  autoPlay?: boolean;
  onComplete?: () => void;
  className?: string;
}

export const CompilationPipelineView: React.FC<
  CompilationPipelineViewProps
> = ({ onBackToDashboard, autoPlay = true, onComplete, className = '' }) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState(STAGE_W);
  // Progressive reveal flags — never pre-render future steps or pre-drawn gray track!
  const [activeIndex, setActiveIndex] = useState(-1);
  const [lineStep, setLineStep] = useState(-1); // -1 none, 0 dash->pack, 1 pack->s1, 2 s1->s2, 3 s2->s3, 4 s3->s4, 5 s4->bleed
  const [packagingVisible, setPackagingVisible] = useState(false);
  const [packagingDone, setPackagingDone] = useState(false);
  const [revealedSteps, setRevealedSteps] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);
  const [heroMounted, setHeroMounted] = useState(false);
  const [dotStatuses, setDotStatuses] = useState<DotStatus[]>([
    'pending',
    'pending',
    'pending',
    'pending',
  ]);
  const [step4Complete, setStep4Complete] = useState(false);
  const [pulsesActive, setPulsesActive] = useState(false);
  const [showOverview, setShowOverview] = useState(false);
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) {
        setViewportWidth(el.clientWidth);
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleHeroCompiled = useCallback(() => {
    setDotStatuses((prev) => prev.map((s, idx) => (idx === 3 ? 'done' : s)));
    setStep4Complete(true);
    onComplete?.();
  }, [onComplete]);

  // Strict sequential progression: draw line -> reveal card -> spin -> ✓ -> draw next segment
  useEffect(() => {
    if (!autoPlay) return;
    const timers: number[] = [];
    setActiveIndex(-1);
    setLineStep(-1);
    setPackagingVisible(false);
    setPackagingDone(false);
    setRevealedSteps([false, false, false, false]);
    setHeroMounted(false);
    setStep4Complete(false);
    setPulsesActive(false);
    setShowOverview(false);
    setDotStatuses(['pending', 'pending', 'pending', 'pending']);

    // 1. Dashboard line draws (450ms) -> reveal Packaging for Production
    timers.push(window.setTimeout(() => setLineStep(0), 60));
    timers.push(window.setTimeout(() => setPackagingVisible(true), 510));
    timers.push(window.setTimeout(() => setPackagingDone(true), 1200));

    // 2. After Packaging ✓ -> draw line (500ms) -> reveal Step 1 -> spin -> ✓
    timers.push(
      window.setTimeout(() => {
        setLineStep(1);
        setActiveIndex(0);
      }, 1220),
    );
    timers.push(
      window.setTimeout(() => {
        setRevealedSteps((prev) => [true, prev[1], prev[2], prev[3]]);
      }, 1720),
    );
    timers.push(
      window.setTimeout(() => {
        setDotStatuses((prev) => ['spinning', prev[1], prev[2], prev[3]]);
      }, 2070),
    );
    timers.push(
      window.setTimeout(() => {
        setDotStatuses((prev) => ['done', prev[1], prev[2], prev[3]]);
      }, 2650),
    );

    // 3. After Dot 1 ✓ -> draw line (500ms) -> reveal Step 2 -> spin -> ✓
    timers.push(
      window.setTimeout(() => {
        setLineStep(2);
        setActiveIndex(1);
      }, 2670),
    );
    timers.push(
      window.setTimeout(() => {
        setRevealedSteps((prev) => [prev[0], true, prev[2], prev[3]]);
      }, 3170),
    );
    timers.push(
      window.setTimeout(() => {
        setDotStatuses((prev) => [prev[0], 'spinning', prev[2], prev[3]]);
      }, 3420),
    );
    timers.push(
      window.setTimeout(() => {
        setDotStatuses((prev) => [prev[0], 'done', prev[2], prev[3]]);
      }, 3980),
    );

    // 4. After Dot 2 ✓ -> draw line (500ms) -> reveal Step 3 -> spin -> ✓
    timers.push(
      window.setTimeout(() => {
        setLineStep(3);
        setActiveIndex(2);
      }, 4000),
    );
    timers.push(
      window.setTimeout(() => {
        setRevealedSteps((prev) => [prev[0], prev[1], true, prev[3]]);
      }, 4500),
    );
    timers.push(
      window.setTimeout(() => {
        setDotStatuses((prev) => [prev[0], prev[1], 'spinning', prev[3]]);
      }, 4750),
    );
    timers.push(
      window.setTimeout(() => {
        setDotStatuses((prev) => [prev[0], prev[1], 'done', prev[3]]);
      }, 5310),
    );

    // 5. After Dot 3 ✓ -> draw line (550ms) -> reveal & assemble 3D <ZipfyInvoices/>
    timers.push(
      window.setTimeout(() => {
        setLineStep(4);
        setActiveIndex(3);
      }, 5330),
    );
    timers.push(
      window.setTimeout(() => {
        setRevealedSteps((prev) => [prev[0], prev[1], prev[2], true]);
        setDotStatuses((prev) => [prev[0], prev[1], prev[2], 'spinning']);
        setHeroMounted(true);
      }, 5880),
    );

    // Start smooth bus pulses AFTER all 3 staggered wires finish (1120 + 650 + 180 = ~1950ms after mount)
    timers.push(window.setTimeout(() => setPulsesActive(true), 7880));

    // Final panoramic zoom-out showing full workflow sequence
    timers.push(window.setTimeout(() => setShowOverview(true), 8850));

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [runKey, autoPlay]);

  const totalPipelineWidth = HERO_RIGHT_X - DASH_LEFT_X; // 2126
  const OVERVIEW_FOCUS_X = (DASH_LEFT_X + HERO_RIGHT_X) / 2;
  const OVERVIEW_SCALE = Math.min(0.95, (viewportWidth - 48) / totalPipelineWidth);

  const targetScale = showOverview
    ? OVERVIEW_SCALE
    : activeIndex === -1
      ? 1.0
      : activeIndex === 3
        ? 1.1
        : 1.06;
  const focusX = showOverview
    ? OVERVIEW_FOCUS_X
    : activeIndex === -1
      ? ORIGIN_FOCUS_X
      : getDotCenterX(activeIndex);
  const targetX = viewportWidth / 2 - focusX * targetScale;

  // Exact progressive line end — STOPS STRICTLY at LAST_DOT_X (center of Dot 4)!
  const activeLineWidth =
    lineStep < 0
      ? 0
      : lineStep === 0
        ? PACKAGING_DOT_X - DASH_RIGHT_X
        : lineStep === 1
          ? getDotCenterX(0) - DASH_RIGHT_X
          : lineStep === 2
            ? getDotCenterX(1) - DASH_RIGHT_X
            : lineStep === 3
              ? getDotCenterX(2) - DASH_RIGHT_X
              : LAST_DOT_X - DASH_RIGHT_X;

  const lineDuration = lineStep === 0 ? 0.45 : lineStep >= 4 ? 0.55 : 0.5;

  const renderCardBody = (idx: number, status: DotStatus) => {
    switch (idx) {
      case 0:
        return (
          <div className="space-y-1.5">
            <div className="text-[11.5px] font-semibold leading-tight text-[#0F172A]">
              Zipfy Compliance Runtime
            </div>
            <div className="text-[10px] leading-snug text-[#64748B]">
              Injecting FX, IOF &amp; tax guardrails
            </div>
            <div className="space-y-1 pt-1 font-mono text-[9.5px] text-[#334155]">
              <div className="flex items-center gap-1.5">
                <Check className="h-3 w-3 shrink-0 text-[#16A34A]" />
                <span>BACEN FX &amp; IOF rules attached</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="h-3 w-3 shrink-0 text-[#16A34A]" />
                <span>Isolated embeddable sandbox</span>
              </div>
            </div>
          </div>
        );

      case 1:
        return (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="whitespace-nowrap text-[10.5px] font-semibold leading-tight text-[#0F172A]">
                Scoping Component Styles
              </span>
              <span className="shrink-0 rounded bg-slate-100 px-1 py-0.5 font-mono text-[8px] font-medium text-[#475569]">
                Isolated CSS
              </span>
            </div>
            <div className="text-[10px] leading-snug text-[#64748B]">
              Preventing host-app CSS conflicts
            </div>
            <div className="space-y-0.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2 font-mono text-[9.5px]">
              <div className="text-rose-600">- global styles (isolated)</div>
              <div className="text-emerald-700">+ scoped zipfy-ui tokens</div>
            </div>
          </div>
        );

      default:
        return (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[11.5px] font-semibold leading-tight text-[#0F172A]">
                Verifying &amp; Deploying Edge
              </span>
              <span
                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold ${
                  status === 'done'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-blue-50 text-[#2563EB]'
                }`}
              >
                {status === 'done' ? 'Live' : 'Deploying'}
              </span>
            </div>
            <div className="text-[10px] leading-snug text-[#64748B]">
              Testing tax math &amp; activating webhooks
            </div>
            <div className="space-y-1 pt-0.5 font-mono text-[9.5px] text-[#334155]">
              <div className="flex items-center justify-between gap-1">
                <span className="truncate">Auto-tax &amp; Pix FX dry-run</span>
                <span className="shrink-0 font-semibold text-emerald-600">
                  ✓ Pass
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 rounded bg-[#F8FAFC] px-1.5 py-0.5">
                <span className="truncate">tax.calculated webhook</span>
                <span className="shrink-0 font-semibold text-emerald-600">
                  200 OK
                </span>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.3 } }}
      className={`relative mx-auto w-full max-w-[1280px] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xl ${className}`}
    >
      {/* Minimal Top Strip */}
      <div className="flex h-10 items-center justify-between border-b border-[#E2E8F0] bg-white px-4">
        <div className="flex items-center gap-2 text-xs">
          {onBackToDashboard && (
            <button
              type="button"
              onClick={onBackToDashboard}
              className="mr-1 inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#334155] hover:bg-[#F8FAFC]"
            >
              <ArrowLeft className="h-3 w-3" />
              Dashboard
            </button>
          )}
          <span className="font-semibold text-[#0F172A]">
            {showOverview
              ? 'Complete Workflow Sequence'
              : step4Complete
                ? '<ZipfyInvoices/> Live'
                : activeIndex === -1
                  ? 'Packaging for Production'
                  : `Step ${activeIndex + 1} of 4`}
          </span>
        </div>

        {step4Complete && (
          <button
            type="button"
            onClick={() => setRunKey((k) => k + 1)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3 py-0.5 text-xs font-medium text-[#334155] shadow-sm transition-colors hover:bg-[#F8FAFC]"
          >
            <RotateCcw className="h-3 w-3" />
            Replay
          </button>
        )}
      </div>

      {/* Tight Vertical Virtual Camera Stage (460px) */}
      <div
        ref={viewportRef}
        className="relative h-[460px] w-full overflow-hidden bg-[#FAFAFA]"
        style={{
          backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <motion.div
          animate={{
            x: targetX,
            scale: targetScale,
          }}
          transition={
            showOverview
              ? { duration: 1.0, ease: EASE_OUT }
              : { duration: 0.85, ease: EASE_OUT }
          }
          style={{
            width: TRACK_WIDTH,
            transformOrigin: `0px ${STAGE_H / 2}px`,
          }}
          className="relative h-full"
        >
          {/* Active Progressive #2563EB Track Line — STOPS CLEANLY at Center of Dot 4 */}
          <motion.div
            aria-hidden="true"
            className="absolute z-10 h-[2px] -translate-y-1/2 bg-[#2563EB]"
            style={{ top: TRACK_Y, left: DASH_RIGHT_X }}
            initial={{ width: 0 }}
            animate={{ width: activeLineWidth }}
            transition={{ duration: lineDuration, ease: EASE_OUT }}
          />

          {/* Vertical Zipfy Blue (#2563EB) PCB Trace Connecting Track -> Left 3D Plug of <ZipfyInvoices/> */}
          {heroMounted && (
            <svg
              viewBox="0 0 36 120"
              fill="none"
              overflow="visible"
              aria-hidden="true"
              className="pointer-events-none absolute z-30 h-[120px] w-[36px]"
              style={{
                left: HERO_LEFT_X - 32,
                top: TRACK_Y - 34 - 74 - 4,
              }}
            >
              <motion.path
                d="M 10 112 L 10 4 L 32 4"
                stroke="#2563EB"
                strokeWidth="2"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
              />
              <circle
                cx="10"
                cy="112"
                r="3.5"
                fill="#2563EB"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            </svg>
          )}

          {/* Dashboard Right-Edge Origin Anchor Dot */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-30 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2563EB] shadow-sm ring-4 ring-white"
            style={{ left: DASH_RIGHT_X, top: TRACK_Y }}
          />

          {/* Left Anchor: Opaque Published Dashboard Window (Draft -> Live, Publishing... -> Published) */}
          <div
            className="pointer-events-none absolute top-[62px] z-20 w-[490px] rounded-2xl border border-[#E2E8F0] bg-[#F1F5F9] p-2.5 shadow-lg"
            style={{ left: DASH_LEFT_X }}
          >
            <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
              <div className="flex h-10 items-center justify-between border-b border-[#E2E8F0] bg-white px-3">
                <div className="flex items-center gap-1.5 text-[10px]">
                  <span className="font-medium text-[#64748B]">Invoices</span>
                  <span className="text-[#94A3B8]">›</span>
                  <span className="font-semibold text-[#0F172A]">BRL Flow</span>
                  <span
                    className={`ml-1 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[8.5px] font-medium ${
                      step4Complete
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-amber-200 bg-amber-50 text-amber-700'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        step4Complete ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    {step4Complete ? 'Live' : 'Draft'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-[9.5px] font-medium text-[#334155]">
                    <Play className="h-2.5 w-2.5 text-[#64748B]" />
                    Run a test
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#2563EB] px-2.5 py-1 text-[9.5px] font-semibold text-white shadow-sm">
                    {step4Complete ? (
                      <Check className="h-2.5 w-2.5 stroke-[2.5]" />
                    ) : (
                      <Upload className="h-2.5 w-2.5" />
                    )}
                    {step4Complete ? 'Published' : 'Publishing...'}
                  </span>
                </div>
              </div>
              <div className="flex h-[296px]">
                <div className="w-[42%] space-y-2.5 border-r border-[#E2E8F0] bg-white p-3 text-[9.5px]">
                  <div className="font-semibold text-[#0F172A]">
                    Auto-tax A/B test
                  </div>
                  <div className="grid grid-cols-3 gap-0.5 rounded bg-[#F1F5F9] p-0.5 text-[8px] font-medium">
                    <span className="rounded px-1 py-0.5 text-center text-[#64748B]">
                      Ctrl
                    </span>
                    <span className="rounded px-1 py-0.5 text-center text-[#64748B]">
                      Var A
                    </span>
                    <span className="rounded bg-white px-1 py-0.5 text-center text-[#0F172A] shadow-sm">
                      Var B
                    </span>
                  </div>
                  <div className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[8.5px] font-semibold text-emerald-700">
                    +9.4% Paid Conv.
                  </div>
                  <div className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 font-mono text-[8.5px] text-[#334155]">
                    BR · IOF 0.38%
                  </div>
                  <div className="flex items-center justify-between text-[8.5px] text-[#334155]">
                    <span>Auto-allocate</span>
                    <span className="relative h-3 w-6 rounded-full bg-[#2563EB]">
                      <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-white" />
                    </span>
                  </div>
                  <div className="rounded border border-[#E2E8F0] bg-white px-2 py-1 font-mono text-[8px] text-[#475569]">
                    https://api.acme.com/tax-events
                  </div>
                </div>
                <div
                  className="flex flex-1 flex-col items-center justify-center bg-[#FAFAFA] p-3"
                  style={{
                    backgroundImage:
                      'radial-gradient(#CBD5E1 1px, transparent 1px)',
                    backgroundSize: '12px 12px',
                  }}
                >
                  <div className="mb-1.5 self-end">
                    <span className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-[8.5px] font-medium text-[#334155]">
                      <Code2 className="h-2.5 w-2.5 text-[#64748B]" />
                      View TSX
                    </span>
                  </div>
                  <div className="w-full rounded-xl border border-[#E2E8F0] bg-white p-2.5 shadow-sm">
                    <div className="mb-1.5 text-[9px] font-semibold text-[#0F172A]">
                      1. Amount &amp; BRL FX
                    </div>
                    <div className="mb-1 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[10px] font-semibold tabular-nums text-[#0F172A]">
                      12,500.00 USD
                    </div>
                    <div className="mb-2 space-y-0.5 text-[8px] text-[#64748B]">
                      <div className="flex justify-between">
                        <span>Auto-tax (customer)</span>
                        <span className="text-[#0F172A]">−46.74</span>
                      </div>
                      <div className="flex justify-between font-semibold text-[#2563EB]">
                        <span>Rate</span>
                        <span>5.8420</span>
                      </div>
                    </div>
                    <div className="rounded bg-[#2563EB] py-1 text-center text-[8.5px] font-semibold text-white">
                      Get started
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Pre-Step: Packaging for Production (hidden until line arrives at Dot 0!) */}
          {packagingVisible && (
            <>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
                className="absolute z-20 w-[244px] rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]"
                style={{
                  left: PACKAGING_LEFT,
                  bottom: STAGE_H - TRACK_Y + 34,
                }}
              >
                <div className="flex items-center gap-2">
                  {packagingDone ? (
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#16A34A] text-white">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  ) : (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#2563EB]" />
                  )}
                  <span className="truncate text-[11.5px] font-semibold tracking-[-0.01em] text-[#0F172A]">
                    Packaging for Production
                  </span>
                </div>
                <div className="mt-1 text-[10px] leading-snug text-[#64748B]">
                  Bundling your configured UI &amp; rules
                </div>
                <div className="mt-2 space-y-1 font-mono text-[9.5px] text-[#334155]">
                  <div className="flex items-center gap-1.5">
                    <Check className="h-3 w-3 shrink-0 text-[#16A34A]" />
                    <span>Auto-tax Variant B rules</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check className="h-3 w-3 shrink-0 text-[#16A34A]" />
                    <span>BRL Pix &amp; FX logic</span>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25, ease: EASE_OUT }}
                className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
                style={{ left: PACKAGING_DOT_X, top: TRACK_Y }}
              >
                {packagingDone ? (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-sm ring-4 ring-white">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </div>
                ) : (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#2563EB] bg-white text-[#2563EB] shadow-sm ring-4 ring-white">
                    <Loader2 className="h-3 w-3 animate-spin" />
                  </div>
                )}
              </motion.div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`pointer-events-none absolute w-[244px] text-center text-[11px] font-medium ${
                  showOverview || activeIndex === -1
                    ? 'text-[#0F172A]'
                    : 'text-[#64748B]'
                }`}
                style={{ left: PACKAGING_LEFT, top: TRACK_Y + 26 }}
              >
                Packaging bundle
              </motion.div>
            </>
          )}

          {/* Steps 1–4 — Each rendered ONLY when its incoming line segment arrives! */}
          <div
            className="absolute top-0 flex h-full items-center"
            style={{ left: STEP1_COL_START, gap: ITEM_GAP }}
          >
            {STEP_LABELS.map((label, idx) => {
              const isRevealed = revealedSteps[idx];
              if (!isRevealed) {
                return (
                  <div
                    key={label}
                    style={{ width: COL_WIDTHS[idx] }}
                    className="h-full shrink-0"
                  />
                );
              }

              const status = dotStatuses[idx];
              const isFocused = idx === activeIndex;
              const isHeroStep = idx === STEP_COUNT - 1;

              return (
                <div
                  key={label}
                  style={{ width: COL_WIDTHS[idx] }}
                  className="relative flex h-full shrink-0 flex-col items-center"
                >
                  {isHeroStep ? (
                    <div
                      className="absolute z-20"
                      style={{ bottom: STAGE_H - TRACK_Y + 34 }}
                    >
                      {heroMounted && (
                        <>
                          {/* Delicate Right-Side 3-Wire Bus Fading Gently Into Canvas */}
                          <svg
                            viewBox="0 0 260 148"
                            fill="none"
                            aria-hidden="true"
                            className="pointer-events-none absolute left-[338px] top-0 z-0 h-[148px] w-[260px]"
                            style={{
                              WebkitMaskImage:
                                'linear-gradient(to right, black 50%, transparent 100%)',
                              maskImage:
                                'linear-gradient(to right, black 50%, transparent 100%)',
                            }}
                          >
                            <defs>
                              <linearGradient
                                id="react-hw-bus-r"
                                x1="0%"
                                y1="0%"
                                x2="100%"
                                y2="0%"
                              >
                                <stop offset="0%" stopColor="#2563EB" />
                                <stop offset="100%" stopColor="#38BDF8" />
                              </linearGradient>
                            </defs>
                            {[66, 74, 82].map((by, bi) => (
                              <React.Fragment key={by}>
                                <motion.path
                                  d={`M 0 ${by} L 260 ${by}`}
                                  stroke="rgba(203, 213, 225, 0.8)"
                                  strokeWidth="1.5"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: step4Complete ? 1 : 0 }}
                                  transition={{
                                    duration: 0.65,
                                    delay: bi * 0.09,
                                    ease: EASE_OUT,
                                  }}
                                />
                                <motion.path
                                  d={`M 0 ${by + 1.25} L 260 ${by + 1.25}`}
                                  stroke="rgba(255,255,255,0.85)"
                                  strokeWidth="1"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: step4Complete ? 1 : 0 }}
                                  transition={{
                                    duration: 0.65,
                                    delay: bi * 0.09,
                                    ease: EASE_OUT,
                                  }}
                                />
                                {pulsesActive && (
                                  <motion.path
                                    d={`M 0 ${by} L 260 ${by}`}
                                    stroke="url(#react-hw-bus-r)"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeDasharray="60 260"
                                    initial={{ strokeDashoffset: 260, opacity: 0 }}
                                    animate={{
                                      strokeDashoffset: -70,
                                      opacity: [0, 0.95, 0.95, 0],
                                    }}
                                    transition={{
                                      duration: 1.05,
                                      delay: bi * 0.1,
                                      ease: EASE_OUT,
                                      repeat: Infinity,
                                      repeatDelay: 1.2,
                                    }}
                                  />
                                )}
                              </React.Fragment>
                            ))}
                          </svg>

                          <div className="relative z-10">
                            <ZipfyInvoicesCapsule
                              key={`capsule-${runKey}`}
                              variant="light"
                              onCompiled={handleHeroCompiled}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{
                        opacity: showOverview || isFocused ? 1 : 0.78,
                        y: 0,
                      }}
                      transition={{ duration: 0.3, ease: EASE_OUT }}
                      className="absolute z-20 w-[244px] rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-sm"
                      style={{ bottom: STAGE_H - TRACK_Y + 34 }}
                    >
                      {renderCardBody(idx, status)}
                    </motion.div>
                  )}

                  <motion.div
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25, ease: EASE_OUT }}
                    className="absolute z-20 -translate-y-1/2"
                    style={{ top: TRACK_Y }}
                  >
                    {status === 'done' ? (
                      <motion.div
                        key={`done-${runKey}-${idx}`}
                        initial={{ scale: 0.85 }}
                        animate={{ scale: [0.85, 1.12, 1] }}
                        transition={{ duration: 0.32, ease: EASE_OUT }}
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-white shadow-sm ring-4 ring-white ${
                          isHeroStep ? 'bg-[#2563EB]' : 'bg-[#16A34A]'
                        }`}
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                      </motion.div>
                    ) : status === 'spinning' ? (
                      <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#2563EB] bg-white text-[#2563EB] shadow-sm ring-4 ring-white">
                        <Loader2 className="h-3 w-3 animate-spin" />
                      </div>
                    ) : (
                      <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#2563EB] bg-white shadow-sm ring-4 ring-white">
                        <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
                      </div>
                    )}
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={`absolute text-center text-[11px] font-medium leading-tight transition-colors ${
                      isHeroStep ? 'max-w-[380px]' : 'w-[244px]'
                    } ${
                      showOverview || isFocused
                        ? 'text-[#0F172A]'
                        : 'text-[#64748B]'
                    }`}
                    style={{ top: TRACK_Y + 26 }}
                  >
                    {label}
                  </motion.div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};
