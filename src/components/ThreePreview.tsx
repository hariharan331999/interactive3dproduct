import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  RotateCcw,
  Maximize2,
  Loader2,
  Plus,
  Minus,
  RefreshCw,
  Box,
  PenTool,
  Hand,
} from 'lucide-react';
import {
  ConfigurationState,
  ProductSchema,
  SectionDefinition,
} from '../types/configurator';
import { composeMasterUvAtlas } from '../utils/textureComposer';

export interface ThreePreviewHandle {
  captureSnapshot: () => string | undefined;
  getUvAtlasDataUrl: () => string | undefined;
  focusSection: (section: SectionDefinition) => void;
  resetCamera: () => void;
}

interface ThreePreviewProps {
  product: ProductSchema;
  config: ConfigurationState;
  activeSection: SectionDefinition;
  textureVersion: number;
  viewMode: '3d' | '2d';
  onChangeViewMode: (mode: '3d' | '2d') => void;
  onSelectSection: (sectionId: string) => void;
}

const DEFAULT_CAM_POS = new THREE.Vector3(3.0, 1.9, 3.25);
const DEFAULT_CAM_TARGET = new THREE.Vector3(0, 1.12, 0);

export const ThreePreview = forwardRef<ThreePreviewHandle, ThreePreviewProps>(
  function ThreePreview(
    {
      product,
      config,
      activeSection,
      textureVersion,
      viewMode,
      onChangeViewMode,
      onSelectSection,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const modelGroupRef = useRef<THREE.Group | null>(null);

    const masterCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const canvasTextureRef = useRef<THREE.CanvasTexture | null>(null);
    const metalMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([]);

    const cameraAnimRef = useRef<{
      active: boolean;
      goalPos: THREE.Vector3;
      goalTarget: THREE.Vector3;
    }>({
      active: false,
      goalPos: DEFAULT_CAM_POS.clone(),
      goalTarget: DEFAULT_CAM_TARGET.clone(),
    });

    const [isModelLoading, setIsModelLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [isAutoRotating, setIsAutoRotating] = useState(false);

    const variant =
      product.variants.find((v) => v.id === config.variantId) ??
      product.variants[0];
    const frame =
      product.frames.find((f) => f.id === config.frameId) ?? product.frames[0];

    // Initialize master 2048x2048 UV canvas + Three.js scene once
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const masterCanvas = document.createElement('canvas');
      masterCanvas.width = 2048;
      masterCanvas.height = 2048;
      masterCanvasRef.current = masterCanvas;

      const texture = new THREE.CanvasTexture(masterCanvas);
      texture.flipY = false;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      canvasTextureRef.current = texture;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#e9e7e6');
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(
        40,
        container.clientWidth / Math.max(1, container.clientHeight),
        0.1,
        100
      );
      camera.position.copy(DEFAULT_CAM_POS);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      rendererRef.current = renderer;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.target.copy(DEFAULT_CAM_TARGET);
      controls.minDistance = 2.2;
      controls.maxDistance = 9.0;
      controls.maxPolarAngle = Math.PI / 2 - 0.03;
      controls.autoRotateSpeed = 1.6;
      controls.addEventListener('start', () => {
        cameraAnimRef.current.active = false;
      });
      controlsRef.current = controls;

      // Studio Lighting
      const hemi = new THREE.HemisphereLight(0xffffff, 0xd6d3d1, 1.2);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
      keyLight.position.set(5, 8, 6);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xfff7ed, 0.7);
      fillLight.position.set(-5, 4, -4);
      scene.add(fillLight);

      // Studio Floor
      const floorGeo = new THREE.CircleGeometry(10, 64);
      const floorMat = new THREE.MeshStandardMaterial({
        color: '#dedbd9',
        roughness: 0.9,
        metalness: 0.04,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      // Signature Gold Studio Ring around the tent
      const ringGeo = new THREE.RingGeometry(2.15, 2.18, 96);
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#F5B335',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.003;
      scene.add(ring);

      let rafId = 0;
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        if (cameraAnimRef.current.active) {
          camera.position.lerp(cameraAnimRef.current.goalPos, 0.08);
          controls.target.lerp(cameraAnimRef.current.goalTarget, 0.08);
          if (
            camera.position.distanceTo(cameraAnimRef.current.goalPos) < 0.02
          ) {
            cameraAnimRef.current.active = false;
          }
        }
        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      const resizeObserver = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth;
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      resizeObserver.observe(container);

      // 3D -> 2D Sync: Click any tent fabric section in 3D to select it in the 2D Editor
      const raycaster = new THREE.Raycaster();
      const pointerDownPos = { x: 0, y: 0 };

      const onPointerDown = (ev: PointerEvent) => {
        pointerDownPos.x = ev.clientX;
        pointerDownPos.y = ev.clientY;
      };

      const onPointerUp = (ev: PointerEvent) => {
        // Ignore drags (camera orbit)
        if (
          Math.hypot(
            ev.clientX - pointerDownPos.x,
            ev.clientY - pointerDownPos.y
          ) > 5
        ) {
          return;
        }
        if (!modelGroupRef.current) return;
        const rect = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((ev.clientX - rect.left) / rect.width) * 2 - 1,
          -((ev.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObject(modelGroupRef.current, true);
        for (const hit of hits) {
          if (!hit.uv) continue;
          const rawMat = (hit.object as THREE.Mesh).material;
          const mats = Array.isArray(rawMat) ? rawMat : [rawMat];
          const isFabric = mats.some((m) =>
            (m.name || '').toLowerCase().includes('fabric_mat')
          );
          if (!isFabric) continue;

          // Match UV coordinates against product sections
          const u = hit.uv.x;
          const v = hit.uv.y;
          let bestSec: SectionDefinition | null = null;
          let bestDist = Infinity;
          for (const sec of product.sections) {
            const dx = u - sec.uvRegion.cx;
            const dy = v - sec.uvRegion.cy;
            const dist = Math.hypot(dx, dy);
            if (dist < bestDist) {
              bestDist = dist;
              bestSec = sec;
            }
          }
          if (bestSec && bestDist < 0.28) {
            onSelectSection(bestSec.id);
          }
          break;
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      return () => {
        cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        controls.dispose();
        texture.dispose();
        renderer.dispose();
      };
    }, []);

    // Sync auto-rotate toggle
    useEffect(() => {
      if (controlsRef.current) {
        controlsRef.current.autoRotate = isAutoRotating;
      }
    }, [isAutoRotating]);

    // Load GLB model when variant changes
    useEffect(() => {
      const scene = sceneRef.current;
      const canvasTexture = canvasTextureRef.current;
      if (!scene || !canvasTexture) return;

      let cancelled = false;
      setIsModelLoading(true);
      setLoadError(null);

      const loader = new GLTFLoader();
      loader.load(
        variant.modelUrl,
        (gltf) => {
          if (cancelled) return;

          if (modelGroupRef.current) {
            scene.remove(modelGroupRef.current);
          }
          metalMaterialsRef.current = [];

          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const targetSize = 3.15 * (variant.visualScale ?? 1);
          const scale = targetSize / maxDim;

          root.scale.setScalar(scale);
          root.position.set(
            -center.x * scale,
            -box.min.y * scale,
            -center.z * scale
          );

          root.traverse((obj) => {
            if (!(obj instanceof THREE.Mesh)) return;
            obj.castShadow = true;
            obj.receiveShadow = true;

            const mats = Array.isArray(obj.material)
              ? obj.material
              : [obj.material];

            mats.forEach((mat) => {
              if (!(mat instanceof THREE.MeshStandardMaterial)) return;
              const name = (mat.name || '').toLowerCase();

              if (name.includes('fabric_mat')) {
                mat.map = canvasTexture;
                mat.color.set('#ffffff');
                mat.roughness = 0.78;
                mat.metalness = 0.02;
                mat.side = THREE.DoubleSide;
                mat.needsUpdate = true;
              } else if (name.includes('inner_fabric')) {
                mat.color.set('#f8fafc');
                mat.roughness = 0.85;
                mat.metalness = 0;
                mat.side = THREE.DoubleSide;
                mat.needsUpdate = true;
              } else if (name.includes('metal_mat')) {
                metalMaterialsRef.current.push(mat);
              }
            });
          });

          scene.add(root);
          modelGroupRef.current = root;

          for (const m of metalMaterialsRef.current) {
            m.color.set(frame.colorHex);
            m.metalness = frame.metalness;
            m.roughness = frame.roughness;
            m.needsUpdate = true;
          }

          setIsModelLoading(false);
        },
        undefined,
        (err) => {
          if (cancelled) return;
          console.error('Failed to load GLB:', err);
          setLoadError(`Could not load 3D model (${variant.modelUrl})`);
          setIsModelLoading(false);
        }
      );

      return () => {
        cancelled = true;
      };
    }, [variant.id, variant.modelUrl, variant.visualScale]);

    // Sync frame finish
    useEffect(() => {
      for (const m of metalMaterialsRef.current) {
        m.color.set(frame.colorHex);
        m.metalness = frame.metalness;
        m.roughness = frame.roughness;
        m.needsUpdate = true;
      }
    }, [frame]);

    // Sync 2D configuration -> Master UV CanvasTexture
    useEffect(() => {
      const masterCanvas = masterCanvasRef.current;
      const texture = canvasTextureRef.current;
      if (!masterCanvas || !texture) return;

      composeMasterUvAtlas(masterCanvas, product, config);
      texture.needsUpdate = true;
    }, [product, config, textureVersion]);

    const focusSection = (section: SectionDefinition) => {
      cameraAnimRef.current = {
        active: true,
        goalPos: new THREE.Vector3(...section.cameraPreset.position),
        goalTarget: new THREE.Vector3(...section.cameraPreset.target),
      };
    };

    const resetCamera = () => {
      setIsAutoRotating(false);
      cameraAnimRef.current = {
        active: true,
        goalPos: DEFAULT_CAM_POS.clone(),
        goalTarget: DEFAULT_CAM_TARGET.clone(),
      };
    };

    const zoomBy = (factor: number) => {
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (!camera || !controls) return;
      cameraAnimRef.current.active = false;
      const offset = camera.position.clone().sub(controls.target);
      offset.multiplyScalar(factor);
      const len = offset.length();
      if (len >= controls.minDistance && len <= controls.maxDistance) {
        camera.position.copy(controls.target).add(offset);
      }
    };

    useImperativeHandle(ref, () => ({
      captureSnapshot: () => {
        const renderer = rendererRef.current;
        const scene = sceneRef.current;
        const camera = cameraRef.current;
        if (!renderer || !scene || !camera) return undefined;
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      },
      getUvAtlasDataUrl: () => masterCanvasRef.current?.toDataURL('image/png'),
      focusSection,
      resetCamera,
    }));

    return (
      <div className="relative w-full h-full bg-[#e9e7e6] rounded-2xl overflow-hidden border border-stone-200/90 shadow-sm select-none">
        <div ref={containerRef} className="w-full h-full" />

        {/* Top-left 3D View / 2D Editor pill switcher */}
        <div className="absolute top-3.5 left-3.5 flex items-center bg-white/95 backdrop-blur p-1 rounded-full shadow-md border border-stone-200/80">
          <button
            type="button"
            onClick={() => onChangeViewMode('3d')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              viewMode === '3d'
                ? 'bg-[#141414] text-[#F5B335]'
                : 'text-stone-600 hover:text-[#141414]'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>3D View</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('2d')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              viewMode === '2d'
                ? 'bg-[#141414] text-[#F5B335]'
                : 'text-stone-600 hover:text-[#141414]'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>2D Editor</span>
          </button>
        </div>

        {/* Top-right circular camera action buttons */}
        <div className="absolute top-3.5 right-3.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => focusSection(activeSection)}
            title={`Focus on ${activeSection.label}`}
            className="w-9 h-9 rounded-full bg-white/95 hover:bg-white backdrop-blur flex items-center justify-center shadow-md border border-stone-200 text-[#141414] transition cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetCamera}
            title="Reset Camera"
            className="w-9 h-9 rounded-full bg-white/95 hover:bg-white backdrop-blur flex items-center justify-center shadow-md border border-stone-200 text-[#141414] transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Left-center vertical floating Zoom / Rotate / Reset toolbar */}
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 hidden sm:flex flex-col items-center bg-white/95 backdrop-blur py-1.5 px-1.5 rounded-2xl shadow-md border border-stone-200/80 gap-1">
          <button
            type="button"
            onClick={() => zoomBy(0.84)}
            title="Zoom In"
            className="flex flex-col items-center justify-center w-10 py-1.5 rounded-xl hover:bg-stone-100 text-[#141414] transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="text-[9px] font-semibold text-stone-500 mt-0.5">
              Zoom
            </span>
          </button>
          <div className="w-6 h-px bg-stone-200" />
          <button
            type="button"
            onClick={() => zoomBy(1.18)}
            title="Zoom Out"
            className="flex flex-col items-center justify-center w-10 py-1.5 rounded-xl hover:bg-stone-100 text-[#141414] transition cursor-pointer"
          >
            <Minus className="w-4 h-4" />
            <span className="text-[9px] font-semibold text-stone-500 mt-0.5">
              Zoom
            </span>
          </button>
          <div className="w-6 h-px bg-stone-200" />
          <button
            type="button"
            onClick={() => setIsAutoRotating((v) => !v)}
            title="Toggle Auto-Rotate"
            className={`flex flex-col items-center justify-center w-10 py-1.5 rounded-xl transition cursor-pointer ${
              isAutoRotating
                ? 'bg-[#F5B335] text-[#141414]'
                : 'hover:bg-stone-100 text-[#141414]'
            }`}
          >
            <RefreshCw
              className={`w-4 h-4 ${isAutoRotating ? 'animate-spin' : ''}`}
            />
            <span className="text-[9px] font-semibold mt-0.5">Rotate</span>
          </button>
          <div className="w-6 h-px bg-stone-200" />
          <button
            type="button"
            onClick={resetCamera}
            title="Reset View"
            className="flex flex-col items-center justify-center w-10 py-1.5 rounded-xl hover:bg-stone-100 text-[#141414] transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="text-[9px] font-semibold text-stone-500 mt-0.5">
              Reset
            </span>
          </button>
        </div>

        {/* Bottom-center dark pill hint */}
        <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-[#141414]/80 backdrop-blur text-stone-100 text-[11px] px-3.5 py-1.5 rounded-full pointer-events-none whitespace-nowrap shadow-sm">
          <Hand className="w-3 h-3 text-[#F5B335]" />
          Drag to rotate · Scroll to zoom · Right-drag to pan
        </div>

        {isModelLoading && (
          <div className="absolute inset-0 bg-[#e9e7e6]/85 backdrop-blur-sm flex flex-col items-center justify-center gap-2 text-[#141414]">
            <Loader2 className="w-7 h-7 animate-spin text-[#D97706]" />
            <span className="text-sm font-semibold">
              Loading 3D Canopy Model…
            </span>
          </div>
        )}

        {loadError && (
          <div className="absolute inset-0 bg-red-50/90 flex items-center justify-center p-4 text-center text-sm text-red-700 font-medium">
            {loadError}
          </div>
        )}
      </div>
    );
  }
);
