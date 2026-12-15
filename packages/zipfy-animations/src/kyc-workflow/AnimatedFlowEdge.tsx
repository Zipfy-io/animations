'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import type { Edge, EdgeProps } from '@xyflow/react';
import { getSmoothStepPath } from '@xyflow/react';
import type { ISheetObject } from '@theatre/core';
import { useTheatreValues } from './useTheatreValues';

export type AnimatedEdgeData = {
  theatreObj: ISheetObject<any>;
  propKey: string;
  borderRadius?: number;
  stepPosition?: number;
  range?: [number, number];
};

export type AnimatedEdgeType = Edge<AnimatedEdgeData, 'animated'>;

export function AnimatedFlowEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps<AnimatedEdgeType>) {
  const vals = useTheatreValues(data!.theatreObj);
  const raw = Math.max(0, Math.min(1, Number(vals[data!.propKey] ?? 0)));
  const [rStart, rEnd] = data?.range ?? [0, 1];
  const progress = Math.max(0, Math.min(1, (raw - rStart) / Math.max(0.0001, rEnd - rStart)));

  const [edgePath] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: data?.borderRadius ?? 20,
    stepPosition: data?.stepPosition ?? 0.5,
  });

  const pathRef = useRef<SVGPathElement>(null);
  const [totalLength, setTotalLength] = useState(0);

  useLayoutEffect(() => {
    if (pathRef.current) {
      setTotalLength(pathRef.current.getTotalLength());
    }
  }, [edgePath]);

  const dashArray = totalLength > 0 ? totalLength : 1;
  const dashOffset = totalLength > 0 ? totalLength * (1 - progress) : 1 - progress;

  return (
    <path
      ref={pathRef}
      d={edgePath}
      fill="none"
      stroke="rgba(62, 70, 212, 0.72)"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={totalLength > 0 ? undefined : 1}
      strokeDasharray={dashArray}
      strokeDashoffset={dashOffset}
      style={{ opacity: progress > 0.005 ? 1 : 0 }}
    />
  );
}
