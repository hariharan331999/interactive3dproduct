import { useEffect, useRef, useState } from 'react';
import {
  Gem,
  Headphones,
  Zap,
  Globe,
  ShoppingCart,
  ChevronRight,
  Loader2,
  Box,
} from 'lucide-react';
import { Canvas2DEditor } from './components/Canvas2DEditor';
import { HeaderBar } from './components/HeaderBar';
import { SectionPanel } from './components/SectionPanel';
import { ShopifyCartModal } from './components/ShopifyCartModal';
import { ThreePreview, ThreePreviewHandle } from './components/ThreePreview';
import { useConfigurator } from './hooks/useConfigurator';
import { generateConfigurationPdf } from './services/pdfService';
import {
  addToShopifyCart,
  buildShopifyPayload,
  notifyParentIframeResize,
  ShopifyAddToCartResult,
} from './services/shopifyService';

export function App() {
  const {
    product,
    config,
    activeSectionDef,
    activeSectionConfig,
    selectedElementId,
    selectedElement,
    pricing,
    isPricingLoading,
    textureVersion,
    isEmbedMode,
    setVariantId,
    setFrameId,
    toggleAddon,
    setSectionColor,
    applyColorToAll,
    addTextElement,
    addImageElement,
    updateElement,
    removeElement,
    selectSection,
    setSelectedElementId,
    resetConfiguration,
  } = useConfigurator('custom-canopy-tent');

  const threeRef = useRef<ThreePreviewHandle | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [cartResult, setCartResult] = useState<ShopifyAddToCartResult | null>(
    null
  );

  // Notify parent window of container height when embedded in an iframe
  useEffect(() => {
    if (!isEmbedMode) return;
    const sendHeight = () => {
      notifyParentIframeResize(document.documentElement.scrollHeight);
    };
    sendHeight();
    window.addEventListener('resize', sendHeight);
    return () => window.removeEventListener('resize', sendHeight);
  }, [isEmbedMode]);

  const handleExportPdf = async () => {
    if (!pricing) return;
    const snapshot3dDataUrl = threeRef.current?.captureSnapshot();
    const uvAtlasDataUrl = threeRef.current?.getUvAtlasDataUrl();
    await generateConfigurationPdf({
      product,
      config,
      pricing,
      snapshot3dDataUrl,
      uvAtlasDataUrl,
    });
  };

  const handleAddToCart = async () => {
    if (!pricing) return;
    setIsAddingToCart(true);
    try {
      const snapshot3dDataUrl = threeRef.current?.captureSnapshot();
      const payload = buildShopifyPayload(
        product,
        config,
        pricing,
        snapshot3dDataUrl
      );
      const result = await addToShopifyCart(payload);
      setCartResult(result);
    } finally {
      setIsAddingToCart(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#f3f0ee] overflow-x-hidden">
      <HeaderBar
        product={product}
        pricing={pricing}
        isPricingLoading={isPricingLoading}
        isAddingToCart={isAddingToCart}
        isEmbedMode={isEmbedMode}
        onReset={resetConfiguration}
        onExportPdf={handleExportPdf}
        onAddToCart={handleAddToCart}
      />

      {/* Main Studio Grid */}
      <main className="flex-1 min-h-0 px-3 sm:px-5 pt-3 pb-2 grid grid-cols-1 lg:grid-cols-12 gap-4 max-w-[1600px] w-full mx-auto">
        {/* Left Stage: 3D Studio (or Full 2D Editor when toggled) */}
        <section className="lg:col-span-7 h-[380px] sm:h-[460px] lg:h-full min-h-0 relative">
          <div className={viewMode === '3d' ? 'w-full h-full' : 'hidden'}>
            <ThreePreview
              ref={threeRef}
              product={product}
              config={config}
              activeSection={activeSectionDef}
              textureVersion={textureVersion}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              onSelectSection={selectSection}
            />
          </div>

          {viewMode === '2d' && (
            <div className="w-full h-full relative">
              <Canvas2DEditor
                sectionDef={activeSectionDef}
                sectionConfig={activeSectionConfig}
                selectedElementId={selectedElementId}
                textureVersion={textureVersion}
                expanded
                onSelectElement={setSelectedElementId}
                onUpdateElement={updateElement}
                onRemoveElement={removeElement}
              />
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className="absolute bottom-3.5 left-3.5 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#141414] text-[#F5B335] text-xs font-bold shadow-md cursor-pointer"
              >
                <Box className="w-3.5 h-3.5" />
                Back to 3D View
              </button>
            </div>
          )}
        </section>

        {/* Right Column: Compact 2D Editor + Tabbed Configurator + Total Price Card */}
        <aside className="lg:col-span-5 flex flex-col gap-3 min-h-[560px] lg:min-h-0 lg:h-full">
          {viewMode === '3d' && (
            <div className="shrink-0">
              <Canvas2DEditor
                sectionDef={activeSectionDef}
                sectionConfig={activeSectionConfig}
                selectedElementId={selectedElementId}
                textureVersion={textureVersion}
                onSelectElement={setSelectedElementId}
                onUpdateElement={updateElement}
                onRemoveElement={removeElement}
              />
            </div>
          )}

          <div className="flex-1 min-h-0">
            <SectionPanel
              product={product}
              config={config}
              activeSectionDef={activeSectionDef}
              selectedElement={selectedElement}
              pricing={pricing}
              isPricingLoading={isPricingLoading}
              onSelectSection={selectSection}
              onFocusSection={(sec) => {
                setViewMode('3d');
                threeRef.current?.focusSection(sec);
              }}
              onSetVariant={setVariantId}
              onSetFrame={setFrameId}
              onToggleAddon={toggleAddon}
              onSetSectionColor={setSectionColor}
              onApplyColorToAll={applyColorToAll}
              onAddText={addTextElement}
              onAddImage={addImageElement}
              onSelectElement={setSelectedElementId}
              onUpdateElement={updateElement}
              onRemoveElement={removeElement}
            />
          </div>
        </aside>
      </main>

      {/* Bottom Trust Strip & Signature Curved Corner CTA */}
      {!isEmbedMode && (
        <footer className="relative shrink-0 mt-1">
          <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
            {/* 4 Trust Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1 lg:max-w-3xl">
              <div className="flex items-center gap-2 bg-white rounded-xl border border-stone-200 px-3 py-2 shadow-2xs">
                <Gem className="w-4 h-4 text-[#F5B335] shrink-0" />
                <span className="text-[11px] font-semibold text-[#141414] leading-tight">
                  Premium Quality Materials
                </span>
              </div>
              <div className="flex items-center gap-2 bg-white rounded-xl border border-stone-200 px-3 py-2 shadow-2xs">
                <Headphones className="w-4 h-4 text-[#F5B335] shrink-0" />
                <span className="text-[11px] font-semibold text-[#141414] leading-tight">
                  Free Design Support
                </span>
              </div>
              <div className="flex items-center gap-2 bg-white rounded-xl border border-stone-200 px-3 py-2 shadow-2xs">
                <Zap className="w-4 h-4 text-[#F5B335] shrink-0" />
                <span className="text-[11px] font-semibold text-[#141414] leading-tight">
                  Fast Production
                </span>
              </div>
              <div className="flex items-center gap-2 bg-white rounded-xl border border-stone-200 px-3 py-2 shadow-2xs">
                <Globe className="w-4 h-4 text-[#F5B335] shrink-0" />
                <span className="text-[11px] font-semibold text-[#141414] leading-tight">
                  Worldwide Shipping
                </span>
              </div>
            </div>

            {/* Mobile CTA (visible below lg) */}
            <div className="w-full lg:hidden">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isAddingToCart || isPricingLoading || !pricing}
                className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#141414] text-[#F5B335] text-sm font-extrabold uppercase tracking-wide shadow-md cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Cart</span>
                <span className="px-2 py-0.5 rounded-full bg-[#F5B335] text-[#141414] text-xs font-black">
                  ${pricing?.totalPrice.toFixed(0) ?? '0'}
                </span>
              </button>
            </div>
          </div>

          {/* Desktop Bottom-Right Curved Black & Gold Wave + Floating Add to Cart */}
          <div className="hidden lg:block pointer-events-none fixed bottom-0 right-0 z-30 w-[430px] h-[78px] overflow-hidden">
            <svg
              viewBox="0 0 430 78"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-full"
              preserveAspectRatio="none"
            >
              {/* Gold accent wave */}
              <path
                d="M0 78C56 78 88 14 156 14H430V78H0Z"
                fill="#F5B335"
              />
              {/* Charcoal primary wave */}
              <path
                d="M32 78C86 78 112 8 182 8H430V78H32Z"
                fill="#141414"
              />
            </svg>

            <div className="pointer-events-auto absolute bottom-3 right-6">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isAddingToCart || isPricingLoading || !pricing}
                className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F5B335] hover:bg-[#eab028] disabled:opacity-60 text-[#141414] text-xs font-black uppercase tracking-wide shadow-lg transition cursor-pointer"
              >
                {isAddingToCart ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShoppingCart className="w-4 h-4" />
                )}
                <span>Add to Cart</span>
                <span className="px-2 py-0.5 rounded-full bg-[#141414] text-[#F5B335] text-xs font-black">
                  {isPricingLoading
                    ? '…'
                    : `$${pricing?.totalPrice.toFixed(0) ?? '0'}`}
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </footer>
      )}

      <ShopifyCartModal
        cartResult={cartResult}
        embedModalOpen={false}
        config={config}
        onClose={() => setCartResult(null)}
        onExportPdf={handleExportPdf}
      />
    </div>
  );
}

export default App;
