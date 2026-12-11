import {
  BannerArtwork,
  CanvasElement,
  TextCanvasElement,
} from "../types/banner";

export const referenceWidth = (art: BannerArtwork) =>
  art.widthMeters > 3 ? 3400 : 1600;
export const elementLabel = (el: CanvasElement) =>
  el.type === "text" ? el.text : el.name || "Imagem";
export const fontSpec = (el: TextCanvasElement, size: number) =>
  `${el.isBold ? 900 : 700} ${size}px '${el.fontFamily || "Bebas Neue"}', sans-serif`;

export interface ElementLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  lineHeight: number;
  lines: string[];
  centerX: number;
  centerY: number;
}

// This is the single geometry model used by preview, export, hit testing and resize.
export function getElementLayout(
  ctx: CanvasRenderingContext2D,
  art: BannerArtwork,
  el: CanvasElement,
  width = referenceWidth(art),
  imageAspect = 1,
): ElementLayout {
  const height = (width * art.heightMeters) / art.widthMeters;
  const horizontal = art.widthMeters > 3;
  const scale = el.scale ?? 1;
  const centerX = (el.xPct / 100) * width;
  const centerY = (el.yPct / 100) * height;
  let w = 0,
    h = 0,
    fontSize = 0,
    lineHeight = 0;
  let lines: string[] = [];
  let offsetY = 0;
  if (el.type === "text") {
    lines = el.text.split("\n");
    fontSize = Math.max(
      1,
      (el.fontSize / 100) * height * (horizontal ? 0.9 : 0.4) * scale,
    );
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = fontSpec(el, fontSize);
    const measuredWidth = Math.max(
      1,
      ...lines.map((line) => ctx.measureText(line).width),
    );
    if (el.maxWidthPct)
      fontSize *= Math.min(
        1,
        (((width * el.maxWidthPct) / 100) * scale) / measuredWidth,
      );
    ctx.font = fontSpec(el, fontSize);
    const metrics = lines.map((line) => ctx.measureText(line || " "));
    const stroke = el.strokeWidth
      ? Math.max(1.5, (fontSize * 0.08 * el.strokeWidth) / 2)
      : 0;
    const padX = el.bgColor ? fontSize * 0.35 : stroke / 2;
    const padY = el.bgColor ? fontSize * 0.2 : stroke / 2;
    lineHeight = fontSize * 1.18;
    w = Math.max(1, ...metrics.map((m) => m.width)) + padX * 2;
    const ascent = Math.max(...metrics.map((m) => m.actualBoundingBoxAscent));
    const descent = Math.max(...metrics.map((m) => m.actualBoundingBoxDescent));
    h = el.bgColor ? fontSize + padY * 2 : ascent + descent + padY * 2;
    h += (lines.length - 1) * lineHeight;
    offsetY = el.bgColor ? 0 : (descent - ascent) / 2;
    ctx.restore();
  } else {
    h =
      height *
      (el.type === "image"
        ? horizontal
          ? 0.65
          : 0.3
        : horizontal
          ? 0.76
          : 0.32) *
      scale;
    w = h * (el.type === "image" ? imageAspect : 1.05);
    if (
      el.type === "image" &&
      el.maxWidthPct &&
      w > ((width * el.maxWidthPct) / 100) * scale
    ) {
      const fit = (((width * el.maxWidthPct) / 100) * scale) / w;
      w *= fit;
      h *= fit;
    }
    if (el.type === "image" && el.showWhiteCard) {
      w += 16;
      h += 16;
    }
  }
  return {
    x: centerX - w / 2,
    y: centerY + offsetY - h / 2,
    width: w,
    height: h,
    fontSize,
    lineHeight,
    lines,
    centerX,
    centerY,
  };
}

export function containsPoint(
  layout: ElementLayout,
  el: CanvasElement,
  x: number,
  y: number,
  tolerance = 0,
) {
  const angle = (-(el.rotation || 0) * Math.PI) / 180;
  const dx = x - layout.centerX,
    dy = y - layout.centerY;
  const localX = layout.centerX + dx * Math.cos(angle) - dy * Math.sin(angle);
  const localY = layout.centerY + dx * Math.sin(angle) + dy * Math.cos(angle);
  return (
    localX >= layout.x - tolerance &&
    localX <= layout.x + layout.width + tolerance &&
    localY >= layout.y - tolerance &&
    localY <= layout.y + layout.height + tolerance
  );
}
