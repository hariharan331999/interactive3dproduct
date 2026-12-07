# 3D Interactive Canopy Tent Configurator

A React + TypeScript interactive 2D/3D product configurator built for custom canopy tents (`5x5`, `6.5x6.5`, and `10x10 / 8x8` GLB models), featuring bi-directional 2D/3D synchronization, schema-driven reusable architecture, dynamic pricing API integration, Shopify cart payload generation, iframe embedding, and production-ready PDF export.

## Architecture & Key Technical Decisions

### 1. Schema-Driven Reusable Product Architecture (`src/config/products.ts`, `src/types/configurator.ts`)
- Every product is defined declaratively via `ProductSchema` (variants with GLB URLs, `visualScale`, & SKUs; frame finishes; add-ons; and customizable `SectionDefinition[]` with UV atlas regions and camera presets).
- Adding a new product (e.g., Feather Flags, Table Covers, Backdrops) only requires registering a new `ProductSchema` in `PRODUCT_REGISTRY` and loading via `?product=<id>` — zero UI or 3D engine rewrites needed.
- Structured configuration state (`ConfigurationState`) is persisted automatically in `localStorage` and exportable as JSON.

### 2. Bi-Directional 2D Editor & 3D UV Atlas (`src/utils/textureComposer.ts`, `src/components/Canvas2DEditor.tsx`, `src/components/ThreePreview.tsx`)
- **2D → 3D Sync**: The 8 independent tent sections (**4 Roof Peaks** + **4 Valances**) are edited upright in the 2D interactive canvas (`Canvas2DEditor`) with drag-to-move, resize handles, snap-to-center guides, text styling, and image/logo uploads. `composeMasterUvAtlas()` projects all 8 sections onto a single `2048×2048` offscreen canvas matching the GLB `fabric_Mat` UV layout (`flipY = false`, `SRGBColorSpace`), updating the Three.js `CanvasTexture` in real time.
- **3D → 2D Sync**: Clicking directly on any roof peak or valance in the 3D WebGL view uses Three.js `Raycaster` UV hit-testing to automatically select that section in the 2D Editor.
- Selecting a section smoothly animates the 3D `OrbitControls` camera to focus on that exact side of the tent.

### 3. Dynamic Pricing Service (`src/services/pricingService.ts`)
- Pricing is decoupled from UI components behind an async `PricingService` interface (`calculateQuote(product, config, signal)`), supporting request cancellation via `AbortController`.
- Dynamically computes base variant price + frame finish delta + per-section custom print fees + multi-layer surcharges + hardware/rush add-ons. Can be swapped directly with a live REST/GraphQL pricing endpoint.

### 4. Shopify & Iframe Embed Integration (`src/services/shopifyService.ts`)
- **Shopify Mock Integration**: `buildShopifyPayload()` constructs a Shopify-compatible line item (`variantId`, `sku`, `unitPrice`, `_quote_id`, `_pdf_attachment`, `_config_json`, and 3D preview snapshot) ready for `/cart/add.js` or Storefront Cart API.
- **Iframe Embed (`?embed=true`)**: Automatically detects iframe context, switches to a compact header, emits `CONFIGURATOR_READY`, `CONFIGURATOR_CHANGED`, `CONFIGURATOR_RESIZE`, and `CONFIGURATOR_ADD_TO_CART` events via `window.parent.postMessage`, and listens for `LOAD_CONFIGURATION` from the host page.

### 5. Production Summary PDF & Performance (`src/services/pdfService.ts`, `vite.config.ts`)
- Uses dynamically imported `jsPDF` (loaded on demand so initial bundle stays small) to generate an order-ready Production Summary PDF containing quote/variant/Shopify metadata, 3D render snapshot, 2D UV print layout preview, itemized pricing breakdown, and per-section artwork specifications.
- `three` is code-split into a dedicated vendor chunk via Rollup `manualChunks` for optimal caching and fast initial load.

## Running Locally

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
