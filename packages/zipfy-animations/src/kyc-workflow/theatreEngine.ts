'use client';

import { getProject, types, type ISheetObject } from '@theatre/core';
import savedState from './kyc-flow-state.json';

export const kycProject = getProject('Zipfy KYC Flow Animation', {
  state: savedState,
});

export const kycFlowSheet = kycProject.sheet('Main Board');

export type CameraHudProps = {
  x: number;
  y: number;
  zoom: number;
  activeStep: number;
};

export type Stage1Props = {
  pillEnter: number;
  cardEnter: number;
  wordReveal: number;
  edgeDraw: number;
  branchesEnter: number;
};

export type Stage2Props = {
  transitEdge: number;
  pillEnter: number;
  cardEnter: number;
  wordReveal: number;
  edgeDraw: number;
  branchesEnter: number;
  leftBranchLight: number;
  rightBranchLight: number;
};

export type Stage3And4Props = {
  approvedEdge: number;
  approvedEnter: number;
  approvedCheck1: number;
  approvedCheck2: number;
  approvedCheck3: number;
  flaggedEdge: number;
  flaggedEnter: number;
  flaggedCheck1: number;
  flaggedCheck2: number;
  flaggedCheck3: number;
};

export const cameraTheatreObj: ISheetObject<CameraHudProps> = kycFlowSheet.object(
  'Camera & HUD',
  {
    x: types.number(0, { range: [-600, 700], nudgeMultiplier: 1 }),
    y: types.number(12, { range: [-200, 1400], nudgeMultiplier: 1 }),
    zoom: types.number(1.05, { range: [0.4, 2.2], nudgeMultiplier: 0.01 }),
    activeStep: types.number(0, { range: [0, 1], nudgeMultiplier: 0.01 }),
  }
) as unknown as ISheetObject<CameraHudProps>;

export const stage1Obj: ISheetObject<Stage1Props> = kycFlowSheet.object(
  'Stage 1: Blocklist',
  {
    pillEnter: types.number(1, { range: [0, 1] }),
    cardEnter: types.number(1, { range: [0, 1] }),
    wordReveal: types.number(1, { range: [0, 1] }),
    edgeDraw: types.number(1, { range: [0, 1] }),
    branchesEnter: types.number(1, { range: [0, 1] }),
  }
) as unknown as ISheetObject<Stage1Props>;

export const stage2Obj: ISheetObject<Stage2Props> = kycFlowSheet.object(
  'Stage 2: Watchlists',
  {
    transitEdge: types.number(0, { range: [0, 1] }),
    pillEnter: types.number(1, { range: [0, 1] }),
    cardEnter: types.number(1, { range: [0, 1] }),
    wordReveal: types.number(0, { range: [0, 1] }),
    edgeDraw: types.number(0, { range: [0, 1] }),
    branchesEnter: types.number(0, { range: [0, 1] }),
    leftBranchLight: types.number(0, { range: [0, 1] }),
    rightBranchLight: types.number(0, { range: [0, 1] }),
  }
) as unknown as ISheetObject<Stage2Props>;

export const stage3And4Obj: ISheetObject<Stage3And4Props> = kycFlowSheet.object(
  'Stage 3 & 4: Act Cards',
  {
    approvedEdge: types.number(0, { range: [0, 1] }),
    approvedEnter: types.number(1, { range: [0, 1] }),
    approvedCheck1: types.number(0, { range: [0, 1] }),
    approvedCheck2: types.number(0, { range: [0, 1] }),
    approvedCheck3: types.number(0, { range: [0, 1] }),
    flaggedEdge: types.number(0, { range: [0, 1] }),
    flaggedEnter: types.number(1, { range: [0, 1] }),
    flaggedCheck1: types.number(0, { range: [0, 1] }),
    flaggedCheck2: types.number(0, { range: [0, 1] }),
    flaggedCheck3: types.number(0, { range: [0, 1] }),
  }
) as unknown as ISheetObject<Stage3And4Props>;
