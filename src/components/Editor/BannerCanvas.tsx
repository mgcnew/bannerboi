import React, { useEffect, useRef, useState } from "react";
import { BannerArtwork, CanvasElement } from "../../types/banner";
import { useBanners } from "../../context/BannerContext";
import { renderBannerToCanvas } from "../../utils/canvasRenderer";
import {
  prepareArtworkAssets,
  cachedImageAspect,
} from "../../utils/canvasAssets";
import {
  containsPoint,
  elementLabel,
  ElementLayout,
  getElementLayout,
  referenceWidth,
} from "../../utils/elementGeometry";
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Undo2,
  Redo2,
  Copy,
  Trash2,
  LayoutTemplate,
  Magnet,
  Split,
  Wand2,
  AlignCenter,
  AlignVerticalJustifyCenter,
} from "lucide-react";

type Gesture = {
  pointer: number;
  mode: "move" | "resize";
  element: CanvasElement;
  layout: ElementLayout;
  startX: number;
  startY: number;
  anchorX: number;
  anchorY: number;
  vectorX: number;
  vectorY: number;
};
const tool = "canvas-tool";

export const BannerCanvas: React.FC<{ artwork: BannerArtwork }> = ({
  artwork,
}) => {
  const {
    activeElementId,
    setActiveElementId,
    updateElement,
    updateArtworkDesign,
    removeElement,
    duplicateElement,
    realignElements,
    undoDesign,
    redoDesign,
    canUndo,
    canRedo,
    separateProductIntoElements,
    openBgRemover,
  } = useBanners();
  const viewport = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const measure = useRef<CanvasRenderingContext2D | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const draftRef = useRef<CanvasElement | null>(null);
  const frame = useRef(0);
  const [draft, setDraft] = useState<CanvasElement | null>(null);
  const [size, setSize] = useState({ width: 1000, height: 500 });
  const [zoom, setZoom] = useState(1);
  const [assetsVersion, setAssetsVersion] = useState(0);
  const [snapping, setSnapping] = useState(true);
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({});
  const [editing, setEditing] = useState<{ id: string; value: string } | null>(
    null,
  );
  const editingCancelled = useRef(false);
  const [spaceDown, setSpaceDown] = useState(false);
  const pan = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
    pointer: number;
  } | null>(null);
  const width = referenceWidth(artwork);
  const height = (width * artwork.heightMeters) / artwork.widthMeters;
  const displayWidth =
    Math.max(
      100,
      Math.min(size.width - 72, ((size.height - 100) * width) / height),
    ) * zoom;
  const displayHeight = (displayWidth * height) / width;
  const displayRatio = displayWidth / width;
  const sourceElements = artwork.design.elements;
  const elements = sourceElements.map((el) => {
    if (!draft) return el;
    if (el.id === draft.id) return draft;
    const original = sourceElements.find((e) => e.id === draft.id);
    return gesture.current?.mode === "move" &&
      draft.groupId &&
      el.groupId === draft.groupId &&
      original
      ? {
          ...el,
          xPct: el.xPct + draft.xPct - original.xPct,
          yPct: el.yPct + draft.yPct - original.yPct,
        }
      : el;
  });
  const selected = elements.find((el) => el.id === activeElementId);
  const layoutOf = (el: CanvasElement) =>
    measure.current
      ? getElementLayout(
          measure.current,
          artwork,
          el,
          width,
          el.type === "image" ? cachedImageAspect(el.url) : 1,
        )
      : null;
  const selectedLayout = selected && layoutOf(selected);

  useEffect(() => {
    measure.current = document.createElement("canvas").getContext("2d");
    const observer = new ResizeObserver(([entry]) =>
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    if (viewport.current) observer.observe(viewport.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, []);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setZoom((value) =>
        Math.max(0.35, Math.min(5, value * Math.exp(-event.deltaY * 0.002))),
      );
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  useEffect(() => {
    let cancelled = false;
    prepareArtworkAssets(artwork, () => {
      if (!cancelled) setAssetsVersion((v) => v + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [artwork]);

  useEffect(() => {
    gesture.current = null;
    draftRef.current = null;
    setDraft(null);
    setEditing(null);
    setZoom(1);
    setGuides({});
    setActiveElementId(null);
  }, [artwork.id]);

  useEffect(() => {
    let cancelled = false;
    const buffer = document.createElement("canvas");
    const previewArt = { ...artwork, design: { ...artwork.design, elements } };
    renderBannerToCanvas({
      canvas: buffer,
      waitForAssets: false,
      artwork: previewArt,
      targetWidthPx: Math.min(
        3400,
        Math.max(1200, Math.round(displayWidth * devicePixelRatio)),
      ),
      showBleedMarks: artwork.design.showBleedGuide,
      showGrommets: artwork.design.showGrommetsGuide,
    }).then(() => {
      if (cancelled || !canvas.current) return;
      canvas.current.width = buffer.width;
      canvas.current.height = buffer.height;
      canvas.current.getContext("2d")?.drawImage(buffer, 0, 0);
    });
    return () => {
      cancelled = true;
    };
  }, [artwork, draft, displayWidth, assetsVersion]);

  const point = (e: { clientX: number; clientY: number }) => {
    const rect = surface.current!.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / displayRatio,
      y: (e.clientY - rect.top) / displayRatio,
    };
  };
  const hit = (e: { clientX: number; clientY: number }) => {
    const p = point(e);
    return [...elements].reverse().find((el) => {
      const layout = layoutOf(el);
      return layout && containsPoint(layout, el, p.x, p.y, 3 / displayRatio);
    });
  };
  const begin = (
    e: React.PointerEvent,
    el: CanvasElement,
    corner?: [number, number],
  ) => {
    if (e.button !== 0 || editing || spaceDown) return;
    e.preventDefault();
    e.stopPropagation();
    setActiveElementId(el.id);
    surface.current?.focus({ preventScroll: true });
    const layout = layoutOf(el);
    if (!layout) return;
    const p = point(e);
    let anchorX = 0,
      anchorY = 0,
      vectorX = 0,
      vectorY = 0;
    if (corner) {
      const angle = ((el.rotation || 0) * Math.PI) / 180;
      const rotate = (x: number, y: number) => ({
        x: x * Math.cos(angle) - y * Math.sin(angle),
        y: x * Math.sin(angle) + y * Math.cos(angle),
      });
      const opposite = rotate(
        layout.x + layout.width * (corner[0] < 0 ? 1 : 0) - layout.centerX,
        layout.y + layout.height * (corner[1] < 0 ? 1 : 0) - layout.centerY,
      );
      anchorX = layout.centerX + opposite.x;
      anchorY = layout.centerY + opposite.y;
      const diagonal = rotate(
        layout.width * corner[0],
        layout.height * corner[1],
      );
      vectorX = diagonal.x;
      vectorY = diagonal.y;
    }
    gesture.current = {
      pointer: e.pointerId,
      mode: corner ? "resize" : "move",
      element: el,
      layout,
      startX: p.x,
      startY: p.y,
      anchorX,
      anchorY,
      vectorX,
      vectorY,
    };
    surface.current?.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    const p = point(e);
    let next = { ...g.element };
    let nextGuides: { x?: number; y?: number } = {};
    if (g.mode === "resize") {
      const ratio = Math.max(
        0.05 / (g.element.scale || 1),
        Math.min(
          8 / (g.element.scale || 1),
          1 +
            ((p.x - g.startX) * g.vectorX + (p.y - g.startY) * g.vectorY) /
              (g.vectorX ** 2 + g.vectorY ** 2),
        ),
      );
      next = {
        ...next,
        scale: (g.element.scale || 1) * ratio,
        xPct:
          ((g.anchorX + (g.layout.centerX - g.anchorX) * ratio) / width) * 100,
        yPct:
          ((g.anchorY + (g.layout.centerY - g.anchorY) * ratio) / height) * 100,
      };
    } else {
      let dx = p.x - g.startX,
        dy = p.y - g.startY;
      if (e.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) dy = 0;
        else dx = 0;
      }
      if (snapping && !e.altKey && !g.element.rotation) {
        const others = sourceElements
          .filter(
            (el) =>
              el.id !== g.element.id &&
              !(el.groupId && el.groupId === g.element.groupId),
          )
          .map(layoutOf)
          .filter((l): l is ElementLayout => !!l);
        const snap = (positions: number[], targets: number[]) => {
          let best = 6 / displayRatio,
            delta = 0,
            guide: number | undefined;
          for (const a of positions)
            for (const b of targets)
              if (Math.abs(b - a) < best) {
                best = Math.abs(b - a);
                delta = b - a;
                guide = b;
              }
          return { delta, guide };
        };
        const sx = snap(
          [
            g.layout.x + dx,
            g.layout.x + g.layout.width / 2 + dx,
            g.layout.x + g.layout.width + dx,
          ],
          [
            0,
            width / 2,
            width,
            ...others.flatMap((l) => [l.x, l.x + l.width / 2, l.x + l.width]),
          ],
        );
        const sy = snap(
          [
            g.layout.y + dy,
            g.layout.y + g.layout.height / 2 + dy,
            g.layout.y + g.layout.height + dy,
          ],
          [
            0,
            height / 2,
            height,
            ...others.flatMap((l) => [l.y, l.y + l.height / 2, l.y + l.height]),
          ],
        );
        if (!e.shiftKey || dx !== 0) {
          dx += sx.delta;
          nextGuides.x = sx.guide;
        }
        if (!e.shiftKey || dy !== 0) {
          dy += sy.delta;
          nextGuides.y = sy.guide;
        }
      }
      next = {
        ...next,
        xPct: g.element.xPct + (dx / width) * 100,
        yPct: g.element.yPct + (dy / height) * 100,
      };
    }
    draftRef.current = next;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      setDraft(next);
      setGuides(nextGuides);
    });
  };
  const finish = (cancel = false) => {
    cancelAnimationFrame(frame.current);
    const g = gesture.current,
      next = draftRef.current;
    if (!cancel && g && next) {
      updateArtworkDesign(artwork.id, {
        elements: sourceElements.map((el) =>
          el.id === next.id
            ? next
            : g.mode === "move" && next.groupId && el.groupId === next.groupId
              ? {
                  ...el,
                  xPct: el.xPct + next.xPct - g.element.xPct,
                  yPct: el.yPct + next.yPct - g.element.yPct,
                }
              : el,
        ),
      });
    }
    gesture.current = null;
    draftRef.current = null;
    setDraft(null);
    setGuides({});
  };
  const editText = () => {
    if (selected?.type === "text") {
      editingCancelled.current = false;
      setEditing({ id: selected.id, value: selected.text });
    }
  };
  const commitText = () => {
    if (editing && !editingCancelled.current)
      updateElement(artwork.id, editing.id, { text: editing.value });
    setEditing(null);
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement).closest(
          "input, textarea, select, button, [contenteditable]",
        )
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        setSpaceDown(true);
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        ["z", "y"].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        if (e.key.toLowerCase() === "y" || e.shiftKey) redoDesign();
        else undoDesign();
        return;
      }
      if (e.key === "Escape") {
        finish(true);
        setActiveElementId(null);
      }
      if (!selected) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateElement(artwork.id, selected.id);
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        removeElement(artwork.id, selected.id);
      }
      if (e.key === "Enter") {
        e.preventDefault();
        editText();
      }
      const arrows: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };
      if (arrows[e.key]) {
        e.preventDefault();
        const [dx, dy] = arrows[e.key];
        const step = e.shiftKey ? 10 : 1;
        updateArtworkDesign(artwork.id, {
          elements: sourceElements.map((el) =>
            el.id === selected.id ||
            (selected.groupId && el.groupId === selected.groupId)
              ? {
                  ...el,
                  xPct: el.xPct + ((dx * step) / displayWidth) * 100,
                  yPct: el.yPct + ((dy * step) / displayHeight) * 100,
                }
              : el,
          ),
        });
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpaceDown(false);
    };
    const blur = () => {
      setSpaceDown(false);
      finish(true);
      pan.current = null;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  });

  const changeZoom = (value: number) =>
    setZoom(Math.max(0.35, Math.min(5, value)));
  const format = (n: number) =>
    n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

  return (
    <div className="canvas-panel" aria-label="Prévia da arte">
      <div className="creation-toolbar">
        <span className="format-label">
          {format(artwork.widthMeters)} × {format(artwork.heightMeters)} m
        </span>
        <div className="creation-tools">
          <button
            className={tool}
            onClick={undoDesign}
            disabled={!canUndo}
            title="Desfazer (Ctrl+Z)"
            aria-label="Desfazer"
          >
            <Undo2 size={16} />
          </button>
          <button
            className={tool}
            onClick={redoDesign}
            disabled={!canRedo}
            title="Refazer (Ctrl+Shift+Z)"
            aria-label="Refazer"
          >
            <Redo2 size={16} />
          </button>
          <span className="tool-divider" />
          <button
            className={tool}
            onClick={() => realignElements(artwork.id)}
            title="Distribuir título, imagens e preços sem sobreposição"
          >
            <LayoutTemplate size={16} />
            <span>Organizar arte</span>
          </button>
          <button
            className={tool}
            onClick={() => setSnapping(!snapping)}
            aria-pressed={snapping}
            title="Alinhamento magnético. Segure Alt para mover livremente."
          >
            <Magnet size={16} />
            <span>Guias</span>
          </button>
        </div>
        <div className="creation-tools">
          <button
            className={tool}
            onClick={() => changeZoom(zoom - 0.25)}
            aria-label="Diminuir zoom"
          >
            <ZoomOut size={16} />
          </button>
          <span className="zoom-value" aria-live="polite">
            {Math.round(zoom * 100)}%
          </span>
          <button
            className={tool}
            onClick={() => changeZoom(zoom + 0.25)}
            aria-label="Aumentar zoom"
          >
            <ZoomIn size={16} />
          </button>
          <button
            className={tool}
            onClick={() => {
              setZoom(1);
              viewport.current?.scrollTo(0, 0);
            }}
            title="Ajustar à tela"
            aria-label="Ajustar à tela"
          >
            <Maximize2 size={16} />
          </button>
        </div>
      </div>
      <div
        className="selection-toolbar"
        aria-label="Ações do elemento selecionado"
      >
        {selected ? (
          <>
            <span className="selection-name" title={elementLabel(selected)}>
              {elementLabel(selected)}
            </span>
            {selected.groupId && (
              <button
                className={tool}
                onClick={() =>
                  updateArtworkDesign(artwork.id, {
                    elements: sourceElements.map((el) =>
                      el.groupId === selected.groupId
                        ? { ...el, groupId: undefined }
                        : el,
                    ),
                  })
                }
              >
                Desagrupar
              </button>
            )}
            {selected.type === "text" && (
              <button className={tool} onClick={editText}>
                Editar texto
              </button>
            )}
            <button
              className={tool}
              onClick={() =>
                updateElement(artwork.id, selected.id, { xPct: 50 })
              }
              title="Centralizar horizontalmente"
              aria-label="Centralizar horizontalmente"
            >
              <AlignCenter size={16} />
            </button>
            <button
              className={tool}
              onClick={() =>
                updateElement(artwork.id, selected.id, { yPct: 50 })
              }
              title="Centralizar verticalmente"
              aria-label="Centralizar verticalmente"
            >
              <AlignVerticalJustifyCenter size={16} />
            </button>
            <button
              className={tool}
              onClick={() => duplicateElement(artwork.id, selected.id)}
              title="Duplicar (Ctrl+D)"
              aria-label="Duplicar elemento"
            >
              <Copy size={16} />
            </button>
            {selected.type === "image" && (
              <button
                className={tool}
                onClick={() =>
                  openBgRemover(selected.id, selected.url, selected.name)
                }
                title="Remover fundo"
                aria-label="Remover fundo"
              >
                <Wand2 size={16} />
              </button>
            )}
            {selected.type === "product" && (
              <button
                className={tool}
                onClick={() =>
                  separateProductIntoElements(artwork.id, selected.id)
                }
                title="Separar foto, nome e preço"
                aria-label="Separar produto"
              >
                <Split size={16} />
              </button>
            )}
            <button
              className={`${tool} text-red-700`}
              onClick={() => removeElement(artwork.id, selected.id)}
              title="Excluir (Delete)"
              aria-label="Excluir elemento"
            >
              <Trash2 size={16} />
            </button>
          </>
        ) : (
          <span className="text-stone-500">
            Clique para selecionar · Arraste para mover · Dois cliques para
            editar texto
          </span>
        )}
      </div>
      <div
        ref={viewport}
        className={`canvas-viewport ${spaceDown ? "is-panning" : ""}`}
        onPointerDown={(e) => {
          if (spaceDown || e.button === 1) {
            e.preventDefault();
            const el = viewport.current!;
            pan.current = {
              x: e.clientX,
              y: e.clientY,
              left: el.scrollLeft,
              top: el.scrollTop,
              pointer: e.pointerId,
            };
            el.setPointerCapture(e.pointerId);
          } else if (e.target === e.currentTarget) setActiveElementId(null);
        }}
        onPointerMove={(e) => {
          const p = pan.current;
          if (p && p.pointer === e.pointerId && viewport.current) {
            viewport.current.scrollLeft = p.left - e.clientX + p.x;
            viewport.current.scrollTop = p.top - e.clientY + p.y;
          }
        }}
        onPointerUp={() => {
          pan.current = null;
        }}
        onPointerCancel={() => {
          pan.current = null;
        }}
      >
        <div
          className="artboard-container"
          style={{ width: displayWidth, margin: "auto", flexShrink: 0 }}
        >
          <div className="artboard-ruler" aria-hidden="true">
            {[0, 0.25, 0.5, 0.75, 1].map((n) => (
              <span key={n} style={{ left: `${n * 100}%` }}>
                {format(artwork.widthMeters * n)} m
              </span>
            ))}
          </div>
          <div
            ref={surface}
            className="artboard"
            tabIndex={0}
            role="application"
            aria-label="Área de criação. Use as setas para mover, Shift para passos maiores e Enter para editar texto."
            style={{ width: displayWidth, height: displayHeight }}
            onPointerDown={(e) => {
              if (spaceDown || e.button === 1) return;
              const el = hit(e);
              if (el) begin(e, el);
              else {
                setActiveElementId(null);
                e.currentTarget.focus({ preventScroll: true });
              }
            }}
            onPointerMove={onMove}
            onPointerUp={(e) => {
              finish();
              if (surface.current?.hasPointerCapture(e.pointerId))
                surface.current.releasePointerCapture(e.pointerId);
            }}
            onPointerCancel={() => finish(true)}
            onLostPointerCapture={() => {
              if (gesture.current) finish(true);
            }}
            onDoubleClick={(e) => {
              const el = hit(e);
              if (el?.type === "text") {
                setActiveElementId(el.id);
                editingCancelled.current = false;
                setEditing({ id: el.id, value: el.text });
              }
            }}
          >
            <canvas ref={canvas} className="artwork-preview" />
            {guides.x !== undefined && (
              <div
                className="snap-guide vertical"
                style={{ left: guides.x * displayRatio }}
              />
            )}
            {guides.y !== undefined && (
              <div
                className="snap-guide horizontal"
                style={{ top: guides.y * displayRatio }}
              />
            )}
            {selected && selectedLayout && !editing && (
              <div
                className="element-selection"
                data-testid="element-selection"
                style={{
                  left: selectedLayout.x * displayRatio,
                  top: selectedLayout.y * displayRatio,
                  width: selectedLayout.width * displayRatio,
                  height: selectedLayout.height * displayRatio,
                  transform: `rotate(${selected.rotation || 0}deg)`,
                  transformOrigin: `${(selectedLayout.centerX - selectedLayout.x) * displayRatio}px ${(selectedLayout.centerY - selectedLayout.y) * displayRatio}px`,
                }}
              >
                {(
                  [
                    [-1, -1],
                    [1, -1],
                    [-1, 1],
                    [1, 1],
                  ] as [number, number][]
                ).map(([x, y]) => (
                  <button
                    key={`${x},${y}`}
                    className="resize-handle"
                    aria-label={`Redimensionar ${y < 0 ? "superior" : "inferior"} ${x < 0 ? "esquerdo" : "direito"}`}
                    style={{
                      left: x < 0 ? 0 : "100%",
                      top: y < 0 ? 0 : "100%",
                      cursor: x === y ? "nwse-resize" : "nesw-resize",
                    }}
                    onPointerDown={(e) => begin(e, selected, [x, y])}
                  />
                ))}
              </div>
            )}
            {editing && selectedLayout && (
              <textarea
                autoFocus
                className="inline-text-editor"
                aria-label="Editar texto na arte"
                value={editing.value}
                style={{
                  left: Math.max(0, selectedLayout.x * displayRatio),
                  top: selectedLayout.y * displayRatio,
                  width: Math.min(
                    displayWidth,
                    Math.max(160, selectedLayout.width * displayRatio + 16),
                  ),
                  minHeight: Math.max(
                    55,
                    selectedLayout.height * displayRatio + 20,
                  ),
                  fontSize: Math.max(
                    16,
                    selectedLayout.fontSize * displayRatio,
                  ),
                  fontFamily:
                    selected?.type === "text" ? selected.fontFamily : undefined,
                }}
                onChange={(e) =>
                  setEditing({ ...editing, value: e.target.value })
                }
                onPointerDown={(e) => e.stopPropagation()}
                onBlur={commitText}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Escape") {
                    editingCancelled.current = true;
                    setEditing(null);
                  }
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    commitText();
                  }
                }}
              />
            )}
          </div>
          <div className="artboard-caption">
            {format(artwork.widthMeters)} m × {format(artwork.heightMeters)} m ·{" "}
            {sourceElements.length} elementos
          </div>
        </div>
      </div>
      <div className="editor-status">
        <span>
          {draft
            ? "Ajustando posição…"
            : selected
              ? `X ${format(selected.xPct)}% · Y ${format(selected.yPct)}% · Escala ${Math.round((selected.scale || 1) * 100)}%`
              : "Arraste os cantos para ajustar o tamanho."}
        </span>
        <span>
          Shift: eixo fixo · Alt: sem guias · Espaço + arraste: navegar
        </span>
      </div>
    </div>
  );
};
