import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Loader2 } from 'lucide-react';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const COMPONENT_TAG = '<ZipfyInvoices/>';

// Compact internal orthogonal + 45deg PCB traces (340x148)
const LEFT_PCB_TRACES = [
  { id: 'lp-top', d: 'M 0 64 L 22 64 L 30 56 L 56 56' },
  { id: 'lp-mid', d: 'M 0 74 L 56 74' },
  { id: 'lp-bot', d: 'M 0 84 L 22 84 L 30 92 L 56 92' },
] as const;

const RIGHT_PCB_TRACES = [
  { id: 'rp-top', d: 'M 284 56 L 310 56 L 318 64 L 340 64' },
  { id: 'rp-mid', d: 'M 284 74 L 340 74' },
  { id: 'rp-bot', d: 'M 284 92 L 310 92 L 318 84 L 340 84' },
] as const;

const VIA_PADS = [
  { cx: 30, cy: 56 },
  { cx: 30, cy: 92 },
  { cx: 58, cy: 32 },
  { cx: 74, cy: 116 },
  { cx: 266, cy: 32 },
  { cx: 282, cy: 116 },
  { cx: 310, cy: 56 },
  { cx: 310, cy: 92 },
] as const;

const CORNER_SCREWS = [
  { pos: 'top-2 left-2', angle: 35, id: 'tl' },
  { pos: 'top-2 right-2', angle: -25, id: 'tr' },
  { pos: 'bottom-2 left-2', angle: -50, id: 'bl' },
  { pos: 'bottom-2 right-2', angle: 20, id: 'br' },
] as const;

const MachinedScrew: React.FC<{ angle: number; id: string }> = ({
  angle,
  id,
}) => (
  <svg
    width="9"
    height="9"
    viewBox="0 0 10 10"
    aria-hidden="true"
    className="pointer-events-none"
    style={{ filter: 'drop-shadow(0 1px 1px rgba(15,23,42,0.12))' }}
  >
    <defs>
      <radialGradient id={`screw-grad-${id}`} cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="65%" stopColor="#E2E8F0" />
        <stop offset="100%" stopColor="#CBD5E1" />
      </radialGradient>
    </defs>
    <circle
      cx="5"
      cy="5"
      r="4.5"
      fill={`url(#screw-grad-${id})`}
      stroke="#CBD5E1"
      strokeWidth="0.6"
    />
    <g transform={`rotate(${angle} 5 5)`}>
      <line
        x1="2.2"
        y1="5"
        x2="7.8"
        y2="5"
        stroke="#94A3B8"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <line
        x1="2.2"
        y1="5.7"
        x2="7.8"
        y2="5.7"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="0.5"
        strokeLinecap="round"
      />
    </g>
  </svg>
);

const ConnectorPlug: React.FC<{ side: 'left' | 'right'; active: boolean }> = ({
  side,
  active,
}) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none absolute top-1/2 z-30 flex h-7 w-2.5 -translate-y-1/2 items-center justify-center rounded-[4px] border border-[#CBD5E1] ${
      side === 'left' ? '-left-[5px]' : '-right-[5px]'
    }`}
    style={{
      background: 'linear-gradient(180deg, #FFFFFF 0%, #F1F5F9 100%)',
      boxShadow:
        '0 2px 4px rgba(15,23,42,0.08), inset 0 1px 0 rgba(255,255,255,1)',
    }}
  >
    <span
      className="h-3.5 w-[2px] rounded-full transition-all duration-300"
      style={{
        backgroundColor: active ? '#2563EB' : '#38BDF8',
        boxShadow: active
          ? '0 0 6px rgba(37,99,235,0.85), 0 0 3px rgba(56,189,248,0.75)'
          : '0 0 6px rgba(56,189,248,0.75)',
      }}
    />
  </div>
);

export interface ZipfyInvoicesCapsuleProps {
  /** Visual surface preset; defaults to the 3D machined-white Clerk light hardware module */
  variant?: 'light' | 'dark';
  /** Snippet copied when clicking the Copy icon button */
  copyText?: string;
  /** Called when the chip finishes compiling and snaps LED to emerald green */
  onCompiled?: () => void;
  className?: string;
}

export const ZipfyInvoicesCapsule: React.FC<ZipfyInvoicesCapsuleProps> = ({
  variant = 'light',
  copyText = COMPONENT_TAG,
  onCompiled,
  className = '',
}) => {
  const [typedCount, setTypedCount] = useState(0);
  const [compiled, setCompiled] = useState(false);
  const [showSheen, setShowSheen] = useState(false);
  const [loopActive, setLoopActive] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [copied, setCopied] = useState(false);

  const isDark = variant === 'dark';

  useEffect(() => {
    const timers: number[] = [];

    // Sequential build:
    // 0-320ms: outer plate + 4 screws | 250-530ms: bay + 3D plugs | 480-1120ms: chip spinner + typing
    const typeStartTimer = window.setTimeout(() => {
      for (let i = 1; i <= COMPONENT_TAG.length; i++) {
        timers.push(
          window.setTimeout(() => {
            setTypedCount(i);
          }, (i - 1) * 28),
        );
      }
    }, 480);
    timers.push(typeStartTimer);

    // 1120ms: LED snaps glowing #10B981 emerald green in sync with Dot 4 turning green
    timers.push(
      window.setTimeout(() => {
        setCompiled(true);
        onCompiled?.();
      }, 1120),
    );

    // 1220ms: specular sheen sweep + right bus pulses
    timers.push(
      window.setTimeout(() => {
        setShowSheen(true);
        setLoopActive(true);
      }, 1220),
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [onCompiled]);

  const handleCopy = () => {
    void navigator.clipboard?.writeText(copyText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -ny * 6, // ±3deg
      ry: nx * 6,
    });
  };

  const handleMouseLeave = () => {
    setHovered(false);
    setTilt({ rx: 0, ry: 0 });
  };

  const visible = COMPONENT_TAG.slice(0, typedCount);
  const openBracket = visible.slice(0, 1);
  const tagName = visible.slice(1, Math.min(visible.length, 14));
  const closeBracket = visible.length > 14 ? visible.slice(14) : '';

  if (isDark) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.55, ease: EASE_OUT }}
        className={`relative flex h-[220px] w-[460px] items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)] ring-1 ring-black/5 ${className}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(60% 50% at 50% 0%, rgba(255,255,255,0.06), transparent 100%)',
          }}
        />
        <motion.div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className={`relative z-10 flex items-center gap-3 overflow-hidden rounded-xl border px-5 py-3.5 ${
            hovered ? 'border-white/20' : 'border-white/10'
          } bg-[#1B1B22] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_8px_20px_rgba(0,0,0,0.35)]`}
        >
          <div className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
            {compiled ? (
              <span
                className="h-2 w-2 rounded-full bg-[#2563EB]"
                style={{
                  boxShadow:
                    '0 0 0 3px rgba(37,99,235,0.20), 0 0 10px rgba(37,99,235,0.55)',
                }}
              />
            ) : (
              <Loader2 className="h-2.5 w-2.5 animate-spin text-[#71717A]" />
            )}
          </div>
          <code className="min-w-[144px] font-mono text-[15px] leading-none tracking-tight">
            <span className="text-[#71717A]">{openBracket}</span>
            <span className="text-[#F4F4F5]">{tagName}</span>
            <span className="text-[#71717A]">{closeBracket}</span>
          </code>
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy <ZipfyInvoices/> snippet"
            className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-[#71717A] hover:text-white"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#38BDF8]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.32, ease: EASE_OUT }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative h-[148px] w-[340px] ${className}`}
      style={{ perspective: '1000px' }}
    >
      {/* Pure Blue-to-Indigo-to-Cyan Ambient Under-Glow Behind the Machined-White Plate */}
      <motion.div
        aria-hidden="true"
        animate={{
          opacity: hovered ? 0.85 : compiled ? 0.72 : 0.45,
          scale: hovered ? 1.04 : 1,
        }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
        className="pointer-events-none absolute inset-1.5 -z-10 rounded-2xl blur-xl"
        style={{
          background:
            'linear-gradient(120deg, rgba(99,102,241,0.22), rgba(37,99,235,0.24), rgba(56,189,248,0.18))',
        }}
      />

      {/* 3D Machined-White Ceramic/Aluminum Outer Plate */}
      <motion.div
        animate={{
          rotateX: tilt.rx,
          rotateY: tilt.ry,
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="relative flex h-full w-full items-center justify-center rounded-2xl border border-[#E2E8F0]"
        style={{
          transformStyle: 'preserve-3d',
          background: 'linear-gradient(180deg, #FFFFFF 0%, #F7F8FB 100%)',
          boxShadow:
            'inset 0 1.5px 0 #FFFFFF, inset 0 -2px 0 #E2E8F0, 0 18px 36px -10px rgba(15,23,42,0.12), 0 5px 12px -3px rgba(15,23,42,0.06)',
        }}
      >
        {/* 4 Corner Machined 3D Screws */}
        {CORNER_SCREWS.map((s) => (
          <div
            key={s.id}
            className={`pointer-events-none absolute z-30 ${s.pos}`}
          >
            <MachinedScrew angle={s.angle} id={s.id} />
          </div>
        ))}

        {/* Left & Right 3D Vertical Connector Plugs (Stage 2) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.28, delay: 0.25, ease: EASE_OUT }}
          className="contents"
        >
          <ConnectorPlug side="left" active={compiled} />
          <ConnectorPlug side="right" active={compiled} />
        </motion.div>

        {/* Recessed Chamfered Inner Bay w/ Clerk Micro-Dot Halftone Matrix (Stage 2) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.28, delay: 0.25, ease: EASE_OUT }}
          className="relative flex h-[calc(100%-28px)] w-[calc(100%-28px)] items-center justify-center overflow-hidden rounded-xl border border-[#E8EDF4]"
          style={{
            backgroundColor: '#F8FAFC',
            backgroundImage:
              'radial-gradient(rgba(37, 99, 235, 0.13) 1px, transparent 1px)',
            backgroundSize: '6px 6px',
            boxShadow:
              'inset 0 2px 5px rgba(15,23,42,0.06), inset 0 -1px 0 #FFFFFF',
          }}
        >
          {/* Internal Orthogonal + 45deg PCB Circuit Traces & Via Pads */}
          <svg
            viewBox="0 0 340 148"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[14px] h-[148px] w-[340px]"
          >
            <defs>
              <linearGradient
                id="zipfy-hw-pulse-grad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
            </defs>

            {/* Decorative secondary faint PCB traces + via pads */}
            <path
              d="M 38 32 L 58 32 L 70 44 L 92 44"
              stroke="#E8EDF4"
              strokeWidth="1"
            />
            <path
              d="M 60 130 L 74 116 L 106 116"
              stroke="#E8EDF4"
              strokeWidth="1"
            />
            <path
              d="M 248 44 L 266 32 L 298 32"
              stroke="#E8EDF4"
              strokeWidth="1"
            />
            <path
              d="M 234 116 L 282 116 L 296 130"
              stroke="#E8EDF4"
              strokeWidth="1"
            />
            {VIA_PADS.map((p) => (
              <circle
                key={`${p.cx}-${p.cy}`}
                cx={p.cx}
                cy={p.cy}
                r="2.2"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="0.9"
              />
            ))}

            {/* Left Incoming Bus Traces */}
            {LEFT_PCB_TRACES.map((trace, idx) => (
              <React.Fragment key={trace.id}>
                <motion.path
                  d={trace.d}
                  stroke="#CBD5E1"
                  strokeWidth="1.25"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{
                    duration: 0.55,
                    delay: idx === 1 ? 0.05 : 0.12,
                    ease: EASE_OUT,
                  }}
                />
                {loopActive && (
                  <motion.path
                    d={trace.d}
                    stroke="url(#zipfy-hw-pulse-grad)"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeDasharray="22 180"
                    initial={{ strokeDashoffset: 180, opacity: 0 }}
                    animate={{
                      strokeDashoffset: -30,
                      opacity: [0, 0.95, 0.95, 0],
                    }}
                    transition={{
                      duration: 0.85,
                      delay: idx === 1 ? 0 : 0.14,
                      ease: EASE_OUT,
                      repeat: Infinity,
                      repeatDelay: 1.75,
                    }}
                  />
                )}
              </React.Fragment>
            ))}

            {/* Right Outgoing Bus Traces */}
            {RIGHT_PCB_TRACES.map((trace, idx) => (
              <React.Fragment key={trace.id}>
                <motion.path
                  d={trace.d}
                  stroke="#CBD5E1"
                  strokeWidth="1.25"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{
                    duration: 0.55,
                    delay: idx === 1 ? 0.08 : 0.16,
                    ease: EASE_OUT,
                  }}
                />
                {loopActive && (
                  <motion.path
                    d={trace.d}
                    stroke="url(#zipfy-hw-pulse-grad)"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeDasharray="22 180"
                    initial={{ strokeDashoffset: 180, opacity: 0 }}
                    animate={{
                      strokeDashoffset: -30,
                      opacity: [0, 0.95, 0.95, 0],
                    }}
                    transition={{
                      duration: 0.85,
                      delay: 0.72 + idx * 0.08,
                      ease: EASE_OUT,
                      repeat: Infinity,
                      repeatDelay: 1.75,
                    }}
                  />
                )}
              </React.Fragment>
            ))}
          </svg>

          {/* Center Raised 3D <ZipfyInvoices/> Component Chip (Stage 3) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 2 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.45, ease: EASE_OUT }}
            className={`relative z-20 flex items-center gap-2.5 overflow-hidden rounded-xl border px-4 py-2.5 transition-colors duration-200 ${
              hovered ? 'border-[#CBD5E1]' : 'border-[#E2E8F0]'
            }`}
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #F4F6FA 100%)',
              boxShadow:
                'inset 0 1px 0 #FFFFFF, 0 2px 0 #CBD5E1, 0 10px 20px -6px rgba(15,23,42,0.12)',
            }}
          >
            {/* Stage 3 Subtle Specular Sweep */}
            {showSheen && (
              <motion.span
                aria-hidden="true"
                initial={{ x: '-140%' }}
                animate={{ x: '240%' }}
                transition={{ duration: 0.75, ease: EASE_OUT }}
                className="pointer-events-none absolute inset-y-0 left-0 w-1/2"
                style={{
                  background:
                    'linear-gradient(110deg, transparent, rgba(255,255,255,0.85), transparent)',
                }}
              />
            )}

            {/* Recessed LED Lens Dot — Zipfy Cobalt Blue (#2563EB) */}
            <div className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
              {compiled ? (
                <motion.span
                  initial={{ scale: 0.65, opacity: 0.4 }}
                  animate={{ scale: [0.65, 1.25, 1], opacity: 1 }}
                  transition={{ duration: 0.32, ease: EASE_OUT }}
                  className="h-2 w-2 rounded-full bg-[#2563EB]"
                  style={{
                    boxShadow:
                      '0 0 0 3px rgba(37,99,235,0.18), 0 0 10px rgba(37,99,235,0.55)',
                  }}
                />
              ) : (
                <Loader2 className="h-2.5 w-2.5 animate-spin text-[#2563EB]" />
              )}
            </div>

            {/* Crisp Monospace <ZipfyInvoices/> */}
            <code className="min-w-[136px] whitespace-nowrap font-mono text-[14px] font-medium leading-none tracking-tight">
              <span className="text-[#94A3B8]">{openBracket}</span>
              <span className="text-[#0F172A]">{tagName}</span>
              <span className="text-[#94A3B8]">{closeBracket}</span>
            </code>

            {/* Tactile Micro Copy Icon Button */}
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy <ZipfyInvoices/> snippet"
              title="Copy <ZipfyInvoices/>"
              className="relative z-10 flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[#94A3B8] transition-colors hover:text-[#2563EB]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#2563EB]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default ZipfyInvoicesCapsule;
