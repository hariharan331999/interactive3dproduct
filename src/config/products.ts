import { ProductSchema } from '../types/configurator';

export const CANOPY_TENT_PRODUCT: ProductSchema = {
  id: 'custom-canopy-tent',
  name: '10x10 Custom Logo Canopy Tent',
  tagline: 'Dye-sublimated 600D polyester canopy with heavy-duty frame & lifetime warranty',
  defaultVariantId: 'tent-5x5',
  defaultFrameId: 'anodized-silver',
  variants: [
    {
      id: 'tent-5x5',
      name: 'Compact 5x5 ft',
      dimensionsLabel: '5 ft × 5 ft',
      modelUrl: '/models/tent-5x5.glb',
      visualScale: 0.78,
      basePrice: 449,
      shopifyVariantId: 'gid://shopify/ProductVariant/441001001',
      sku: 'CANOPY-5X5-CUST',
    },
    {
      id: 'tent-6-5x6-5',
      name: 'Standard 6.5x6.5 ft',
      dimensionsLabel: '6.5 ft × 6.5 ft',
      modelUrl: '/models/tent-6.5x6.5.glb',
      visualScale: 1.0,
      basePrice: 599,
      shopifyVariantId: 'gid://shopify/ProductVariant/441001002',
      sku: 'CANOPY-65X65-CUST',
    },
    {
      id: 'tent-8x8',
      name: 'Pro 10x10 / 8x8 Event',
      dimensionsLabel: '10 ft × 10 ft (Pro)',
      modelUrl: '/models/tent-8x8.glb',
      visualScale: 1.24,
      basePrice: 749,
      shopifyVariantId: 'gid://shopify/ProductVariant/441001003',
      sku: 'CANOPY-10X10-CUST',
    },
  ],
  frames: [
    {
      id: 'anodized-silver',
      name: 'Anodized Aluminum',
      description: '40mm Hexagonal Heavy-Duty Silver Frame',
      colorHex: '#d4d8dd',
      metalness: 0.78,
      roughness: 0.32,
      priceDelta: 0,
    },
    {
      id: 'matte-black',
      name: 'Matte Black Steel',
      description: 'Powder-Coated Commercial Black Frame',
      colorHex: '#23262b',
      metalness: 0.45,
      roughness: 0.55,
      priceDelta: 65,
    },
    {
      id: 'titanium-gold',
      name: 'Champagne Alloy',
      description: 'Reinforced Exhibition Grade Alloy',
      colorHex: '#c8b288',
      metalness: 0.72,
      roughness: 0.35,
      priceDelta: 95,
    },
  ],
  addons: [
    {
      id: 'wheeled-bag',
      name: 'Wheeled Carry Bag',
      description: 'Heavy-duty padded roller bag for easy transport',
      price: 49,
    },
    {
      id: 'sandbags-4x',
      name: '4x Weighted Sandbags',
      description: '25 lb commercial leg weight bags (set of 4)',
      price: 69,
    },
    {
      id: 'led-kit',
      name: 'Rechargeable LED Tent Light',
      description: 'Magnetic clip-on 2400-lumen canopy light bar',
      price: 55,
    },
    {
      id: 'rush-production',
      name: '2-Day Rush Production',
      description: 'Priority dye-sublimation print & expedited dispatch',
      price: 110,
    },
  ],
  palette: [
    '#EFA826', // MVP Gold
    '#141414', // Charcoal Black
    '#FFFFFF', // Crisp White
    '#1D4ED8', // Royal Blue
    '#DC2626', // Crimson Red
    '#059669', // Emerald Green
    '#7C3AED', // Vivid Purple
    '#EA580C', // Flame Orange
    '#0EA5E9', // Sky Blue
    '#475569', // Slate Gray
  ],
  sections: [
    {
      id: 'front-roof',
      label: 'Front Roof Peak',
      shortLabel: 'Front Roof',
      group: 'roof',
      shape: 'triangle',
      aspectRatio: 1.35,
      customPrintPrice: 45,
      uvRegion: {
        cx: 0.5,
        cy: 0.695,
        width: 0.47,
        height: 0.37,
        rotation: 0,
      },
      cameraPreset: {
        position: [0, 2.3, 4.4],
        target: [0, 1.35, 0],
      },
    },
    {
      id: 'front-valance',
      label: 'Front Valance',
      shortLabel: 'Front Valance',
      group: 'valance',
      shape: 'rectangle',
      aspectRatio: 4.3,
      customPrintPrice: 30,
      uvRegion: {
        cx: 0.5,
        cy: 0.935,
        width: 0.47,
        height: 0.11,
        rotation: 0,
      },
      cameraPreset: {
        position: [0, 1.45, 4.3],
        target: [0, 1.15, 0],
      },
    },
    {
      id: 'right-roof',
      label: 'Right Roof Peak',
      shortLabel: 'Right Roof',
      group: 'roof',
      shape: 'triangle',
      aspectRatio: 1.35,
      customPrintPrice: 45,
      uvRegion: {
        cx: 0.695,
        cy: 0.5,
        width: 0.47,
        height: 0.37,
        rotation: -Math.PI / 2,
      },
      cameraPreset: {
        position: [4.4, 2.3, 0],
        target: [0, 1.35, 0],
      },
    },
    {
      id: 'right-valance',
      label: 'Right Valance',
      shortLabel: 'Right Valance',
      group: 'valance',
      shape: 'rectangle',
      aspectRatio: 4.3,
      customPrintPrice: 30,
      uvRegion: {
        cx: 0.935,
        cy: 0.5,
        width: 0.47,
        height: 0.11,
        rotation: -Math.PI / 2,
      },
      cameraPreset: {
        position: [4.3, 1.45, 0],
        target: [0, 1.15, 0],
      },
    },
    {
      id: 'back-roof',
      label: 'Back Roof Peak',
      shortLabel: 'Back Roof',
      group: 'roof',
      shape: 'triangle',
      aspectRatio: 1.35,
      customPrintPrice: 45,
      uvRegion: {
        cx: 0.5,
        cy: 0.305,
        width: 0.47,
        height: 0.37,
        rotation: Math.PI,
      },
      cameraPreset: {
        position: [0, 2.3, -4.4],
        target: [0, 1.35, 0],
      },
    },
    {
      id: 'back-valance',
      label: 'Back Valance',
      shortLabel: 'Back Valance',
      group: 'valance',
      shape: 'rectangle',
      aspectRatio: 4.3,
      customPrintPrice: 30,
      uvRegion: {
        cx: 0.5,
        cy: 0.065,
        width: 0.47,
        height: 0.11,
        rotation: Math.PI,
      },
      cameraPreset: {
        position: [0, 1.45, -4.3],
        target: [0, 1.15, 0],
      },
    },
    {
      id: 'left-roof',
      label: 'Left Roof Peak',
      shortLabel: 'Left Roof',
      group: 'roof',
      shape: 'triangle',
      aspectRatio: 1.35,
      customPrintPrice: 45,
      uvRegion: {
        cx: 0.305,
        cy: 0.5,
        width: 0.47,
        height: 0.37,
        rotation: Math.PI / 2,
      },
      cameraPreset: {
        position: [-4.4, 2.3, 0],
        target: [0, 1.35, 0],
      },
    },
    {
      id: 'left-valance',
      label: 'Left Valance',
      shortLabel: 'Left Valance',
      group: 'valance',
      shape: 'rectangle',
      aspectRatio: 4.3,
      customPrintPrice: 30,
      uvRegion: {
        cx: 0.065,
        cy: 0.5,
        width: 0.47,
        height: 0.11,
        rotation: Math.PI / 2,
      },
      cameraPreset: {
        position: [-4.3, 1.45, 0],
        target: [0, 1.15, 0],
      },
    },
  ],
};

export const PRODUCT_REGISTRY: Record<string, ProductSchema> = {
  [CANOPY_TENT_PRODUCT.id]: CANOPY_TENT_PRODUCT,
};

export function getProductById(productId: string): ProductSchema {
  return PRODUCT_REGISTRY[productId] ?? CANOPY_TENT_PRODUCT;
}
