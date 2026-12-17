export interface MarketplaceUsageCosts {
  events: number;
  tokens: number;
  storage: number;
}

export interface MarketplaceSettlementParams {
  openingBalance: number;
  invoiceAmount: number;
  taxRatePct: number;
  platformFeePct: number;
  usageCosts: MarketplaceUsageCosts;
  lineageRatios: [number, number, number];
}

export interface MarketplaceSettlementResult {
  params: MarketplaceSettlementParams;
  taxAmount: number;
  platformFeeAmount: number;
  consumptionTotal: number;
  totalRetained: number;
  netCustomerPayout: number;
  newAccountBalance: number;
  closingBalance: number;
  lineageBase: [number, number, number];
  lineageAdditions: [number, number, number];
  lineageFinal: [number, number, number];
}

export const DEFAULT_MARKETPLACE_SETTLEMENT_PARAMS: MarketplaceSettlementParams = {
  openingBalance: 100000.0,
  invoiceAmount: 12464.0,
  taxRatePct: 15,
  platformFeePct: 5,
  usageCosts: {
    events: 32.5,
    tokens: 40.04,
    storage: 25.0,
  },
  lineageRatios: [0.1, 0.5, 0.4],
};

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function formatMoney(val: number): string {
  return (
    "$" +
    val.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function calculateMarketplaceSettlement(
  overrides: Partial<MarketplaceSettlementParams> = {},
): MarketplaceSettlementResult {
  const params: MarketplaceSettlementParams = {
    ...DEFAULT_MARKETPLACE_SETTLEMENT_PARAMS,
    ...overrides,
    usageCosts: {
      ...DEFAULT_MARKETPLACE_SETTLEMENT_PARAMS.usageCosts,
      ...(overrides.usageCosts ?? {}),
    },
    lineageRatios:
      overrides.lineageRatios ?? DEFAULT_MARKETPLACE_SETTLEMENT_PARAMS.lineageRatios,
  };

  const taxAmount = round2(params.invoiceAmount * (params.taxRatePct / 100));
  const platformFeeAmount = round2(
    params.invoiceAmount * (params.platformFeePct / 100),
  );
  const consumptionTotal = round2(
    params.usageCosts.events + params.usageCosts.tokens + params.usageCosts.storage,
  );
  const totalRetained = round2(platformFeeAmount + consumptionTotal);
  const netCustomerPayout = round2(
    params.invoiceAmount - taxAmount - totalRetained,
  );
  const newAccountBalance = round2(params.openingBalance + params.invoiceAmount);
  const closingBalance = round2(params.openingBalance + totalRetained);

  const [r0, r1] = params.lineageRatios;
  const base0 = round2(params.openingBalance * r0);
  const base1 = round2(params.openingBalance * r1);
  const base2 = round2(params.openingBalance - base0 - base1);

  const add0 = round2(totalRetained * r0);
  const add1 = round2(totalRetained * r1);
  const add2 = round2(totalRetained - add0 - add1);

  return {
    params,
    taxAmount,
    platformFeeAmount,
    consumptionTotal,
    totalRetained,
    netCustomerPayout,
    newAccountBalance,
    closingBalance,
    lineageBase: [base0, base1, base2],
    lineageAdditions: [add0, add1, add2],
    lineageFinal: [round2(base0 + add0), round2(base1 + add1), round2(base2 + add2)],
  };
}
