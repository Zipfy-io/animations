'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ReactFlow, ReactFlowProvider, useReactFlow } from '@xyflow/react';
import { cameraTheatreObj, kycFlowSheet, kycProject } from './theatreEngine';
import { edgeTypes, initialEdges, initialNodes, nodeTypes } from './flowElements';
import { useTheatreValues } from './useTheatreValues';

export const KYC_WORKFLOW_DURATION_SEC = 22;

export interface PersonaKycWorkflowAnimationProps {
  /** Auto-play when visible in viewport (default: true) */
  autoPlay?: boolean;
  /** Loop continuously (default: true) */
  loop?: boolean;
  /** Stage height in px or CSS length (default: 580) */
  height?: number | string;
  className?: string;
  style?: React.CSSProperties;
}

function TopStepsBar() {
  const cam = useTheatreValues(cameraTheatreObj);
  const activeStep = Math.max(0, Math.min(1, Number(cam.activeStep ?? 0)));
  const barRef = useRef<HTMLElement>(null);
  const decideRef = useRef<HTMLSpanElement>(null);
  const actRef = useRef<HTMLSpanElement>(null);
  const [underline, setUnderline] = useState({ left: 0, width: 0 });

  useEffect(() => {
    const update = () => {
      const bar = barRef.current;
      const d = decideRef.current;
      const a = actRef.current;
      if (!bar || !d || !a) return;
      const barRect = bar.getBoundingClientRect();
      const dRect = d.getBoundingClientRect();
      const aRect = a.getBoundingClientRect();
      const left =
        (dRect.left - barRect.left) * (1 - activeStep) +
        (aRect.left - barRect.left) * activeStep;
      const width = dRect.width * (1 - activeStep) + aRect.width * activeStep;
      setUnderline({ left, width });
    };
    update();
    document.fonts?.ready.then(update);
    const ro = new ResizeObserver(update);
    if (barRef.current) ro.observe(barRef.current);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [activeStep]);

  const isAct = activeStep >= 0.5;

  return (
    <header ref={barRef} className="zipfy-kyc-steps-bar">
      <span className="zipfy-kyc-step-item">
        <em className="zipfy-kyc-step-num">1</em> Trigger
      </span>
      <span className="zipfy-kyc-step-item">
        <em className="zipfy-kyc-step-num">2</em> Consolidate
      </span>
      <span
        ref={decideRef}
        className={`zipfy-kyc-step-item ${!isAct ? 'zipfy-kyc-step-item--active' : ''}`}
      >
        <em className="zipfy-kyc-step-num">3</em> Decide
      </span>
      <span
        ref={actRef}
        className={`zipfy-kyc-step-item ${isAct ? 'zipfy-kyc-step-item--active' : ''}`}
      >
        <em className="zipfy-kyc-step-num">4</em> Act
      </span>
      {underline.width > 0 && (
        <span
          className="zipfy-kyc-step-underline"
          style={{
            transform: `translateX(${underline.left}px)`,
            width: `${underline.width}px`,
          }}
        />
      )}
    </header>
  );
}

const PersonaKycStage: React.FC<PersonaKycWorkflowAnimationProps> = ({
  autoPlay = true,
  loop = true,
  height = 580,
  className,
  style,
}) => {
  const shellRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const { setViewport } = useReactFlow();
  const [inView, setInView] = useState(true);

  const applyCamera = useCallback(
    (cam: typeof cameraTheatreObj.value) => {
      const el = boardRef.current;
      if (!el) return;
      const width = el.clientWidth;
      const h = el.clientHeight;
      if (width === 0 || h === 0) return;

      // Responsive zoom scaling so narrow viewports stay framed cleanly
      const responsiveScale = Math.min(1, width / 900);
      const effectiveZoom = cam.zoom * responsiveScale;

      setViewport({
        x: width / 2 - cam.x * effectiveZoom,
        y: h / 2 - cam.y * effectiveZoom,
        zoom: effectiveZoom,
      });
    },
    [setViewport]
  );

  useEffect(() => {
    applyCamera(cameraTheatreObj.value);
    const unsubscribe = cameraTheatreObj.onValuesChange(applyCamera);
    const ro = new ResizeObserver(() => applyCamera(cameraTheatreObj.value));
    if (boardRef.current) ro.observe(boardRef.current);
    return () => {
      unsubscribe();
      ro.disconnect();
    };
  }, [applyCamera]);

  useEffect(() => {
    const el = shellRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    if (!autoPlay || !inView) {
      kycFlowSheet.sequence.pause();
      return;
    }
    kycProject.ready.then(() => {
      if (!active) return;
      kycFlowSheet.sequence.play({
        iterationCount: loop ? Infinity : 1,
        range: [0, KYC_WORKFLOW_DURATION_SEC],
      });
    });
    return () => {
      active = false;
      kycFlowSheet.sequence.pause();
    };
  }, [autoPlay, inView, loop]);

  return (
    <div
      ref={shellRef}
      className={className ? `zipfy-kyc-shell ${className}` : 'zipfy-kyc-shell'}
      style={style}
    >
      <TopStepsBar />
      <div
        ref={boardRef}
        className="zipfy-kyc-board"
        style={{ height }}
      >
        <ReactFlow
          defaultNodes={initialNodes}
          defaultEdges={initialEdges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodeOrigin={[0.5, 0.5]}
          panOnDrag={false}
          zoomOnScroll={false}
          zoomOnPinch={false}
          zoomOnDoubleClick={false}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          minZoom={0.2}
          maxZoom={3}
          proOptions={{ hideAttribution: true }}
        />
        <div className="zipfy-kyc-bottom-mist" aria-hidden="true" />
      </div>
    </div>
  );
};

export const PersonaKycWorkflowAnimation: React.FC<PersonaKycWorkflowAnimationProps> = (
  props
) => (
  <ReactFlowProvider>
    <PersonaKycStage {...props} />
  </ReactFlowProvider>
);
