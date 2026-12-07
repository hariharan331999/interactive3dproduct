import { useRef, useState } from 'react';
import {
  Palette,
  Type,
  ImagePlus,
  Layers,
  Box,
  Receipt,
  Check,
  Trash2,
  Sparkles,
  Tag,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import {
  ConfigurationState,
  DesignElement,
  PricingResponse,
  ProductSchema,
  SectionDefinition,
} from '../types/configurator';

interface SectionPanelProps {
  product: ProductSchema;
  config: ConfigurationState;
  activeSectionDef: SectionDefinition;
  selectedElement: DesignElement | null;
  pricing: PricingResponse | null;
  isPricingLoading: boolean;
  onSelectSection: (sectionId: string) => void;
  onFocusSection: (section: SectionDefinition) => void;
  onSetVariant: (variantId: string) => void;
  onSetFrame: (frameId: string) => void;
  onToggleAddon: (addonId: string) => void;
  onSetSectionColor: (sectionId: string, color: string) => void;
  onApplyColorToAll: (color: string, group?: 'roof' | 'valance') => void;
  onAddText: (sectionId: string) => void;
  onAddImage: (sectionId: string, file: File) => void;
  onSelectElement: (id: string | null) => void;
  onUpdateElement: (
    sectionId: string,
    elementId: string,
    patch: Partial<DesignElement>
  ) => void;
  onRemoveElement: (sectionId: string, elementId: string) => void;
}

type TabKey = 'customize' | 'options' | 'pricing';

const FONT_FAMILIES = ['Montserrat', 'Inter', 'Oswald', 'Playfair Display'];

export function SectionPanel({
  product,
  config,
  activeSectionDef,
  selectedElement,
  pricing,
  isPricingLoading,
  onSelectSection,
  onFocusSection,
  onSetVariant,
  onSetFrame,
  onToggleAddon,
  onSetSectionColor,
  onApplyColorToAll,
  onAddText,
  onAddImage,
  onSelectElement,
  onUpdateElement,
  onRemoveElement,
}: SectionPanelProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('customize');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeSecConfig = config.sections[activeSectionDef.id];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onAddImage(activeSectionDef.id, file);
      e.target.value = '';
    }
  };

  return (
    <div className="flex flex-col h-full gap-3 min-h-0">
      <div className="flex-1 flex flex-col min-h-0 bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        {/* Tabs matching reference yellow active pill */}
        <div className="grid grid-cols-3 border-b border-stone-200 bg-stone-50/80 px-1.5 pt-1.5 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('customize')}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-extrabold uppercase tracking-wide rounded-t-xl transition cursor-pointer ${
              activeTab === 'customize'
                ? 'bg-[#F5B335] text-[#141414] shadow-xs'
                : 'text-stone-600 hover:text-[#141414] hover:bg-stone-100'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            Customize
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('options')}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-extrabold uppercase tracking-wide rounded-t-xl transition cursor-pointer ${
              activeTab === 'options'
                ? 'bg-[#F5B335] text-[#141414] shadow-xs'
                : 'text-stone-600 hover:text-[#141414] hover:bg-stone-100'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            Size &amp; Frame
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pricing')}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-extrabold uppercase tracking-wide rounded-t-xl transition cursor-pointer ${
              activeTab === 'pricing'
                ? 'bg-[#F5B335] text-[#141414] shadow-xs'
                : 'text-stone-600 hover:text-[#141414] hover:bg-stone-100'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            Pricing
          </button>
        </div>

      {/* Scrollable Panel Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === 'customize' && (
          <>
            {/* 1. Section Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  1. Select Tent Section
                </span>
                <span className="text-[11px] text-slate-400">
                  8 independent zones
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {product.sections.map((sec) => {
                  const isActive = sec.id === activeSectionDef.id;
                  const count = config.sections[sec.id]?.elements.length ?? 0;
                  const bg = config.sections[sec.id]?.backgroundColor ?? '#1D4ED8';
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        onSelectSection(sec.id);
                        onFocusSection(sec);
                      }}
                      className={`flex items-center justify-between px-2.5 py-2 rounded-lg border text-left text-xs transition ${
                        isActive
                          ? 'border-[#141414] bg-amber-50/80 text-[#141414] font-bold ring-1 ring-[#F5B335]'
                          : 'border-stone-200 hover:border-stone-300 text-stone-700 bg-white'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="w-3 h-3 rounded-sm border border-black/15 shrink-0"
                          style={{ backgroundColor: bg }}
                        />
                        <span className="truncate">{sec.shortLabel}</span>
                      </span>
                      {count > 0 && (
                        <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#141414] text-[#F5B335]">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Section Fabric Color */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  2. {activeSectionDef.shortLabel} Color
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onApplyColorToAll(
                        activeSecConfig.backgroundColor,
                        activeSectionDef.group
                      )
                    }
                    className="text-[11px] font-semibold text-[#B45309] hover:underline"
                  >
                    Apply to all {activeSectionDef.group}s
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() =>
                      onApplyColorToAll(activeSecConfig.backgroundColor)
                    }
                    className="text-[11px] font-medium text-slate-600 hover:underline"
                  >
                    All
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {product.palette.map((hex) => {
                  const selected =
                    activeSecConfig.backgroundColor.toLowerCase() ===
                    hex.toLowerCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        onSetSectionColor(activeSectionDef.id, hex)
                      }
                      title={hex}
                      className={`w-7 h-7 rounded-full border transition flex items-center justify-center ${
                        selected
                          ? 'ring-2 ring-offset-2 ring-[#141414] border-stone-400 scale-105'
                          : 'border-stone-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: hex }}
                    >
                      {selected && (
                        <Check
                          className={`w-3.5 h-3.5 ${
                            hex.toUpperCase() === '#FFFFFF'
                              ? 'text-slate-800'
                              : 'text-white'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}

                {/* Custom Hex Picker */}
                <label
                  title="Custom Color"
                  className="w-7 h-7 rounded-full border border-dashed border-slate-400 flex items-center justify-center cursor-pointer hover:border-blue-600 overflow-hidden text-[10px] font-bold text-slate-500"
                >
                  +
                  <input
                    type="color"
                    value={activeSecConfig.backgroundColor}
                    onChange={(e) =>
                      onSetSectionColor(activeSectionDef.id, e.target.value)
                    }
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {/* 3. Add Text & Upload Logo */}
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                3. Add Artwork (+${activeSectionDef.customPrintPrice} print)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onAddText(activeSectionDef.id)}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-stone-200 bg-stone-50 hover:bg-amber-50 hover:border-[#F5B335] text-xs font-semibold text-[#141414] transition"
                >
                  <Type className="w-4 h-4 text-[#D97706]" />
                  Add Text
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-stone-200 bg-stone-50 hover:bg-amber-50 hover:border-[#F5B335] text-xs font-semibold text-[#141414] transition"
                >
                  <ImagePlus className="w-4 h-4 text-[#141414]" />
                  Upload Logo
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>

            {/* 4. Active Section Layers */}
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Layers className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Layers ({activeSecConfig.elements.length})
                </span>
              </div>

              {activeSecConfig.elements.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">
                  No text or logos on {activeSectionDef.shortLabel} yet.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {activeSecConfig.elements.map((el) => {
                    const isSel = selectedElement?.id === el.id;
                    return (
                      <div
                        key={el.id}
                        onClick={() => onSelectElement(el.id)}
                        className={`flex items-center justify-between px-2.5 py-2 rounded-lg border text-xs cursor-pointer transition ${
                          isSel
                            ? 'border-[#141414] bg-amber-50 text-[#141414] font-semibold'
                            : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                        }`}
                      >
                        <span className="truncate">
                          {el.type === 'text'
                            ? `Text: "${el.text}"`
                            : `Image: ${el.fileName}`}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveElement(activeSectionDef.id, el.id);
                          }}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 5. Selected Element Inspector */}
            {selectedElement && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Edit Selected{' '}
                    {selectedElement.type === 'text' ? 'Text' : 'Image'}
                  </span>
                </div>

                {selectedElement.type === 'text' && (
                  <>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Text Content
                      </label>
                      <input
                        type="text"
                        value={selectedElement.text}
                        onChange={(e) =>
                          onUpdateElement(
                            activeSectionDef.id,
                            selectedElement.id,
                            { text: e.target.value }
                          )
                        }
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Font
                        </label>
                        <select
                          value={selectedElement.fontFamily}
                          onChange={(e) =>
                            onUpdateElement(
                              activeSectionDef.id,
                              selectedElement.id,
                              { fontFamily: e.target.value }
                            )
                          }
                          className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          {FONT_FAMILIES.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Text Color
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={selectedElement.color}
                            onChange={(e) =>
                              onUpdateElement(
                                activeSectionDef.id,
                                selectedElement.id,
                                { color: e.target.value }
                              )
                            }
                            className="w-8 h-8 rounded border border-slate-300 cursor-pointer"
                          />
                          <span className="text-[11px] font-mono text-slate-600">
                            {selectedElement.color}
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="flex justify-between text-[11px] font-medium text-slate-600 mb-1">
                      <span>Scale</span>
                      <span>{Math.round(selectedElement.width * 100)}%</span>
                    </label>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      value={Math.round(selectedElement.width * 100)}
                      onChange={(e) => {
                        const nextW = Number(e.target.value) / 100;
                        const ratio =
                          selectedElement.height /
                          Math.max(0.05, selectedElement.width);
                        onUpdateElement(
                          activeSectionDef.id,
                          selectedElement.id,
                          {
                            width: nextW,
                            height: Math.min(0.92, nextW * ratio),
                          }
                        );
                      }}
                      className="w-full accent-[#F5B335]"
                    />
                  </div>

                  <div>
                    <label className="flex justify-between text-[11px] font-medium text-slate-600 mb-1">
                      <span>Rotation</span>
                      <span>{Math.round(selectedElement.rotation)}°</span>
                    </label>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={Math.round(selectedElement.rotation)}
                      onChange={(e) =>
                        onUpdateElement(
                          activeSectionDef.id,
                          selectedElement.id,
                          { rotation: Number(e.target.value) }
                        )
                      }
                      className="w-full accent-[#F5B335]"
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'options' && (
          <>
            {/* Canopy Size Variants (Loads corresponding GLB) */}
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Canopy Size Variant
              </span>
              <div className="space-y-2">
                {product.variants.map((v) => {
                  const active = v.id === config.variantId;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onSetVariant(v.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition ${
                        active
                          ? 'border-[#141414] bg-amber-50/70 ring-1 ring-[#F5B335]'
                          : 'border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {v.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {v.dimensionsLabel} · SKU: {v.sku}
                        </div>
                      </div>
                      <div className="text-xs font-bold text-slate-900">
                        ${v.basePrice}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Frame Material Finish */}
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Frame Finish
              </span>
              <div className="space-y-2">
                {product.frames.map((f) => {
                  const active = f.id === config.frameId;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onSetFrame(f.id)}
                      className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition ${
                        active
                          ? 'border-[#141414] bg-amber-50/70 ring-1 ring-[#F5B335]'
                          : 'border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-6 h-6 rounded-full border border-slate-300 shrink-0"
                          style={{ backgroundColor: f.colorHex }}
                        />
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {f.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {f.description}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-700">
                        {f.priceDelta === 0 ? 'Included' : `+$${f.priceDelta}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accessories & Add-ons */}
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Hardware & Production Add-Ons
              </span>
              <div className="space-y-2">
                {product.addons.map((addon) => {
                  const checked = config.addonIds.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`flex items-start justify-between p-2.5 rounded-xl border cursor-pointer transition ${
                        checked
                          ? 'border-blue-600 bg-blue-50/60'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleAddon(addon.id)}
                          className="mt-0.5 accent-blue-600"
                        />
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {addon.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {addon.description}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-800 ml-2">
                        +${addon.price}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {activeTab === 'pricing' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#141414] text-white border border-stone-800">
              <div className="flex items-center justify-between text-xs text-stone-400">
                <span>Dynamic API Quote</span>
                <span className="font-mono text-[#F5B335]">
                  {pricing?.quoteId ?? 'Calculating…'}
                </span>
              </div>
              <div className="mt-1 text-2xl font-extrabold text-white">
                {isPricingLoading
                  ? 'Updating…'
                  : `$${pricing?.totalPrice.toFixed(2) ?? '0.00'}`}
              </div>
              <div className="mt-2 pl-2 border-l-2 border-[#F5B335] flex items-center gap-1.5 text-[11px] text-stone-200">
                <Sparkles className="w-3.5 h-3.5 text-[#F5B335]" />
                Production Time: {pricing?.estimatedProductionDays ?? 5} Business Days · Free Layouts
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Itemized Breakdown
              </span>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {pricing?.breakdown.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3 py-2 text-xs bg-white"
                  >
                    <span className="text-slate-700">{item.label}</span>
                    <span className="font-semibold text-slate-900">
                      ${item.amount.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      </div>

      {/* Dark Total Price & Guarantee Card matching reference */}
      <div className="shrink-0 bg-[#141414] text-white rounded-2xl px-4 py-3.5 shadow-md flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-full bg-[#F5B335] text-[#141414] flex items-center justify-center shrink-0 mt-0.5">
            <Tag className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-stone-300 font-medium">
              Total Price
            </div>
            <div className="text-xl font-black text-white leading-tight">
              {isPricingLoading
                ? 'Updating…'
                : `$${pricing?.totalPrice.toFixed(2) ?? '0.00'}`}
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-[10px] text-stone-400 truncate">
              <Clock className="w-3 h-3 text-[#F5B335] shrink-0" />
              <span>
                Production Time: {pricing?.estimatedProductionDays ?? 5} Business Days · Free Layouts
              </span>
            </div>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-white/15 shrink-0">
          <ShieldCheck className="w-4 h-4 text-[#F5B335]" />
          <div className="text-left leading-tight">
            <div className="text-xs font-extrabold text-white">100%</div>
            <div className="text-[10px] text-stone-400">
              Satisfaction Guaranteed
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
