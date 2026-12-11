import { buildCampaignDesign } from "./campaignBuilder";
import {
  BannerArtwork,
  CanvasElement,
  TextCanvasElement,
} from "../types/banner";

// Deliberate opt-in: existing saved designs are never silently rearranged.
export function arrangeBanner(art: BannerArtwork): CanvasElement[] {
  if (art.design.campaign)
    return buildCampaignDesign(art.design.campaign, art).elements;
  const elements = art.design.elements;
  const text = elements.filter(
    (el): el is TextCanvasElement => el.type === "text",
  );
  const title = text.find((el) => el.role === "title") || text[0];
  const subtitle =
    text.find((el) => el.role === "subtitle") ||
    (text[1] && !/^R\$/.test(text[1].text) && text[1].fontSize < 30
      ? text[1]
      : undefined);
  const logo = elements.find(
    (el) => el.type === "image" && /logo/i.test(el.name || ""),
  );
  const headerIds = new Set([title?.id, subtitle?.id, logo?.id]);
  const content = elements.filter((el) => !headerIds.has(el.id));
  const anchors = content.filter((el) => el.type !== "text");
  const groups = new Map<string, CanvasElement[]>();
  for (const el of content) {
    const nearest = anchors.length
      ? anchors.reduce((a, b) =>
          Math.abs(a.xPct - el.xPct) < Math.abs(b.xPct - el.xPct) ? a : b,
        )
      : undefined;
    const key =
      el.groupId || (el.type === "text" ? nearest?.id : el.id) || el.id;
    groups.set(key, [...(groups.get(key) || []), el]);
  }
  const horizontal = art.widthMeters > 3;
  const result = new Map<string, CanvasElement>();
  const headerWidth = horizontal && groups.size ? (logo ? 22 : 26) : 88;
  if (logo)
    result.set(logo.id, {
      ...logo,
      xPct: horizontal ? 4 : 12,
      yPct: horizontal ? 48 : 12,
      scale: horizontal ? 0.48 : 0.35,
      rotation: 0,
    });
  if (title)
    result.set(title.id, {
      ...title,
      role: "title",
      xPct: horizontal && groups.size ? (logo ? 19 : 15) : 50,
      yPct: horizontal ? (subtitle ? 43 : 50) : 12,
      scale: 1,
      fontSize: horizontal ? 55 : 38,
      maxWidthPct: headerWidth,
      rotation: 0,
    });
  if (subtitle)
    result.set(subtitle.id, {
      ...subtitle,
      role: "subtitle",
      xPct: horizontal && groups.size ? (logo ? 19 : 15) : 50,
      yPct: horizontal ? 72 : 22,
      scale: 1,
      fontSize: horizontal ? 14 : 13,
      maxWidthPct: headerWidth,
      rotation: 0,
    });
  const count = groups.size;
  const cols = horizontal ? count : Math.min(2, count);
  const rows = Math.ceil(count / Math.max(1, cols));
  [...groups.entries()].forEach(([groupId, items], index) => {
    const cellW = horizontal ? 66 / Math.max(1, count) : 90 / Math.max(1, cols);
    const x = horizontal
      ? 32 + cellW * (index + 0.5)
      : 5 + cellW * ((index % cols) + 0.5);
    const cellH = horizontal ? 82 : 65 / Math.max(1, rows);
    const y = horizontal ? 50 : 30 + cellH * (Math.floor(index / cols) + 0.5);
    items.forEach((el) => {
      let next: CanvasElement = {
        ...el,
        xPct: x,
        yPct: y,
        scale: 1,
        rotation: 0,
      };
      if (el.type === "text") {
        const price = el.role === "price" || /R\$/.test(el.text);
        next = {
          ...next,
          type: "text",
          role: price ? "price" : "name",
          yPct: y + (price ? cellH * 0.31 : -cellH * 0.33),
          fontSize: horizontal
            ? price
              ? 36
              : 15
            : price
              ? 23 / rows
              : 11 / rows,
          maxWidthPct: cellW * 0.88,
        } as TextCanvasElement;
      } else if (el.type === "image") {
        next = {
          ...el,
          xPct: x,
          yPct: y,
          rotation: 0,
          maxWidthPct: cellW * 0.88,
          scale: Math.min(
            horizontal ? 0.62 : cellH / 60,
            horizontal
              ? (cellW * art.widthMeters) / art.heightMeters / 75
              : cellW / 45,
          ),
        };
      } else {
        next = {
          ...next,
          scale: Math.min(
            horizontal ? 0.92 : cellH / 38,
            horizontal
              ? (cellW * art.widthMeters) / art.heightMeters / 95
              : cellW / 45,
          ),
        };
      }
      result.set(el.id, next);
    });
  });
  return elements.map((el) => result.get(el.id) || el);
}

export function insertionPoint(art: BannerArtwork) {
  // Prefer the least occupied cell instead of stacking every insertion at 50/50.
  const candidates =
    art.widthMeters > 3
      ? [38, 56, 74, 88, 20].map((xPct) => ({ xPct, yPct: 50 }))
      : [35, 65].flatMap((yPct) => [28, 72].map((xPct) => ({ xPct, yPct })));
  return candidates.reduce((best, point) => {
    const score = (p: typeof point) =>
      art.design.elements.reduce(
        (sum, el) =>
          sum + 1 / (1 + Math.hypot((el.xPct - p.xPct) * 2, el.yPct - p.yPct)),
        0,
      );
    return score(point) < score(best) ? point : best;
  });
}
