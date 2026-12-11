import { drawCampaignProduct } from "./campaignRenderer";
import {
  getCachedImage,
  imageFailed,
  loadImage,
  cachedImageAspect,
  prepareArtworkAssets,
} from "./canvasAssets";
import { getElementLayout, fontSpec } from "./elementGeometry";
import {
  BannerArtwork,
  CanvasElement,
  TextCanvasElement,
  ImageCanvasElement,
  ProductCanvasElement,
} from "../types/banner";

export interface RenderOptions {
  canvas: HTMLCanvasElement;
  artwork: BannerArtwork;
  targetWidthPx?: number;
  showBleedMarks?: boolean;
  showGrommets?: boolean;
  isHighResExport?: boolean;
  waitForAssets?: boolean;
}

export { loadImage } from "./canvasAssets";

// Draw a retail price tag on canvas with large integers and upper exponent decimals
export const drawRetailPriceTag = (
  ctx: CanvasRenderingContext2D,
  currentPrice: number,
  oldPrice: number | undefined,
  unit: string,
  badgeText: string | undefined,
  badgeColor: string | undefined,
  centerX: number,
  centerY: number,
  cardWidth: number,
  cardHeight: number,
) => {
  ctx.save();

  // Background price badge
  const radius = Math.min(16, cardHeight * 0.15);
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(0,0,0,0.2)";
  ctx.shadowBlur = Math.max(4, cardHeight * 0.08);
  ctx.shadowOffsetY = Math.max(3, cardHeight * 0.04);

  const x = centerX - cardWidth / 2;
  const y = centerY - cardHeight / 2;

  ctx.beginPath();
  ctx.roundRect(x, y, cardWidth, cardHeight, radius);
  ctx.fill();

  ctx.shadowColor = "transparent";

  // Badge pill (e.g., "OFERTA", "DESCONTO")
  if (badgeText) {
    const badgeH = Math.max(18, cardHeight * 0.22);
    const badgeW = cardWidth * 0.88;
    const badgeX = centerX - badgeW / 2;
    const badgeY = y - badgeH / 2;

    ctx.fillStyle = badgeColor || "#dc2626";
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${Math.max(10, Math.round(badgeH * 0.65))}px 'Montserrat', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badgeText.toUpperCase(), centerX, badgeY + badgeH / 2);
  }

  // De: Old price if present
  let priceBaselineY = centerY + cardHeight * 0.15;
  if (oldPrice && oldPrice > currentPrice) {
    ctx.fillStyle = "#64748b";
    const oldFontSz = Math.max(10, Math.round(cardHeight * 0.16));
    ctx.font = `600 ${oldFontSz}px 'Inter', sans-serif`;
    ctx.textAlign = "center";
    const oldText = `De: R$ ${oldPrice.toFixed(2).replace(".", ",")}`;
    const oldY = y + cardHeight * 0.32;
    ctx.fillText(oldText, centerX, oldY);

    // Strikethrough line
    const textMetrics = ctx.measureText(oldText);
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = Math.max(1.5, oldFontSz * 0.12);
    ctx.beginPath();
    ctx.moveTo(centerX - textMetrics.width / 2, oldY - oldFontSz * 0.3);
    ctx.lineTo(centerX + textMetrics.width / 2, oldY - oldFontSz * 0.3);
    ctx.stroke();

    priceBaselineY = y + cardHeight * 0.68;
  }

  // "Por R$"
  const priceParts = currentPrice.toFixed(2).split(".");
  const integerPart = priceParts[0];
  const decimalPart = priceParts[1];

  const intFontSz = Math.max(22, Math.round(cardHeight * 0.44));
  const decFontSz = Math.round(intFontSz * 0.55);
  const symbolFontSz = Math.round(intFontSz * 0.35);

  ctx.fillStyle = "#dc2626"; // bold retail red
  ctx.textAlign = "right";
  ctx.font = `900 ${symbolFontSz}px 'Montserrat', sans-serif`;
  ctx.fillText(
    "R$",
    centerX - intFontSz * 0.45,
    priceBaselineY - intFontSz * 0.35,
  );

  // Large Integer
  ctx.font = `900 ${intFontSz}px 'Bebas Neue', sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(integerPart, centerX - intFontSz * 0.05, priceBaselineY);

  // Decimals & Unit
  ctx.font = `900 ${decFontSz}px 'Montserrat', sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText(
    `,${decimalPart}`,
    centerX + intFontSz * 0.38,
    priceBaselineY - intFontSz * 0.28,
  );

  ctx.font = `700 ${Math.max(9, Math.round(decFontSz * 0.6))}px 'Inter', sans-serif`;
  ctx.fillStyle = "#475569";
  ctx.fillText(
    unit ? `/${unit}` : "",
    centerX + intFontSz * 0.4,
    priceBaselineY,
  );

  ctx.restore();
};

export const renderBannerToCanvas = async (options: RenderOptions) => {
  const {
    canvas,
    artwork,
    targetWidthPx,
    showBleedMarks = true,
    showGrommets = true,
    isHighResExport = false,
    waitForAssets = true,
  } = options;
  if (waitForAssets) await prepareArtworkAssets(artwork);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const aspect = artwork.widthMeters / artwork.heightMeters;
  const widthPx = targetWidthPx || (artwork.widthMeters > 3 ? 3400 : 1600);
  const heightPx = Math.round(widthPx / aspect);

  canvas.width = widthPx;
  canvas.height = heightPx;

  // 1. Fill Background (Defaults to pure crisp white #ffffff as requested)
  const bgColor = artwork.design.backgroundColor || "#ffffff";
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, widthPx, heightPx);

  // Optional subtle borders or patterns
  if (artwork.design.pattern === "stripes") {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.02)";
    const stripeWidth = Math.max(30, widthPx * 0.015);
    for (let x = -heightPx; x < widthPx + heightPx; x += stripeWidth * 2) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + heightPx, heightPx);
      ctx.lineTo(x + heightPx + stripeWidth, heightPx);
      ctx.lineTo(x + stripeWidth, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Accent edge line if configured
  if (
    artwork.design.secondaryColor &&
    artwork.design.secondaryColor !== "transparent"
  ) {
    ctx.fillStyle = artwork.design.secondaryColor;
    const barH = Math.max(5, Math.round(heightPx * 0.025));
    ctx.fillRect(0, 0, widthPx, barH);
    ctx.fillRect(0, heightPx - barH, widthPx, barH);
  }

  // 2. Draw Bleed & Hem Guide (5cm = 50mm)
  const bleedPx = (0.05 / artwork.heightMeters) * heightPx;
  if (showBleedMarks) {
    ctx.save();
    ctx.strokeStyle = isHighResExport
      ? "rgba(0, 120, 255, 0.5)"
      : "rgba(0, 0, 0, 0.2)";
    ctx.lineWidth = Math.max(1, Math.round(heightPx * 0.003));
    ctx.setLineDash([8, 8]);
    ctx.strokeRect(
      bleedPx,
      bleedPx,
      widthPx - bleedPx * 2,
      heightPx - bleedPx * 2,
    );
    ctx.restore();
  }

  // 3. Draw Grommets (Ilhós) marks
  if (showGrommets) {
    ctx.save();
    const grommetRadius = Math.max(4, Math.round(heightPx * 0.022));
    const grommetDistanceM = (artwork.design.grommetSpacingCm || 50) / 100;
    const countX = Math.round(artwork.widthMeters / grommetDistanceM);
    const stepXPx = widthPx / countX;

    const drawSingleGrommet = (gx: number, gy: number) => {
      ctx.beginPath();
      ctx.arc(gx, gy, grommetRadius, 0, Math.PI * 2);
      ctx.fillStyle = "#cbd5e1";
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, grommetRadius * 0.25);
      ctx.strokeStyle = "#64748b";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(gx, gy, grommetRadius * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = "#0f172a";
      ctx.fill();
    };

    const grommetMargin = Math.max(grommetRadius + 4, bleedPx * 0.6);

    for (let i = 0; i <= countX; i++) {
      const gx = Math.min(
        widthPx - grommetMargin,
        Math.max(grommetMargin, i * stepXPx),
      );
      drawSingleGrommet(gx, grommetMargin);
      drawSingleGrommet(gx, heightPx - grommetMargin);
    }

    if (artwork.heightMeters > 0.8) {
      const countY = Math.round(artwork.heightMeters / grommetDistanceM);
      const stepYPx = heightPx / countY;
      for (let j = 1; j < countY; j++) {
        const gy = j * stepYPx;
        drawSingleGrommet(grommetMargin, gy);
        drawSingleGrommet(widthPx - grommetMargin, gy);
      }
    }
    ctx.restore();
  }

  // 4. Render All Free Canvas Elements (Images, Texts, Products)
  const elements = artwork.design.elements || [];
  const isHorizontalFaixa = artwork.widthMeters > 3;

  for (const el of elements) {
    const elX = (el.xPct / 100) * widthPx;
    const elY = (el.yPct / 100) * heightPx;
    const scale = el.scale ?? 1;
    const layout = getElementLayout(
      ctx,
      artwork,
      el,
      widthPx,
      el.type === "image" ? cachedImageAspect(el.url) : 1,
    );
    ctx.save();
    ctx.translate(elX, elY);
    ctx.rotate(((el.rotation || 0) * Math.PI) / 180);
    ctx.translate(-elX, -elY);

    if (el.type === "text") {
      const textEl = el as TextCanvasElement;
      ctx.save();

      const baseFontPx = layout.fontSize;
      ctx.font = fontSpec(textEl, baseFontPx);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Background card pill if requested
      if (textEl.bgColor) {
        ctx.fillStyle = textEl.bgColor;
        ctx.beginPath();
        ctx.roundRect(layout.x, layout.y, layout.width, layout.height, 8);
        ctx.fill();
      }

      layout.lines.forEach((line, index) => {
        const y =
          elY +
          layout.baselineOffset +
          (index - (layout.lines.length - 1) / 2) * layout.lineHeight;
        if (textEl.strokeWidth && textEl.strokeColor) {
          ctx.strokeStyle = textEl.strokeColor;
          ctx.lineWidth = Math.max(
            1.5,
            (baseFontPx * 0.08 * textEl.strokeWidth) / 2,
          );
          ctx.lineJoin = "round";
          ctx.strokeText(line, elX, y);
        }
        ctx.fillStyle = textEl.color || "#000000";
        ctx.fillText(line, elX, y);
      });

      ctx.restore();
    } else if (el.type === "image") {
      const imgEl = el as ImageCanvasElement;
      if (!imgEl.url) {
        ctx.restore();
        continue;
      }

      try {
        const img = waitForAssets
          ? await loadImage(imgEl.url)
          : getCachedImage(imgEl.url);
        if (!img) throw new Error("Imagem pendente");
        const targetH = layout.height - (imgEl.showWhiteCard ? 16 : 0);
        const targetW = layout.width - (imgEl.showWhiteCard ? 16 : 0);

        ctx.save();

        if (imgEl.showWhiteCard) {
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = "rgba(0,0,0,0.15)";
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.roundRect(
            elX - targetW / 2 - 8,
            elY - targetH / 2 - 8,
            targetW + 16,
            targetH + 16,
            12,
          );
          ctx.fill();
        }

        ctx.drawImage(
          img,
          elX - targetW / 2,
          elY - targetH / 2,
          targetW,
          targetH,
        );
        ctx.restore();
      } catch (err) {
        if (isHighResExport) throw err;
        ctx.fillStyle = "#f5f5f0";
        ctx.fillRect(layout.x, layout.y, layout.width, layout.height);
        ctx.strokeStyle = "#a8a89c";
        ctx.lineWidth = 1;
        ctx.strokeRect(layout.x, layout.y, layout.width, layout.height);
        ctx.font = `${Math.max(10, layout.height * 0.14)}px sans-serif`;
        ctx.fillStyle = "#6d6d60";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          imageFailed(imgEl.url) ? "Imagem indisponível" : "Carregando imagem…",
          elX,
          elY,
          layout.width * 0.9,
        );
      }
    } else if (el.type === "product") {
      const prodEl = el as ProductCanvasElement;
      if (prodEl.presentation === "campaign") {
        if (isHighResExport && prodEl.imageUrl)
          await loadImage(prodEl.imageUrl);
        drawCampaignProduct(ctx, prodEl, layout);
        ctx.restore();
        continue;
      }

      const boxHeight = heightPx * (isHorizontalFaixa ? 0.76 : 0.32) * scale;
      const boxWidth = boxHeight * 1.05;

      // Card Backdrop (Clean white with subtle shadow, borders)
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "rgba(0, 0, 0, 0.12)";
      ctx.shadowBlur = Math.max(6, boxHeight * 0.06);
      ctx.shadowOffsetY = 4;
      ctx.beginPath();
      ctx.roundRect(
        elX - boxWidth / 2,
        elY - boxHeight / 2,
        boxWidth,
        boxHeight,
        Math.min(18, boxHeight * 0.1),
      );
      ctx.fill();

      // Border around product card
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Product Title at top
      ctx.save();
      ctx.fillStyle = "#0f172a";
      const nameFontSize = Math.max(11, Math.round(boxHeight * 0.12));
      ctx.font = `800 ${nameFontSize}px 'Montserrat', sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(
        prodEl.name.toUpperCase(),
        elX,
        elY - boxHeight / 2 + nameFontSize * 1.5,
        boxWidth * 0.9,
      );
      ctx.restore();

      // Product Image
      if (prodEl.imageUrl) {
        try {
          const pImg = waitForAssets
            ? await loadImage(prodEl.imageUrl)
            : getCachedImage(prodEl.imageUrl);
          if (!pImg) throw new Error("Imagem pendente");
          const imgSize = boxHeight * 0.46;
          const imgAspect = pImg.width / pImg.height;
          const iw = imgAspect >= 1 ? imgSize : imgSize * imgAspect;
          const ih = imgAspect >= 1 ? imgSize / imgAspect : imgSize;

          const imgX = elX - iw / 2;
          const imgY = elY - boxHeight * 0.22;

          ctx.drawImage(pImg, imgX, imgY, iw, ih);
        } catch (e) {
          if (isHighResExport) throw e;
        }
      }

      // Retail Price Tag
      const tagWidth = boxWidth * 0.94;
      const tagHeight = boxHeight * 0.42;
      const tagY = elY + boxHeight / 2 - tagHeight * 0.55;

      drawRetailPriceTag(
        ctx,
        prodEl.currentPrice,
        prodEl.oldPrice,
        prodEl.unit,
        prodEl.badgeText,
        prodEl.badgeColor,
        elX,
        tagY,
        tagWidth,
        tagHeight,
      );
    }
    ctx.restore();
  }
};
