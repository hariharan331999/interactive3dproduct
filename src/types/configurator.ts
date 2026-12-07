export type SectionShape = 'triangle' | 'rectangle';

export interface UVRegion {
  /** Normalized 0..1 center X in master UV atlas */
  cx: number;
  /** Normalized 0..1 center Y in master UV atlas */
  cy: number;
  /** Normalized 0..1 width of the upright section before UV rotation */
  width: number;
  /** Normalized 0..1 height of the upright section before UV rotation */
  height: number;
  /** Rotation in radians needed to place the upright 2D section onto the UV atlas */
  rotation: number;
}

export interface CameraTarget {
  position: [number, number, number];
  target: [number, number, number];
}

export interface SectionDefinition {
  id: string;
  label: string;
  shortLabel: string;
  group: 'roof' | 'valance';
  shape: SectionShape;
  /** Logical 2D editor aspect ratio (width / height) */
  aspectRatio: number;
  /** Extra print surcharge when this section has custom artwork/text */
  customPrintPrice: number;
  uvRegion: UVRegion;
  cameraPreset: CameraTarget;
}

export interface ProductVariant {
  id: string;
  name: string;
  dimensionsLabel: string;
  modelUrl: string;
  visualScale: number;
  basePrice: number;
  shopifyVariantId: string;
  sku: string;
}

export interface FrameOption {
  id: string;
  name: string;
  description: string;
  colorHex: string;
  metalness: number;
  roughness: number;
  priceDelta: number;
}

export interface AddonOption {
  id: string;
  name: string;
  description: string;
  price: number;
}

export interface ProductSchema {
  id: string;
  name: string;
  tagline: string;
  defaultVariantId: string;
  defaultFrameId: string;
  variants: ProductVariant[];
  frames: FrameOption[];
  addons: AddonOption[];
  sections: SectionDefinition[];
  palette: string[];
}

export interface BaseElement {
  id: string;
  type: 'text' | 'image';
  /** Normalized position 0..1 within the 2D section */
  x: number;
  y: number;
  /** Normalized width 0..1 relative to section width */
  width: number;
  /** Normalized height 0..1 relative to section height */
  height: number;
  /** Rotation in degrees */
  rotation: number;
  opacity: number;
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  fontFamily: string;
  fontSize: number; // relative scale factor
  fontWeight: 'normal' | 'bold';
  color: string;
  align: 'left' | 'center' | 'right';
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string; // Data URL or object URL
  fileName: string;
  naturalWidth: number;
  naturalHeight: number;
}

export type DesignElement = TextElement | ImageElement;

export interface SectionConfig {
  sectionId: string;
  backgroundColor: string;
  elements: DesignElement[];
}

export interface ConfigurationState {
  productId: string;
  variantId: string;
  frameId: string;
  addonIds: string[];
  sections: Record<string, SectionConfig>;
  updatedAt: string;
}

export interface PricingLineItem {
  label: string;
  amount: number;
  category: 'base' | 'frame' | 'customization' | 'addon';
}

export interface PricingResponse {
  currency: string;
  basePrice: number;
  framePrice: number;
  customizationPrice: number;
  addonsPrice: number;
  totalPrice: number;
  breakdown: PricingLineItem[];
  estimatedProductionDays: number;
  quoteId: string;
}

export interface ShopifyCartPayload {
  variantId: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  currency: string;
  properties: Record<string, string>;
  configuration: ConfigurationState;
  previewDataUrl?: string;
}
