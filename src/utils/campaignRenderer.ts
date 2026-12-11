import { ProductCanvasElement } from "../types/banner";
import { ElementLayout } from "./elementGeometry";
import { getCachedImage } from "./canvasAssets";

// Rectangular product blocks fit the actual offer column rather than a fixed square.
export function drawCampaignProduct(
  ctx: CanvasRenderingContext2D,
  el: ProductCanvasElement,
  box: ElementLayout,
) {
  const { x, y, width: w, height: h } = box;
  const accent = el.accentColor || "#c92525";
  ctx.save();
  const image = getCachedImage(el.imageUrl);
  const hasPhoto = !!el.imageUrl;
  const photoWidth = hasPhoto ? w * 0.38 : 0;
  const textX = hasPhoto ? x + w * 0.7 : x + w * 0.5;
  const textWidth = hasPhoto ? w * 0.57 : w * 0.94;
  const fitText = (
    text: string,
    size: number,
    maxWidth: number,
    font = "Bebas Neue",
    weight = 700,
  ) => {
    ctx.font = `${weight} ${size}px '${font}', sans-serif`;
    const fit = Math.min(
      1,
      maxWidth / Math.max(1, ctx.measureText(text).width),
    );
    ctx.font = `${weight} ${size * fit}px '${font}', sans-serif`;
  };
  const drawCentered = (text: string, cx: number, cy: number) => {
    const metrics = ctx.measureText(text);
    ctx.fillText(
      text,
      cx,
      cy +
        (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) /
          2,
    );
  };
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#20251e";
  fitText(el.name.toUpperCase(), h * 0.17, w * 0.94, "Montserrat", 900);
  drawCentered(el.name.toUpperCase(), x + w / 2, y + h * 0.13);
  if (image) {
    const maxH = h * 0.65,
      maxW = photoWidth;
    const ratio = Math.min(
      maxW / image.naturalWidth,
      maxH / image.naturalHeight,
    );
    const iw = image.naturalWidth * ratio,
      ih = image.naturalHeight * ratio;
    ctx.drawImage(
      image,
      x + photoWidth / 2 - iw / 2,
      y + h * 0.59 - ih / 2,
      iw,
      ih,
    );
  } else if (hasPhoto) {
    ctx.fillStyle = "#f2f3ec";
    ctx.fillRect(x, y + h * 0.28, photoWidth, h * 0.58);
    ctx.fillStyle = "#6f7665";
    fitText("FOTO", h * 0.1, photoWidth * 0.85, "Montserrat");
    drawCentered("FOTO", x + photoWidth / 2, y + h * 0.57);
  }
  if (el.oldPrice && el.oldPrice > el.currentPrice) {
    const old = `De R$ ${el.oldPrice.toFixed(2).replace(".", ",")}`;
    ctx.fillStyle = "#5f6659";
    fitText(old, h * 0.13, textWidth, "Montserrat");
    drawCentered(old, textX, y + h * 0.34);
    const length = ctx.measureText(old).width;
    ctx.strokeStyle = "#5f6659";
    ctx.lineWidth = Math.max(1, h * 0.008);
    ctx.beginPath();
    ctx.moveTo(textX - length / 2, y + h * 0.34);
    ctx.lineTo(textX + length / 2, y + h * 0.34);
    ctx.stroke();
  }
  const price =
    el.currentPrice > 0
      ? `R$ ${el.currentPrice.toFixed(2).replace(".", ",")}`
      : "R$ —";
  ctx.fillStyle = accent;
  fitText(price, h * 0.48, textWidth);
  drawCentered(price, textX, y + h * 0.64);
  if (el.unit) {
    ctx.fillStyle = "#3f4738";
    fitText(`/${el.unit}`, h * 0.14, textWidth, "Montserrat");
    drawCentered(`/${el.unit}`, textX, y + h * 0.91);
  }
  ctx.restore();
}
