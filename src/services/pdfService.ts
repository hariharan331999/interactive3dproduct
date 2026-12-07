import {
  ConfigurationState,
  PricingResponse,
  ProductSchema,
} from '../types/configurator';

export interface PdfGenerationInput {
  product: ProductSchema;
  config: ConfigurationState;
  pricing: PricingResponse;
  snapshot3dDataUrl?: string;
  uvAtlasDataUrl?: string;
  download?: boolean;
}

export interface PdfGenerationResult {
  fileName: string;
  blob: Blob;
  shopifyAttachmentMetadata: {
    quoteId: string;
    productId: string;
    shopifyVariantId: string;
    sku: string;
    fileName: string;
  };
}

/**
 * Generates a structured Production Summary PDF suitable for both
 * customer download and Shopify order / CRM attachment.
 * Uses dynamic import so jsPDF does not bloat the initial bundle.
 */
export async function generateConfigurationPdf(
  input: PdfGenerationInput
): Promise<PdfGenerationResult> {
  const { jsPDF } = await import('jspdf');
  const {
    product,
    config,
    pricing,
    snapshot3dDataUrl,
    uvAtlasDataUrl,
    download = true,
  } = input;
  const variant =
    product.variants.find((v) => v.id === config.variantId) ??
    product.variants[0];
  const frame =
    product.frames.find((f) => f.id === config.frameId) ?? product.frames[0];

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 16;

  // Header Banner
  doc.setFillColor(17, 24, 39);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('PRODUCTION & CONFIGURATION SUMMARY', 14, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `${product.name}  |  Quote: ${pricing.quoteId}  |  SKU: ${variant.sku}`,
    14,
    21
  );

  y = 36;
  doc.setTextColor(17, 24, 39);

  // Order Metadata Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, pageWidth - 28, 26, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Variant:', 18, y + 7);
  doc.text('Frame Finish:', 18, y + 14);
  doc.text('Shopify Variant ID:', 18, y + 21);

  doc.setFont('helvetica', 'normal');
  doc.text(`${variant.name} (${variant.dimensionsLabel})`, 52, y + 7);
  doc.text(`${frame.name} (${frame.colorHex})`, 52, y + 14);
  doc.text(variant.shopifyVariantId, 52, y + 21);

  doc.setFont('helvetica', 'bold');
  doc.text('Est. Production:', 125, y + 7);
  doc.text('Total Price:', 125, y + 14);
  doc.text('Generated:', 125, y + 21);

  doc.setFont('helvetica', 'normal');
  doc.text(`${pricing.estimatedProductionDays} Business Days`, 156, y + 7);
  doc.setFont('helvetica', 'bold');
  doc.text(`$${pricing.totalPrice.toFixed(2)} ${pricing.currency}`, 156, y + 14);
  doc.setFont('helvetica', 'normal');
  doc.text(new Date(config.updatedAt).toLocaleString(), 156, y + 21);

  y += 33;

  // Previews (3D Render + 2D UV Layout)
  if (snapshot3dDataUrl || uvAtlasDataUrl) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Visual Previews', 14, y);
    y += 4;

    const imgW = 86;
    const imgH = 58;
    if (snapshot3dDataUrl) {
      doc.setDrawColor(226, 232, 240);
      doc.rect(14, y, imgW, imgH);
      doc.addImage(snapshot3dDataUrl, 'PNG', 14.5, y + 0.5, imgW - 1, imgH - 1);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text('3D Render Preview', 14, y + imgH + 4);
    }

    if (uvAtlasDataUrl) {
      const rightX = pageWidth - 14 - imgH;
      doc.setDrawColor(226, 232, 240);
      doc.rect(rightX, y, imgH, imgH);
      doc.addImage(uvAtlasDataUrl, 'PNG', rightX + 0.5, y + 0.5, imgH - 1, imgH - 1);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text('2D Print UV Layout', rightX, y + imgH + 4);
    }

    y += imgH + 11;
  }

  // Pricing Breakdown
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Pricing Breakdown', 14, y);
  y += 5;

  doc.setFontSize(9);
  for (const item of pricing.breakdown) {
    if (y > 270) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'normal');
    doc.text(item.label, 16, y);
    doc.text(`$${item.amount.toFixed(2)}`, pageWidth - 16, y, { align: 'right' });
    doc.setDrawColor(241, 245, 249);
    doc.line(14, y + 1.5, pageWidth - 14, y + 1.5);
    y += 6;
  }

  y += 4;

  // Section-by-Section Production Details
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Section Customization Specifications', 14, y);
  y += 6;

  for (const section of product.sections) {
    if (y > 260) {
      doc.addPage();
      y = 18;
    }
    const secConfig = config.sections[section.id];
    const bgColor = secConfig?.backgroundColor ?? '#FFFFFF';
    const elements = secConfig?.elements ?? [];

    doc.setFillColor(248, 250, 252);
    doc.rect(14, y - 4, pageWidth - 28, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(`${section.label} (${section.shape.toUpperCase()})`, 16, y);
    doc.setFont('helvetica', 'normal');
    doc.text(`Base Color: ${bgColor} | Layers: ${elements.length}`, pageWidth - 16, y, {
      align: 'right',
    });
    y += 6;

    if (elements.length === 0) {
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text('No custom artwork or text — solid color print.', 18, y);
      doc.setTextColor(17, 24, 39);
      y += 6;
    } else {
      doc.setFontSize(8.5);
      for (let i = 0; i < elements.length; i++) {
        if (y > 275) {
          doc.addPage();
          y = 18;
        }
        const el = elements[i];
        const pos = `pos(${Math.round(el.x * 100)}%, ${Math.round(el.y * 100)}%), size(${Math.round(el.width * 100)}% x ${Math.round(el.height * 100)}%), rot ${Math.round(el.rotation)}°`;
        if (el.type === 'text') {
          doc.text(
            `${i + 1}. [TEXT] "${el.text}" | Font: ${el.fontFamily} | Color: ${el.color} | ${pos}`,
            18,
            y
          );
        } else {
          doc.text(
            `${i + 1}. [IMAGE] ${el.fileName} (${el.naturalWidth}x${el.naturalHeight}px) | ${pos}`,
            18,
            y
          );
        }
        y += 5;
      }
      y += 2;
    }
  }

  const fileName = `canopy-config-${pricing.quoteId.toLowerCase()}.pdf`;
  const blob = doc.output('blob');
  if (download) {
    doc.save(fileName);
  }

  return {
    fileName,
    blob,
    shopifyAttachmentMetadata: {
      quoteId: pricing.quoteId,
      productId: product.id,
      shopifyVariantId: variant.shopifyVariantId,
      sku: variant.sku,
      fileName,
    },
  };
}
