import { useCallback, useEffect, useMemo, useState } from 'react';
import { getProductById } from '../config/products';
import { pricingService } from '../services/pricingService';
import {
  notifyParentIframeChanged,
  notifyParentIframeReady,
} from '../services/shopifyService';
import { sharedImageCache } from '../utils/textureComposer';
import {
  ConfigurationState,
  DesignElement,
  ImageElement,
  PricingResponse,
  ProductSchema,
  SectionConfig,
  TextElement,
} from '../types/configurator';

function createInitialConfig(product: ProductSchema): ConfigurationState {
  const sections: Record<string, SectionConfig> = {};

  for (const sec of product.sections) {
    sections[sec.id] = {
      sectionId: sec.id,
      backgroundColor: '#EFA826',
      elements: [],
    };
  }

  // Starter sample customization on Front Roof & Front Valance
  if (sections['front-roof']) {
    sections['front-roof'].elements.push({
      id: 'el-starter-roof',
      type: 'text',
      text: 'YOUR BRAND',
      fontFamily: 'Montserrat',
      fontSize: 1,
      fontWeight: 'bold',
      color: '#141414',
      align: 'center',
      x: 0.5,
      y: 0.64,
      width: 0.56,
      height: 0.16,
      rotation: 0,
      opacity: 1,
    });
  }

  if (sections['front-valance']) {
    sections['front-valance'].backgroundColor = '#141414';
    sections['front-valance'].elements.push({
      id: 'el-starter-valance',
      type: 'text',
      text: 'WWW.YOURCOMPANY.COM',
      fontFamily: 'Oswald',
      fontSize: 1,
      fontWeight: 'bold',
      color: '#F5B335',
      align: 'center',
      x: 0.5,
      y: 0.5,
      width: 0.68,
      height: 0.48,
      rotation: 0,
      opacity: 1,
    });
  }

  return {
    productId: product.id,
    variantId: product.defaultVariantId,
    frameId: product.defaultFrameId,
    addonIds: [],
    sections,
    updatedAt: new Date().toISOString(),
  };
}

const STORAGE_KEY_PREFIX = 'mvp_configurator_state_';

function loadSavedConfig(product: ProductSchema): ConfigurationState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${product.id}`);
      if (raw) {
        const parsed = JSON.parse(raw) as ConfigurationState;
        if (parsed && parsed.productId === product.id && parsed.sections) {
          // Preload any uploaded images into cache
          for (const sec of Object.values(parsed.sections)) {
            for (const el of sec.elements) {
              if (el.type === 'image') {
                sharedImageCache.load(el.src).catch(() => {});
              }
            }
          }
          return parsed;
        }
      }
    } catch {
      // Ignore storage errors
    }
  }
  return createInitialConfig(product);
}

export function useConfigurator(defaultProductId = 'custom-canopy-tent') {
  const resolvedProductId = useMemo(() => {
    if (typeof window === 'undefined') return defaultProductId;
    const param = new URLSearchParams(window.location.search).get('product');
    return param || defaultProductId;
  }, [defaultProductId]);

  const product = useMemo(
    () => getProductById(resolvedProductId),
    [resolvedProductId]
  );

  const [config, setConfig] = useState<ConfigurationState>(() =>
    loadSavedConfig(product)
  );
  const [activeSectionId, setActiveSectionId] = useState<string>(
    product.sections[0].id
  );
  const [selectedElementId, setSelectedElementId] = useState<string | null>(
    'el-starter-roof'
  );
  const [pricing, setPricing] = useState<PricingResponse | null>(null);
  const [isPricingLoading, setIsPricingLoading] = useState<boolean>(true);
  const [textureVersion, setTextureVersion] = useState<number>(0);

  const isEmbedMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('embed') === 'true' || window.self !== window.top;
  }, []);

  // Fetch dynamic pricing whenever configuration changes
  useEffect(() => {
    const controller = new AbortController();
    setIsPricingLoading(true);

    pricingService
      .calculateQuote(product, config, controller.signal)
      .then((res) => {
        setPricing(res);
        setIsPricingLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setIsPricingLoading(false);
      });

    return () => controller.abort();
  }, [product, config]);

  // Persist structured configuration in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        `${STORAGE_KEY_PREFIX}${product.id}`,
        JSON.stringify(config)
      );
    } catch {
      // Ignore quota exceeded for very large uploaded images
    }
  }, [product.id, config]);

  // Notify parent iframe when ready and whenever configuration/pricing updates
  useEffect(() => {
    notifyParentIframeReady(product.id);
  }, [product.id]);

  useEffect(() => {
    notifyParentIframeChanged(config, pricing);
  }, [config, pricing]);

  // Listen for iframe parent messages (e.g. pre-loading a saved configuration)
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'LOAD_CONFIGURATION' && event.data?.config) {
        setConfig(event.data.config as ConfigurationState);
        setTextureVersion((v) => v + 1);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const touch = useCallback(() => {
    setTextureVersion((v) => v + 1);
  }, []);

  const setVariantId = useCallback((variantId: string) => {
    setConfig((prev) => ({
      ...prev,
      variantId,
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const setFrameId = useCallback((frameId: string) => {
    setConfig((prev) => ({
      ...prev,
      frameId,
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const toggleAddon = useCallback((addonId: string) => {
    setConfig((prev) => {
      const exists = prev.addonIds.includes(addonId);
      const addonIds = exists
        ? prev.addonIds.filter((id) => id !== addonId)
        : [...prev.addonIds, addonId];
      return {
        ...prev,
        addonIds,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const setSectionColor = useCallback(
    (sectionId: string, color: string) => {
      setConfig((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        sections: {
          ...prev.sections,
          [sectionId]: {
            ...prev.sections[sectionId],
            backgroundColor: color,
          },
        },
      }));
      touch();
    },
    [touch]
  );

  const applyColorToAll = useCallback(
    (color: string, group?: 'roof' | 'valance') => {
      setConfig((prev) => {
        const nextSections = { ...prev.sections };
        for (const sec of product.sections) {
          if (!group || sec.group === group) {
            nextSections[sec.id] = {
              ...nextSections[sec.id],
              backgroundColor: color,
            };
          }
        }
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          sections: nextSections,
        };
      });
      touch();
    },
    [product.sections, touch]
  );

  const addTextElement = useCallback(
    (sectionId: string, initialText = 'CUSTOM TEXT') => {
      const sectionDef = product.sections.find((s) => s.id === sectionId);
      const isTriangle = sectionDef?.shape === 'triangle';
      const newEl: TextElement = {
        id: `txt-${Date.now().toString(36)}`,
        type: 'text',
        text: initialText,
        fontFamily: 'Montserrat',
        fontSize: 1,
        fontWeight: 'bold',
        color: '#FFFFFF',
        align: 'center',
        x: 0.5,
        y: isTriangle ? 0.65 : 0.5,
        width: 0.55,
        height: isTriangle ? 0.16 : 0.44,
        rotation: 0,
        opacity: 1,
      };

      setConfig((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        sections: {
          ...prev.sections,
          [sectionId]: {
            ...prev.sections[sectionId],
            elements: [...prev.sections[sectionId].elements, newEl],
          },
        },
      }));
      setSelectedElementId(newEl.id);
      touch();
    },
    [product.sections, touch]
  );

  const addImageElement = useCallback(
    async (sectionId: string, file: File) => {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const img = await sharedImageCache.load(dataUrl);
      const sectionDef = product.sections.find((s) => s.id === sectionId);
      const sectionAspect = sectionDef?.aspectRatio ?? 1.35;
      const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);

      // Fit cleanly inside the section while preserving image aspect ratio
      let normW = 0.36;
      let normH = (normW * sectionAspect) / imgAspect;
      if (normH > 0.55) {
        normH = 0.55;
        normW = (normH * imgAspect) / sectionAspect;
      }

      const newEl: ImageElement = {
        id: `img-${Date.now().toString(36)}`,
        type: 'image',
        src: dataUrl,
        fileName: file.name,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        x: 0.5,
        y: sectionDef?.shape === 'triangle' ? 0.62 : 0.5,
        width: normW,
        height: normH,
        rotation: 0,
        opacity: 1,
      };

      setConfig((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        sections: {
          ...prev.sections,
          [sectionId]: {
            ...prev.sections[sectionId],
            elements: [...prev.sections[sectionId].elements, newEl],
          },
        },
      }));
      setSelectedElementId(newEl.id);
      touch();
    },
    [product.sections, touch]
  );

  const updateElement = useCallback(
    (sectionId: string, elementId: string, patch: Partial<DesignElement>) => {
      setConfig((prev) => {
        const sec = prev.sections[sectionId];
        if (!sec) return prev;
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          sections: {
            ...prev.sections,
            [sectionId]: {
              ...sec,
              elements: sec.elements.map((el) =>
                el.id === elementId ? ({ ...el, ...patch } as DesignElement) : el
              ),
            },
          },
        };
      });
      touch();
    },
    [touch]
  );

  const removeElement = useCallback(
    (sectionId: string, elementId: string) => {
      setConfig((prev) => {
        const sec = prev.sections[sectionId];
        if (!sec) return prev;
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          sections: {
            ...prev.sections,
            [sectionId]: {
              ...sec,
              elements: sec.elements.filter((el) => el.id !== elementId),
            },
          },
        };
      });
      setSelectedElementId((prev) => (prev === elementId ? null : prev));
      touch();
    },
    [touch]
  );

  const selectSection = useCallback((sectionId: string) => {
    setActiveSectionId(sectionId);
    setSelectedElementId(null);
  }, []);

  const resetConfiguration = useCallback(() => {
    setConfig(createInitialConfig(product));
    setActiveSectionId(product.sections[0].id);
    setSelectedElementId('el-starter-roof');
    touch();
  }, [product, touch]);

  const activeSectionDef = useMemo(
    () =>
      product.sections.find((s) => s.id === activeSectionId) ??
      product.sections[0],
    [product.sections, activeSectionId]
  );

  const activeSectionConfig = config.sections[activeSectionDef.id];
  const selectedElement =
    activeSectionConfig?.elements.find((e) => e.id === selectedElementId) ??
    null;

  return {
    product,
    config,
    activeSectionId,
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
  };
}
