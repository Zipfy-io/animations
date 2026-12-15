'use client';

import type { Node, NodeProps } from '@xyflow/react';
import { Handle, Position } from '@xyflow/react';
import type { ISheetObject } from '@theatre/core';
import { useTheatreValues } from './useTheatreValues';

export type PillNodeData = {
  theatreObj: ISheetObject<any>;
  propKey: string;
  label: string;
};

export type PillNodeType = Node<PillNodeData, 'pill'>;

export function PillNode({ data }: NodeProps<PillNodeType>) {
  const vals = useTheatreValues(data.theatreObj);
  const enter = Math.max(0, Math.min(1, Number(vals[data.propKey] ?? 1)));

  return (
    <div className="zipfy-kyc-pill" style={{ opacity: enter }}>
      <Handle type="target" position={Position.Top} className="zipfy-kyc-hidden-handle" />
      <span>{data.label}</span>
      <Handle type="source" position={Position.Bottom} className="zipfy-kyc-hidden-handle" />
    </div>
  );
}
