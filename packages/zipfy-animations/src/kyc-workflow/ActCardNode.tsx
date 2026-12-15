'use client';

import type { Node, NodeProps } from '@xyflow/react';
import { Handle, Position } from '@xyflow/react';
import type { ISheetObject } from '@theatre/core';
import { Check, Columns2, Flag, Mail, Sparkles, Ticket, User } from 'lucide-react';
import { useTheatreValues } from './useTheatreValues';

export type ActRowIcon =
  | 'mail'
  | 'ticket'
  | 'sparklePlus'
  | 'user'
  | 'sparkles'
  | 'splitCard';

export type ActCardNodeData = {
  theatreObj: ISheetObject<any>;
  enterKey: string;
  checkKeys: [string, string, string];
  variant: 'approved' | 'flagged';
  title: string;
  items: Array<{
    icon: ActRowIcon;
    label: string;
  }>;
};

export type ActCardNodeType = Node<ActCardNodeData, 'actCard'>;

function renderRowIcon(icon: ActRowIcon) {
  const props = { size: 16, strokeWidth: 1.8 };
  switch (icon) {
    case 'mail':
      return <Mail {...props} />;
    case 'ticket':
      return <Ticket {...props} />;
    case 'sparklePlus':
      return (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9L11 3z" />
          <path d="M19 15v6" />
          <path d="M16 18h6" />
        </svg>
      );
    case 'user':
      return <User {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'splitCard':
      return <Columns2 {...props} />;
  }
}

function popScale(p: number): number {
  if (p <= 0) return 0.6;
  if (p < 0.7) {
    const t = p / 0.7;
    return 0.6 + (1.08 - 0.6) * (1 - Math.pow(1 - t, 2));
  }
  const t = (p - 0.7) / 0.3;
  return 1.08 - 0.08 * t;
}

export function ActCardNode({ data }: NodeProps<ActCardNodeType>) {
  const vals = useTheatreValues(data.theatreObj);
  const enter = Math.max(0, Math.min(1, Number(vals[data.enterKey] ?? 1)));

  return (
    <div className="zipfy-kyc-act-card" style={{ opacity: enter }}>
      <Handle type="target" position={Position.Top} className="zipfy-kyc-hidden-handle" />

      <div className="zipfy-kyc-act-header">
        <div
          className={`zipfy-kyc-act-badge zipfy-kyc-act-badge--${
            data.variant === 'approved' ? 'approved' : 'flagged'
          }`}
        >
          {data.variant === 'approved' ? (
            <Check size={18} strokeWidth={2.8} />
          ) : (
            <Flag size={17} strokeWidth={2.2} />
          )}
        </div>
        <h3 className="zipfy-kyc-act-title">{data.title}</h3>
      </div>

      <ul className="zipfy-kyc-act-list">
        {data.items.map((item, idx) => {
          const p = Math.max(0, Math.min(1, Number(vals[data.checkKeys[idx]] ?? 0)));
          const scale = popScale(p);
          const checkOpacity = Math.min(1, p * 3.5);
          return (
            <li key={item.label} className="zipfy-kyc-act-row">
              <span className="zipfy-kyc-row-left">
                <span className="zipfy-kyc-row-icon">{renderRowIcon(item.icon)}</span>
                <span className="zipfy-kyc-row-label">{item.label}</span>
              </span>
              <span className="zipfy-kyc-row-status">
                <span className="zipfy-kyc-row-placeholder" />
                <span
                  className="zipfy-kyc-row-check"
                  style={{
                    opacity: checkOpacity,
                    transform: `scale(${scale})`,
                  }}
                >
                  <Check size={11} strokeWidth={3.2} />
                </span>
              </span>
            </li>
          );
        })}
      </ul>

      <Handle type="source" position={Position.Bottom} className="zipfy-kyc-hidden-handle" />
    </div>
  );
}
