import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Loader2 } from 'lucide-react';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const SERVER_BLADES = [
  { id: 'fx', label: 'FX Engine', y: 26, path: 'M 326 76 C 344 76, 346 26, 368 26' },
  { id: 'tax', label: 'Auto-Tax Ledger', y: 76, path: 'M 326 76 L 368 76' },
  { id: 'pix', label: 'Pix BRL Rail', y: 126, path: 'M 326 76 C 344 76, 346 126, 368 126' },
] as const;

export interface ZipfyInvoiceHeroCardProps {
  /** Whether the Step 5 sequence is actively playing */
  active: boolean;
  /** Fires when Stage C finishes compiling (<ZipfyInvoice /> locked) so Dot 5 can turn emerald ✓ */
  onCompiled?: () => void;
  className?: string;
}

export const ZipfyInvoiceHeroCard: React.FC<ZipfyInvoiceHeroCardProps> = ({
  active,
  onCompiled,
  className = '',
}) => {
  // 5-Stage Sequential Assembly:
  // 0: hidden, 1: Stage A (card & copy), 2: Stage B (client & input wire),
  // 3: Stage C1 (capsule spinning), 4: Stage C2 (compiled + sheen),
  // 5: Stage D (3 Bezier wires draw outward), 6: Stage E (3 blades slide in & ignite)
  const [stage, setStage] = useState(0);
  const [ignitedBlades, setIgnitedBlades] = useState<boolean[]>([
    false,
    false,
    false,
  ]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!active) {
      setStage(0);
      setIgnitedBlades([false, false, false]);
      return;
    }

    const timers: number[] = [];

    // Stage A (0ms -> 450ms): Card frame & copy
    setStage(1);

    // Stage B (400ms -> 850ms): Left client & incoming wire
    timers.push(window.setTimeout(() => setStage(2), 400));

    // Stage C1 (800ms -> 1650ms): Center capsule spins (~850ms)
    timers.push(window.setTimeout(() => setStage(3), 800));

    // Stage C2 (1650ms -> 1850ms): Compiled emerald lock + diagonal sheen + Dot 5 green
    timers.push(
      window.setTimeout(() => {
        setStage(4);
        onCompiled?.();
      }, 1650),
    );

    // Stage D (1800ms -> 2350ms): 3 branching wires draw outward
    timers.push(window.setTimeout(() => setStage(5), 1800));

    // Stage E (2200ms -> 2950ms): 3 server blades slide in & ignite (160ms stagger)
    timers.push(window.setTimeout(() => setStage(6), 2200));

    [0, 1, 2].forEach((idx) => {
      timers.push(
        window.setTimeout(() => {
          setIgnitedBlades((prev) =>
            prev.map((v, i) => (i === idx ? true : v)),
          );
        }, 2400 + idx * 160),
      );
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [active, onCompiled]);

  const isCompiled = stage >= 4;
  const showWires = stage >= 5;
  const showBlades = stage >= 6;

  const handleCopy = () => {
    void navigator.clipboard?.writeText(
      '<ZipfyInvoice settleIn="BRL" autoTax="variant-b" />',
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={
        stage >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }
      }
      transition={{ duration: 0.45, ease: EASE_OUT }}
      className={`relative h-[270px] w-[500px] overflow-hidden rounded-2xl border border-white/10 bg-[#18181D] p-6 text-left shadow-2xl ${className}`}
    >
      {/* Stage A: Top-Left Copy */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={stage >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        className="relative z-10"
      >
        <div className="font-mono text-sm font-semibold tracking-tight text-[#F8FAFC]">
          &lt;ZipfyInvoice /&gt;
        </div>
        <p className="mt-1.5 max-w-[360px] text-xs leading-relaxed text-[#94A3B8]">
          Give every user production-ready international invoicing and instant BRL
          Pix settlement in a single drop-in component.
        </p>
      </motion.div>

      {/* Bottom Hardware & Wiring Diagram */}
      <div className="absolute bottom-0 left-0 right-0 h-[156px]">
        <svg
          viewBox="0 0 500 156"
          className="pointer-events-none absolute inset-0 h-full w-full"
          fill="none"
        >
          <defs>
            <linearGradient id="zipfy-pulse-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>
          </defs>

          {/* Stage B: Incoming Horizontal Wire (draws left -> right) */}
          <motion.line
            x1="82"
            y1="76"
            x2="126"
            y2="76"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.25"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={
              stage >= 2
                ? { pathLength: 1, opacity: 1 }
                : { pathLength: 0, opacity: 0 }
            }
            transition={{ duration: 0.45, ease: EASE_OUT }}
          />

          {/* Stage D: 3 Branching Bezier Wires (pathLength 0 -> 1, staggered 120ms) */}
          {SERVER_BLADES.map((blade, idx) => (
            <React.Fragment key={blade.id}>
              <motion.path
                d={blade.path}
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="1.25"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={
                  showWires
                    ? { pathLength: 1, opacity: 1 }
                    : { pathLength: 0, opacity: 0 }
                }
                transition={{
                  duration: 0.43,
                  delay: idx * 0.12,
                  ease: EASE_OUT,
                }}
              />
              {/* Ambient pulse once blades ignite */}
              {ignitedBlades[idx] && (
                <motion.path
                  d={blade.path}
                  stroke="url(#zipfy-pulse-grad)"
                  strokeWidth="2"
                  strokeDasharray="18 120"
                  initial={{ strokeDashoffset: 130, opacity: 0 }}
                  animate={{ strokeDashoffset: -20, opacity: [0, 0.9, 0.9, 0] }}
                  transition={{
                    duration: 0.7,
                    delay: idx * 0.12,
                    ease: EASE_OUT,
                    repeat: Infinity,
                    repeatDelay: 2.4,
                  }}
                />
              )}
            </React.Fragment>
          ))}
        </svg>

        {/* Stage B: Left Edge Dark Laptop / App Silhouette */}
        <motion.div
          aria-hidden="true"
          initial={{ x: -24, opacity: 0 }}
          animate={stage >= 2 ? { x: 0, opacity: 1 } : { x: -24, opacity: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
          className="absolute left-[-6px] top-[56px] w-[88px]"
        >
          <div className="h-[34px] w-[82px] rounded-t-md border border-white/15 bg-gradient-to-b from-[#2A2A34] to-[#1A1A20] p-1 shadow-lg">
            <div className="h-full w-full rounded-[2px] border border-white/5 bg-[#121216]" />
          </div>
          <div className="h-[6px] w-[92px] rounded-r-full bg-gradient-to-r from-[#3F3F4A] to-[#6B6B78] shadow-md" />
        </motion.div>

        {/* Stage C: Center Recessed Capsule */}
        <motion.div
          initial={{ opacity: 0, scale: 0.88 }}
          animate={
            stage >= 3
              ? {
                  opacity: 1,
                  scale: 1,
                  boxShadow: isCompiled
                    ? '0 0 22px rgba(16,185,129,0.2)'
                    : '0 0 24px rgba(37,99,235,0.28)',
                }
              : { opacity: 0, scale: 0.88 }
          }
          transition={{ duration: 0.35, ease: EASE_OUT }}
          className="absolute left-[126px] top-[54px] flex h-[44px] w-[200px] items-center justify-between overflow-hidden rounded-xl border border-white/10 bg-[#222229] px-3"
        >
          {/* Stage C2 Diagonal Sheen */}
          {isCompiled && (
            <motion.span
              aria-hidden="true"
              initial={{ x: '-140%' }}
              animate={{ x: '240%' }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2"
              style={{
                background:
                  'linear-gradient(110deg, transparent 15%, rgba(255,255,255,0.24) 50%, transparent 85%)',
              }}
            />
          )}

          <div className="relative z-10 flex min-w-0 items-center gap-2">
            {isCompiled ? (
              <motion.span
                initial={{ scale: 0.7 }}
                animate={{ scale: [0.7, 1.15, 1] }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
                className="h-2 w-2 shrink-0 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981]"
              />
            ) : (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#94A3B8]" />
            )}

            <span className="whitespace-nowrap font-mono text-[11px]">
              {isCompiled ? (
                <>
                  <span className="text-[#64748B]">&lt;</span>
                  <span className="font-semibold text-[#F8FAFC]">
                    ZipfyInvoice
                  </span>
                  <span className="text-[#64748B]"> /&gt;</span>
                </>
              ) : (
                <span className="text-[#94A3B8]">
                  Compiling &lt;Zipfy...
                </span>
              )}
            </span>
          </div>

          {isCompiled && (
            <button
              type="button"
              onClick={handleCopy}
              title="Copy component snippet"
              className="relative z-10 ml-1.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border border-white/10 bg-white/5 text-[#94A3B8] transition-colors hover:text-white"
            >
              {copied ? (
                <Check className="h-3 w-3 text-[#10B981]" />
              ) : (
                <Copy className="h-2.5 w-2.5" />
              )}
            </button>
          )}
        </motion.div>

        {/* Stage E: 3 Stacked Server Rack Blades Bleeding Slightly Past Right Border */}
        <div className="absolute right-[-12px] top-[6px] flex flex-col gap-2">
          {SERVER_BLADES.map((blade, idx) => {
            const lit = ignitedBlades[idx];
            return (
              <motion.div
                key={blade.id}
                title={blade.label}
                initial={{ x: 24, opacity: 0 }}
                animate={
                  showBlades ? { x: 0, opacity: 1 } : { x: 24, opacity: 0 }
                }
                transition={{
                  duration: 0.48,
                  delay: idx * 0.16,
                  ease: EASE_OUT,
                }}
                className="group relative flex h-[40px] w-[144px] items-center gap-2.5 rounded-l-lg border border-white/10 bg-gradient-to-b from-[#25252D] to-[#1D1D24] pl-2.5 pr-3 shadow-md"
              >
                <div className="h-5 w-[2px] rounded-full bg-white/10" />

                <motion.div
                  animate={
                    lit
                      ? {
                          borderColor: 'rgba(16,185,129,0.75)',
                          boxShadow: '0 0 10px rgba(16,185,129,0.45)',
                        }
                      : {
                          borderColor: 'rgba(255,255,255,0.16)',
                          boxShadow: 'none',
                        }
                  }
                  transition={{ duration: 0.35 }}
                  className="h-5 w-5 shrink-0 rounded-full border-2 bg-[#141418]"
                />

                <div className="flex flex-col gap-1">
                  {[0, 1, 2].map((tick) => (
                    <motion.span
                      key={tick}
                      animate={{
                        backgroundColor: lit
                          ? tick === 0
                            ? '#10B981'
                            : '#3B82F6'
                          : 'rgba(255,255,255,0.12)',
                      }}
                      transition={{ duration: 0.25, delay: tick * 0.08 }}
                      className="block h-[2px] w-4 rounded-full"
                    />
                  ))}
                </div>

                <div className="ml-auto flex gap-[2px]">
                  {Array.from({ length: 10 }).map((_, vi) => (
                    <span
                      key={vi}
                      className="block h-3.5 w-[1.5px] rounded-full bg-black/50"
                    />
                  ))}
                </div>

                <span className="pointer-events-none absolute -top-5 right-4 rounded bg-black/85 px-1.5 py-0.5 font-mono text-[9px] text-[#E2E8F0] opacity-0 transition-opacity group-hover:opacity-100">
                  {blade.label}
                </span>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
