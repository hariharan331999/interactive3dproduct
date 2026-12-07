import {
  ConfigurationState,
  DesignElement,
  ProductSchema,
  SectionConfig,
  SectionDefinition,
} from '../types/configurator';

/**
 * In-memory cache of loaded HTMLImageElements keyed by src URL
 * so 2D & 3D renders stay fast and synchronous once an image is uploaded.
 */
export class ImageAssetCache {
  private cache = new Map<string, HTMLImageElement>();
  private loading = new Map<string, Promise<HTMLImageElement>>();

  get(src: string): HTMLImageElement | undefined {
    return this.cache.get(src);
  }

  load(src: string): Promise<HTMLImageElement> {
    const existing = this.cache.get(src);
    if (existing) return Promise.resolve(existing);

    const inflight = this.loading.get(src);
    if (inflight) return inflight;

    const promise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.cache.set(src, img);
        this.loading.delete(src);
        resolve(img);
      };
      img.onerror = (err) => {
        this.loading.delete(src);
        reject(err);
      };
      img.src = src;
    });

    this.loading.set(src, promise);
    return promise;
  }
}

export const sharedImageCache = new ImageAssetCache();

/**
 * Draws the clipping path for a section (triangle for roof peaks, rectangle for valances).
 */
export function traceSectionPath(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  shape: SectionDefinition['shape']
): void {
  ctx.beginPath();
  if (shape === 'triangle') {
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
  } else {
    ctx.rect(0, 0, width, height);
  }
}

function drawElement(
  ctx: CanvasRenderingContext2D,
  el: DesignElement,
  canvasWidth: number,
  canvasHeight: number,
  imageCache: ImageAssetCache
): void {
  const cx = el.x * canvasWidth;
  const cy = el.y * canvasHeight;
  const w = el.width * canvasWidth;
  const h = el.height * canvasHeight;

  ctx.save();
  ctx.globalAlpha = el.opacity;
  ctx.translate(cx, cy);
  ctx.rotate((el.rotation * Math.PI) / 180);

  if (el.type === 'text') {
    const fontPx = Math.max(10, Math.round(h * 0.72));
    ctx.font = `${el.fontWeight === 'bold' ? '700' : '500'} ${fontPx}px "${el.fontFamily}", sans-serif`;
    ctx.fillStyle = el.color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = el.align;

    const textX =
      el.align === 'left' ? -w / 2 : el.align === 'right' ? w / 2 : 0;

    // Subtle text shadow for legibility on bright fabrics
    ctx.shadowColor = 'rgba(0,0,0,0.12)';
    ctx.shadowBlur = 2;
    ctx.fillText(el.text, textX, 0, w);
  } else if (el.type === 'image') {
    const img = imageCache.get(el.src);
    if (img) {
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    }
  }

  ctx.restore();
}

/**
 * Renders a single upright section (used both by the 2D editor and UV atlas composer).
 */
export function renderSectionToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sectionDef: SectionDefinition,
  sectionConfig: SectionConfig,
  imageCache: ImageAssetCache = sharedImageCache
): void {
  ctx.save();
  traceSectionPath(ctx, width, height, sectionDef.shape);
  ctx.clip();

  // Base fabric color
  ctx.fillStyle = sectionConfig.backgroundColor;
  ctx.fillRect(0, 0, width, height);

  // Subtle fabric weave / dye-sublimation sheen gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, 'rgba(255,255,255,0.06)');
  grad.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Render all user design elements
  for (const el of sectionConfig.elements) {
    drawElement(ctx, el, width, height, imageCache);
  }

  ctx.restore();
}

// Reusable scratch canvas for UV composition
let scratchCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(w: number, h: number): HTMLCanvasElement {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
  }
  if (scratchCanvas.width !== w || scratchCanvas.height !== h) {
    scratchCanvas.width = w;
    scratchCanvas.height = h;
  }
  return scratchCanvas;
}

/**
 * Composites all 8 independent sections onto the master 2048x2048 UV atlas
 * matching the GLB model's `fabric_Mat` UV layout.
 */
export function composeMasterUvAtlas(
  masterCanvas: HTMLCanvasElement,
  product: ProductSchema,
  config: ConfigurationState,
  imageCache: ImageAssetCache = sharedImageCache
): void {
  const ctx = masterCanvas.getContext('2d');
  if (!ctx) return;

  const size = masterCanvas.width;
  const fallbackColor =
    config.sections[product.sections[0]?.id]?.backgroundColor ?? '#1D4ED8';

  // Fill seam/gusset background so corner folds blend cleanly
  ctx.fillStyle = fallbackColor;
  ctx.fillRect(0, 0, size, size);

  // Draw corner diagonal seam lines subtly for realism
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.14)';
  ctx.lineWidth = Math.max(2, size * 0.002);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, size);
  ctx.moveTo(size, 0);
  ctx.lineTo(0, size);
  ctx.stroke();
  ctx.restore();

  for (const sectionDef of product.sections) {
    const secConfig = config.sections[sectionDef.id];
    if (!secConfig) continue;

    const regionW = Math.round(sectionDef.uvRegion.width * size);
    const regionH = Math.round(sectionDef.uvRegion.height * size);
    const scratch = getScratchCanvas(regionW, regionH);
    const sCtx = scratch.getContext('2d');
    if (!sCtx) continue;

    sCtx.clearRect(0, 0, regionW, regionH);
    renderSectionToCanvas(sCtx, regionW, regionH, sectionDef, secConfig, imageCache);

    // Project onto master UV atlas at the section's UV center & rotation
    ctx.save();
    ctx.translate(sectionDef.uvRegion.cx * size, sectionDef.uvRegion.cy * size);
    ctx.rotate(sectionDef.uvRegion.rotation);
    ctx.drawImage(scratch, -regionW / 2, -regionH / 2, regionW, regionH);

    // Subtle stitched hem border
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = Math.max(2, size * 0.0018);
    ctx.save();
    ctx.translate(-regionW / 2, -regionH / 2);
    traceSectionPath(ctx, regionW, regionH, sectionDef.shape);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }
}
