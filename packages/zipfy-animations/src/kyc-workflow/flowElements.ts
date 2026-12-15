'use client';

import type { EdgeTypes, NodeTypes } from '@xyflow/react';
import { stage1Obj, stage2Obj, stage3And4Obj } from './theatreEngine';
import { ConditionNode, type ConditionNodeType } from './ConditionNode';
import { PillNode, type PillNodeType } from './PillNode';
import { BranchNode, type BranchNodeType } from './BranchNode';
import { ActCardNode, type ActCardNodeType } from './ActCardNode';
import { AnimatedFlowEdge, type AnimatedEdgeType } from './AnimatedFlowEdge';

export type KycFlowNode =
  | PillNodeType
  | ConditionNodeType
  | BranchNodeType
  | ActCardNodeType;

export const nodeTypes: NodeTypes = {
  pill: PillNode,
  condition: ConditionNode,
  branch: BranchNode,
  actCard: ActCardNode,
};

export const edgeTypes: EdgeTypes = {
  animated: AnimatedFlowEdge,
};

export const initialNodes: KycFlowNode[] = [
  {
    id: 's1-pill',
    type: 'pill',
    position: { x: 0, y: -102 },
    data: {
      theatreObj: stage1Obj,
      propKey: 'pillEnter',
      label: 'Check against blocklists',
    },
  },
  {
    id: 's1-cond',
    type: 'condition',
    position: { x: 0, y: -32 },
    data: {
      theatreObj: stage1Obj,
      field: 'ip_address',
      fieldMono: true,
      target: 'Blocklist',
      targetWidth: 68,
    },
  },
  {
    id: 's1-continue',
    type: 'branch',
    position: { x: -135, y: 112 },
    data: {
      theatreObj: stage1Obj,
      propKey: 'branchesEnter',
      variant: 'continue',
      line1: 'Continue if',
      line2Bold: 'no match',
    },
  },
  {
    id: 's1-decline',
    type: 'branch',
    position: { x: 135, y: 112 },
    data: {
      theatreObj: stage1Obj,
      propKey: 'branchesEnter',
      variant: 'decline',
      line1: 'Decline if',
      line2Bold: 'match found',
      dimmed: true,
    },
  },
  {
    id: 's2-pill',
    type: 'pill',
    position: { x: -135, y: 416 },
    data: {
      theatreObj: stage2Obj,
      propKey: 'pillEnter',
      label: 'Screen for watchlist hits',
    },
  },
  {
    id: 's2-cond',
    type: 'condition',
    position: { x: -135, y: 482 },
    data: {
      theatreObj: stage2Obj,
      field: 'name',
      fieldMono: false,
      target: 'Watchlists',
      targetWidth: 80,
    },
  },
  {
    id: 's2-continue',
    type: 'branch',
    position: { x: -270, y: 626 },
    data: {
      theatreObj: stage2Obj,
      propKey: 'branchesEnter',
      lightKey: 'leftBranchLight',
      variant: 'continue',
      line1: 'Continue if',
      line2Bold: 'no hits',
    },
  },
  {
    id: 's2-flag',
    type: 'branch',
    position: { x: 0, y: 626 },
    data: {
      theatreObj: stage2Obj,
      propKey: 'branchesEnter',
      lightKey: 'rightBranchLight',
      variant: 'flag',
      line1: 'Flag for review',
      line2Bold: 'if there is a hit',
    },
  },
  {
    id: 's3-pill',
    type: 'pill',
    position: { x: -270, y: 924 },
    data: {
      theatreObj: stage3And4Obj,
      propKey: 'approvedEnter',
      label: 'Automate follow-ups',
    },
  },
  {
    id: 's3-act',
    type: 'actCard',
    position: { x: -270, y: 1066 },
    data: {
      theatreObj: stage3And4Obj,
      enterKey: 'approvedEnter',
      checkKeys: ['approvedCheck1', 'approvedCheck2', 'approvedCheck3'],
      variant: 'approved',
      title: 'Approved',
      items: [
        { icon: 'mail', label: 'Send applicant email' },
        { icon: 'ticket', label: 'Resolve a Zendesk ticket' },
        { icon: 'sparklePlus', label: 'Update CRM' },
      ],
    },
  },
  {
    id: 's4-pill',
    type: 'pill',
    position: { x: 410, y: 924 },
    data: {
      theatreObj: stage3And4Obj,
      propKey: 'flaggedEnter',
      label: 'Streamline reviews',
    },
  },
  {
    id: 's4-act',
    type: 'actCard',
    position: { x: 410, y: 1066 },
    data: {
      theatreObj: stage3And4Obj,
      enterKey: 'flaggedEnter',
      checkKeys: ['flaggedCheck1', 'flaggedCheck2', 'flaggedCheck3'],
      variant: 'flagged',
      title: 'Flagged for review',
      items: [
        { icon: 'user', label: 'Open a case' },
        { icon: 'sparkles', label: 'Send Slack to #applicant-review' },
        { icon: 'splitCard', label: 'Assign case reviewer and SLA' },
      ],
    },
  },
];

export const initialEdges: AnimatedEdgeType[] = [
  {
    id: 'e-s1-left',
    source: 's1-cond',
    target: 's1-continue',
    type: 'animated',
    data: { theatreObj: stage1Obj, propKey: 'edgeDraw', borderRadius: 20 },
  },
  {
    id: 'e-s1-right',
    source: 's1-cond',
    target: 's1-decline',
    type: 'animated',
    data: { theatreObj: stage1Obj, propKey: 'edgeDraw', borderRadius: 20 },
  },
  {
    id: 'e-transit-1-2',
    source: 's1-continue',
    target: 's2-pill',
    type: 'animated',
    data: { theatreObj: stage2Obj, propKey: 'transitEdge', borderRadius: 20, range: [0, 0.85] },
  },
  {
    id: 'e-s2-pill-cond',
    source: 's2-pill',
    target: 's2-cond',
    type: 'animated',
    data: { theatreObj: stage2Obj, propKey: 'transitEdge', borderRadius: 20, range: [0.85, 1] },
  },
  {
    id: 'e-s2-left',
    source: 's2-cond',
    target: 's2-continue',
    type: 'animated',
    data: { theatreObj: stage2Obj, propKey: 'edgeDraw', borderRadius: 20 },
  },
  {
    id: 'e-s2-right',
    source: 's2-cond',
    target: 's2-flag',
    type: 'animated',
    data: { theatreObj: stage2Obj, propKey: 'edgeDraw', borderRadius: 20 },
  },
  {
    id: 'e-s2-to-s3-pill',
    source: 's2-continue',
    target: 's3-pill',
    type: 'animated',
    data: { theatreObj: stage3And4Obj, propKey: 'approvedEdge', borderRadius: 20, range: [0, 0.85] },
  },
  {
    id: 'e-s3-pill-card',
    source: 's3-pill',
    target: 's3-act',
    type: 'animated',
    data: { theatreObj: stage3And4Obj, propKey: 'approvedEdge', borderRadius: 20, range: [0.85, 1] },
  },
  {
    id: 'e-s2-to-s4-pill',
    source: 's2-flag',
    target: 's4-pill',
    type: 'animated',
    data: {
      theatreObj: stage3And4Obj,
      propKey: 'flaggedEdge',
      borderRadius: 20,
      stepPosition: 0.62,
      range: [0, 0.9],
    },
  },
  {
    id: 'e-s4-pill-card',
    source: 's4-pill',
    target: 's4-act',
    type: 'animated',
    data: { theatreObj: stage3And4Obj, propKey: 'flaggedEdge', borderRadius: 20, range: [0.9, 1] },
  },
];
