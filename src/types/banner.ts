export type BannerLocationId =
  "faixa-1" | "faixa-2" | "banner-vertical-1" | "banner-vertical-2" | string;

export type BannerStatus =
  | "planning" // Em planejamento / rascunho
  | "ready_to_print" // Arte pronta p/ gráfica
  | "sent_to_print" // Enviado para gráfica
  | "ready_to_install" // Lona impressa e recebida
  | "installed" // Instalado na fachada (Ativo)
  | "expired" // Passou do prazo de troca
  | "archived"; // Arquivado / Histórico

export interface BannerLocation {
  id: BannerLocationId;
  name: string;
  description: string;
  widthMeters: number;
  heightMeters: number;
  replacementCycleDays: number;
  activeArtId?: string;
  positionLabel: string;
  colorTag: string;
}

export type CanvasElementType = "text" | "image" | "product";

export interface BaseCanvasElement {
  id: string;
  type: CanvasElementType;
  xPct: number; // 0 to 100% position on the banner
  yPct: number; // 0 to 100% position on the banner
  scale: number; // 0.2 to 3.0
  groupId?: string; // Related photo, name and price
  rotation?: number; // 0 to 360
  zIndex?: number;
}

export interface TextCanvasElement extends BaseCanvasElement {
  type: "text";
  text: string;
  maxWidthPct?: number; // Optional text fit width relative to the banner
  maxHeightPct?: number;
  visualCenter?: boolean;
  role?: "title" | "subtitle" | "name" | "price";
  fontSize: number; // Base font size
  fontFamily: string; // 'Bebas Neue' | 'Montserrat' | 'Archivo Black' | 'Oswald' | 'Inter'
  color: string;
  isBold?: boolean;
  strokeColor?: string;
  strokeWidth?: number;
  bgColor?: string;
  padding?: number;
}

export interface ImageCanvasElement extends BaseCanvasElement {
  type: "image";
  maxWidthPct?: number;
  url: string;
  name?: string;
  aspectRatio?: number;
  showWhiteCard?: boolean;
  hasShadow?: boolean;
}

export interface ProductCanvasElement extends BaseCanvasElement {
  type: "product";
  name: string;
  unit: string;
  oldPrice?: number;
  currentPrice: number;
  imageUrl: string;
  badgeText?: string;
  badgeColor?: string;
  widthPct?: number;
  heightPct?: number;
  presentation?: "campaign";
  accentColor?: string;
}

export type CanvasElement =
  TextCanvasElement | ImageCanvasElement | ProductCanvasElement;

export type CampaignTemplate = "classic" | "spotlight" | "clean";

export interface CampaignOffer {
  id: string;
  name: string;
  price: number;
  oldPrice?: number;
  unit: string;
  imageUrl: string;
  catalogId?: string;
}

export interface CampaignBrief {
  headline: string;
  subtitle: string;
  validUntil: string;
  template: CampaignTemplate;
  offers: CampaignOffer[];
}

export interface BannerDesign {
  campaign?: CampaignBrief;
  themePresetId?: string;
  backgroundColor: string; // Default: "#ffffff" (Branco)
  secondaryColor?: string;
  pattern: "none" | "stripes" | "burst" | "diagonal_lines" | "gradient";
  elements: CanvasElement[];
  showGrommetsGuide: boolean; // Ilhós a cada 50cm
  showBleedGuide: boolean; // Sangria de 5cm de bainha
  grommetSpacingCm: number; // Padrão: 50cm
}

export interface BannerArtwork {
  id: string;
  title: string;
  locationId: BannerLocationId;
  widthMeters: number;
  heightMeters: number;
  status: BannerStatus;
  createdAt: string;
  updatedAt: string;
  installedDate?: string;
  scheduledReplaceDate?: string;
  cycleDays: number;
  design: BannerDesign;
  printNotes?: string;
  printCost?: number;
  printShopName?: string;
  urgencyLevel?: "normal" | "soon" | "overdue";
}

export interface PrintOrder {
  id: string;
  artId: string;
  artTitle: string;
  locationName: string;
  dimensionsText: string;
  totalAreaM2: number;
  printShop: string;
  orderDate: string;
  expectedDate: string;
  estimatedCost: number;
  material: string;
  finish: string;
  notes: string;
  status: "ordered" | "in_production" | "delivered";
}
