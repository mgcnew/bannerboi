import {
  BannerArtwork,
  BannerDesign,
  BannerLocation,
  CampaignBrief,
  CampaignTemplate,
  CanvasElement,
} from "../types/banner";

export const CAMPAIGN_TEMPLATES: {
  id: CampaignTemplate;
  name: string;
  description: string;
  color: string;
}[] = [
  {
    id: "classic",
    name: "Ofertas da semana",
    description: "Chamada à esquerda e ofertas lado a lado.",
    color: "#c92525",
  },
  {
    id: "spotlight",
    name: "Produto em destaque",
    description: "A primeira oferta ganha mais espaço.",
    color: "#a55310",
  },
  {
    id: "clean",
    name: "Essencial",
    description: "Composição leve, com foco nos preços.",
    color: "#176344",
  },
];

export function parsePrice(value: string): number | null {
  const clean = value
    .trim()
    .replace(/^R\$\s*/, "")
    .replace(/\s/g, "");
  if (
    !/^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/.test(clean) &&
    !/^\d+\.\d{1,2}$/.test(clean)
  )
    return null;
  const normalized =
    clean.includes(",") || /^\d{1,3}(?:\.\d{3})+$/.test(clean)
      ? clean.replace(/\./g, "").replace(",", ".")
      : clean;
  const number = Number(normalized);
  return Number.isFinite(number) && number > 0 && number <= 999999
    ? number
    : null;
}

export const priceInput = (price: number) => price.toFixed(2).replace(".", ",");
export const offerLimit = (width: number) => (width > 3 ? 4 : 2);
export function validateCampaign(brief: CampaignBrief): string[] {
  const errors: string[] = [];
  if (!brief.headline.trim()) errors.push("Escreva a chamada da campanha.");
  if (!brief.offers.length) errors.push("Adicione pelo menos uma oferta.");
  if (brief.offers.length > 6) errors.push("Use até seis ofertas por arte.");
  brief.offers.forEach((offer, index) => {
    if (!offer.name.trim())
      errors.push(`Oferta ${index + 1}: informe o nome do produto.`);
    if (
      !Number.isFinite(offer.price) ||
      offer.price <= 0 ||
      offer.price > 999999
    )
      errors.push(
        `Oferta ${index + 1}: informe um preço válido maior que zero.`,
      );
    if (
      offer.oldPrice !== undefined &&
      (!Number.isFinite(offer.oldPrice) ||
        offer.oldPrice <= offer.price ||
        offer.oldPrice > 999999)
    )
      errors.push(
        `Oferta ${index + 1}: o preço anterior deve ser maior que o preço da oferta.`,
      );
  });
  if (
    brief.validUntil &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(brief.validUntil) ||
      !Number.isFinite(new Date(`${brief.validUntil}T12:00:00Z`).getTime()) ||
      new Date(`${brief.validUntil}T12:00:00Z`).toISOString().slice(0, 10) !==
        brief.validUntil)
  )
    errors.push("Informe uma data de validade válida.");
  return errors;
}

function wrapHeadline(value: string, max: number) {
  const lines: string[] = [""];
  for (const word of value.trim().split(/\s+/)) {
    const last = lines.length - 1;
    if (
      lines[last] &&
      `${lines[last]} ${word}`.length > max &&
      lines.length < 2
    )
      lines.push(word);
    else lines[last] += `${lines[last] ? " " : ""}${word}`;
  }
  return lines.join("\n");
}

export function buildCampaignDesign(
  brief: CampaignBrief,
  location: Pick<BannerLocation, "widthMeters" | "heightMeters">,
): BannerDesign {
  const horizontal = location.widthMeters > 3;
  const featured = brief.template === "spotlight";
  const clean = brief.template === "clean";
  const accent =
    CAMPAIGN_TEMPLATES.find((t) => t.id === brief.template)?.color || "#c92525";
  const elements: CanvasElement[] = [];
  const headline = wrapHeadline(
    brief.headline,
    horizontal && !featured ? 20 : 32,
  );
  elements.push({
    id: "campaign-headline",
    type: "text",
    role: "title",
    text: headline,
    visualCenter: true,
    maxHeightPct: horizontal ? (featured ? 18 : 50) : 14,
    fontFamily: "Bebas Neue",
    fontSize: horizontal
      ? featured
        ? 30
        : 44
      : headline.includes("\n")
        ? 21
        : 28,
    color: accent,
    isBold: true,
    scale: 1,
    maxWidthPct: horizontal && !featured ? 26 : 88,
    xPct: horizontal && !featured ? 17 : 50,
    yPct: horizontal ? (featured ? 17 : 43) : 12,
  });
  if (brief.subtitle.trim())
    elements.push({
      id: "campaign-subtitle",
      type: "text",
      role: "subtitle",
      text: brief.subtitle.trim(),
      visualCenter: true,
      maxHeightPct: horizontal ? 9 : 6,
      fontFamily: "Montserrat",
      fontSize: horizontal ? 11 : 10,
      maxWidthPct: horizontal && !featured ? 26 : 86,
      color: "#30332c",
      isBold: true,
      xPct: horizontal && !featured ? 17 : 50,
      yPct: horizontal ? (featured ? 34 : 77) : 25,
      scale: 1,
    });
  const totalWeight =
    brief.offers.length + (featured && brief.offers.length > 1 ? 0.6 : 0);
  let used = 0;
  brief.offers.forEach((offer, index) => {
    const weight = featured && index === 0 && brief.offers.length > 1 ? 1.6 : 1;
    const start = horizontal ? (featured ? 4 : 33) : 30;
    const available = horizontal ? (featured ? 92 : 64) : 58;
    const cell = (available * weight) / Math.max(1, totalWeight);
    const center = start + used + cell / 2;
    elements.push({
      id: `campaign-offer-${offer.id}`,
      type: "product",
      name: offer.name.trim(),
      unit: offer.unit,
      currentPrice: Number.isFinite(offer.price) ? offer.price : 0,
      oldPrice: offer.oldPrice,
      imageUrl: offer.imageUrl,
      xPct: horizontal ? center : 50,
      yPct: horizontal ? (featured ? 62.5 : 50) : center,
      widthPct: horizontal ? cell - 2 : 88,
      heightPct: horizontal ? (featured ? 46 : 68) : cell - 2,
      scale: 1,
      presentation: "campaign",
      accentColor: accent,
      badgeText: clean ? undefined : "OFERTA",
    });
    used += cell;
  });
  if (brief.validUntil) {
    const [year, month, day] = brief.validUntil.split("-");
    elements.push({
      id: "campaign-validity",
      type: "text",
      role: "subtitle",
      text: `Ofertas válidas até ${day}/${month}/${year}`,
      visualCenter: true,
      maxHeightPct: horizontal ? 7 : 3,
      fontFamily: "Montserrat",
      fontSize: horizontal ? 11 : 8,
      maxWidthPct: 88,
      color: "#44483d",
      xPct: 50,
      yPct: horizontal ? 89 : 92,
      scale: 1,
    });
  }
  return {
    backgroundColor: "#ffffff",
    secondaryColor: accent,
    pattern: "none",
    showGrommetsGuide: false,
    showBleedGuide: false,
    grommetSpacingCm: 50,
    elements,
    campaign: structuredClone(brief),
  };
}

export function campaignPreview(
  brief: CampaignBrief,
  location: BannerLocation,
): BannerArtwork {
  return {
    id: "campaign-preview",
    title: brief.headline,
    locationId: location.id,
    widthMeters: location.widthMeters,
    heightMeters: location.heightMeters,
    status: "planning",
    createdAt: "",
    updatedAt: "",
    cycleDays: location.replacementCycleDays,
    design: buildCampaignDesign(brief, location),
  };
}

export function applyCampaignChanges(
  art: BannerArtwork,
  brief: CampaignBrief,
): BannerDesign {
  const design = buildCampaignDesign(brief, art);
  const previous = art.design.campaign;
  const sameStructure =
    previous?.template === brief.template &&
    previous.offers.map((o) => o.id).join("|") ===
      brief.offers.map((o) => o.id).join("|");
  if (!sameStructure) return design;
  const generatedIds = new Set(design.elements.map((el) => el.id));
  return {
    ...art.design,
    ...design,
    backgroundColor: art.design.backgroundColor,
    secondaryColor: art.design.secondaryColor,
    elements: [
      ...design.elements.map((el) => {
        const existing = art.design.elements.find((e) => e.id === el.id);
        if (!existing || existing.type !== el.type) return el;
        if (el.type === "product" && existing.type === "product")
          return {
            ...existing,
            name: el.name,
            currentPrice: el.currentPrice,
            oldPrice: el.oldPrice,
            unit: el.unit,
            imageUrl: el.imageUrl,
          };
        if (el.type === "text" && existing.type === "text")
          return { ...existing, text: el.text };
        return el;
      }),
      ...art.design.elements.filter(
        (el) => !generatedIds.has(el.id) && !el.id.startsWith("campaign-"),
      ),
    ],
  };
}
