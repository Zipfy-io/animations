'use client';

import React, { useEffect, useRef, useState } from 'react';
import { easeInOutCubic, lerp, progressBetween } from '../case-fx/motion';
import { PointerCursor } from '../case-fx/SvgPrimitives';
import {
  MarketplaceSettlementCanvas,
  MarketplaceTimelineOverrides,
} from './MarketplaceSettlementCanvas';
import { MarketplaceSettlementParams } from './marketplaceSettlementMath';

export const PAYMENT_SEQUENCE_DURATION_SEC = 18;

export interface PaymentSequenceAnimationProps
  extends Partial<MarketplaceSettlementParams> {
  /** Auto-play when visible in viewport (default: true) */
  autoPlay?: boolean;
  /** Loop continuously (default: true) */
  loop?: boolean;
  /** Playback speed multiplier (default: 1) */
  playbackRate?: number;
  /** Optional controlled timestamp in seconds (0..18) for scroll-scrubbing */
  time?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const PaymentSequenceAnimation: React.FC<PaymentSequenceAnimationProps> = ({
  autoPlay = true,
  loop = true,
  playbackRate = 1,
  time,
  className,
  style,
  ...mathOverrides
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [isVisible, setIsVisible] = useState(true);
  const [internalTime, setInternalTime] = useState(0);

  const isControlled = typeof time === 'number';
  const t = isControlled
    ? Math.max(0, Math.min(PAYMENT_SEQUENCE_DURATION_SEC, time))
    : internalTime;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 1280;
      if (w > 0) setScale(w / 1280);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (isControlled || !autoPlay || !isVisible) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000) * playbackRate;
      lastTs = now;
      setInternalTime((prev) => {
        const next = prev + dt;
        if (next >= PAYMENT_SEQUENCE_DURATION_SEC) {
          return loop
            ? next % PAYMENT_SEQUENCE_DURATION_SEC
            : PAYMENT_SEQUENCE_DURATION_SEC;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isControlled, autoPlay, isVisible, loop, playbackRate]);

  // ── 4-Stage Camera Choreography (1280x800 viewport over 1440x820 world) ──
  const pToContract = easeInOutCubic(progressBetween(t, 2.6, 3.5));
  const pToAccount = easeInOutCubic(progressBetween(t, 5.8, 6.8));
  const pZoomOut = easeInOutCubic(progressBetween(t, 8.8, 10.1));

  let wx = 242;
  let wy = 256;
  let zoom = 1.65;

  if (pToContract > 0) {
    wx = lerp(wx, 242, pToContract);
    wy = lerp(wy, 606, pToContract);
    zoom = lerp(zoom, 1.55, pToContract);
  }
  if (pToAccount > 0) {
    wx = lerp(wx, 720, pToAccount);
    wy = lerp(wy, 351, pToAccount);
    zoom = lerp(zoom, 1.32, pToAccount);
  }
  if (pZoomOut > 0) {
    wx = lerp(wx, 720, pZoomOut);
    wy = lerp(wy, 410, pZoomOut);
    zoom = lerp(zoom, 0.885, pZoomOut);
  }

  const tx = 1280 / 2 - wx * zoom;
  const ty = 800 / 2 - wy * zoom;

  const cEnter = easeInOutCubic(progressBetween(t, 3.5, 4.25));
  const cExit = easeInOutCubic(progressBetween(t, 5.05, 5.55));
  const cursorOpacity = progressBetween(t, 3.45, 3.7) * (1 - cExit);

  const cursorWorldX = lerp(260, 112, cEnter);
  const cursorWorldY = lerp(700, 580, cEnter);
  const cursorScreenX = tx + cursorWorldX * zoom;
  const cursorScreenY = ty + cursorWorldY * zoom;

  const clickDown = progressBetween(t, 4.35, 4.48);
  const clickUp = progressBetween(t, 4.48, 4.64);
  const cursorScale = 1 - 0.18 * (clickDown * (1 - clickUp));

  const taxToggleActive = t >= 4.5;
  const workflowReveal = easeInOutCubic(progressBetween(t, 1.4, 2.5));

  const timeline: MarketplaceTimelineOverrides = {
    s1Wire: easeInOutCubic(progressBetween(t, 6.5, 7.25)),
    s1Packet: easeInOutCubic(progressBetween(t, 6.9, 7.95)),
    s1Credit: easeInOutCubic(progressBetween(t, 7.55, 8.5)),
    s2Wire: [
      easeInOutCubic(progressBetween(t, 9.9, 10.6)),
      easeInOutCubic(progressBetween(t, 10.05, 10.75)),
      easeInOutCubic(progressBetween(t, 10.2, 10.9)),
    ],
    s2Packet: [
      easeInOutCubic(progressBetween(t, 10.3, 11.3)),
      easeInOutCubic(progressBetween(t, 10.45, 11.45)),
      easeInOutCubic(progressBetween(t, 10.6, 11.6)),
    ],
    s2LineageFill: easeInOutCubic(progressBetween(t, 11.0, 11.9)),
    s3TaxWire: easeInOutCubic(progressBetween(t, 11.6, 12.3)),
    s3TaxPacket: easeInOutCubic(progressBetween(t, 11.95, 13.0)),
    s3TaxFill: easeInOutCubic(progressBetween(t, 12.6, 13.4)),
    s3FeeWire: easeInOutCubic(progressBetween(t, 13.2, 13.9)),
    s3FeePacket: easeInOutCubic(progressBetween(t, 13.55, 14.6)),
    s3FeeFill: easeInOutCubic(progressBetween(t, 14.2, 14.95)),
    s4Wire: easeInOutCubic(progressBetween(t, 14.7, 15.4)),
    s4Packet: easeInOutCubic(progressBetween(t, 15.05, 16.1)),
    s4Fill: easeInOutCubic(progressBetween(t, 15.7, 16.55)),
  };

  return (
    <div
      ref={containerRef}
      className={className ? `zipfy-casefx-root ${className}` : 'zipfy-casefx-root'}
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '16 / 10',
        overflow: 'hidden',
        backgroundColor: '#F9F9F7',
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 1280,
          height: 800,
          transformOrigin: '0 0',
          transform: `scale(${scale})`,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 1440,
            height: 820,
            transformOrigin: '0 0',
            transform: `translate(${tx}px, ${ty}px) scale(${zoom})`,
          }}
        >
          <MarketplaceSettlementCanvas
            {...mathOverrides}
            timeline={timeline}
            taxToggleActive={taxToggleActive}
            workflowReveal={workflowReveal}
          />
        </div>

        <PointerCursor
          x={cursorScreenX}
          y={cursorScreenY}
          opacity={cursorOpacity}
          scale={cursorScale}
        />
      </div>
    </div>
  );
};
