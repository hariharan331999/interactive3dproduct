import {
  ConfigurationState,
  PricingResponse,
  ProductSchema,
  ShopifyCartPayload,
} from '../types/configurator';

export interface ShopifyAddToCartResult {
  success: boolean;
  cartToken: string;
  payload: ShopifyCartPayload;
  dispatchedToParentIframe: boolean;
}

/**
 * Builds a Shopify Line Item payload compatible with Shopify Ajax Cart API (/cart/add.js)
 * or Storefront Cart GraphQL mutations.
 */
export function buildShopifyPayload(
  product: ProductSchema,
  config: ConfigurationState,
  pricing: PricingResponse,
  previewDataUrl?: string
): ShopifyCartPayload {
  const variant =
    product.variants.find((v) => v.id === config.variantId) ??
    product.variants[0];
  const frame =
    product.frames.find((f) => f.id === config.frameId) ?? product.frames[0];

  const customizedSections = product.sections
    .filter((s) => (config.sections[s.id]?.elements.length ?? 0) > 0)
    .map((s) => s.shortLabel);

  const selectedAddons = config.addonIds
    .map((id) => product.addons.find((a) => a.id === id)?.name)
    .filter(Boolean)
    .join(', ');

  // Strip heavy base64 image data from Shopify line-item summary property,
  // while keeping full structured config available for order attachment / PDF.
  const compactConfig = {
    ...config,
    sections: Object.fromEntries(
      Object.entries(config.sections).map(([k, v]) => [
        k,
        {
          ...v,
          elements: v.elements.map((el) =>
            el.type === 'image'
              ? { ...el, src: `[uploaded:${el.fileName}]` }
              : el
          ),
        },
      ])
    ),
  };

  return {
    variantId: variant.shopifyVariantId,
    sku: variant.sku,
    quantity: 1,
    unitPrice: pricing.totalPrice,
    currency: pricing.currency,
    properties: {
      _quote_id: pricing.quoteId,
      _frame_finish: frame.name,
      _customized_sections:
        customizedSections.length > 0
          ? customizedSections.join(', ')
          : 'Solid Color Only',
      _addons: selectedAddons || 'None',
      _production_days: `${pricing.estimatedProductionDays} business days`,
      _pdf_attachment: `canopy-config-${pricing.quoteId.toLowerCase()}.pdf`,
      _config_json: JSON.stringify(compactConfig),
    },
    configuration: config,
    previewDataUrl,
  };
}

/**
 * Sends the configured item to Shopify (mocked) and notifies any parent
 * host page if running inside an <iframe>.
 */
export async function addToShopifyCart(
  payload: ShopifyCartPayload
): Promise<ShopifyAddToCartResult> {
  await new Promise((resolve) => setTimeout(resolve, 350));

  let dispatchedToParentIframe = false;
  if (typeof window !== 'undefined' && window.parent !== window) {
    window.parent.postMessage(
      {
        type: 'CONFIGURATOR_ADD_TO_CART',
        payload,
      },
      '*'
    );
    dispatchedToParentIframe = true;
  }

  return {
    success: true,
    cartToken: `gid://shopify/Cart/c1-${Math.random().toString(36).slice(2, 10)}`,
    payload,
    dispatchedToParentIframe,
  };
}

export function notifyParentIframeResize(height: number): void {
  if (typeof window !== 'undefined' && window.parent !== window) {
    window.parent.postMessage(
      {
        type: 'CONFIGURATOR_RESIZE',
        height,
      },
      '*'
    );
  }
}

export function notifyParentIframeReady(productId: string): void {
  if (typeof window !== 'undefined' && window.parent !== window) {
    window.parent.postMessage(
      {
        type: 'CONFIGURATOR_READY',
        productId,
      },
      '*'
    );
  }
}

export function notifyParentIframeChanged(
  config: ConfigurationState,
  pricing: PricingResponse | null
): void {
  if (typeof window !== 'undefined' && window.parent !== window) {
    window.parent.postMessage(
      {
        type: 'CONFIGURATOR_CHANGED',
        config,
        pricing,
      },
      '*'
    );
  }
}
