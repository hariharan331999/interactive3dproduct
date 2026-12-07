import {
  ConfigurationState,
  PricingLineItem,
  PricingResponse,
  ProductSchema,
} from '../types/configurator';

/**
 * Pricing API Service
 *
 * Designed as an async service boundary so it can be swapped directly
 * with a real backend / Shopify Functions / ERP pricing endpoint without
 * changing any UI components.
 */
export interface PricingService {
  calculateQuote(
    product: ProductSchema,
    config: ConfigurationState,
    signal?: AbortSignal
  ): Promise<PricingResponse>;
}

const ELEMENT_SURCHARGE = 10; // Dynamic per-artwork/text layer surcharge after the 1st free layer

class MockPricingService implements PricingService {
  async calculateQuote(
    product: ProductSchema,
    config: ConfigurationState,
    signal?: AbortSignal
  ): Promise<PricingResponse> {
    // Simulate lightweight network latency for realistic API behavior
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 120);
      signal?.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new DOMException('Pricing request aborted', 'AbortError'));
      });
    });

    const variant =
      product.variants.find((v) => v.id === config.variantId) ??
      product.variants[0];
    const frame =
      product.frames.find((f) => f.id === config.frameId) ?? product.frames[0];

    const breakdown: PricingLineItem[] = [
      {
        label: `${variant.name} Canopy Base`,
        amount: variant.basePrice,
        category: 'base',
      },
    ];

    const framePrice = frame.priceDelta;
    if (framePrice > 0) {
      breakdown.push({
        label: `Frame Upgrade: ${frame.name}`,
        amount: framePrice,
        category: 'frame',
      });
    }

    let customizationPrice = 0;
    for (const sectionDef of product.sections) {
      const sectionState = config.sections[sectionDef.id];
      if (!sectionState || sectionState.elements.length === 0) continue;

      const extraLayers = Math.max(0, sectionState.elements.length - 1);
      const sectionCost =
        sectionDef.customPrintPrice + extraLayers * ELEMENT_SURCHARGE;
      customizationPrice += sectionCost;

      breakdown.push({
        label: `Custom Print: ${sectionDef.shortLabel} (${sectionState.elements.length} layer${
          sectionState.elements.length > 1 ? 's' : ''
        })`,
        amount: sectionCost,
        category: 'customization',
      });
    }

    let addonsPrice = 0;
    for (const addonId of config.addonIds) {
      const addon = product.addons.find((a) => a.id === addonId);
      if (!addon) continue;
      addonsPrice += addon.price;
      breakdown.push({
        label: addon.name,
        amount: addon.price,
        category: 'addon',
      });
    }

    const totalPrice =
      variant.basePrice + framePrice + customizationPrice + addonsPrice;
    const isRush = config.addonIds.includes('rush-production');

    return {
      currency: 'USD',
      basePrice: variant.basePrice,
      framePrice,
      customizationPrice,
      addonsPrice,
      totalPrice,
      breakdown,
      estimatedProductionDays: isRush ? 2 : 5,
      quoteId: `QT-${Date.now().toString(36).toUpperCase()}`,
    };
  }
}

export const pricingService: PricingService = new MockPricingService();
