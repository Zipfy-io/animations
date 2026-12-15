# `@zipfy/animations`

Embeddable React animation components for the Zipfy landing page (works in Next.js App Router, Vite, and standard React 18/19 apps).

## Components

- **`CaseFxInvoicingAnimation`** — 19s continuous **Case FX** (US Customer Invoicing) animation (prompt typing, cursor click, 7-dot rosette reasoning, staggered dot-grid workflow with symmetric `#3867F4` border sweeps, dynamic `OFAC_Watchlists` condition expansion, green dispatch pill, and final Zipfy invoice settlement card). Zero Remotion dependency; auto-plays when scrolled into view and scales responsively to any container width.
- **`PersonaKycWorkflowAnimation`** — 22s continuous React Flow + `@theatre/core` 4-step KYC decision workflow (`Check against blocklists` → `Screen for watchlist hits` → `Approved` → `Flagged for review` with sliding `3 Decide → 4 Act` step bar). Production-only runtime (no `@theatre/studio` in bundle).

## Usage

```tsx
import {
  CaseFxInvoicingAnimation,
  PersonaKycWorkflowAnimation,
} from '@zipfy/animations';
import '@zipfy/animations/styles.css';

export function WorkflowShowcase() {
  return (
    <div style={{ maxWidth: 1080, margin: '0 auto' }}>
      <CaseFxInvoicingAnimation autoPlay loop />
      <PersonaKycWorkflowAnimation autoPlay loop />
    </div>
  );
}
```

## Build & Typecheck

```bash
cd packages/zipfy-animations
npm install
npm run build
```
