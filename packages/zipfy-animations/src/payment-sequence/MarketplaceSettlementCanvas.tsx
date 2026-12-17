'use client';

import React from 'react';
import {
  clamp01,
  cubicBezier2D,
} from '../case-fx/motion';
import { EightSpokeAsterisk } from '../case-fx/SvgPrimitives';
import {
  calculateMarketplaceSettlement,
  formatMoney,
  MarketplaceSettlementParams,
} from './marketplaceSettlementMath';

export interface MarketplaceTimelineOverrides {
  s1Wire: number;
  s1Packet: number;
  s1Credit: number;
  s2Wire: [number, number, number];
  s2Packet: [number, number, number];
  s2LineageFill: number;
  s3TaxWire: number;
  s3TaxPacket: number;
  s3TaxFill: number;
  s3FeeWire: number;
  s3FeePacket: number;
  s3FeeFill: number;
  s4Wire: number;
  s4Packet: number;
  s4Fill: number;
}

export interface MarketplaceSettlementCanvasProps
  extends Partial<MarketplaceSettlementParams> {
  timeline: MarketplaceTimelineOverrides;
  taxToggleActive: boolean;
  workflowReveal: number;
}

const MONO_FONT =
  '"JetBrains Mono", "SFMono-Regular", Menlo, Monaco, Consolas, ui-monospace, monospace';

const BankColumnsIcon: React.FC<{ color?: string }> = ({ color = '#57554F' }) => (
  <svg width="15" height="15" viewBox="0 0 20 20" fill="none" shapeRendering="geometricPrecision">
    <path d="M3 8.2 L10 3.5 L17 8.2 Z" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M5 8.5 V14.5 M8.3 8.5 V14.5 M11.7 8.5 V14.5 M15 8.5 V14.5" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    <path d="M3 16.2 H17" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const UsersIcon: React.FC<{ color?: string }> = ({ color = '#57554F' }) => (
  <svg width="15" height="15" viewBox="0 0 20 20" fill="none" shapeRendering="geometricPrecision">
    <circle cx="8" cy="7" r="2.6" stroke={color} strokeWidth="1.45" />
    <path d="M3.5 15.5 C3.5 12.8 5.5 11.4 8 11.4 C10.5 11.4 12.5 12.8 12.5 15.5" stroke={color} strokeWidth="1.45" strokeLinecap="round" />
    <circle cx="13.8" cy="7.5" r="2" stroke={color} strokeWidth="1.35" />
    <path d="M13.5 11.6 C15.2 11.9 16.6 13.1 16.8 15.3" stroke={color} strokeWidth="1.35" strokeLinecap="round" />
  </svg>
);

const CardIcon: React.FC<{ color?: string }> = ({ color = '#57554F' }) => (
  <svg width="15" height="15" viewBox="0 0 20 20" fill="none" shapeRendering="geometricPrecision">
    <rect x="2.8" y="4.5" width="14.4" height="11" rx="2" stroke={color} strokeWidth="1.45" />
    <path d="M2.8 8.2 H17.2" stroke={color} strokeWidth="1.45" />
    <path d="M5.5 12.4 H9" stroke={color} strokeWidth="1.45" strokeLinecap="round" />
  </svg>
);

const PencilIcon: React.FC = () => (
  <svg width="13" height="13" viewBox="0 0 20 20" fill="none" shapeRendering="geometricPrecision">
    <path d="M13.8 3.6 L16.4 6.2 L6.8 15.8 L3.4 16.6 L4.2 13.2 Z" stroke="#57554F" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

const RefreshIcon: React.FC = () => (
  <svg width="13" height="13" viewBox="0 0 20 20" fill="none" shapeRendering="geometricPrecision">
    <path d="M16 10 A6 6 0 1 1 14.2 5.7" stroke="#57554F" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M16 3.5 V6.8 H12.7" stroke="#57554F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ClockIcon: React.FC = () => (
  <svg width="13" height="13" viewBox="0 0 20 20" fill="none" shapeRendering="geometricPrecision">
    <circle cx="10" cy="10" r="6.8" stroke="#57554F" strokeWidth="1.5" />
    <path d="M10 6.2 V10.2 L12.6 11.8" stroke="#57554F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ChevronDown: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" shapeRendering="geometricPrecision">
    <path d="M4 6 L8 10 L12 6" stroke="#787772" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const TogglePill: React.FC<{ active: boolean }> = ({ active }) => (
  <div
    style={{
      width: 26,
      height: 15,
      borderRadius: 9999,
      backgroundColor: active ? '#3867F4' : '#D6D5CE',
      padding: 2,
      display: 'flex',
      alignItems: 'center',
      justifyContent: active ? 'flex-end' : 'flex-start',
      flexShrink: 0,
    }}
  >
    <div
      style={{
        width: 11,
        height: 11,
        borderRadius: 9999,
        backgroundColor: '#FFFFFF',
        boxShadow: '0 1px 2px rgba(0,0,0,0.14)',
      }}
    />
  </div>
);

const SkeletonBar: React.FC<{ width?: number }> = ({ width = 56 }) => (
  <span
    style={{
      display: 'inline-block',
      width,
      height: 7,
      borderRadius: 9999,
      backgroundColor: '#ECEAE4',
    }}
  />
);

const MoneyBezierWire: React.FC<{
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  p3: [number, number];
  drawProgress: number;
  color: string;
}> = ({ p0, p1, p2, p3, drawProgress, color }) => {
  const d = `M ${p0[0]} ${p0[1]} C ${p1[0]} ${p1[1]}, ${p2[0]} ${p2[1]}, ${p3[0]} ${p3[1]}`;
  const dp = clamp01(drawProgress);

  return (
    <g shapeRendering="geometricPrecision">
      <path d={d} fill="none" stroke="#E5E3DD" strokeWidth={1.5} />
      {dp > 0.005 && (
        <>
          <path
            d={d}
            fill="none"
            stroke={color}
            strokeWidth={5}
            opacity={0.14 * dp}
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - dp}
          />
          <path
            d={d}
            fill="none"
            stroke={color}
            strokeWidth={1.85}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - dp}
          />
        </>
      )}
    </g>
  );
};

const MoneyPacket: React.FC<{
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  p3: [number, number];
  packetProgress: number;
  color: string;
  amountLabel?: string;
}> = ({ p0, p1, p2, p3, packetProgress, color, amountLabel }) => {
  const pp = clamp01(packetProgress);
  if (pp <= 0.01 || pp >= 0.99) return null;
  const [px, py] = cubicBezier2D(p0, p1, p2, p3, pp);

  return (
    <g shapeRendering="geometricPrecision">
      <circle cx={px} cy={py} r={9.5} fill={color} opacity={0.18} />
      <circle cx={px} cy={py} r={4.2} fill={color} />
      <circle cx={px} cy={py} r={1.8} fill="#FFFFFF" />
      {amountLabel && (
        <g transform={`translate(${px}, ${py - 17})`}>
          <rect
            x={-36}
            y={-10}
            width={72}
            height={19}
            rx={9.5}
            fill="#FFFFFF"
            stroke={color}
            strokeWidth={1.2}
          />
          <text
            x={0}
            y={1.5}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={9.5}
            fontWeight={600}
            fill="#181816"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {amountLabel}
          </text>
        </g>
      )}
    </g>
  );
};

const PortSocket: React.FC<{
  cx: number;
  cy: number;
  active: boolean;
  color?: string;
}> = ({ cx, cy, active, color = '#181816' }) => (
  <g>
    {!active ? (
      <>
        <circle cx={cx} cy={cy} r={6} fill="#FFFFFF" stroke="#DEDCD5" strokeWidth={1.2} />
        <circle cx={cx} cy={cy} r={2.6} fill="#D5D3CC" />
      </>
    ) : (
      <>
        <circle cx={cx} cy={cy} r={6.5} fill={color} opacity={0.16} />
        <circle cx={cx} cy={cy} r={3.8} fill={color} />
      </>
    )}
  </g>
);

export const MarketplaceSettlementCanvas: React.FC<MarketplaceSettlementCanvasProps> = (
  props,
) => {
  const width = 1440;
  const height = 820;

  const math = calculateMarketplaceSettlement(props);
  const { params } = math;
  const tl = props.timeline;
  const taxToggleActive = props.taxToggleActive;
  const wfReveal = clamp01(props.workflowReveal);

  const {
    s1Wire,
    s1Packet,
    s1Credit,
    s2Wire,
    s2Packet,
    s2LineageFill,
    s3TaxWire,
    s3TaxPacket,
    s3TaxFill,
    s3FeeWire,
    s3FeePacket,
    s3FeeFill,
    s4Wire,
    s4Packet,
    s4Fill,
  } = tl;

  const marketplaceBalance =
    params.openingBalance +
    params.invoiceAmount * s1Credit -
    math.taxAmount * s3TaxFill -
    math.netCustomerPayout * s4Fill;

  const lineage1 = math.lineageBase[0] + math.lineageAdditions[0] * s2LineageFill;
  const lineage2 = math.lineageBase[1] + math.lineageAdditions[1] * s2LineageFill;
  const lineage3 = math.lineageBase[2] + math.lineageAdditions[2] * s2LineageFill;
  const lineageTotal = lineage1 + lineage2 + lineage3;

  const customerPayoutBal = math.netCustomerPayout * s4Fill;
  const taxReserveBal = math.taxAmount * s3TaxFill;
  const platformConsumptionBal = math.consumptionTotal * s3FeeFill;

  const settledCount =
    (s4Fill > 0.9 ? 1 : 0) +
    (s3TaxFill > 0.9 ? 1 : 0) +
    (s3FeeFill > 0.9 ? 1 : 0);

  const cardStyle: React.CSSProperties = {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    border: '1px solid #EAE9E4',
    boxShadow: '0 6px 24px rgba(24, 24, 22, 0.04)',
  };

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        backgroundColor: '#F9F9F7',
        color: '#181816',
        fontFamily:
          '"Inter", "Atlassian Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      {/* Top Micro Links + Header Bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 82,
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          borderBottom: '1px solid #EAE9E4',
          padding: '8px 32px 10px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: wfReveal,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 18,
            fontSize: 11.5,
            color: '#57554F',
          }}
        >
          <span
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E3DC',
              borderRadius: 7,
              padding: '3px 10px',
              color: '#181816',
              fontWeight: 500,
              boxShadow: '0 1px 2px rgba(24,24,22,0.03)',
            }}
          >
            Explore data activation →
          </span>
          <span>Browse integrations →</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.02em', color: '#181816' }}>
              Marketplace Settlement Flow
            </span>
            <span
              style={{
                fontSize: 11.5,
                color: '#57554F',
                backgroundColor: '#F4F3EE',
                border: '1px solid #E5E3DC',
                borderRadius: 9999,
                padding: '3px 10px',
              }}
            >
              Session: Active Rules &amp; Multi-Account Routing
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#181816' }}>
            {[
              { label: 'Edit Rules', icon: <PencilIcon /> },
              { label: 'Re-run Flow', icon: <RefreshIcon /> },
              { label: 'Simulate different amounts', icon: <ClockIcon /> },
            ].map((btn) => (
              <span
                key={btn.label}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E3DC',
                  borderRadius: 7,
                  padding: '4px 10px',
                  fontWeight: 500,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {btn.icon}
                {btn.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Base SVG Connector Layer */}
      <svg
        width={width}
        height={height}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: wfReveal }}
      >
        <line x1={242} y1={404} x2={242} y2={428} stroke="#DEDCD5" strokeWidth={1.5} />

        <MoneyBezierWire
          p0={[424, 256]}
          p1={[474, 256]}
          p2={[474, 332]}
          p3={[524, 332]}
          drawProgress={s1Wire}
          color="#0052FF"
        />

        <MoneyBezierWire
          p0={[720, 594]}
          p1={[720, 626]}
          p2={[594, 618]}
          p3={[594, 650]}
          drawProgress={s2Wire[0]}
          color="#3867F4"
        />
        <MoneyBezierWire
          p0={[720, 594]}
          p1={[720, 614]}
          p2={[720, 630]}
          p3={[720, 650]}
          drawProgress={s2Wire[1]}
          color="#181816"
        />
        <MoneyBezierWire
          p0={[720, 594]}
          p1={[720, 626]}
          p2={[846, 618]}
          p3={[846, 650]}
          drawProgress={s2Wire[2]}
          color="#F97316"
        />

        <MoneyBezierWire
          p0={[916, 306]}
          p1={[966, 306]}
          p2={[966, 194]}
          p3={[1016, 194]}
          drawProgress={s4Wire}
          color="#0052FF"
        />
        <MoneyBezierWire
          p0={[916, 352]}
          p1={[966, 352]}
          p2={[966, 386]}
          p3={[1016, 386]}
          drawProgress={s3TaxWire}
          color="#FFAA1D"
        />
        <MoneyBezierWire
          p0={[916, 398]}
          p1={[966, 398]}
          p2={[966, 568]}
          p3={[1016, 568]}
          drawProgress={s3FeeWire}
          color="#3867F4"
        />

        <PortSocket cx={424} cy={256} active={s1Wire > 0.1} color="#0052FF" />
        <PortSocket cx={524} cy={332} active={s1Wire > 0.85} color="#0052FF" />

        <PortSocket cx={720} cy={594} active={s2Wire[1] > 0.1} color="#181816" />
        <PortSocket cx={594} cy={650} active={s2Wire[0] > 0.85} color="#3867F4" />
        <PortSocket cx={720} cy={650} active={s2Wire[1] > 0.85} color="#181816" />
        <PortSocket cx={846} cy={650} active={s2Wire[2] > 0.85} color="#F97316" />

        <PortSocket cx={916} cy={306} active={s4Wire > 0.1} color="#0052FF" />
        <PortSocket cx={1016} cy={194} active={s4Wire > 0.85} color="#0052FF" />

        <PortSocket cx={916} cy={352} active={s3TaxWire > 0.1} color="#FFAA1D" />
        <PortSocket cx={1016} cy={386} active={s3TaxWire > 0.85} color="#FFAA1D" />

        <PortSocket cx={916} cy={398} active={s3FeeWire > 0.1} color="#3867F4" />
        <PortSocket cx={1016} cy={568} active={s3FeeWire > 0.85} color="#3867F4" />
      </svg>

      {/* Top-Layer Traveling Money Packets */}
      <svg
        width={width}
        height={height}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10 }}
      >
        <MoneyPacket
          p0={[424, 256]}
          p1={[474, 256]}
          p2={[474, 332]}
          p3={[524, 332]}
          packetProgress={s1Packet}
          color="#0052FF"
          amountLabel={`+${formatMoney(params.invoiceAmount)}`}
        />
        <MoneyPacket
          p0={[720, 594]}
          p1={[720, 626]}
          p2={[594, 618]}
          p3={[594, 650]}
          packetProgress={s2Packet[0]}
          color="#3867F4"
          amountLabel={`+${formatMoney(math.lineageAdditions[0])}`}
        />
        <MoneyPacket
          p0={[720, 594]}
          p1={[720, 614]}
          p2={[720, 630]}
          p3={[720, 650]}
          packetProgress={s2Packet[1]}
          color="#181816"
          amountLabel={`+${formatMoney(math.lineageAdditions[1])}`}
        />
        <MoneyPacket
          p0={[720, 594]}
          p1={[720, 626]}
          p2={[846, 618]}
          p3={[846, 650]}
          packetProgress={s2Packet[2]}
          color="#F97316"
          amountLabel={`+${formatMoney(math.lineageAdditions[2])}`}
        />
        <MoneyPacket
          p0={[916, 352]}
          p1={[966, 352]}
          p2={[966, 386]}
          p3={[1016, 386]}
          packetProgress={s3TaxPacket}
          color="#FFAA1D"
          amountLabel={`-${formatMoney(math.taxAmount)}`}
        />
        <MoneyPacket
          p0={[916, 398]}
          p1={[966, 398]}
          p2={[966, 568]}
          p3={[1016, 568]}
          packetProgress={s3FeePacket}
          color="#3867F4"
          amountLabel={formatMoney(math.consumptionTotal)}
        />
        <MoneyPacket
          p0={[916, 306]}
          p1={[966, 306]}
          p2={[966, 194]}
          p3={[1016, 194]}
          packetProgress={s4Packet}
          color="#0052FF"
          amountLabel={`-${formatMoney(math.netCustomerPayout)}`}
        />
      </svg>

      {/* LEFT COLUMN: Invoice #INV-2048 */}
      <div
        style={{
          ...cardStyle,
          position: 'absolute',
          left: 60,
          top: 108,
          width: 364,
          height: 296,
          borderColor: s1Wire > 0.2 ? '#0052FF' : '#EAE9E4',
          padding: '16px 18px 14px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <EightSpokeAsterisk size={12} color="#4B7BF5" />
            <span style={{ fontSize: 11.5, fontWeight: 500, color: '#4B68B8', letterSpacing: '-0.005em' }}>
              FX invoicing flow generated by Zipfy
            </span>
          </div>

          <div style={{ marginTop: 5, fontSize: 17, fontWeight: 600, color: '#181816', letterSpacing: '-0.015em' }}>
            Invoice #INV-2048 · US Customer
          </div>

          <div style={{ marginTop: 7, display: 'flex', alignItems: 'center', gap: 7 }}>
            <div
              style={{
                width: 20,
                height: 20,
                borderRadius: 5,
                backgroundColor: '#F2F1ED',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 11.5,
                fontWeight: 600,
                color: '#262624',
              }}
            >
              $
            </div>
            <span style={{ fontSize: 12.5, fontWeight: 500, color: '#57554F' }}>
              USD Billing · US ACH &amp; Wire Settlement
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 3.5,
            fontSize: 12.5,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#262624' }}>Customer billed (USD):</span>
            <span style={{ color: '#787772' }}>$12,500.00</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#262624' }}>Zipfy fee (0.79%):</span>
            <span style={{ color: '#787772' }}>$98.75</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#262624' }}>Exchange fees (0.81%):</span>
            <span style={{ color: '#787772' }}>$101.25</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#262624' }}>Net settled to balance:</span>
            <span style={{ color: '#0052FF', fontWeight: 600 }}>{formatMoney(params.invoiceAmount)}</span>
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#F6F5F2',
            borderRadius: 9,
            height: 66,
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: 190,
              height: 56,
              backgroundColor: '#FFFFFF',
              borderRadius: '7px 7px 0 0',
              boxShadow: '0 -2px 8px rgba(0, 0, 0, 0.04)',
              padding: '7px 12px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 8.5, fontWeight: 600, color: '#262624' }}>US INVOICE #2048</span>
              <span style={{ fontSize: 7.5, fontWeight: 500, color: '#0052FF' }}>ACH Ready</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ width: 64, height: 3.5, borderRadius: 2, backgroundColor: '#EFECE6' }} />
                <div style={{ width: 24, height: 3.5, borderRadius: 2, backgroundColor: '#EFECE6' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ width: 48, height: 3.5, borderRadius: 2, backgroundColor: '#EFECE6' }} />
                <div style={{ width: 18, height: 3.5, borderRadius: 2, backgroundColor: '#EFECE6' }} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontVariantNumeric: 'tabular-nums' }}>
              <span style={{ fontSize: 8.5, color: '#57554F' }}>Amount due</span>
              <span style={{ fontSize: 8.5, color: '#1C1C1A', fontWeight: 600 }}>$12,500.00</span>
            </div>
          </div>
        </div>
      </div>

      {/* Contract (Auto-allocate taxes only) + Distribute the funds of */}
      <div
        style={{
          ...cardStyle,
          position: 'absolute',
          left: 60,
          top: 428,
          width: 364,
          height: 356,
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: wfReveal,
        }}
      >
        <div style={{ position: 'relative' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#57554F', marginBottom: 8 }}>
            Contract
          </div>
          <div
            style={{
              backgroundColor: '#F9F9F7',
              border: '1px solid #EAE9E4',
              borderRadius: 8,
              padding: '8px 11px',
            }}
          >
            <div style={{ fontSize: 12.5, fontWeight: 600 }}>&lsquo;Marketplace contract&rsquo;</div>
            <div style={{ fontSize: 11, color: '#787772', marginTop: 1 }}>
              {formatMoney(params.invoiceAmount)} settlement flow
            </div>
          </div>

          <svg
            width={24}
            height={44}
            style={{ position: 'absolute', left: 4, top: 72, pointerEvents: 'none' }}
          >
            <path d="M 4 0 V 20 Q 4 26 10 26 H 19" fill="none" stroke={taxToggleActive ? '#3867F4' : '#C9C7BF'} strokeWidth={1.4} />
            <path d="M 16 23 L 20 26 L 16 29" fill="none" stroke={taxToggleActive ? '#3867F4' : '#C9C7BF'} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
          </svg>

          <div style={{ marginTop: 10, paddingLeft: 24 }}>
            <div
              style={{
                border: `1px solid ${taxToggleActive && s3TaxWire > 0.1 ? '#3867F4' : taxToggleActive ? '#93B4FA' : '#EAE9E4'}`,
                backgroundColor: taxToggleActive ? '#F7F9FF' : '#FFFFFF',
                borderRadius: 8,
                padding: '8px 10px',
                display: 'flex',
                alignItems: 'center',
                gap: 9,
              }}
            >
              <TogglePill active={taxToggleActive} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#181816' }}>
                  Auto-allocate taxes
                </div>
                <div style={{ fontSize: 10, color: '#787772', marginTop: 1 }}>
                  Apply auto-taxes after each transaction
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid #F3F2EE', paddingTop: 8, position: 'relative' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#57554F', marginBottom: 5 }}>
            Distribute the funds of
          </div>
          <div
            style={{
              border: '1px solid #EAE9E4',
              borderRadius: 7,
              padding: '5px 10px',
              marginBottom: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 600 }}>Revenue</div>
              <div style={{ color: '#787772', fontSize: 10, fontVariantNumeric: 'tabular-nums' }}>
                {formatMoney(params.invoiceAmount)} / Invoice #INV-2048
              </div>
            </div>
            <ChevronDown />
          </div>

          <svg
            width={320}
            height={102}
            style={{ position: 'absolute', left: 12, bottom: 4, pointerEvents: 'none' }}
          >
            <path d="M 8 0 V 79 Q 8 85 14 85 H 26" fill="none" stroke="#C9C7BF" strokeWidth={1.3} />
            <path d="M 8 10 Q 8 16 14 16 H 26" fill="none" stroke="#C9C7BF" strokeWidth={1.3} />
            <path d="M 8 44 Q 8 50 14 50 H 26" fill="none" stroke="#C9C7BF" strokeWidth={1.3} />
            <path d="M 102 16 H 116" fill="none" stroke="#C9C7BF" strokeWidth={1.3} />
            <path d="M 102 50 H 116" fill="none" stroke="#C9C7BF" strokeWidth={1.3} />
            <path d="M 102 85 H 116" fill="none" stroke="#C9C7BF" strokeWidth={1.3} />
          </svg>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingLeft: 38 }}>
            {[
              {
                pct: 'Usage-based',
                name: 'Platform Consumption',
                detail: `${formatMoney(math.consumptionTotal)} / Checking ••4817`,
              },
              {
                pct: `${params.taxRatePct} %`,
                name: 'Taxes',
                detail: `${formatMoney(math.taxAmount)} / Savings ••9012`,
              },
              {
                pct: `${params.platformFeePct} %`,
                name: 'Platform Fee',
                detail: `${formatMoney(math.platformFeeAmount)} / Retained`,
              },
            ].map((item) => (
              <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    width: 76,
                    height: 29,
                    borderRadius: 6,
                    border: '1px solid #EAE9E4',
                    backgroundColor: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                    flexShrink: 0,
                  }}
                >
                  {item.pct}
                </div>
                <div
                  style={{
                    flex: 1,
                    border: '1px solid #EAE9E4',
                    borderRadius: 7,
                    padding: '4px 9px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, lineHeight: 1.2 }}>{item.name}</div>
                    <div style={{ fontSize: 9.5, color: '#787772', fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}>
                      {item.detail}
                    </div>
                  </div>
                  <ChevronDown />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CENTER COLUMN: Marketplace Account */}
      <div
        style={{
          ...cardStyle,
          position: 'absolute',
          left: 524,
          top: 108,
          width: 392,
          height: 486,
          borderColor: s4Fill > 0.9 ? '#0052FF' : '#EAE9E4',
          padding: '18px 20px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: wfReveal,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                backgroundColor: '#F4F3EE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <BankColumnsIcon />
            </div>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                backgroundColor: '#F1F0EB',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 11,
                fontWeight: 600,
                color: '#57554F',
              }}
            >
              EM
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Marketplace Account</div>
              <div style={{ fontSize: 11.5, color: '#787772' }}>Ex. Marketplace • Primary Operating</div>
            </div>
          </div>

          <div
            style={{
              marginTop: 14,
              paddingBottom: 12,
              borderBottom: '1px solid #F3F2EE',
              fontSize: 23,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            Balance: {formatMoney(marketplaceBalance)}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            fontSize: 12,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {[
            { k: 'account_number', mono: true, v: '•••• 8241', color: '#181816', ready: true },
            { k: 'routing_number', mono: true, v: '021000021', color: '#181816', ready: true },
            { k: 'Opening Balance', mono: false, v: formatMoney(params.openingBalance), color: '#181816', ready: true, dividerTop: true },
            {
              k: 'Incoming Invoice',
              mono: false,
              v: `+${formatMoney(params.invoiceAmount * s1Credit)}`,
              color: '#0052FF',
              ready: s1Credit > 0.05,
              bold: true,
            },
            {
              k: 'New Account Balance',
              mono: false,
              v: formatMoney(params.openingBalance + params.invoiceAmount * s1Credit),
              color: '#181816',
              ready: s1Credit > 0.05,
              bold: true,
              dividerTop: true,
            },
            {
              k: `Platform Fee (${params.platformFeePct}%)`,
              mono: false,
              v: `${formatMoney(math.platformFeeAmount)} retained`,
              color: '#3867F4',
              ready: s2LineageFill > 0.05,
            },
            {
              k: 'Platform Consumption',
              mono: false,
              v: `${formatMoney(math.consumptionTotal)} retained`,
              color: '#3867F4',
              ready: s3FeeFill > 0.05,
            },
            {
              k: `Auto Taxes (${params.taxRatePct}%)`,
              mono: false,
              v: `-${formatMoney(math.taxAmount * s3TaxFill)}`,
              color: '#D97706',
              ready: s3TaxFill > 0.05,
            },
            {
              k: 'Net Settled',
              mono: false,
              v: formatMoney(math.netCustomerPayout * s4Fill),
              color: '#0052FF',
              ready: s4Fill > 0.05,
              bold: true,
              dividerTop: true,
            },
            { k: 'currency', mono: true, v: 'USD', color: '#181816', ready: true },
            { k: 'account_type', mono: true, v: 'Checking (Operating)', color: '#181816', ready: true },
          ].map((row) => (
            <div
              key={row.k}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '5.5px 0',
                borderTop: row.dividerTop ? '1px solid #F3F2EE' : undefined,
              }}
            >
              <span
                style={{
                  color: row.bold ? '#181816' : '#787772',
                  fontWeight: row.bold ? 600 : 400,
                  fontFamily: row.mono ? MONO_FONT : undefined,
                  fontSize: row.mono ? 11.5 : 12,
                }}
              >
                {row.k}
              </span>
              {row.ready ? (
                <span style={{ color: row.color, fontWeight: row.bold ? 600 : 500 }}>{row.v}</span>
              ) : (
                <SkeletonBar width={54} />
              )}
            </div>
          ))}
        </div>

        <div
          style={{
            borderTop: '1px solid #F3F2EE',
            paddingTop: 9,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11.5,
            color: settledCount === 3 ? '#0052FF' : '#787772',
            fontWeight: 500,
          }}
        >
          <span
            style={{
              width: 6.5,
              height: 6.5,
              borderRadius: 9999,
              backgroundColor: settledCount === 3 ? '#0052FF' : '#C5C2B8',
            }}
          />
          {settledCount} of 3 accounts settled
        </div>
      </div>

      {/* Bottom Center: Fund Lineage */}
      <div
        style={{
          ...cardStyle,
          position: 'absolute',
          left: 502,
          top: 650,
          width: 436,
          height: 134,
          borderColor: s2LineageFill > 0.9 ? '#3867F4' : '#EAE9E4',
          padding: '12px 15px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: wfReveal,
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 600, color: '#181816', fontVariantNumeric: 'tabular-nums' }}>
          Fund Lineage (Source Breakdown of {formatMoney(lineageTotal)})
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 9 }}>
          {[
            { label: 'Savings', acct: 'Checking ••4817', bal: lineage1, color: '#3867F4' },
            { label: 'Bank A', acct: 'Checking ••8576', bal: lineage2, color: '#181816' },
            { label: 'Bank B', acct: 'Savings ••1209', bal: lineage3, color: '#F97316' },
          ].map((src) => (
            <div
              key={src.label}
              style={{
                backgroundColor: '#F9F9F7',
                border: '1px solid #EAE9E4',
                borderRadius: 8,
                padding: '7px 9px',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {formatMoney(src.bal)}
              </div>
              <div style={{ marginTop: 3, display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600 }}>
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: 2,
                    backgroundColor: src.color,
                    display: 'inline-block',
                  }}
                />
                <span>{src.label}</span>
              </div>
              <div style={{ marginTop: 1, fontSize: 10, color: '#787772' }}>{src.acct}</div>
            </div>
          ))}
        </div>

        <div style={{ fontSize: 10.5, color: '#787772', fontVariantNumeric: 'tabular-nums' }}>
          Total funding: <strong style={{ color: '#181816' }}>{formatMoney(lineageTotal)}</strong>
        </div>
      </div>

      {/* RIGHT COLUMN: 3 Destination Accounts */}
      <div
        style={{
          ...cardStyle,
          position: 'absolute',
          left: 1016,
          top: 108,
          width: 364,
          height: 172,
          borderColor: s4Fill > 0.9 ? '#0052FF' : '#EAE9E4',
          padding: '16px 18px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: wfReveal,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: 7, backgroundColor: '#F4F3EE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <UsersIcon color={s4Fill > 0.9 ? '#0052FF' : '#57554F'} />
          </div>
          <span style={{ fontSize: 14, fontWeight: 600 }}>Customer Payout Account</span>
        </div>

        <div style={{ fontVariantNumeric: 'tabular-nums' }}>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>
            {formatMoney(customerPayoutBal)}
          </div>
          <div style={{ fontSize: 11.5, color: '#787772', marginTop: 2 }}>
            Net Settled Payout (after fees &amp; usage-based)
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#787772', borderTop: '1px solid #F3F2EE', paddingTop: 8 }}>
          <span>USD Checking ••7150</span>
          <span style={{ color: s4Fill > 0.9 ? '#0052FF' : '#787772', fontWeight: 600 }}>
            Status: {s4Fill > 0.9 ? 'Distributed' : s4Wire > 0.2 ? 'Wiring...' : 'Pending'}
          </span>
        </div>
      </div>

      <div
        style={{
          ...cardStyle,
          position: 'absolute',
          left: 1016,
          top: 300,
          width: 364,
          height: 172,
          borderColor: s3TaxFill > 0.9 ? '#FFAA1D' : '#EAE9E4',
          padding: '16px 18px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: wfReveal,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: 7, backgroundColor: '#F4F3EE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <BankColumnsIcon color={s3TaxFill > 0.9 ? '#D97706' : '#57554F'} />
          </div>
          <span style={{ fontSize: 14, fontWeight: 600 }}>Tax Reserve Account</span>
        </div>

        <div style={{ fontVariantNumeric: 'tabular-nums' }}>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>
            {formatMoney(taxReserveBal)}
          </div>
          <div style={{ fontSize: 11.5, color: '#787772', marginTop: 2 }}>
            Auto Tax ({params.taxRatePct.toFixed(1)}%)
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#787772', borderTop: '1px solid #F3F2EE', paddingTop: 8 }}>
          <span>Global FX Ledger ••9012</span>
          <span style={{ color: s3TaxFill > 0.9 ? '#D97706' : '#787772', fontWeight: 600 }}>
            Status: {s3TaxFill > 0.9 ? 'Reserved' : s3TaxWire > 0.2 ? 'Allocating...' : 'Pending'}
          </span>
        </div>
      </div>

      <div
        style={{
          ...cardStyle,
          position: 'absolute',
          left: 1016,
          top: 492,
          width: 364,
          height: 292,
          borderColor: s3FeeFill > 0.9 ? '#3867F4' : '#EAE9E4',
          padding: '16px 18px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: wfReveal,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: 7, backgroundColor: '#F4F3EE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CardIcon color={s3FeeFill > 0.9 ? '#3867F4' : '#57554F'} />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Platform Consumption</div>
            <div style={{ fontSize: 11, color: '#787772' }}>Usage-Based Billing ••4817</div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontVariantNumeric: 'tabular-nums' }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>
              {formatMoney(platformConsumptionBal)}
            </div>
            <div style={{ fontSize: 11, color: '#787772' }}>Usage-Based Consumption</div>
          </div>
          <span style={{ fontSize: 11.5, color: s3FeeFill > 0.9 ? '#3867F4' : '#787772', fontWeight: 600 }}>
            Status: {s3FeeFill > 0.9 ? 'Allocated' : s3FeeWire > 0.2 ? 'Allocating...' : 'Pending'}
          </span>
        </div>

        <div style={{ borderTop: '1px solid #F3F2EE', paddingTop: 8, fontSize: 11.5, fontVariantNumeric: 'tabular-nums' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#787772', fontWeight: 600, marginBottom: 4 }}>
            <span>Usage type</span>
            <span>Usage-based</span>
          </div>
          {[
            { k: 'events', v: formatMoney(params.usageCosts.events) },
            { k: 'tokens', v: formatMoney(params.usageCosts.tokens) },
            { k: 'storage', v: formatMoney(params.usageCosts.storage) },
          ].map((item) => (
            <div key={item.k} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', color: '#57554F' }}>
              <span>{item.k}</span>
              <span>{s3FeeFill > 0.05 ? item.v : '—'}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #F3F2EE', marginTop: 4, paddingTop: 5, fontWeight: 700 }}>
            <span>Total</span>
            <span>{formatMoney(platformConsumptionBal)}</span>
          </div>
        </div>
      </div>

      {/* Bottom-Right Canvas Hint */}
      <div
        style={{
          position: 'absolute',
          right: 32,
          bottom: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 11,
          fontFamily: MONO_FONT,
          color: '#57554F',
          opacity: wfReveal,
        }}
      >
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: 2,
            border: '1.3px solid #57554F',
            display: 'inline-block',
          }}
        />
        drag to connect
      </div>
    </div>
  );
};
