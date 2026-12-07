import { CheckCircle2, X, FileDown, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { ShopifyAddToCartResult } from '../services/shopifyService';
import { ConfigurationState } from '../types/configurator';

interface ModalProps {
  cartResult: ShopifyAddToCartResult | null;
  embedModalOpen: boolean;
  config: ConfigurationState;
  onClose: () => void;
  onExportPdf: () => void;
}

export function ShopifyCartModal({
  cartResult,
  embedModalOpen,
  config,
  onClose,
  onExportPdf,
}: ModalProps) {
  const [copied, setCopied] = useState(false);

  if (!cartResult && !embedModalOpen) return null;

  const iframeSnippet = `<iframe\n  src="${
    typeof window !== 'undefined' ? window.location.origin : ''
  }/?embed=true"\n  width="100%"\n  height="760"\n  style="border:0; border-radius:12px;"\n  allow="clipboard-write"\n></iframe>`;

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            {cartResult ? (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  Added to Shopify Cart (Mock Integration)
                </h2>
              </>
            ) : (
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Iframe Embed & Structured Configuration JSON
              </h2>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {cartResult ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-emerald-700 font-semibold">Cart Token</div>
                  <div className="font-mono text-[11px] text-emerald-900 mt-1 truncate">
                    {cartResult.cartToken}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-semibold">Unit Price</div>
                  <div className="text-base font-extrabold text-slate-900 mt-0.5">
                    ${cartResult.payload.unitPrice.toFixed(2)}{' '}
                    {cartResult.payload.currency}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-semibold">
                    Iframe postMessage
                  </div>
                  <div className="text-slate-800 font-medium mt-1">
                    {cartResult.dispatchedToParentIframe
                      ? 'Dispatched to parent'
                      : 'Standalone mode'}
                  </div>
                </div>
              </div>

              {cartResult.payload.previewDataUrl && (
                <div>
                  <div className="font-bold text-slate-700 mb-1.5">
                    Order Attachment Preview
                  </div>
                  <img
                    src={cartResult.payload.previewDataUrl}
                    alt="3D Canopy Preview"
                    className="w-full max-h-48 object-contain rounded-xl border border-slate-200 bg-slate-100"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-slate-700">
                    Shopify Line Item Payload
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(JSON.stringify(cartResult.payload, null, 2))
                    }
                    className="flex items-center gap-1 text-blue-600 hover:underline font-medium"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copied ? 'Copied' : 'Copy JSON'}
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto max-h-56">
                  {JSON.stringify(
                    {
                      variantId: cartResult.payload.variantId,
                      sku: cartResult.payload.sku,
                      quantity: cartResult.payload.quantity,
                      unitPrice: cartResult.payload.unitPrice,
                      properties: cartResult.payload.properties,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-slate-700">
                    Embeddable Iframe Snippet (?embed=true)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(iframeSnippet)}
                    className="flex items-center gap-1 text-blue-600 hover:underline font-medium"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copied ? 'Copied' : 'Copy HTML'}
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-slate-900 text-emerald-300 font-mono text-[11px] overflow-x-auto">
                  {iframeSnippet}
                </pre>
                <p className="mt-1.5 text-slate-500">
                  Listens for <code>LOAD_CONFIGURATION</code> and emits{' '}
                  <code>CONFIGURATOR_ADD_TO_CART</code> &{' '}
                  <code>CONFIGURATOR_RESIZE</code> via <code>window.postMessage</code>.
                </p>
              </div>

              <div>
                <span className="block font-bold text-slate-700 mb-1.5">
                  Live Structured Configuration Data
                </span>
                <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto max-h-60">
                  {JSON.stringify(config, null, 2)}
                </pre>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onExportPdf}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800"
          >
            <FileDown className="w-3.5 h-3.5 text-blue-600" />
            Download Production PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
