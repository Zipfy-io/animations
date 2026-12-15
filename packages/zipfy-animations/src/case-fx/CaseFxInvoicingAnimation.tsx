'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import {
  clamp01,
  cubicBezier2D,
  easeInOutCubic,
  easeOutCubic,
  easeOutQuint,
  lerp,
  mixHex,
  popScale,
  progressBetween,
} from './motion';
import {
  CheckGlyph,
  EightSpokeAsterisk,
  EnvelopeIcon,
  FlagGlyph,
  PointerCursor,
  RosetteSpinner,
  SplitLedgerIcon,
  SymmetricSweepBorder,
  TriggerSparkIcon,
  WebhookSparkleIcon,
  WirePath,
} from './SvgPrimitives';

export const CASE_FX_DURATION_SEC = 19;

export interface CaseFxInvoicingAnimationProps {
  /** Auto-play when visible in viewport (default: true) */
  autoPlay?: boolean;
  /** Loop continuously (default: true) */
  loop?: boolean;
  /** Playback speed multiplier (default: 1) */
  playbackRate?: number;
  /** Optional controlled timestamp in seconds (0..19) for scroll-scrubbing */
  time?: number;
  className?: string;
  style?: React.CSSProperties;
}

const PROMPT_TEXT =
  'Create a flow for my users to send USD invoices to American customers';

const AUTO_RUN_NODES = [
  {
    y: -82,
    delay: 0.0,
    runningTitle: 'Locking live FX rate & spread',
    doneTitle: 'Live FX rate & spread locked',
  },
  {
    y: 0,
    delay: 0.06,
    runningTitle: 'Validating US ACH & Fedwire rails',
    doneTitle: 'US ACH & Fedwire rails validated',
  },
  {
    y: 82,
    delay: 0.12,
    runningTitle: 'Calculating W-8BEN & tax split',
    doneTitle: 'W-8BEN & tax split calculated',
  },
] as const;

const DISPATCH_CHECKLIST = [
  {
    label: 'Send USD invoice & ACH details',
    icon: 'envelope' as const,
    popAt: 15.5,
  },
  {
    label: 'Record FX spread & double-entry',
    icon: 'ledger' as const,
    popAt: 15.9,
  },
  {
    label: 'Notify merchant app via webhook',
    icon: 'webhook' as const,
    popAt: 16.3,
  },
] as const;

const STAGE_W = 1280;
const STAGE_H = 800;
const X_3A = 0;
const X_3B = 720;
const X_3C = 1520;
const X_3D = 2300;
const WORLD_ZOOM = 1.18;

export const CaseFxInvoicingAnimation: React.FC<CaseFxInvoicingAnimationProps> = ({
  autoPlay = true,
  loop = true,
  playbackRate = 1,
  time: controlledTime,
  className,
  style,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [inView, setInView] = useState(true);
  const [internalTime, setInternalTime] = useState(0);
  const patternId = useId().replace(/:/g, '');

  // Responsive container scaling (keeps internal 1280x800 geometry crisp at any width)
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / STAGE_W);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Pause automatically when scrolled off-screen
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Smooth requestAnimationFrame clock when uncontrolled
  useEffect(() => {
    if (controlledTime !== undefined || !autoPlay || !inView) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000) * playbackRate;
      lastTs = now;
      setInternalTime((prev) => {
        const next = prev + dt;
        if (next >= CASE_FX_DURATION_SEC) {
          return loop ? next % CASE_FX_DURATION_SEC : CASE_FX_DURATION_SEC;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoPlay, controlledTime, inView, loop, playbackRate]);

  const t = Math.max(0, Math.min(CASE_FX_DURATION_SEC, controlledTime ?? internalTime));

  const bgMix = easeInOutCubic(progressBetween(t, 6.45, 7.0));
  const bgColor = mixHex('#FAF9F5', '#F6F5F2', bgMix);

  const s1Exit = easeInOutCubic(progressBetween(t, 3.12, 3.48));
  const s1Opacity = 1 - s1Exit;

  const s2Enter = easeOutCubic(progressBetween(t, 3.18, 3.55));
  const s2Exit = easeInOutCubic(progressBetween(t, 6.38, 6.82));
  const s2Opacity = s2Enter * (1 - s2Exit);

  const worldEnter = easeOutCubic(progressBetween(t, 6.45, 6.92));
  const worldExit = easeInOutCubic(progressBetween(t, 16.7, 17.25));
  const worldOpacity = worldEnter * (1 - worldExit);

  const dotGridOpacity =
    easeOutCubic(progressBetween(t, 6.45, 6.95)) *
    (1 - easeInOutCubic(progressBetween(t, 16.7, 17.3)));

  const finalCardEnter = easeOutCubic(progressBetween(t, 16.75, 17.32));

  // Session 1
  const typeProgress = progressBetween(t, 0.4, 2.3);
  const typedText = PROMPT_TEXT.slice(0, Math.floor(typeProgress * PROMPT_TEXT.length));
  const showPlaceholder = t < 0.4;
  const caretBlink =
    typeProgress > 0 && typeProgress < 1
      ? 1
      : Math.sin(t * Math.PI * 3.2) > -0.15
        ? 1
        : 0;

  const submitCenterX = STAGE_W / 2 + 276;
  const submitCenterY = STAGE_H / 2;
  const cursorGlide = easeInOutCubic(progressBetween(t, 2.3, 2.9));
  const cursorAppear = progressBetween(t, 2.25, 2.42);
  const cursorFadeOut = 1 - progressBetween(t, 3.12, 3.35);
  const [cursorX, cursorY] = cubicBezier2D(
    [submitCenterX + 145, submitCenterY + 135],
    [submitCenterX + 115, submitCenterY + 35],
    [submitCenterX + 32, submitCenterY + 42],
    [submitCenterX - 2, submitCenterY - 2],
    cursorGlide
  );

  const clickPhase = progressBetween(t, 2.9, 3.2);
  const submitScale =
    clickPhase <= 0 || clickPhase >= 1
      ? 1
      : clickPhase < 0.45
        ? lerp(1, 0.9, easeOutCubic(clickPhase / 0.45))
        : lerp(0.9, 1, easeOutCubic((clickPhase - 0.45) / 0.55));
  const cursorScale =
    clickPhase <= 0 || clickPhase >= 1
      ? 1
      : clickPhase < 0.45
        ? lerp(1, 0.9, clickPhase / 0.45)
        : lerp(0.9, 1, (clickPhase - 0.45) / 0.55);

  // Session 2
  const bubbleSettle = easeOutCubic(progressBetween(t, 3.2, 3.68));
  const thinkingReveal = easeOutCubic(progressBetween(t, 4.08, 4.38));
  const workingMorph = easeInOutCubic(progressBetween(t, 5.15, 5.48));
  const confirmReveal = easeOutCubic(progressBetween(t, 5.42, 5.88));

  // Session 3 Camera
  const pan1 = easeInOutCubic(progressBetween(t, 7.85, 8.55));
  const pan2 = easeInOutCubic(progressBetween(t, 10.85, 11.55));
  const pan3 = easeInOutCubic(progressBetween(t, 13.85, 14.55));
  const camX =
    X_3A +
    (X_3B - X_3A) * pan1 +
    (X_3C - X_3B) * pan2 +
    (X_3D - X_3C) * pan3;

  const triggerSweep = easeInOutCubic(progressBetween(t, 6.85, 7.65));
  const splitWires = [
    easeInOutCubic(progressBetween(t, 7.6, 8.45)),
    easeInOutCubic(progressBetween(t, 7.66, 8.51)),
    easeInOutCubic(progressBetween(t, 7.72, 8.57)),
  ];
  const mergeWires = [
    easeInOutCubic(progressBetween(t, 10.3, 10.9)),
    easeInOutCubic(progressBetween(t, 10.36, 10.96)),
    easeInOutCubic(progressBetween(t, 10.42, 11.02)),
  ];

  const wireTo3C = easeInOutCubic(progressBetween(t, 10.9, 11.48));
  const stem3C = easeInOutCubic(progressBetween(t, 11.42, 11.62));
  const condExpand = easeInOutCubic(progressBetween(t, 11.7, 12.4));
  const fork3C = easeInOutCubic(progressBetween(t, 12.5, 13.15));
  const branches3CEnter = easeOutCubic(progressBetween(t, 12.95, 13.35));

  const wireTo3D = easeInOutCubic(progressBetween(t, 13.75, 14.48));
  const pillExpand = easeOutQuint(progressBetween(t, 14.6, 15.2));
  const pillWidth = lerp(46, 318, pillExpand);
  const pillHeight = lerp(46, 48, pillExpand);
  const pillRx = lerp(8, 10, pillExpand);
  const pillBorderColor = mixHex('#3867F4', '#43D43B', clamp01(pillExpand * 1.4));
  const pillContentOpacity = easeOutCubic(progressBetween(t, 14.82, 15.18));
  const pillCheckReveal = easeOutCubic(progressBetween(t, 14.78, 15.08));

  const stem3D = easeInOutCubic(progressBetween(t, 15.12, 15.3));
  const checklistEnter = easeOutCubic(progressBetween(t, 15.16, 15.42));
  const miniSheetRise = easeOutCubic(progressBetween(t, 16.92, 17.55));

  // Orthogonal Wire Paths
  const x3ARight = X_3A + 160;
  const x3BLeft = X_3B - 165;
  const xSplit = 475;
  const splitPaths = [
    `M ${x3ARight} 0 L ${xSplit - 10} 0 A 10 10 0 0 0 ${xSplit} -10 L ${xSplit} -72 A 10 10 0 0 1 ${xSplit + 10} -82 L ${x3BLeft} -82`,
    `M ${x3ARight} 0 L ${x3BLeft} 0`,
    `M ${x3ARight} 0 L ${xSplit - 10} 0 A 10 10 0 0 1 ${xSplit} 10 L ${xSplit} 72 A 10 10 0 0 0 ${xSplit + 10} 82 L ${x3BLeft} 82`,
  ];

  const x3BRight = X_3B + 165;
  const xMerge = 965;
  const mergePaths = [
    `M ${x3BRight} -82 L ${xMerge - 10} -82 A 10 10 0 0 1 ${xMerge} -72 L ${xMerge} -10 A 10 10 0 0 0 ${xMerge + 10} 0 L ${xMerge + 30} 0`,
    `M ${x3BRight} 0 L ${xMerge + 30} 0`,
    `M ${x3BRight} 82 L ${xMerge - 10} 82 A 10 10 0 0 0 ${xMerge} 72 L ${xMerge} 10 A 10 10 0 0 1 ${xMerge + 10} 0 L ${xMerge + 30} 0`,
  ];

  const xRise3C = 1130;
  const yTop3C = -168;
  const yPill3CTop = -124;
  const yPill3CBot = -96;
  const yCond3CTop = -66;
  const yCond3CBot = -8;
  const pathTo3CPill = [
    `M ${xMerge + 30} 0`,
    `L ${xRise3C - 18} 0`,
    `A 18 18 0 0 0 ${xRise3C} -18`,
    `L ${xRise3C} ${yTop3C + 18}`,
    `A 18 18 0 0 1 ${xRise3C + 18} ${yTop3C}`,
    `L ${X_3C - 18} ${yTop3C}`,
    `A 18 18 0 0 1 ${X_3C} ${yTop3C + 18}`,
    `L ${X_3C} ${yPill3CTop}`,
  ].join(' ');
  const path3CPillToCond = `M ${X_3C} ${yPill3CBot} L ${X_3C} ${yCond3CTop}`;

  const xBranchLeft = X_3C - 130;
  const xBranchRight = X_3C + 130;
  const yForkMid = 34;
  const yBranchTop = 74;
  const yBranchBot = 132;
  const forkLeftPath = [
    `M ${X_3C} ${yCond3CBot}`,
    `L ${X_3C} ${yForkMid - 18}`,
    `A 18 18 0 0 1 ${X_3C - 18} ${yForkMid}`,
    `L ${xBranchLeft + 18} ${yForkMid}`,
    `A 18 18 0 0 0 ${xBranchLeft} ${yForkMid + 18}`,
    `L ${xBranchLeft} ${yBranchTop}`,
  ].join(' ');
  const forkRightPath = [
    `M ${X_3C} ${yCond3CBot}`,
    `L ${X_3C} ${yForkMid - 18}`,
    `A 18 18 0 0 0 ${X_3C + 18} ${yForkMid}`,
    `L ${xBranchRight - 18} ${yForkMid}`,
    `A 18 18 0 0 1 ${xBranchRight} ${yForkMid + 18}`,
    `L ${xBranchRight} ${yBranchTop}`,
  ].join(' ');

  const yUnder3C = 176;
  const xRise3D = 1975;
  const yPill3D = -86;
  const xPill3DLeft = X_3D - pillWidth / 2;
  const path3CTo3D = [
    `M ${xBranchLeft} ${yBranchBot}`,
    `L ${xBranchLeft} ${yUnder3C - 18}`,
    `A 18 18 0 0 0 ${xBranchLeft + 18} ${yUnder3C}`,
    `L ${xRise3D - 18} ${yUnder3C}`,
    `A 18 18 0 0 0 ${xRise3D} ${yUnder3C - 18}`,
    `L ${xRise3D} ${yPill3D + 18}`,
    `A 18 18 0 0 1 ${xRise3D + 18} ${yPill3D}`,
    `L ${xPill3DLeft} ${yPill3D}`,
  ].join(' ');

  const path3DStem = `M ${X_3D} ${yPill3D + pillHeight / 2} L ${X_3D} ${yPill3D + pillHeight / 2 + 18}`;

  const worldTx = STAGE_W / 2 - camX * WORLD_ZOOM;
  const worldTy = STAGE_H / 2;

  return (
    <div
      ref={rootRef}
      className={className ? `zipfy-casefx-root ${className}` : 'zipfy-casefx-root'}
      style={{ backgroundColor: bgColor, ...style }}
    >
      <div
        className="zipfy-casefx-stage"
        style={{
          backgroundColor: bgColor,
          transform: `scale(${scale})`,
        }}
      >
        {/* Staggered Offset Dot-Matrix Background */}
        {dotGridOpacity > 0.004 && (
          <svg
            width={STAGE_W}
            height={STAGE_H}
            style={{
              position: 'absolute',
              inset: 0,
              opacity: dotGridOpacity,
              pointerEvents: 'none',
            }}
          >
            <defs>
              <pattern
                id={`zipfy-dots-${patternId}`}
                width="28"
                height="48"
                patternUnits="userSpaceOnUse"
                patternTransform={`translate(${worldTx} ${worldTy}) scale(${WORLD_ZOOM})`}
              >
                <circle cx="1" cy="1" r="1.15" fill="#DBD9D3" />
                <circle cx="15" cy="25" r="1.15" fill="#DBD9D3" />
              </pattern>
            </defs>
            <rect
              width={STAGE_W}
              height={STAGE_H}
              fill={`url(#zipfy-dots-${patternId})`}
            />
          </svg>
        )}

        {/* Session 1: Prompt Bar & Cursor Submit */}
        {s1Opacity > 0.004 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: s1Opacity,
              transform: `translateY(${-s1Exit * 34}px) scale(${1 - s1Exit * 0.025})`,
            }}
          >
            <div
              style={{
                width: 620,
                minHeight: 62,
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E4DF',
                borderRadius: 16,
                padding: '14px 16px 14px 20px',
                boxShadow:
                  '0 10px 30px rgba(24, 23, 18, 0.05), 0 1px 2px rgba(0, 0, 0, 0.03)',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                boxSizing: 'border-box',
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 20 20"
                fill="none"
                shapeRendering="geometricPrecision"
                style={{ flexShrink: 0 }}
              >
                <path
                  d="M10 4 V16 M4 10 H16"
                  stroke="#7D7C76"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>

              <div
                style={{
                  flex: 1,
                  fontSize: 16,
                  lineHeight: 1.38,
                  color: showPlaceholder ? '#A3A19A' : '#1C1C1A',
                  fontWeight: 400,
                  letterSpacing: '-0.008em',
                  minHeight: 22,
                }}
              >
                {showPlaceholder ? (
                  <span>What can I help you with?</span>
                ) : (
                  <span>
                    {typedText}
                    <span
                      style={{
                        display: 'inline-block',
                        width: 1.5,
                        height: 18,
                        backgroundColor: '#1C1C1A',
                        verticalAlign: '-3px',
                        marginLeft: 1,
                        opacity: t < 2.95 ? caretBlink : 0,
                      }}
                    />
                  </span>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  flexShrink: 0,
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 20 20"
                  fill="none"
                  shapeRendering="geometricPrecision"
                >
                  <rect
                    x="7"
                    y="2.5"
                    width="6"
                    height="9.5"
                    rx="3"
                    stroke="#6E6D68"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M4.5 9.8 A5.5 5.5 0 0 0 15.5 9.8 M10 15.3 V17.8"
                    stroke="#6E6D68"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>

                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 9999,
                    backgroundColor: '#DDF247',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transform: `scale(${submitScale})`,
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 20 20"
                    fill="none"
                    shapeRendering="geometricPrecision"
                  >
                    <path
                      d="M10 15.5 V4.8 M5.5 9.2 L10 4.6 L14.5 9.2"
                      stroke="#1C1C1A"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <PointerCursor
              x={cursorX}
              y={cursorY}
              opacity={cursorAppear * cursorFadeOut}
              scale={cursorScale}
            />
          </div>
        )}

        {/* Session 2: Workspace Drawer & 7-Dot Rosette */}
        {s2Opacity > 0.004 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: s2Opacity,
              transform: `scale(${1 - s2Exit * 0.03}) translateY(${-s2Exit * 16}px)`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 0,
                width: 32,
                backgroundColor: '#FAF9F5',
                borderRight: '1px solid #EAE7E0',
                boxShadow: '4px 0 16px rgba(0, 0, 0, 0.03)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 32,
                width: 28,
                backgroundColor: '#FAF9F5',
                borderRight: '1px solid #EAE7E0',
                boxShadow: '4px 0 16px rgba(0, 0, 0, 0.03)',
              }}
            />

            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                paddingLeft: 48,
              }}
            >
              <div
                style={{
                  width: 680,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 44,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    opacity: bubbleSettle,
                    transform: `translateY(${(1 - bubbleSettle) * 26}px)`,
                  }}
                >
                  <div
                    style={{
                      maxWidth: 440,
                      backgroundColor: '#ECE9E2',
                      borderRadius: 18,
                      padding: '16px 22px',
                      fontSize: 16.5,
                      lineHeight: 1.42,
                      color: '#1C1C1A',
                      letterSpacing: '-0.008em',
                    }}
                  >
                    {PROMPT_TEXT}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      minHeight: 28,
                    }}
                  >
                    <RosetteSpinner t={t} startSec={3.6} />

                    <div
                      style={{
                        position: 'relative',
                        display: 'inline-flex',
                        alignItems: 'center',
                        height: 26,
                        opacity: thinkingReveal,
                        transform: `translateX(${(1 - thinkingReveal) * -6}px)`,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 19,
                          fontWeight: 450,
                          color: '#1C1C1A',
                          letterSpacing: '-0.014em',
                          opacity: 1 - workingMorph,
                          transform: `translateY(${-workingMorph * 6}px)`,
                          display: 'inline-block',
                        }}
                      >
                        Thinking
                      </span>
                      <span
                        style={{
                          position: 'absolute',
                          left: 0,
                          fontSize: 19,
                          fontWeight: 450,
                          color: '#1C1C1A',
                          letterSpacing: '-0.014em',
                          opacity: workingMorph,
                          transform: `translateY(${(1 - workingMorph) * 6}px)`,
                          display: 'inline-block',
                        }}
                      >
                        Working
                      </span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                        shapeRendering="geometricPrecision"
                        style={{
                          marginLeft: 7,
                          marginTop: 1,
                          transform: `translateX(${workingMorph * -4}px) rotate(${workingMorph * 90}deg)`,
                        }}
                      >
                        <path
                          d="M6 3.5 L10.5 8 L6 12.5"
                          stroke="#57554F"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: 12,
                      fontSize: 16,
                      lineHeight: 1.48,
                      color: '#262624',
                      letterSpacing: '-0.008em',
                      opacity: confirmReveal,
                      transform: `translateY(${(1 - confirmReveal) * 8}px)`,
                    }}
                  >
                    Sure thing—assembling your US invoicing, compliance, and FX
                    settlement flow:
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Session 3 (3A–3D): Persistent 2D WorldCanvas */}
        {worldOpacity > 0.004 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: worldOpacity,
              transform: `scale(${lerp(0.95, 1, worldEnter) * lerp(1, 0.95, worldExit)})`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transformOrigin: '0 0',
                transform: `translate(${worldTx}px, ${worldTy}px) scale(${WORLD_ZOOM})`,
              }}
            >
              <svg
                width="3000"
                height="900"
                viewBox="-400 -350 3000 900"
                shapeRendering="geometricPrecision"
                style={{
                  position: 'absolute',
                  left: -400,
                  top: -350,
                  overflow: 'visible',
                  pointerEvents: 'none',
                }}
              >
                {splitPaths.map((d, i) => (
                  <WirePath key={`split-${i}`} d={d} progress={splitWires[i]} />
                ))}
                {mergePaths.map((d, i) => (
                  <WirePath key={`merge-${i}`} d={d} progress={mergeWires[i]} />
                ))}
                <WirePath d={pathTo3CPill} progress={wireTo3C} />
                <WirePath d={path3CPillToCond} progress={stem3C} />
                <WirePath
                  d={forkRightPath}
                  progress={fork3C}
                  activeColor="#CFCBC2"
                  activeWidth={1.5}
                  hideBase
                />
                <WirePath
                  d={forkLeftPath}
                  progress={fork3C}
                  activeColor="#3867F4"
                  activeWidth={1.75}
                  hideBase
                />
                <g style={{ opacity: branches3CEnter }}>
                  <WirePath d={path3CTo3D} progress={wireTo3D} />
                </g>
                <WirePath
                  d={path3DStem}
                  progress={stem3D}
                  activeColor="#43D43B"
                  activeWidth={1.75}
                  hideBase
                />
              </svg>

              {/* Stage 3A: Trigger Node */}
              <div
                style={{
                  position: 'absolute',
                  left: X_3A - 160,
                  top: -27,
                  width: 320,
                  height: 54,
                  borderRadius: 10,
                  backgroundColor: '#FFFFFF',
                  boxShadow: '0 4px 14px rgba(24, 23, 18, 0.045)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0 16px 0 14px',
                  boxSizing: 'border-box',
                }}
              >
                <SymmetricSweepBorder
                  width={320}
                  height={54}
                  rx={10}
                  progress={triggerSweep}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                  <div
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 9999,
                      backgroundColor: '#F2EFE9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <TriggerSparkIcon size={13} color="#262624" />
                  </div>
                  <span
                    style={{
                      fontSize: 14.5,
                      fontWeight: 500,
                      color: '#1C1C1A',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    New US customer invoice
                  </span>
                </div>
                <span
                  style={{
                    fontSize: 13,
                    letterSpacing: 1.5,
                    color: '#B8B5AD',
                    lineHeight: 1,
                  }}
                >
                  •••
                </span>
              </div>

              {/* Stage 3B: 3 Parallel Auto-Run Nodes */}
              {AUTO_RUN_NODES.map((node) => {
                const sweepStart = 8.45 + node.delay;
                const sweepEnd = 9.72 + node.delay;
                const doneAt = 9.76 + node.delay;

                const sweepP = easeInOutCubic(progressBetween(t, sweepStart, sweepEnd));
                const doneP = progressBetween(t, doneAt, doneAt + 0.24);
                const isDone = t >= doneAt;
                const spinDeg = Math.max(0, t - sweepStart) * 210;

                return (
                  <div
                    key={node.runningTitle}
                    style={{
                      position: 'absolute',
                      left: X_3B - 165,
                      top: node.y - 31,
                      width: 330,
                      height: 62,
                      borderRadius: 10,
                      backgroundColor: '#FFFFFF',
                      boxShadow: '0 4px 14px rgba(24, 23, 18, 0.045)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0 16px 0 14px',
                      boxSizing: 'border-box',
                    }}
                  >
                    <SymmetricSweepBorder
                      width={330}
                      height={62}
                      rx={10}
                      progress={sweepP}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div
                        style={{
                          position: 'relative',
                          width: 26,
                          height: 26,
                          flexShrink: 0,
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            borderRadius: 9999,
                            backgroundColor: '#EEF3FF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            opacity: isDone ? 0 : 1,
                          }}
                        >
                          <EightSpokeAsterisk
                            size={14}
                            color="#3867F4"
                            rotationDeg={spinDeg}
                          />
                        </div>
                        {isDone && (
                          <div
                            style={{
                              position: 'absolute',
                              inset: 0,
                              borderRadius: 9999,
                              backgroundColor: '#43D43B',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transform: `scale(${popScale(doneP)})`,
                            }}
                          >
                            <CheckGlyph size={14} strokeWidth={3} />
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span
                          style={{
                            fontSize: 14,
                            fontWeight: 500,
                            color: '#1C1C1A',
                            letterSpacing: '-0.01em',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {isDone ? node.doneTitle : node.runningTitle}
                        </span>
                        <span style={{ fontSize: 12, color: '#8C8A84', fontWeight: 400 }}>
                          Auto-run
                        </span>
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: 13,
                        letterSpacing: 1.5,
                        color: '#B8B5AD',
                        lineHeight: 1,
                      }}
                    >
                      •••
                    </span>
                  </div>
                );
              })}

              {/* Stage 3C: Compliance Screen & Branch Gate */}
              <div
                style={{
                  position: 'absolute',
                  left: X_3C,
                  top: -110,
                  transform: 'translate(-50%, -50%)',
                  backgroundColor: '#EAE8E1',
                  borderRadius: 9999,
                  padding: '5px 15px',
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: '#262624',
                  whiteSpace: 'nowrap',
                }}
              >
                Screen US counterparty
              </div>

              <div
                style={{
                  position: 'absolute',
                  left: X_3C,
                  top: -37,
                  transform: 'translate(-50%, -50%)',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 14,
                  padding: '13px 20px',
                  boxShadow: '0 10px 24px rgba(24, 23, 18, 0.06)',
                  border: '1px solid #ECEAE4',
                  display: 'inline-flex',
                  alignItems: 'center',
                  whiteSpace: 'nowrap',
                }}
              >
                <span
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 9999,
                    backgroundColor: '#E6EEFF',
                    color: '#1E2A5E',
                    fontSize: 11.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  IF
                </span>
                <span
                  style={{
                    fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                    fontSize: 14,
                    fontWeight: 500,
                    color: '#1C1C1A',
                    margin: '0 11px',
                  }}
                >
                  us_customer
                </span>
                <span
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 9999,
                    backgroundColor: '#E6EEFF',
                    color: '#1E2A5E',
                    fontSize: 11.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  IN
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    overflow: 'hidden',
                    width: condExpand * 130,
                    marginLeft: condExpand * 11,
                    opacity: condExpand,
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                      fontSize: 14,
                      fontWeight: 500,
                      color: '#1C1C1A',
                      transform: `translateX(${(1 - condExpand) * -8}px)`,
                    }}
                  >
                    OFAC_Watchlists
                  </span>
                </span>
              </div>

              <div
                style={{
                  position: 'absolute',
                  left: xBranchLeft - 108,
                  top: yBranchTop,
                  width: 216,
                  height: 58,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 12,
                  padding: '12px 16px',
                  border: '1px solid #E5E9F8',
                  boxShadow: '0 8px 20px rgba(24, 23, 18, 0.055)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  boxSizing: 'border-box',
                  opacity: branches3CEnter,
                  transform: `translateY(${(1 - branches3CEnter) * 8}px)`,
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 7,
                    backgroundColor: '#24C57E',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <CheckGlyph size={15} strokeWidth={2.8} />
                </div>
                <div style={{ fontSize: 13, lineHeight: 1.28 }}>
                  <div style={{ color: '#4A4944', fontWeight: 400 }}>Continue if</div>
                  <div style={{ color: '#141829', fontWeight: 700 }}>no hits</div>
                </div>
              </div>

              <div
                style={{
                  position: 'absolute',
                  left: xBranchRight - 108,
                  top: yBranchTop,
                  width: 216,
                  height: 58,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 12,
                  padding: '12px 16px',
                  border: '1px solid #EAE8E2',
                  boxShadow: '0 6px 16px rgba(24, 23, 18, 0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  boxSizing: 'border-box',
                  opacity: branches3CEnter * 0.45,
                  transform: `translateY(${(1 - branches3CEnter) * 8}px)`,
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 7,
                    backgroundColor: '#FFAA1D',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <FlagGlyph size={14} />
                </div>
                <div style={{ fontSize: 13, lineHeight: 1.28 }}>
                  <div style={{ color: '#4A4944', fontWeight: 400 }}>Hold for review</div>
                  <div style={{ color: '#141829', fontWeight: 700 }}>if hit found</div>
                </div>
              </div>

              {/* Stage 3D: Expanding Green Dispatch Pill & Checklist */}
              <div
                style={{
                  position: 'absolute',
                  left: X_3D - pillWidth / 2,
                  top: yPill3D - pillHeight / 2,
                  width: pillWidth,
                  height: pillHeight,
                  borderRadius: pillRx,
                  backgroundColor: '#FFFFFF',
                  border: `1.75px solid ${pillBorderColor}`,
                  boxShadow: '0 6px 18px rgba(24, 23, 18, 0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  overflow: 'hidden',
                  boxSizing: 'border-box',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    left: lerp(12, 26, pillExpand),
                    width: lerp(18, 22, pillExpand),
                    height: lerp(18, 22, pillExpand),
                    borderRadius: 9999,
                    backgroundColor: '#43D43B',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <div
                    style={{
                      opacity: pillCheckReveal,
                      transform: `scale(${0.65 + 0.35 * pillCheckReveal})`,
                    }}
                  >
                    <CheckGlyph size={13} strokeWidth={3} />
                  </div>
                </div>

                <div
                  style={{
                    marginLeft: 58,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 10,
                    opacity: pillContentOpacity,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span
                    style={{
                      fontSize: 14,
                      fontWeight: 500,
                      color: '#1C1C1A',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    Issue
                  </span>
                  <span
                    style={{
                      backgroundColor: '#F0EFEA',
                      borderRadius: 6,
                      padding: '4px 11px',
                      fontSize: 13.5,
                      fontWeight: 500,
                      color: '#4A4944',
                    }}
                  >
                    USD Customer Invoice
                  </span>
                </div>
              </div>

              <div
                style={{
                  position: 'absolute',
                  left: X_3D - 159,
                  top: yPill3D + pillHeight / 2 + 18,
                  width: 318,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 14,
                  border: '1px solid #EAE8E2',
                  padding: '16px 18px',
                  boxShadow: '0 10px 26px rgba(24, 23, 18, 0.055)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 13,
                  boxSizing: 'border-box',
                  opacity: checklistEnter,
                  transform: `translateY(${(1 - checklistEnter) * 8}px)`,
                }}
              >
                {DISPATCH_CHECKLIST.map((item) => {
                  const p = progressBetween(t, item.popAt, item.popAt + 0.22);
                  const checkOpacity = clamp01(p * 3.5);
                  return (
                    <div
                      key={item.label}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {item.icon === 'envelope' ? (
                          <EnvelopeIcon size={15} color="#57554F" />
                        ) : item.icon === 'ledger' ? (
                          <SplitLedgerIcon size={15} color="#57554F" />
                        ) : (
                          <WebhookSparkleIcon size={15} color="#57554F" />
                        )}
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 450,
                            color: '#1C1C1A',
                            letterSpacing: '-0.008em',
                          }}
                        >
                          {item.label}
                        </span>
                      </div>

                      <div
                        style={{
                          position: 'relative',
                          width: 17,
                          height: 17,
                          flexShrink: 0,
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            borderRadius: 9999,
                            backgroundColor: '#ECEEF2',
                          }}
                        />
                        {p > 0.002 && (
                          <div
                            style={{
                              position: 'absolute',
                              inset: 0,
                              borderRadius: 9999,
                              backgroundColor: '#24C57E',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              opacity: checkOpacity,
                              transform: `scale(${popScale(p)})`,
                            }}
                          >
                            <CheckGlyph size={10.5} strokeWidth={3.2} />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Stage 3E: Final Generated USD Invoice & FX Settlement Card */}
        {finalCardEnter > 0.004 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: finalCardEnter,
              transform: `scale(${lerp(0.95, 1.0, finalCardEnter)})`,
            }}
          >
            <div
              style={{
                width: 416,
                backgroundColor: '#FFFFFF',
                borderRadius: 16,
                padding: '24px 26px 22px 26px',
                boxShadow:
                  '0 18px 44px rgba(24, 23, 18, 0.07), 0 1px 3px rgba(0, 0, 0, 0.04)',
                boxSizing: 'border-box',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <EightSpokeAsterisk size={13} color="#4B7BF5" />
                <span
                  style={{
                    fontSize: 12.5,
                    fontWeight: 500,
                    color: '#4B68B8',
                    letterSpacing: '-0.005em',
                  }}
                >
                  FX invoicing flow generated by Zipfy
                </span>
              </div>

              <div
                style={{
                  marginTop: 8,
                  fontSize: 20,
                  fontWeight: 500,
                  color: '#1C1C1A',
                  letterSpacing: '-0.015em',
                  lineHeight: 1.25,
                }}
              >
                Invoice #INV-2048 · US Customer
              </div>

              <div
                style={{
                  marginTop: 10,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 5,
                    backgroundColor: '#F2F1ED',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: '#262624',
                  }}
                >
                  $
                </div>
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 500,
                    color: '#57554F',
                    letterSpacing: '-0.008em',
                  }}
                >
                  USD Billing · US ACH &amp; Wire Settlement
                </span>
              </div>

              <div
                style={{
                  marginTop: 22,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  fontSize: 16,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ color: '#262624', fontWeight: 400 }}>
                    Customer billed (USD):
                  </span>
                  <span style={{ color: '#7D7B75', fontWeight: 400 }}>$12,500.00</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ color: '#262624', fontWeight: 400 }}>
                    FX conversion &amp; fee (0.5%):
                  </span>
                  <span style={{ color: '#7D7B75', fontWeight: 400 }}>$62.50</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ color: '#262624', fontWeight: 400 }}>
                    Net settled to balance:
                  </span>
                  <span style={{ color: '#249E5B', fontWeight: 500 }}>$12,437.50</span>
                </div>
              </div>

              <div
                style={{
                  marginTop: 22,
                  backgroundColor: '#F6F5F2',
                  borderRadius: 10,
                  height: 114,
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: 196,
                    height: 94,
                    backgroundColor: '#FFFFFF',
                    borderRadius: '8px 8px 0 0',
                    boxShadow: '0 -2px 10px rgba(0, 0, 0, 0.04)',
                    padding: '13px 15px',
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    transform: `translateY(${(1 - miniSheetRise) * 14}px)`,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 600,
                        color: '#262624',
                        letterSpacing: '0.02em',
                      }}
                    >
                      US INVOICE #2048
                    </span>
                    <span style={{ fontSize: 8, fontWeight: 500, color: '#249E5B' }}>
                      ACH Ready
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <div
                        style={{
                          width: 72,
                          height: 4,
                          borderRadius: 2,
                          backgroundColor: '#EFECE6',
                        }}
                      />
                      <div
                        style={{
                          width: 28,
                          height: 4,
                          borderRadius: 2,
                          backgroundColor: '#EFECE6',
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <div
                        style={{
                          width: 54,
                          height: 4,
                          borderRadius: 2,
                          backgroundColor: '#EFECE6',
                        }}
                      />
                      <div
                        style={{
                          width: 22,
                          height: 4,
                          borderRadius: 2,
                          backgroundColor: '#EFECE6',
                        }}
                      />
                    </div>
                    <div
                      style={{
                        marginTop: 2,
                        height: 1,
                        backgroundColor: '#F0EFEA',
                      }}
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    <span style={{ fontSize: 9, color: '#57554F', fontWeight: 400 }}>
                      Amount due
                    </span>
                    <span style={{ fontSize: 9.5, color: '#1C1C1A', fontWeight: 600 }}>
                      $12,500.00
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
