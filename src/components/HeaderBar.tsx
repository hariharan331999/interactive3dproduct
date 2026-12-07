import { useState } from 'react';
import {
  FileDown,
  ShoppingBag,
  RotateCcw,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PricingResponse, ProductSchema } from '../types/configurator';

interface HeaderBarProps {
  product: ProductSchema;
  pricing: PricingResponse | null;
  isPricingLoading: boolean;
  isAddingToCart: boolean;
  isEmbedMode: boolean;
  onReset: () => void;
  onExportPdf: () => void;
  onAddToCart: () => void;
}

export function HeaderBar({
  product,
  pricing,
  isPricingLoading,
  isAddingToCart,
  isEmbedMode,
  onReset,
  onExportPdf,
  onAddToCart,
}: HeaderBarProps) {
  const [showBanner, setShowBanner] = useState(true);

  return (
    <div className="shrink-0">
      {!isEmbedMode && showBanner && (
        <div className="relative bg-[#F5B335] text-[#141414] text-[11px] sm:text-xs font-bold py-1.5 px-8 flex items-center justify-center gap-1.5 tracking-wide">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            2-Day Production Available · Free Layouts &amp; No Setup Fees · Lifetime Frame Warranty
          </span>
          <button
            type="button"
            onClick={() => setShowBanner(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-black/10 transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-2.5 bg-[#141414] text-white border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="px-3.5 h-9 rounded-full bg-[#F5B335] text-[#141414] flex items-center justify-center font-black text-xs tracking-wider uppercase shrink-0 shadow-xs">
            MVP 3D
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold tracking-wide uppercase text-white truncate leading-tight">
              {product.name}
            </h1>
            {!isEmbedMode && (
              <p className="text-[11px] text-stone-300 truncate hidden sm:block">
                {product.tagline}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={onReset}
            title="Reset Configuration"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-xs font-semibold text-stone-200 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/15 text-xs font-semibold text-white transition cursor-pointer"
          >
            <FileDown className="w-4 h-4 text-[#F5B335]" />
            <span>Export PDF</span>
          </button>

          <button
            type="button"
            onClick={onAddToCart}
            disabled={isAddingToCart || isPricingLoading || !pricing}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#F5B335] hover:bg-[#eab028] disabled:opacity-60 text-[#141414] text-xs sm:text-sm font-extrabold uppercase tracking-wide shadow-sm transition cursor-pointer"
          >
            {isAddingToCart ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShoppingBag className="w-4 h-4" />
            )}
            <span>Add to Cart</span>
            <span className="px-2 py-0.5 rounded-full bg-[#141414] text-[#F5B335] text-xs font-extrabold">
              {isPricingLoading
                ? '…'
                : `$${pricing?.totalPrice.toFixed(0) ?? '0'}`}
            </span>
          </button>
        </div>
      </header>
    </div>
  );
}
