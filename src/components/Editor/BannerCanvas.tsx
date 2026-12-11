import React, { useRef, useEffect, useState, useCallback } from 'react';
import { BannerArtwork, CanvasElement, TextCanvasElement, ImageCanvasElement, ProductCanvasElement } from '../../types/banner';
import { useBanners } from '../../context/BannerContext';
import { renderBannerToCanvas } from '../../utils/canvasRenderer';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  MoveHorizontal,
  Trash2,
  Copy,
  Plus,
  Minus,
  Move,
  Type,
  Check,
  Wand2,
  Split,
  Eye,
  Sliders,
} from 'lucide-react';

interface BannerCanvasProps {
  artwork: BannerArtwork;
}

export const BannerCanvas: React.FC<BannerCanvasProps> = ({ artwork }) => {
  const {
    activeElementId,
    setActiveElementId,
    moveElementPosition,
    updateElement,
    removeElement,
    duplicateElement,
    addTextElement,
    openBgRemover,
    separateProductIntoElements,
  } = useBanners();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [containerSize, setContainerSize] = useState({ width: 1200, height: 600 });
  const [zoomMultiplier, setZoomMultiplier] = useState<number>(1.0); // 1.0 = Fit whole banner to viewport
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState<{ xPct: number; yPct: number }>({ xPct: 0, yPct: 0 });
  const [isResizing, setIsResizing] = useState(false);
  const [resizeStart, setResizeStart] = useState<{ startX: number; startScale: number }>({ startX: 0, startScale: 1 });

  const isWideFaixa = artwork.widthMeters > 3;
  const elements = artwork.design.elements || [];
  const selectedElement = elements.find(el => el.id === activeElementId);

  const aspect = artwork.widthMeters / artwork.heightMeters;

  // Robust container size tracking using ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setContainerSize({ width: Math.floor(width), height: Math.floor(height) });
        }
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Compute base display dimensions so the entire banner fits and centers with breathing room
  const paddingX = 64;
  const paddingY = 88;
  const availableW = Math.max(300, containerSize.width - paddingX);
  const availableH = Math.max(140, containerSize.height - paddingY);

  let baseFitWidth = availableW;
  let baseFitHeight = baseFitWidth / aspect;

  if (baseFitHeight > availableH) {
    baseFitHeight = availableH;
    baseFitWidth = baseFitHeight * aspect;
  }

  // Multiply by zoom (1.0 fits 100% of the banner in the screen)
  const displayWidth = Math.max(200, Math.round(baseFitWidth * zoomMultiplier));
  const displayHeight = Math.max(30, Math.round(baseFitHeight * zoomMultiplier));

  // Render high-res canvas
  useEffect(() => {
    let isCancelled = false;
    const render = async () => {
      if (!canvasRef.current) return;
      const bufferWidth = isWideFaixa ? 3400 : 1600;
      await renderBannerToCanvas({
        canvas: canvasRef.current,
        artwork,
        targetWidthPx: bufferWidth,
        showBleedMarks: artwork.design.showBleedGuide,
        showGrommets: artwork.design.showGrommetsGuide,
        isHighResExport: false,
      });
    };

    render();
    return () => {
      isCancelled = true;
    };
  }, [artwork, isWideFaixa]);

  // Hit test on canvas click to focus/select element under cursor
  const handleCanvasAreaMouseDown = (e: React.MouseEvent) => {
    if (!wrapperRef.current) return;

    const rect = wrapperRef.current.getBoundingClientRect();
    const clickXPct = ((e.clientX - rect.left) / rect.width) * 100;
    const clickYPct = ((e.clientY - rect.top) / rect.height) * 100;

    // Check from top-most element downwards
    let hitEl: CanvasElement | null = null;
    for (let i = elements.length - 1; i >= 0; i--) {
      const el = elements[i];
      const scale = el.scale || 1;
      let halfW = 8 * scale;
      let halfH = 35 * scale;

      if (el.type === 'text') {
        const textLen = (el as TextCanvasElement).text.length;
        halfW = Math.max(5, Math.min(32, (textLen * 1.0 + 3) * scale));
        halfH = Math.max(20, 36 * scale);
      } else if (el.type === 'image') {
        halfW = (isWideFaixa ? 9 : 22) * scale;
        halfH = (isWideFaixa ? 40 : 25) * scale;
      } else if (el.type === 'product') {
        halfW = (isWideFaixa ? 9 : 22) * scale;
        halfH = (isWideFaixa ? 44 : 25) * scale;
      }

      if (Math.abs(clickXPct - el.xPct) <= halfW && Math.abs(clickYPct - el.yPct) <= halfH) {
        hitEl = el;
        break;
      }
    }

    if (hitEl) {
      e.stopPropagation();
      setActiveElementId(hitEl.id);
      setIsDragging(true);
      setDragOffset({
        xPct: clickXPct - hitEl.xPct,
        yPct: clickYPct - hitEl.yPct,
      });
    } else {
      // Clicked on blank white background
      setActiveElementId(null);
    }
  };

  // Handle Drag & Drop on Overlay Element
  const handleMouseDownOnElement = (e: React.MouseEvent, el: CanvasElement) => {
    e.stopPropagation();
    setActiveElementId(el.id);
    setIsDragging(true);

    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const clickXPct = ((e.clientX - rect.left) / rect.width) * 100;
    const clickYPct = ((e.clientY - rect.top) / rect.height) * 100;

    setDragOffset({
      xPct: clickXPct - el.xPct,
      yPct: clickYPct - el.yPct,
    });
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!activeElementId || !wrapperRef.current) return;

    if (isResizing) {
      const deltaX = (e.clientX - resizeStart.startX) / (displayWidth * 0.15);
      const nextScale = Math.max(0.25, Math.min(3.0, Number((resizeStart.startScale + deltaX).toFixed(2))));
      updateElement(artwork.id, activeElementId, { scale: nextScale });
      return;
    }

    if (isDragging) {
      const rect = wrapperRef.current.getBoundingClientRect();
      const currentXPct = ((e.clientX - rect.left) / rect.width) * 100;
      const currentYPct = ((e.clientY - rect.top) / rect.height) * 100;

      const newXPct = currentXPct - dragOffset.xPct;
      const newYPct = currentYPct - dragOffset.yPct;

      moveElementPosition(artwork.id, activeElementId, newXPct, newYPct);
    }
  }, [isDragging, isResizing, resizeStart, displayWidth, activeElementId, dragOffset, artwork.id, moveElementPosition, updateElement]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isDragging || isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, isResizing, handleMouseMove, handleMouseUp]);

  // Keyboard navigation & deletion
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!activeElementId) return;

      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        removeElement(artwork.id, activeElementId);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const el = elements.find(item => item.id === activeElementId);
        if (el) moveElementPosition(artwork.id, activeElementId, el.xPct - 0.5, el.yPct);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const el = elements.find(item => item.id === activeElementId);
        if (el) moveElementPosition(artwork.id, activeElementId, el.xPct + 0.5, el.yPct);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const el = elements.find(item => item.id === activeElementId);
        if (el) moveElementPosition(artwork.id, activeElementId, el.xPct, el.yPct - 1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const el = elements.find(item => item.id === activeElementId);
        if (el) moveElementPosition(artwork.id, activeElementId, el.xPct, el.yPct + 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeElementId, artwork.id, elements, moveElementPosition, removeElement]);

  // Metric Ruler Ticks
  const totalMeters = artwork.widthMeters;
  const rulerTicks = [];
  for (let m = 0; m <= Math.ceil(totalMeters); m++) {
    if (m <= totalMeters) rulerTicks.push(m);
  }

  // Reset to 100% Fit Whole Banner Centralized
  const handleFitEntireBanner = () => {
    setZoomMultiplier(1.0);
    if (containerRef.current) {
      containerRef.current.scrollLeft = 0;
      containerRef.current.scrollTop = 0;
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 bg-slate-950 text-slate-100 overflow-hidden select-none">
      {/* Top Banner Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs gap-3 z-10 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="font-bold text-slate-200">Faixa de Fachada:</span>
          <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-mono font-bold">
            {artwork.widthMeters.toFixed(2).replace('.', ',')}m × {artwork.heightMeters.toFixed(2).replace('.', ',')}m
          </span>
          <span className="text-slate-400 hidden sm:inline">
            Área: <strong className="text-slate-200">{(artwork.widthMeters * artwork.heightMeters).toFixed(2).replace('.', ',')} m²</strong>
          </span>
          <span className="px-2 py-0.5 rounded bg-white text-slate-950 font-black text-[10px] uppercase shadow-xs">
            Fundo Branco
          </span>
        </div>

        {/* Zoom & Centralizing Controls */}
        <div className="flex items-center gap-2">
          {/* Fit button (100% Whole Banner Centered) */}
          <button
            onClick={handleFitEntireBanner}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-sm ${
              zoomMultiplier === 1.0
                ? 'bg-amber-500 text-black shadow-amber-500/20'
                : 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200'
            }`}
            title="Ajusta o tamanho para ver a faixa inteira centralizada na tela"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Ver Faixa Inteira (Centralizada)</span>
          </button>

          {/* Stepper Zoom */}
          <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700">
            <button
              onClick={() => setZoomMultiplier(z => Math.max(0.35, Number((z - 0.15).toFixed(2))))}
              className="p-1.5 hover:bg-slate-700 text-slate-300 rounded transition"
              title="Diminuir proporção"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2.5 font-mono text-xs text-slate-200 min-w-14 text-center font-bold">
              {Math.round(zoomMultiplier * 100)}%
            </span>
            <button
              onClick={() => setZoomMultiplier(z => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
              className="p-1.5 hover:bg-slate-700 text-slate-300 rounded transition"
              title="Aumentar proporção"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Metric Ruler Header */}
      <div className="bg-slate-900/90 border-b border-slate-800 px-6 py-1 select-none overflow-x-hidden shrink-0">
        <div className="relative h-6 text-[10px] font-mono text-slate-400">
          <div className="absolute left-0 top-1 text-slate-400 font-semibold flex items-center gap-1">
            <MoveHorizontal className="w-3 h-3 text-amber-400" />
            <span>RÉGUA (METROS):</span>
          </div>
          <div className="absolute left-32 right-0 top-0 h-full flex justify-between items-end border-b border-slate-700">
            {rulerTicks.map(m => (
              <div key={m} className="flex flex-col items-center">
                <span className="text-amber-400 font-bold">{m}m</span>
                <div className="w-0.5 h-2 bg-amber-500" />
              </div>
            ))}
            <div className="flex flex-col items-center">
              <span className="text-emerald-400 font-bold">{artwork.widthMeters.toFixed(2).replace('.', ',')}m</span>
              <div className="w-0.5 h-2 bg-emerald-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Viewport Area: Flex container with inner m-auto guarantees 100% centering horizontally & vertically at any zoom */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto bg-slate-950 p-4 sm:p-8 flex relative min-h-0"
        onMouseDown={e => {
          if (e.target === containerRef.current) {
            setActiveElementId(null);
          }
        }}
      >
        {/* Inner auto-margin wrapper ensures centering both when smaller and when scrollable */}
        <div className="m-auto shrink-0 flex items-center justify-center py-4 px-2">
          <div
            ref={wrapperRef}
            className="relative shrink-0 shadow-2xl border-2 border-slate-600 bg-white rounded-sm transition-all duration-75 select-none"
            style={{
              width: `${displayWidth}px`,
              height: `${displayHeight}px`,
            }}
            onMouseDown={handleCanvasAreaMouseDown}
          >
            {/* Canvas Buffer */}
            <canvas
              ref={canvasRef}
              style={{ width: '100%', height: '100%' }}
              className="block bg-white w-full h-full cursor-pointer"
            />

            {/* Interactive Elements Overlay Layer */}
            <div className="absolute inset-0 pointer-events-none">
              {elements.map(el => {
                const isSelected = activeElementId === el.id;
                const scale = el.scale || 1;

                // Generous, accurate hitboxes
                let boxWidthPct = 12 * scale;
                let boxHeightPct = (isWideFaixa ? 76 : 30) * scale;

                if (el.type === 'text') {
                  const textLen = (el as TextCanvasElement).text.length;
                  boxWidthPct = Math.max(8, Math.min(65, (textLen * 1.8 + 4) * scale));
                  boxHeightPct = Math.max(30, 52 * scale);
                } else if (el.type === 'image') {
                  boxWidthPct = (isWideFaixa ? 14 : 40) * scale;
                  boxHeightPct = (isWideFaixa ? 72 : 32) * scale;
                } else if (el.type === 'product') {
                  boxWidthPct = (isWideFaixa ? 14 : 42) * scale;
                  boxHeightPct = (isWideFaixa ? 84 : 34) * scale;
                }

                return (
                  <div
                    key={el.id}
                    style={{
                      left: `${el.xPct}%`,
                      top: `${el.yPct}%`,
                      width: `${boxWidthPct}%`,
                      height: `${boxHeightPct}%`,
                      minWidth: '40px',
                      minHeight: '30px',
                    }}
                    onClick={e => {
                      e.stopPropagation();
                      setActiveElementId(el.id);
                    }}
                    onMouseDown={e => handleMouseDownOnElement(e, el)}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto rounded-lg transition-colors cursor-grab active:cursor-grabbing group ${
                      isSelected
                        ? 'border-2 border-blue-500 ring-4 ring-blue-500/25 bg-blue-500/10 z-30'
                        : 'border-2 border-transparent hover:border-amber-400/80 hover:bg-amber-400/10 z-10'
                    }`}
                  >
                    {/* Hover indicator pill if not selected */}
                    {!isSelected && (
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-900/90 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded shadow pointer-events-none whitespace-nowrap border border-slate-700">
                        {el.type === 'text' ? 'Texto (Clique p/ focar)' : el.type === 'image' ? 'Foto (Clique p/ focar)' : 'Produto'}
                      </div>
                    )}

                    {/* Selected Element Floating Bar */}
                    {isSelected && (
                      <div
                        className="absolute -top-12 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-slate-900 text-white px-2.5 py-1 rounded-xl border-2 border-blue-500 shadow-2xl whitespace-nowrap z-40 animate-in fade-in zoom-in-95 duration-100"
                        onClick={e => e.stopPropagation()}
                        onMouseDown={e => e.stopPropagation()}
                      >
                        <span className="text-[11px] font-black text-amber-400 flex items-center gap-1 pr-1.5 border-r border-slate-700">
                          <Move className="w-3 h-3 text-amber-400" />
                          <span>Mover</span>
                        </span>

                        {/* Direct Scale down button */}
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            updateElement(artwork.id, el.id, {
                              scale: Math.max(0.3, Number((scale - 0.1).toFixed(2))),
                            });
                          }}
                          className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded transition"
                          title="Diminuir tamanho"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>

                        <span className="text-[10px] font-mono font-bold text-slate-200">
                          {Math.round(scale * 100)}%
                        </span>

                        {/* Direct Scale up button */}
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            updateElement(artwork.id, el.id, {
                              scale: Math.min(2.5, Number((scale + 0.1).toFixed(2))),
                            });
                          }}
                          className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded transition"
                          title="Aumentar tamanho"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>

                        {/* Background Remover Button for Images */}
                        {el.type === 'image' && (
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              const imgEl = el as ImageCanvasElement;
                              openBgRemover(imgEl.id, imgEl.url, imgEl.name);
                            }}
                            className="flex items-center gap-1 px-2 py-0.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-black text-[10px] rounded-lg transition shadow ml-1"
                            title="Remover fundo desta foto (deixar transparente)"
                          >
                            <Wand2 className="w-3 h-3 text-black" />
                            <span>Remover Fundo</span>
                          </button>
                        )}

                        {/* Separate Button for legacy composite Products */}
                        {el.type === 'product' && (
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              separateProductIntoElements(artwork.id, el.id);
                            }}
                            className="flex items-center gap-1 px-2 py-0.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10px] rounded-lg transition shadow ml-1"
                            title="Separar este produto em Foto e Preço avulsos"
                          >
                            <Split className="w-3 h-3" />
                            <span>Separar em Avulsos</span>
                          </button>
                        )}

                        {/* Duplicate */}
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            duplicateElement(artwork.id, el.id);
                          }}
                          className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded ml-1 transition"
                          title="Duplicar elemento"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete */}
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            removeElement(artwork.id, el.id);
                          }}
                          className="p-1 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded transition"
                          title="Excluir (Delete)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Corner Handles for high-contrast selection feedback & resizing */}
                    {isSelected && (
                      <>
                        <div className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-blue-600 border-2 border-white rounded-full shadow" />
                        <div className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-blue-600 border-2 border-white rounded-full shadow" />
                        <div className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-blue-600 border-2 border-white rounded-full shadow" />
                        <div
                          className="absolute -bottom-2.5 -right-2.5 w-5 h-5 bg-amber-400 border-2 border-slate-950 rounded-full shadow-lg cursor-nwse-resize hover:scale-125 transition flex items-center justify-center pointer-events-auto z-40"
                          title="Arraste para redimensionar o tamanho"
                          onMouseDown={e => {
                            e.stopPropagation();
                            e.preventDefault();
                            setIsResizing(true);
                            setResizeStart({
                              startX: e.clientX,
                              startScale: el.scale || 1,
                            });
                          }}
                        />
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Status / Selection Bar */}
      <div className="bg-slate-900 border-t border-slate-800 px-4 py-2 flex flex-wrap items-center justify-between text-xs gap-3 shrink-0">
        <div className="flex items-center gap-3">
          {selectedElement ? (
            <div className="flex items-center gap-2 bg-blue-500/20 border border-blue-500/40 text-blue-300 px-2.5 py-1 rounded-lg font-bold">
              <Check className="w-3.5 h-3.5 text-blue-400" />
              <span>
                Focado & Selecionado:{' '}
                {selectedElement.type === 'text'
                  ? `Texto: "${(selectedElement as TextCanvasElement).text}"`
                  : selectedElement.type === 'image'
                  ? `Imagem: "${(selectedElement as ImageCanvasElement).name || 'Foto'}"`
                  : `Produto: "${(selectedElement as ProductCanvasElement).name}"`}
              </span>
            </div>
          ) : (
            <span className="text-slate-400 text-[11px] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Clique diretamente sobre qualquer texto ou foto para selecionar e abrir controles
            </span>
          )}
        </div>

        {/* Quick actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => addTextElement(artwork.id, 'NOVO TEXTO', 'title')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-bold transition"
          >
            <Type className="w-3.5 h-3.5 text-amber-400" />
            <span>+ Escrever Texto</span>
          </button>
        </div>
      </div>
    </div>
  );
};
