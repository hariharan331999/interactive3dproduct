import { useEffect, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  Trash2,
  Move,
} from 'lucide-react';
import {
  DesignElement,
  SectionConfig,
  SectionDefinition,
} from '../types/configurator';
import {
  renderSectionToCanvas,
  sharedImageCache,
  traceSectionPath,
} from '../utils/textureComposer';

interface Canvas2DEditorProps {
  sectionDef: SectionDefinition;
  sectionConfig: SectionConfig;
  selectedElementId: string | null;
  textureVersion: number;
  expanded?: boolean;
  onSelectElement: (id: string | null) => void;
  onUpdateElement: (
    sectionId: string,
    elementId: string,
    patch: Partial<DesignElement>
  ) => void;
  onRemoveElement: (sectionId: string, elementId: string) => void;
}

type DragMode = 'move' | 'resize-br';

interface DragState {
  mode: DragMode;
  elementId: string;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
}

export function Canvas2DEditor({
  sectionDef,
  sectionConfig,
  selectedElementId,
  textureVersion,
  expanded = false,
  onSelectElement,
  onUpdateElement,
  onRemoveElement,
}: Canvas2DEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  // Logical canvas pixel dimensions based on section aspect ratio
  const canvasW = 640;
  const canvasH = Math.round(canvasW / sectionDef.aspectRatio);

  // Redraw 2D editor canvas whenever section state or selection changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasW, canvasH);

    // Draw the actual section artwork
    renderSectionToCanvas(
      ctx,
      canvasW,
      canvasH,
      sectionDef,
      sectionConfig,
      sharedImageCache
    );

    // Draw safe print margin outline
    ctx.save();
    traceSectionPath(ctx, canvasW, canvasH, sectionDef.shape);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle center crosshair guide
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(canvasW / 2, 0);
    ctx.lineTo(canvasW / 2, canvasH);
    ctx.moveTo(0, canvasH / 2);
    ctx.lineTo(canvasW, canvasH / 2);
    ctx.stroke();
    ctx.restore();

    // Draw selection box & resize handle for selected element
    const selected = sectionConfig.elements.find(
      (e) => e.id === selectedElementId
    );
    if (selected) {
      const cx = selected.x * canvasW;
      const cy = selected.y * canvasH;
      const w = selected.width * canvasW;
      const h = selected.height * canvasH;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((selected.rotation * Math.PI) / 180);

      ctx.strokeStyle = '#F5B335';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 3]);
      ctx.strokeRect(-w / 2, -h / 2, w, h);

      // Bottom-right resize handle
      ctx.setLineDash([]);
      ctx.fillStyle = '#141414';
      ctx.strokeStyle = '#F5B335';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }, [
    canvasW,
    canvasH,
    sectionDef,
    sectionConfig,
    selectedElementId,
    textureVersion,
  ]);

  const getNormalizedCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { nx: 0.5, ny: 0.5 };
    const rect = canvas.getBoundingClientRect();
    return {
      nx: (clientX - rect.left) / rect.width,
      ny: (clientY - rect.top) / rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { nx, ny } = getNormalizedCoords(e.clientX, e.clientY);

    // Check resize handle of selected element first
    const selected = sectionConfig.elements.find(
      (el) => el.id === selectedElementId
    );
    if (selected) {
      const handleX = selected.x + selected.width / 2;
      const handleY = selected.y + selected.height / 2;
      if (Math.hypot(nx - handleX, ny - handleY) < 0.045) {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragState({
          mode: 'resize-br',
          elementId: selected.id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          origX: selected.x,
          origY: selected.y,
          origW: selected.width,
          origH: selected.height,
        });
        return;
      }
    }

    // Hit-test elements from top-most to bottom-most
    for (let i = sectionConfig.elements.length - 1; i >= 0; i--) {
      const el = sectionConfig.elements[i];
      const halfW = Math.max(0.06, el.width / 2);
      const halfH = Math.max(0.06, el.height / 2);
      if (
        nx >= el.x - halfW &&
        nx <= el.x + halfW &&
        ny >= el.y - halfH &&
        ny <= el.y + halfH
      ) {
        onSelectElement(el.id);
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragState({
          mode: 'move',
          elementId: el.id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          origX: el.x,
          origY: el.y,
          origW: el.width,
          origH: el.height,
        });
        return;
      }
    }

    onSelectElement(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragState || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const dx = (e.clientX - dragState.startClientX) / rect.width;
    const dy = (e.clientY - dragState.startClientY) / rect.height;

    if (dragState.mode === 'move') {
      let nextX = Math.min(0.95, Math.max(0.05, dragState.origX + dx));
      let nextY = Math.min(0.95, Math.max(0.05, dragState.origY + dy));

      // Gentle magnetic snap to center
      if (Math.abs(nextX - 0.5) < 0.02) nextX = 0.5;
      if (Math.abs(nextY - 0.5) < 0.02) nextY = 0.5;

      onUpdateElement(sectionDef.id, dragState.elementId, {
        x: nextX,
        y: nextY,
      });
    } else if (dragState.mode === 'resize-br') {
      const nextW = Math.min(0.95, Math.max(0.08, dragState.origW + dx * 2));
      const nextH = Math.min(0.95, Math.max(0.08, dragState.origH + dy * 2));
      onUpdateElement(sectionDef.id, dragState.elementId, {
        width: nextW,
        height: nextH,
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragState) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setDragState(null);
    }
  };

  const selectedEl = sectionConfig.elements.find(
    (el) => el.id === selectedElementId
  );

  return (
    <div
      className={`flex flex-col bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm ${
        expanded ? 'h-full' : ''
      }`}
    >
      {/* 2D Editor Header matching reference */}
      <div className="flex items-center justify-between pr-3 border-b border-stone-200 bg-white">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 bg-[#F5B335] text-[#141414] px-3.5 py-2.5 rounded-br-xl font-extrabold text-xs uppercase tracking-wider shrink-0">
            <Move className="w-3.5 h-3.5" />
            <span>2D Section Editor</span>
          </div>
          <span className="text-xs font-bold text-[#141414] uppercase tracking-wider truncate">
            {sectionDef.label}
          </span>
        </div>

        {selectedEl ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                onUpdateElement(sectionDef.id, selectedEl.id, { x: 0.5 })
              }
              title="Center Horizontally"
              className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-600 transition cursor-pointer"
            >
              <AlignCenterHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateElement(sectionDef.id, selectedEl.id, { y: 0.5 })
              }
              title="Center Vertically"
              className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-600 transition cursor-pointer"
            >
              <AlignCenterVertical className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onRemoveElement(sectionDef.id, selectedEl.id)}
              title="Delete Selected Layer"
              className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <span className="text-[11px] text-stone-400 hidden sm:inline">
            Click or drag artwork
          </span>
        )}
      </div>

      {/* Checkerboard Canvas Workspace */}
      <div
        className={`p-3 flex items-center justify-center ${
          expanded ? 'flex-1 min-h-[260px]' : 'min-h-[145px]'
        }`}
        style={{
          backgroundImage: 'radial-gradient(#d6d3d1 1px, transparent 1px)',
          backgroundSize: '12px 12px',
          backgroundColor: '#fafaf9',
        }}
      >
        <canvas
          ref={canvasRef}
          width={canvasW}
          height={canvasH}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className={`max-w-full w-auto h-auto cursor-crosshair touch-none drop-shadow-sm ${
            expanded ? 'max-h-[420px]' : 'max-h-[160px]'
          }`}
        />
      </div>
    </div>
  );
}
