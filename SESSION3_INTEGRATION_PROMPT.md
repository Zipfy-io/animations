# Session 3 Integration Prompt — Form-to-Code Showcase (`@zipfy/animations`)

Copy and paste the entire prompt block below to the coding agent working in the target landing-page / web application repository.

---

```markdown
Integrate the completed **International Invoice → Auto-Tax A/B Dashboard → Progressive 4-Step Compilation Pipeline → 3D Blue `<ZipfyInvoices/>` Hardware Component** animation into **Session 3** of this application.

## 1. Source Repository & Pinned Revision

Clone and inspect the source repository at the exact finalized commit:

```bash
git clone --branch main https://github.com/Zipfy-io/animations.git /tmp/zipfy-animations-src
cd /tmp/zipfy-animations-src
git checkout f888826
```

- **Remote URL:** `https://github.com/Zipfy-io/animations.git`
- **Branch:** `main`
- **Pinned Commit SHA (Code):** `f888826`
- **Package Name:** `@zipfy/animations` (`1.0.0`)

---

## 2. Exact File Inventory & Dependencies

### Required Source Files (copy from `packages/zipfy-animations/src/`)

Copy these files into your target app's component directory (e.g., `src/components/session3-showcase/`):

**Entry & Orchestration**
- `packages/zipfy-animations/src/index.ts` — public barrel exports (`'use client'`, optional — import directly if copying individual modules)
- `packages/zipfy-animations/src/international-invoice/InternationalInvoiceShowcase.tsx` — main 6-stage orchestrator (`schema`, `fx`, `expand`, `customize`, `dashboard`, `compile`); accepts optional integration props:
  - `initialStage?: ShowcaseStage` (default: `'schema'`; pass `'dashboard'` to start directly on the Auto-Tax A/B Dashboard → `Publish` → Compilation Pipeline flow)
  - `autoPlay?: boolean` (default: `true`)
  - `onComplete?: () => void` (fires when Step 4 `<ZipfyInvoices/>` completes)
  - `className?: string`

**Core Interactive Modules (Required for Session 3)**
- `packages/zipfy-animations/src/international-invoice/DashboardView.tsx` — split-pane Auto-Tax A/B Dashboard with scale-aware scripted macOS cursor (`getCenter()` divides rect offsets by active CSS scale), custom `Tax jurisdiction` dropdown (`z-30`), `Auto-allocate to Tax Reserve` toggle switch click (`false` → `#2563EB` blue), pre-populated webhook URL (`https://api.acme.com/tax-events`), and blue `Publish` button (`bg-[#2563EB]`). Accepts `autoPlay?: boolean`, `className?: string`, `onEnterCompile?: () => void`.
- `packages/zipfy-animations/src/international-invoice/CompilationPipelineView.tsx` — strict progressive horizontal compilation track (`[Dashboard (Live / Published)] → [Packaging for Production] → [1. Zipfying the component] → [2. Preparing the styles] → [3. Running tests & deploying backend] → [4. 3D Blue <ZipfyInvoices/>]`). No pre-rendered gray track or future step cards; active `#2563EB` line stops strictly at the center of blue Dot 4 (`bg-[#2563EB]`). Includes final panoramic zoom-out and `Replay` button. Accepts `autoPlay?: boolean`, `onComplete?: () => void`, `onBackToDashboard?: () => void`, `className?: string`.
- `packages/zipfy-animations/src/international-invoice/ZipfyInvoicesCapsule.tsx` — compact `340px × 148px` 3D machined-white ceramic/aluminum `<ZipfyInvoices/>` hardware module with 4 corner metallic SVG screws, recessed halftone micro-dot bay, left/right 3D connector plugs (`#2563EB` / `#38BDF8` LED slits), blue-to-indigo-to-cyan ambient under-glow, sequential assembly, glowing `#2563EB` chip LED, interactive `Copy` button, and hover micro-tilt (`perspective(1000px)`). Calls `onCompiled?: () => void`.

**Supporting Modules & Types (Required by the Showcase)**
- `packages/zipfy-animations/src/international-invoice/Screens.tsx` — 4 invoice screens (`Screen1FxCalculator` with live `Auto-tax (customer)` calculation, `Screen2InvoiceDetails`, `Screen3PaymentMethod`, `Screen4Confirmation`)
- `packages/zipfy-animations/src/international-invoice/CurrencyFlag.tsx` — SVG currency flags (`USD`, `BRL`, `EUR`, `GBP`, `AUD`)
- `packages/zipfy-animations/src/international-invoice/SchemaToWiseMorph.tsx` — Stage 0 schema-to-FX morph helper
- `packages/zipfy-animations/src/international-invoice/themes.ts` — card-scoped theme presets (`zipfy-default`, `mercury-dark`, `mocha-light`, `mocha-dark`, `wise-emerald`)
- `packages/zipfy-animations/src/international-invoice/types.ts` — `AutoTaxMode`, `InvoiceFormState`, `calculateFxSettlement`, `invertBrlToSourceAmount`, currency/rail constants

**Stylesheet**
- `packages/zipfy-animations/src/styles.css` — merge lines `369–529` (`/* ── International Invoice Showcase (Card-Scoped Multi-Theme Tokens) ─────── */`) into your target app's stylesheet. Do **not** import line 1 (`@import '@xyflow/react/dist/style.css';`) unless your target app also copies `case-fx/` or `kyc-workflow/`.

### Do NOT Copy (Unrelated / Legacy / Demo Wrappers)
- `packages/zipfy-animations/src/international-invoice/ZipfyInvoiceHeroCard.tsx` — superseded earlier dark hardware card (only kept in source repo for backwards compatibility)
- `packages/zipfy-animations/src/international-invoice/MarketplaceSettlementView.tsx` — unrelated marketplace demo
- `packages/zipfy-animations/src/case-fx/*`, `packages/zipfy-animations/src/kyc-workflow/*`, `packages/zipfy-animations/src/payment-sequence/*` — separate workflow animations not needed for Session 3

### Required npm Packages & Versions (`packages/zipfy-animations/package.json`)

Install the following in the target application (note: `@theatre/core` and `@xyflow/react` are only used by the other animations in the package and are **not** required for the `international-invoice/` Session 3 flow):

- `react`: `>=18.0.0` (built with `18.3.1`)
- `react-dom`: `>=18.0.0` (built with `18.3.1`)
- `framer-motion`: `^15.0.3`
- `lucide-react`: `^0.468.0`
- `typescript`: `^5.7.2` (devDependency)

### Tailwind CSS & Custom Style Notes
- The components use standard **Tailwind CSS utility classes** (compatible with **Tailwind CSS v3 and v4**; no `@apply` directives, no custom `tailwind.config` theme plugins required).
- The companion Remotion preview environment used `tailwindcss: ^4.0.0`.
  - **Tailwind v4 gotcha:** Never combine Tailwind's `-translate-x-1/2` / `-translate-y-1/2` classes with an inline `style={{ transform: 'translate(...)' }}` on the same element (Tailwind v4 applies CSS `translate` separately from `transform`, causing double translation). All committed components already follow this rule.
- **No global `body` overrides:** All theme tokens are strictly scoped to `[data-theme='...']` (`zipfy-default`, `mercury-dark`, `mocha-light`, `mocha-dark`, `wise-emerald`) and `:where(.zipfy-invoice-card, .zipfy-invoice-card *)` transitions in `styles.css`.
- **Halftone micro-dot matrix, 3D bevels, ambient under-glow, and faded right-side 3-wire bus:** Implemented as inline `style` properties directly in `ZipfyInvoicesCapsule.tsx` and `CompilationPipelineView.tsx` (no extra CSS keyframes required):
  - Halftone bay: `radial-gradient(rgba(37, 99, 235, 0.13) 1px, transparent 1px)` at `6px 6px` pitch
  - Ambient under-glow: `linear-gradient(120deg, rgba(99,102,241,0.22), rgba(37,99,235,0.24), rgba(56,189,248,0.18))`
  - Right-side 3-wire bus fade: `mask-image: linear-gradient(to right, black 50%, transparent 100%)` (with `-webkit-mask-image` fallback)
- Ensure your Tailwind `content` / `@source` configuration scans the folder where you copy the components.

---

## 3. Session 3 Integration Instructions

1. **Inspect Session 3 First**
   - Locate the Session 3 section/component in the target repository before editing.
   - Read how existing sections (`Session 1`, `Session 2`, `Session 3`) manage scroll triggers, viewport sizing, section padding, z-index layering, and shared state.

2. **Safe Integration & Style Isolation**
   - Copy the required files listed above into the target app's component directory (e.g., `src/components/session3-showcase/`).
   - Update import paths/aliases (e.g., `@/components/session3-showcase/...`) to match the target app's `tsconfig.json`.
   - Keep `'use client';` at the top of any component using hooks or `framer-motion` (if using Next.js App Router).
   - Merge only lines `369–529` of `packages/zipfy-animations/src/styles.css` into the target app's global stylesheet (or import it scoped inside Session 3).
   - Wrap the rendered component in a container with `relative w-full overflow-hidden` so the wide horizontal compilation track (`TRACK_WIDTH`) never causes horizontal page overflow or scrollbar flicker.
   - Do **not** wrap `DashboardView` inside an ancestor with CSS `transform` unless necessary; even if scaled, `DashboardView.tsx`'s `getCenter()` divides bounding-rect coordinates by `rootRect.width / root.offsetWidth` so cursor targeting stays dead-center.

3. **Trigger Wiring (`autoPlay`, `useInView`, `onComplete`)**
   - Mount `<InternationalInvoiceShowcase />` (or `<DashboardView />` → `<CompilationPipelineView />` directly if you want Session 3 to skip stages `0–3` and start straight at the Auto-Tax A/B Dashboard):
     ```tsx
     const sectionRef = useRef<HTMLDivElement>(null);
     const isInView = useInView(sectionRef, { once: true, amount: 0.3 });

     <div ref={sectionRef} className="relative w-full overflow-hidden">
       <InternationalInvoiceShowcase
         initialStage="dashboard"
         autoPlay={isInView}
         onComplete={() => {
           // Optional: notify parent section or analytics when Step 4 finishes
         }}
       />
     </div>
     ```
   - Verify the `Replay` button in `CompilationPipelineView` resets cleanly without affecting sibling sessions.

4. **Verification Checklist**
   - [ ] Scroll into Session 3: animation starts cleanly once `isInView` fires (no premature background run before scrolling into view).
   - [ ] Zero horizontal page overflow (`document.documentElement.scrollWidth <= window.innerWidth`) throughout the wide horizontal pipeline pan and final panoramic zoom-out.
   - [ ] Dashboard synthetic cursor lands dead-center on `Variant A`, `Variant B`, `Tax jurisdiction` custom dropdown (`Brazil Export · ISS Exempt + IOF 0.38%`), `Auto-allocate to Tax Reserve` toggle switch (`#2563EB`), and top-right `Publish` button (`#2563EB`).
   - [ ] `Packaging for Production` and Steps `1 → 4` reveal strictly one step at a time as the `#2563EB` line reaches each dot (zero pre-drawn gray track or pre-rendered future cards).
   - [ ] Horizontal `#2563EB` underline stops strictly at the center of blue **Dot 4** (`bg-[#2563EB]`) beneath the compact `340×148` 3D blue `<ZipfyInvoices/>` module; right-side 3-wire bus fades cleanly into the dotted canvas.
   - [ ] Dashboard final state shows **`Live`** (emerald badge) and **`Published`** (**blue** `#2563EB` button).
   - [ ] Run `npx tsc --noEmit` and `npm run build` in the target repository with zero errors.
   - [ ] Confirm `Replay` button re-runs the pipeline cleanly.
```
