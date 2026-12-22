export type DemoStep = 'marketplace' | 'swap' | 'expand' | 'customize';

export type ThemeId =
  | 'zipfy-default'
  | 'mercury-dark'
  | 'mocha-light'
  | 'mocha-dark'
  | 'wise-emerald';

export type ThemeLayout = 'classic' | 'editorial' | 'pill';

export type SourceCurrency = 'USD' | 'EUR' | 'GBP' | 'AUD';

export type PaymentRailId =
  | 'usd-ach'
  | 'usd-wire'
  | 'sepa'
  | 'pix'
  | 'ted';

export type AutoTaxMode = 'control' | 'tax-customer' | 'auto-reserve';

export interface InvoiceFormState {
  sourceCurrency: SourceCurrency;
  sourceAmount: number;
  autoTaxMode?: AutoTaxMode;
  taxRate?: number;
  invoiceDate: string;
  dueDate: string;
  repeatInvoice: boolean;
  repeatFrequency: 'Monthly' | 'Bi-weekly' | 'Quarterly';
  payerMemo: string;
  attachmentName: string | null;
  acceptCreditCard: boolean;
  acceptInstantDebit: boolean;
  selectedRail: PaymentRailId;
  clientName: string;
  clientEmail: string;
  clientCompany: string;
  brlBankName: string;
  brlAccountSummary: string;
  referenceMemo: string;
  fxNatureCode: string;
  emailRecipients: string[];
  invoiceSent: boolean;
}

export const CURRENCY_SYMBOLS: Record<SourceCurrency, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  AUD: 'A$',
};

export const FX_RATES_TO_BRL: Record<SourceCurrency, number> = {
  USD: 5.842,
  EUR: 6.185,
  GBP: 7.364,
  AUD: 3.741,
};

export interface FxSettlementBreakdown {
  fxRate: number;
  zipfyFee: number;
  exchangeFee: number;
  settledToBalance: number;
  platformFee: number;
  platformConsumption: number;
  autoTaxes: number;
  /** @deprecated kept for backwards compatibility; equals zipfyFee + exchangeFee */
  collectionFee: number;
  totalFees: number;
  netConverted: number;
  brlAmount: number;
}

export const ZIPFY_FEE_RATE = 0.0079; // 0.79%
export const EXCHANGE_FEE_RATE = 0.0081; // 0.81%
export const PLATFORM_FEE_RATE = 0.05; // 5% of settled balance
export const AUTO_TAX_RATE = 0.15; // 15% of settled balance
export const PLATFORM_CONSUMPTION_USD = 97.54; // 32.50 + 40.04 + 25.00

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateFxSettlement(
  sourceAmount: number,
  sourceCurrency: SourceCurrency,
  autoTaxMode?: AutoTaxMode,
  customTaxRate?: number,
): FxSettlementBreakdown {
  const safeSource =
    Number.isFinite(sourceAmount) && sourceAmount > 0 ? sourceAmount : 0;
  const fxRate = FX_RATES_TO_BRL[sourceCurrency];

  const zipfyFee = round2(safeSource * ZIPFY_FEE_RATE);
  const exchangeFee = round2(safeSource * EXCHANGE_FEE_RATE);
  const collectionFee = round2(zipfyFee + exchangeFee);
  const settledToBalance = Math.max(0, round2(safeSource - collectionFee));

  const platformFee = round2(settledToBalance * PLATFORM_FEE_RATE);
  const platformConsumption = safeSource > 0 ? PLATFORM_CONSUMPTION_USD : 0;
  const effectiveTaxRate =
    autoTaxMode === 'control'
      ? 0
      : typeof customTaxRate === 'number'
        ? customTaxRate
        : AUTO_TAX_RATE;
  const autoTaxes =
    autoTaxMode === 'tax-customer'
      ? round2(safeSource * effectiveTaxRate)
      : round2(settledToBalance * effectiveTaxRate);

  const deductedTaxes = autoTaxMode === 'tax-customer' ? 0 : autoTaxes;
  const totalFees = round2(
    collectionFee + platformFee + platformConsumption + deductedTaxes,
  );
  const netConverted = Math.max(0, round2(safeSource - totalFees));

  const netCents = Math.round(netConverted * 100);
  const rateScaled = Math.round(fxRate * 10000);
  const brlAmount = Math.round((netCents * rateScaled) / 10000) / 100;

  return {
    fxRate,
    zipfyFee,
    exchangeFee,
    settledToBalance,
    platformFee,
    platformConsumption,
    autoTaxes,
    collectionFee,
    totalFees,
    netConverted,
    brlAmount,
  };
}

export function invertBrlToSourceAmount(
  targetBrl: number,
  sourceCurrency: SourceCurrency,
): number {
  if (!Number.isFinite(targetBrl) || targetBrl <= 0) return 0;
  const fxRate = FX_RATES_TO_BRL[sourceCurrency];
  const targetNetSource = targetBrl / fxRate;
  const netMultiplier =
    (1 - ZIPFY_FEE_RATE - EXCHANGE_FEE_RATE) *
    (1 - PLATFORM_FEE_RATE - AUTO_TAX_RATE);
  return round2((targetNetSource + PLATFORM_CONSUMPTION_USD) / netMultiplier);
}

export const PAYMENT_RAILS: {
  id: PaymentRailId;
  group: 'client' | 'brazil';
  label: string;
  eta: string;
  helper: string;
}[] = [
  {
    id: 'usd-ach',
    group: 'client',
    label: 'USD Local ACH',
    eta: '1–2 business days',
    helper: '1–2 business days · Settles via Pix in BRL',
  },
  {
    id: 'usd-wire',
    group: 'client',
    label: 'USD Wire',
    eta: '1 business day',
    helper: '1 business day · Settles via Pix in BRL',
  },
  {
    id: 'sepa',
    group: 'client',
    label: 'SEPA Transfer',
    eta: '0–1 business days',
    helper: '0–1 business days · Settles via Pix in BRL',
  },
  {
    id: 'pix',
    group: 'brazil',
    label: 'Pix (Instant BRL)',
    eta: 'Seconds after settlement',
    helper: 'Instant BRL payout · Zero local withdrawal fee',
  },
  {
    id: 'ted',
    group: 'brazil',
    label: 'TED / Brazilian Bank',
    eta: 'Same business day',
    helper: 'Same business day · Direct local settlement',
  },
];
