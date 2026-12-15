'use client';

import type { Node, NodeProps } from '@xyflow/react';
import { Handle, Position } from '@xyflow/react';
import type { ISheetObject } from '@theatre/core';
import { useTheatreValues } from './useTheatreValues';

export type ConditionNodeData = {
  theatreObj: ISheetObject<any>;
  field: string;
  fieldMono?: boolean;
  target: string;
  targetWidth: number;
};

export type ConditionNodeType = Node<ConditionNodeData, 'condition'>;

export function ConditionNode({ data }: NodeProps<ConditionNodeType>) {
  const vals = useTheatreValues(data.theatreObj);
  const cardEnter = Math.max(0, Math.min(1, Number(vals.cardEnter ?? 1)));
  const wordReveal = Math.max(0, Math.min(1, Number(vals.wordReveal ?? 1)));

  return (
    <div className="zipfy-kyc-cond-shell">
      <Handle type="target" position={Position.Top} className="zipfy-kyc-hidden-handle" />
      <div
        className="zipfy-kyc-cond-card"
        style={{
          opacity: cardEnter,
          transform: cardEnter < 0.999 ? `scale(${0.95 + 0.05 * cardEnter})` : undefined,
        }}
      >
        <span className="zipfy-kyc-op-pill">IF</span>
        <span
          className={
            data.fieldMono
              ? 'zipfy-kyc-cond-token zipfy-kyc-cond-token--mono'
              : 'zipfy-kyc-cond-token'
          }
        >
          {data.field}
        </span>
        <span className="zipfy-kyc-op-pill">IN</span>
        <span
          className="zipfy-kyc-word-slot"
          style={{
            width: `${wordReveal * data.targetWidth}px`,
            marginLeft: `${wordReveal * 12}px`,
            opacity: wordReveal,
          }}
        >
          <span
            className="zipfy-kyc-cond-token"
            style={{
              transform: `translateX(${(1 - wordReveal) * -8}px)`,
              display: 'inline-block',
            }}
          >
            {data.target}
          </span>
        </span>
      </div>
      <Handle type="source" position={Position.Bottom} className="zipfy-kyc-hidden-handle" />
    </div>
  );
}
