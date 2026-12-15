'use client';

import React from 'react';
import { clamp01, easeOutBack, lerp, progressBetween } from './motion';

export const SymmetricSweepBorder: React.FC<{
  width: number;
  height: number;
  rx?: number;
  progress: number;
  color?: string;
  strokeWidth?: number;
  baseColor?: string;
}> = ({
  width,
  height,
  rx = 10,
  progress,
  color = '#3867F4',
  strokeWidth = 1.75,
  baseColor = '#E2E0DA',
}) => {
  const p = clamp01(progress);
  const pad = 1;
  const x0 = pad;
  const y0 = pad;
  const x1 = width - pad;
  const y1 = height - pad;
  const midY = height / 2;
  const r = Math.min(rx, (x1 - x0) / 2, (y1 - y0) / 2);

  const upperPath = [
    `M ${x0} ${midY}`,
    `L ${x0} ${y0 + r}`,
    `A ${r} ${r} 0 0 1 ${x0 + r} ${y0}`,
    `L ${x1 - r} ${y0}`,
    `A ${r} ${r} 0 0 1 ${x1} ${y0 + r}`,
    `L ${x1} ${midY}`,
  ].join(' ');

  const lowerPath = [
    `M ${x0} ${midY}`,
    `L ${x0} ${y1 - r}`,
    `A ${r} ${r} 0 0 0 ${x0 + r} ${y1}`,
    `L ${x1 - r} ${y1}`,
    `A ${r} ${r} 0 0 0 ${x1} ${y1 - r}`,
    `L ${x1} ${midY}`,
  ].join(' ');

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="geometricPrecision"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'visible',
      }}
    >
      <rect
        x={x0}
        y={y0}
        width={x1 - x0}
        height={y1 - y0}
        rx={r}
        ry={r}
        fill="none"
        stroke={baseColor}
        strokeWidth={1.25}
      />
      {p > 0.002 && (
        <>
          <path
            d={upperPath}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - p}
          />
          <path
            d={lowerPath}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - p}
          />
        </>
      )}
    </svg>
  );
};

export const WirePath: React.FC<{
  d: string;
  progress: number;
  activeColor?: string;
  baseColor?: string;
  activeWidth?: number;
  baseWidth?: number;
  hideBase?: boolean;
}> = ({
  d,
  progress,
  activeColor = '#3867F4',
  baseColor = '#DFDDD7',
  activeWidth = 1.75,
  baseWidth = 1.5,
  hideBase = false,
}) => {
  const p = clamp01(progress);
  return (
    <g shapeRendering="geometricPrecision">
      {!hideBase && (
        <path
          d={d}
          fill="none"
          stroke={baseColor}
          strokeWidth={baseWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {p > 0.003 && (
        <path
          d={d}
          fill="none"
          stroke={activeColor}
          strokeWidth={activeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - p}
        />
      )}
    </g>
  );
};

export const EightSpokeAsterisk: React.FC<{
  size?: number;
  color?: string;
  rotationDeg?: number;
}> = ({ size = 14, color = '#3867F4', rotationDeg = 0 }) => {
  const spokes = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="geometricPrecision"
      style={{
        transform: rotationDeg ? `rotate(${rotationDeg}deg)` : undefined,
        display: 'block',
      }}
    >
      {spokes.map((deg) => (
        <line
          key={deg}
          x1="12"
          y1="3.5"
          x2="12"
          y2="8.2"
          stroke={color}
          strokeWidth="2.1"
          strokeLinecap="round"
          transform={`rotate(${deg} 12 12)`}
        />
      ))}
    </svg>
  );
};

export const RosetteSpinner: React.FC<{ t: number; startSec?: number }> = ({
  t,
  startSec = 3.6,
}) => {
  const burstRaw = progressBetween(t, startSec, startSec + 0.6);
  const burst = easeOutBack(burstRaw, 1.55);
  const appear = progressBetween(t, startSec, startSec + 0.16);

  const orbitR = lerp(17.5, 5.8, burst);
  const rotDeg = lerp(-45, 0, burst);
  const pulsePhase = Math.max(0, t - (startSec + 0.55));
  const pulseAmp = progressBetween(t, startSec + 0.5, startSec + 0.8);

  const outerAngles = [0, 60, 120, 180, 240, 300];
  const burstRadii = [2.5, 3.1, 2.2, 3.2, 2.3, 2.9];

  const centerWave = 1 + pulseAmp * 0.1 * Math.sin(pulsePhase * 4.5);

  return (
    <svg
      width={38}
      height={38}
      viewBox="-19 -19 38 38"
      shapeRendering="geometricPrecision"
      style={{
        overflow: 'visible',
        opacity: appear,
        margin: -10,
        display: 'block',
        flexShrink: 0,
      }}
    >
      <circle
        cx={0}
        cy={0}
        r={lerp(2.7, 1.9, clamp01(burstRaw)) * centerWave}
        fill="#181816"
        opacity={0.9 + pulseAmp * 0.1 * Math.sin(pulsePhase * 4.5)}
      />
      {outerAngles.map((deg, idx) => {
        const rad = ((deg + rotDeg) * Math.PI) / 180;
        const x = Math.cos(rad) * orbitR;
        const y = Math.sin(rad) * orbitR;
        const wave = Math.sin(pulsePhase * 5.2 - idx * 0.85);
        const rBase = lerp(burstRadii[idx], 1.9, clamp01(burstRaw));
        const r = rBase * (1 + pulseAmp * 0.16 * wave);
        const dotOpacity =
          0.72 + 0.28 * (0.5 + 0.5 * wave * pulseAmp + (1 - pulseAmp) * 0.5);
        return (
          <circle
            key={deg}
            cx={x}
            cy={y}
            r={Math.max(1.2, r)}
            fill="#181816"
            opacity={dotOpacity}
          />
        );
      })}
    </svg>
  );
};

export const PointerCursor: React.FC<{
  x: number;
  y: number;
  opacity: number;
  scale?: number;
}> = ({ x, y, opacity, scale = 1 }) => {
  if (opacity <= 0.005) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        opacity,
        transform: `scale(${scale})`,
        transformOrigin: '2px 2px',
        pointerEvents: 'none',
        filter: 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.22))',
        zIndex: 50,
      }}
    >
      <svg
        width="26"
        height="28"
        viewBox="0 0 24 26"
        shapeRendering="geometricPrecision"
      >
        <path
          d="M3.2 2.4 L3.2 20.6 L8.1 15.9 L11.5 23.2 L14.4 21.8 L11.0 14.6 L17.8 14.6 Z"
          fill="#111111"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

export const CheckGlyph: React.FC<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}> = ({ size = 14, color = '#FFFFFF', strokeWidth = 2.8 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    shapeRendering="geometricPrecision"
  >
    <path
      d="M4.5 10.4 L8.2 14.1 L15.8 6.4"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const FlagGlyph: React.FC<{ size?: number; color?: string }> = ({
  size = 14,
  color = '#FFFFFF',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    shapeRendering="geometricPrecision"
  >
    <path
      d="M5 16.5 V4 M5 4 H14.2 L12.4 7.5 L14.2 11 H5"
      stroke={color}
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const TriggerSparkIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 14,
  color = '#262624',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    shapeRendering="geometricPrecision"
  >
    <path
      d="M10.8 2.5 L4.5 11.2 H9.8 L9.1 17.5 L15.5 8.8 H10.2 L10.8 2.5 Z"
      stroke={color}
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const EnvelopeIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 15,
  color = '#57554F',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    shapeRendering="geometricPrecision"
  >
    <rect
      x="2.5"
      y="4.5"
      width="15"
      height="11"
      rx="2"
      stroke={color}
      strokeWidth="1.5"
    />
    <path
      d="M3.2 5.6 L10 10.6 L16.8 5.6"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SplitLedgerIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 15,
  color = '#57554F',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    shapeRendering="geometricPrecision"
  >
    <rect
      x="2.8"
      y="3.5"
      width="14.4"
      height="13"
      rx="2"
      stroke={color}
      strokeWidth="1.5"
    />
    <line x1="10" y1="3.5" x2="10" y2="16.5" stroke={color} strokeWidth="1.5" />
    <line
      x1="5.2"
      y1="8"
      x2="7.8"
      y2="8"
      stroke={color}
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <line
      x1="12.2"
      y1="12"
      x2="14.8"
      y2="12"
      stroke={color}
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

export const WebhookSparkleIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 15,
  color = '#57554F',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    shapeRendering="geometricPrecision"
  >
    <path
      d="M9.5 3 L11.1 7.2 L15.3 8.8 L11.1 10.4 L9.5 14.6 L7.9 10.4 L3.7 8.8 L7.9 7.2 L9.5 3 Z"
      stroke={color}
      strokeWidth="1.45"
      strokeLinejoin="round"
    />
    <path
      d="M15.5 13.5 V17.5 M13.5 15.5 H17.5"
      stroke={color}
      strokeWidth="1.45"
      strokeLinecap="round"
    />
  </svg>
);
