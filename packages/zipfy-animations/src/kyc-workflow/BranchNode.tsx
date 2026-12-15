'use client';

import type { Node, NodeProps } from '@xyflow/react';
import { Handle, Position } from '@xyflow/react';
import type { ISheetObject } from '@theatre/core';
import { Check, Flag, X } from 'lucide-react';
import { useTheatreValues } from './useTheatreValues';

export type BranchVariant = 'continue' | 'decline' | 'flag';

export type BranchNodeData = {
  theatreObj: ISheetObject<any>;
  propKey?: string;
  lightKey?: string;
  variant: BranchVariant;
  line1: string;
  line2Prefix?: string;
  line2Bold: string;
  dimmed?: boolean;
};

export type BranchNodeType = Node<BranchNodeData, 'branch'>;

export function BranchNode({ data }: NodeProps<BranchNodeType>) {
  const vals = useTheatreValues(data.theatreObj);
  const enter = Math.max(0, Math.min(1, Number(vals[data.propKey ?? 'branchesEnter'] ?? 1)));

  let baseOpacity = 1;
  if (data.dimmed) {
    baseOpacity = 0.45;
  } else if (data.lightKey) {
    const light = Math.max(0, Math.min(1, Number(vals[data.lightKey] ?? 0)));
    baseOpacity = 0.45 + 0.55 * light;
  }

  const iconEl =
    data.variant === 'continue' ? (
      <Check size={17} strokeWidth={2.8} />
    ) : data.variant === 'decline' ? (
      <X size={17} strokeWidth={2.8} />
    ) : (
      <Flag size={16} strokeWidth={2.2} />
    );

  return (
    <div
      className="zipfy-kyc-branch-card"
      style={{
        opacity: enter * baseOpacity,
        transform:
          enter < 0.999
            ? `translateY(${(1 - enter) * 10}px) scale(${0.95 + 0.05 * enter})`
            : undefined,
      }}
    >
      <Handle type="target" position={Position.Top} className="zipfy-kyc-hidden-handle" />
      <div className={`zipfy-kyc-branch-icon zipfy-kyc-branch-icon--${data.variant}`}>
        {iconEl}
      </div>
      <div className="zipfy-kyc-branch-copy">
        <div className="zipfy-kyc-branch-line1">{data.line1}</div>
        <div className="zipfy-kyc-branch-line2">
          {data.line2Prefix && <span>{data.line2Prefix}</span>}
          <strong>{data.line2Bold}</strong>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="zipfy-kyc-hidden-handle" />
    </div>
  );
}
