import { arrangeBanner, insertionPoint } from "../utils/bannerLayout";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import {
  BannerDesign,
  BannerArtwork,
  BannerLocation,
  PrintOrder,
  CanvasElement,
  TextCanvasElement,
  ImageCanvasElement,
  ProductCanvasElement,
} from "../types/banner";
import {
  INITIAL_LOCATIONS,
  INITIAL_ARTWORKS,
  CATALOG_PRODUCTS,
  CatalogItem,
} from "../data/initialData";

interface BannerContextType {
  locations: BannerLocation[];
  artworks: BannerArtwork[];
  activeArtworkId: string | null;
  activeArtwork: BannerArtwork | null;
  activeElementId: string | null;
  catalogProducts: CatalogItem[];
  printOrders: PrintOrder[];
  setActiveArtworkId: (id: string | null) => void;
  setActiveElementId: (id: string | null) => void;
  updateArtwork: (id: string, updates: Partial<BannerArtwork>) => void;
  updateArtworkDesign: (
    id: string,
    designUpdates: Partial<BannerArtwork["design"]>,
  ) => void;
  createNewArtwork: (
    locationId: string,
    title?: string,
    design?: BannerDesign,
  ) => BannerArtwork;
  duplicateArtwork: (id: string) => BannerArtwork;
  deleteArtwork: (id: string) => void;
  markAsInstalled: (artworkId: string, locationId: string) => void;
  markAsSentToPrint: (
    artworkId: string,
    shopName: string,
    estimatedCost: number,
  ) => void;
  undoDesign: () => void;
  redoDesign: () => void;
  canUndo: boolean;
  canRedo: boolean;
  // Canvas Elements API
  addElement: (artworkId: string, element: Omit<CanvasElement, "id">) => string;
  updateElement: (
    artworkId: string,
    elementId: string,
    updates: Partial<CanvasElement>,
  ) => void;
  removeElement: (artworkId: string, elementId: string) => void;
  duplicateElement: (artworkId: string, elementId: string) => void;
  moveElementPosition: (
    artworkId: string,
    elementId: string,
    xPct: number,
    yPct: number,
  ) => void;
  addTextElement: (
    artworkId: string,
    customText?: string,
    preset?: "title" | "price" | "sub",
  ) => void;
  addImageElement: (
    artworkId: string,
    imageUrl: string,
    name?: string,
  ) => string;
  addProductElement: (
    artworkId: string,
    product: {
      name: string;
      currentPrice: number;
      oldPrice?: number;
      unit: string;
      imageUrl: string;
      badgeText?: string;
      badgeColor?: string;
    },
  ) => void;
  addProductSeparated: (
    artworkId: string,
    product: {
      name: string;
      currentPrice: number;
      oldPrice?: number;
      unit: string;
      imageUrl: string;
      badgeText?: string;
    },
  ) => void;
  separateProductIntoElements: (artworkId: string, elementId: string) => void;
  realignElements: (artworkId: string) => void;
  // Background Remover API
  bgRemoverTarget: { elementId: string; url: string; name?: string } | null;
  openBgRemover: (elementId: string, url: string, name?: string) => void;
  closeBgRemover: () => void;
  applyBgRemoverResult: (transparentUrl: string) => void;
  resetAllData: () => void;
}

const STORAGE_KEYS = {
  LOCATIONS: "faixapro_locations_v4",
  ARTWORKS: "faixapro_artworks_v4",
  ORDERS: "faixapro_orders_v4",
  ACTIVE: "faixapro_active_artwork_v1",
};

const BannerContext = createContext<BannerContextType | undefined>(undefined);

export const BannerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [locations, setLocations] = useState<BannerLocation[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LOCATIONS);
      return saved ? JSON.parse(saved) : INITIAL_LOCATIONS;
    } catch {
      return INITIAL_LOCATIONS;
    }
  });

  const [artworks, setArtworks] = useState<BannerArtwork[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ARTWORKS);
      return saved ? JSON.parse(saved) : INITIAL_ARTWORKS;
    } catch {
      return INITIAL_ARTWORKS;
    }
  });

  const [printOrders, setPrintOrders] = useState<PrintOrder[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ORDERS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [catalogProducts] = useState<CatalogItem[]>(CATALOG_PRODUCTS);
  const [activeArtworkId, setActiveArtworkId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.ACTIVE) || "art-1-feirao";
    } catch {
      return "art-1-feirao";
    }
  });
  const [activeElementId, setActiveElementId] = useState<string | null>(null);
  const [bgRemoverTarget, setBgRemoverTarget] = useState<{
    elementId: string;
    url: string;
    name?: string;
  } | null>(null);

  const openBgRemover = (elementId: string, url: string, name?: string) => {
    setBgRemoverTarget({ elementId, url, name });
  };

  const closeBgRemover = () => {
    setBgRemoverTarget(null);
  };

  const applyBgRemoverResult = (transparentUrl: string) => {
    if (!bgRemoverTarget || !activeArtworkId) return;
    updateElement(activeArtworkId, bgRemoverTarget.elementId, {
      url: transparentUrl,
    });
    setBgRemoverTarget(null);
  };

  useEffect(() => {
    try {
      if (activeArtworkId)
        localStorage.setItem(STORAGE_KEYS.ACTIVE, activeArtworkId);
    } catch {}
  }, [activeArtworkId]);

  // Persistence
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LOCATIONS, JSON.stringify(locations));
    } catch (e) {
      console.warn("Failed to save locations", e);
    }
  }, [locations]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ARTWORKS, JSON.stringify(artworks));
    } catch (e) {
      console.warn("Failed to save artworks", e);
    }
  }, [artworks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(printOrders));
    } catch (e) {
      console.warn("Failed to save orders", e);
    }
  }, [printOrders]);

  const activeArtwork =
    artworks.find((a) => a.id === activeArtworkId) || artworks[0] || null;

  const updateArtwork = (id: string, updates: Partial<BannerArtwork>) => {
    setArtworks((prev) =>
      prev.map((art) => {
        if (art.id === id) {
          return {
            ...art,
            ...updates,
            updatedAt: new Date().toISOString().split("T")[0],
          };
        }
        return art;
      }),
    );
  };

  const history = useRef(
    new Map<
      string,
      { past: BannerArtwork["design"][]; future: BannerArtwork["design"][] }
    >(),
  );
  const [, refreshHistory] = useState(0);
  const historyFor = (id: string) => {
    if (!history.current.has(id))
      history.current.set(id, { past: [], future: [] });
    return history.current.get(id)!;
  };
  const updateArtworkDesign = (
    id: string,
    designUpdates: Partial<BannerArtwork["design"]>,
  ) => {
    const art = artworks.find((a) => a.id === id);
    if (!art) return;
    const next = { ...art.design, ...designUpdates };
    if (JSON.stringify(next) === JSON.stringify(art.design)) return;
    const entry = historyFor(id);
    entry.past.push(art.design);
    if (entry.past.length > 80) entry.past.shift();
    entry.future = [];
    setArtworks((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              design: next,
              updatedAt: new Date().toISOString().split("T")[0],
            }
          : a,
      ),
    );
    refreshHistory((n) => n + 1);
  };
  const restoreDesign = (redo: boolean) => {
    if (!activeArtwork) return;
    const entry = historyFor(activeArtwork.id);
    const source = redo ? entry.future : entry.past;
    const design = source.pop();
    if (!design) return;
    (redo ? entry.past : entry.future).push(activeArtwork.design);
    setArtworks((prev) =>
      prev.map((a) => (a.id === activeArtwork.id ? { ...a, design } : a)),
    );
    setActiveElementId(null);
    refreshHistory((n) => n + 1);
  };

  const createNewArtwork = (
    locationId: string,
    title?: string,
    design?: BannerDesign,
  ): BannerArtwork => {
    const loc = locations.find((l) => l.id === locationId) || locations[0];
    const newId = `art-${crypto.randomUUID()}`;
    const today = new Date().toISOString().split("T")[0];

    const isHorizontalFaixa = loc.widthMeters > 3;

    const newArt: BannerArtwork = {
      id: newId,
      title:
        title ||
        `Nova Faixa ${loc.name} (${loc.widthMeters.toFixed(2).replace(".", ",")} × ${loc.heightMeters.toFixed(2).replace(".", ",")}m)`,
      locationId: loc.id,
      widthMeters: loc.widthMeters,
      heightMeters: loc.heightMeters,
      status: "planning",
      createdAt: today,
      updatedAt: today,
      cycleDays: loc.replacementCycleDays,
      design: design || {
        backgroundColor: "#ffffff", // Branco padrão!
        secondaryColor: "#dc2626",
        pattern: "none",
        showGrommetsGuide: true,
        showBleedGuide: true,
        grommetSpacingCm: 50,
        elements: [
          {
            id: `el-txt-${Date.now()}-1`,
            type: "text",
            text: "SUPER OFERTAS DA SEMANA",
            fontFamily: "Bebas Neue",
            fontSize: 70,
            color: "#dc2626",
            isBold: true,
            strokeColor: "#000000",
            strokeWidth: 2,
            xPct: isHorizontalFaixa ? 18 : 50,
            yPct: isHorizontalFaixa ? 40 : 20,
            scale: 1,
          },
          {
            id: `el-txt-${Date.now()}-2`,
            type: "text",
            text: "PREÇO BAIXO TODOS OS DIAS",
            fontFamily: "Montserrat",
            fontSize: 20,
            color: "#0f172a",
            isBold: true,
            xPct: isHorizontalFaixa ? 18 : 50,
            yPct: isHorizontalFaixa ? 65 : 28,
            scale: 1,
          },
          {
            id: `el-prod-${Date.now()}-1`,
            type: "product",
            name: "Picanha Bovina",
            unit: "kg",
            oldPrice: 69.9,
            currentPrice: 49.99,
            imageUrl:
              "https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=80",
            badgeText: "OFERTA",
            badgeColor: "#dc2626",
            xPct: isHorizontalFaixa ? 45 : 50,
            yPct: isHorizontalFaixa ? 50 : 65,
            scale: 1,
          },
          ...(isHorizontalFaixa
            ? [
                {
                  id: `el-prod-${Date.now()}-2`,
                  type: "product" as const,
                  name: "Cerveja Puro Malte",
                  unit: "un",
                  oldPrice: 4.89,
                  currentPrice: 3.49,
                  imageUrl:
                    "https://images.unsplash.com/photo-1608270195589-9806c9b32eef?w=500&auto=format&fit=crop&q=80",
                  badgeText: "GELADA",
                  badgeColor: "#2563eb",
                  xPct: 65,
                  yPct: 50,
                  scale: 1,
                },
                {
                  id: `el-prod-${Date.now()}-3`,
                  type: "product" as const,
                  name: "Maçã Fuji Selecionada",
                  unit: "kg",
                  oldPrice: 11.9,
                  currentPrice: 7.99,
                  imageUrl:
                    "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=500&auto=format&fit=crop&q=80",
                  badgeText: "FEIRÃO",
                  badgeColor: "#16a34a",
                  xPct: 85,
                  yPct: 50,
                  scale: 1,
                },
              ]
            : []),
        ] as CanvasElement[],
      },
    };

    if (!design) newArt.design.elements = arrangeBanner(newArt);
    setArtworks((prev) => [newArt, ...prev]);
    setActiveArtworkId(newId);
    setActiveElementId(null);
    return newArt;
  };

  const duplicateArtwork = (id: string): BannerArtwork => {
    const source = artworks.find((a) => a.id === id);
    if (!source) throw new Error("Arte não encontrada");

    const newId = `art-${Date.now()}`;
    const today = new Date().toISOString().split("T")[0];

    const duplicated: BannerArtwork = {
      ...source,
      id: newId,
      title: `${source.title} (Cópia)`,
      status: "planning",
      createdAt: today,
      updatedAt: today,
      installedDate: undefined,
      scheduledReplaceDate: undefined,
      design: JSON.parse(JSON.stringify(source.design)),
    };

    setArtworks((prev) => [duplicated, ...prev]);
    setActiveArtworkId(newId);
    return duplicated;
  };

  const deleteArtwork = (id: string) => {
    setArtworks((prev) => prev.filter((a) => a.id !== id));
    if (activeArtworkId === id) {
      const remaining = artworks.filter((a) => a.id !== id);
      setActiveArtworkId(remaining[0]?.id || null);
    }
  };

  const markAsInstalled = (artworkId: string, locationId: string) => {
    const loc = locations.find((l) => l.id === locationId);
    const cycleDays = loc ? loc.replacementCycleDays : 15;
    const now = new Date();
    const installedDate = now.toISOString().split("T")[0];

    const expiry = new Date(now);
    expiry.setDate(expiry.getDate() + cycleDays);
    const scheduledReplaceDate = expiry.toISOString().split("T")[0];

    setArtworks((prev) =>
      prev.map((art) => {
        if (
          art.locationId === locationId &&
          art.status === "installed" &&
          art.id !== artworkId
        ) {
          return { ...art, status: "archived" };
        }
        if (art.id === artworkId) {
          return {
            ...art,
            locationId,
            status: "installed",
            installedDate,
            scheduledReplaceDate,
            cycleDays,
            urgencyLevel: "normal",
          };
        }
        return art;
      }),
    );

    setLocations((prev) =>
      prev.map((l) =>
        l.id === locationId ? { ...l, activeArtId: artworkId } : l,
      ),
    );
  };

  const markAsSentToPrint = (
    artworkId: string,
    shopName: string,
    estimatedCost: number,
  ) => {
    const art = artworks.find((a) => a.id === artworkId);
    if (!art) return;

    const today = new Date().toISOString().split("T")[0];
    const expected = new Date();
    expected.setDate(expected.getDate() + 3);

    const m2 = Number((art.widthMeters * art.heightMeters).toFixed(2));

    const newOrder: PrintOrder = {
      id: `ord-${Date.now()}`,
      artId: artworkId,
      artTitle: art.title,
      locationName:
        locations.find((l) => l.id === art.locationId)?.name || "Fachada",
      dimensionsText: `${art.widthMeters.toFixed(2).replace(".", ",")}m × ${art.heightMeters.toFixed(2).replace(".", ",")}m`,
      totalAreaM2: m2,
      printShop: shopName,
      orderDate: today,
      expectedDate: expected.toISOString().split("T")[0],
      estimatedCost,
      material: "Lona Frontlight 440g Fosca (Fundo Branco)",
      finish: "Bainha com solda reforçada e ilhós a cada 50cm",
      notes: `Ordem de impressão de ${art.title}. Proporção gráfica 1:1 pronta para rasgagem e corte.`,
      status: "ordered",
    };

    setPrintOrders((prev) => [newOrder, ...prev]);

    updateArtwork(artworkId, {
      status: "sent_to_print",
      printShopName: shopName,
      printCost: estimatedCost,
    });
  };

  // Canvas Elements Manipulation
  const addElement = (
    artworkId: string,
    elementData: Omit<CanvasElement, "id">,
  ): string => {
    const art = artworks.find((a) => a.id === artworkId);
    if (!art) return "";

    const newId = `el-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newElement = { ...elementData, id: newId } as CanvasElement;
    const currentElements = art.design.elements || [];

    updateArtworkDesign(artworkId, {
      elements: [...currentElements, newElement],
    });

    setActiveElementId(newId);
    return newId;
  };

  const updateElement = (
    artworkId: string,
    elementId: string,
    updates: Partial<CanvasElement>,
  ) => {
    const art = artworks.find((a) => a.id === artworkId);
    if (!art) return;

    const elements = (art.design.elements || []).map((el) => {
      if (el.id === elementId) {
        return { ...el, ...updates } as CanvasElement;
      }
      return el;
    });

    let campaign = art.design.campaign;
    const changed = elements.find((el) => el.id === elementId);
    if (campaign && changed) {
      if (changed.id === "campaign-headline" && changed.type === "text")
        campaign = { ...campaign, headline: changed.text };
      if (changed.id === "campaign-subtitle" && changed.type === "text")
        campaign = { ...campaign, subtitle: changed.text };
      if (changed.type === "product")
        campaign = {
          ...campaign,
          offers: campaign.offers.map((offer) =>
            `campaign-offer-${offer.id}` === changed.id
              ? {
                  ...offer,
                  name: changed.name,
                  price: changed.currentPrice,
                  oldPrice: changed.oldPrice,
                  unit: changed.unit,
                  imageUrl: changed.imageUrl,
                }
              : offer,
          ),
        };
    }
    updateArtworkDesign(artworkId, {
      elements,
      ...(campaign ? { campaign } : {}),
    });
  };

  const removeElement = (artworkId: string, elementId: string) => {
    const art = artworks.find((a) => a.id === artworkId);
    if (!art) return;

    const elements = (art.design.elements || []).filter(
      (el) => el.id !== elementId,
    );
    const campaign = art.design.campaign;
    updateArtworkDesign(artworkId, {
      elements,
      ...(campaign
        ? {
            campaign: {
              ...campaign,
              offers: campaign.offers.filter(
                (offer) => `campaign-offer-${offer.id}` !== elementId,
              ),
              ...(elementId === "campaign-subtitle" ? { subtitle: "" } : {}),
            },
          }
        : {}),
    });

    if (activeElementId === elementId) {
      setActiveElementId(null);
    }
  };

  const duplicateElement = (artworkId: string, elementId: string) => {
    const art = artworks.find((a) => a.id === artworkId);
    if (!art) return;

    const source = (art.design.elements || []).find(
      (el) => el.id === elementId,
    );
    if (!source) return;

    const newId = `el-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const cloned: CanvasElement = {
      ...JSON.parse(JSON.stringify(source)),
      id: newId,
      xPct: Math.min(95, source.xPct + 4),
      yPct: Math.min(95, source.yPct + 4),
    };

    updateArtworkDesign(artworkId, {
      elements: [...(art.design.elements || []), cloned],
    });
    setActiveElementId(newId);
  };

  const moveElementPosition = (
    artworkId: string,
    elementId: string,
    xPct: number,
    yPct: number,
  ) => {
    const art = artworks.find((a) => a.id === artworkId);
    if (!art) return;

    const clampedX = xPct;
    const clampedY = yPct;

    const elements = (art.design.elements || []).map((el) => {
      if (el.id === elementId) {
        return { ...el, xPct: clampedX, yPct: clampedY };
      }
      return el;
    });

    updateArtworkDesign(artworkId, { elements });
  };

  const addTextElement = (
    artworkId: string,
    customText?: string,
    preset: "title" | "price" | "sub" = "title",
  ) => {
    const art = artworks.find((a) => a.id === artworkId);
    if (!art) return;

    let text = customText || "DIGITE SEU TEXTO AQUI";
    let fontSize = 60;
    let fontFamily = "Bebas Neue";
    let color = "#dc2626";
    let isBold = true;
    let strokeColor = "#000000";
    let strokeWidth = 1.5;

    if (preset === "sub") {
      text = customText || "Subtítulo ou informação da promoção";
      fontSize = 22;
      fontFamily = "Montserrat";
      color = "#0f172a";
      strokeWidth = 0;
    } else if (preset === "price") {
      text = customText || "R$ 19,99 /kg";
      fontSize = 48;
      fontFamily = "Bebas Neue";
      color = "#dc2626";
      strokeWidth = 0;
    }

    addElement(artworkId, {
      type: "text",
      text,
      fontFamily,
      fontSize,
      color,
      isBold,
      strokeColor,
      strokeWidth,
      ...insertionPoint(art),
      maxWidthPct: art.widthMeters > 3 ? 28 : 80,
      role: preset === "sub" ? "subtitle" : preset,
      scale: 1,
    } as Omit<TextCanvasElement, "id">);
  };

  const addImageElement = (
    artworkId: string,
    imageUrl: string,
    name?: string,
  ) => {
    const art = artworks.find((a) => a.id === artworkId);
    if (!art) return "";
    return addElement(artworkId, {
      type: "image",
      url: imageUrl,
      name: name || "Imagem Carregada",
      showWhiteCard: false,
      hasShadow: true,
      ...insertionPoint(art),
      scale: 0.7,
      maxWidthPct: art.widthMeters > 3 ? 22 : 80,
    } as Omit<ImageCanvasElement, "id">);
  };

  const addProductElement = (
    artworkId: string,
    product: {
      name: string;
      currentPrice: number;
      oldPrice?: number;
      unit: string;
      imageUrl: string;
      badgeText?: string;
      badgeColor?: string;
    },
  ) => {
    const art = artworks.find((a) => a.id === artworkId);
    if (!art) return;
    addElement(artworkId, {
      type: "product",
      name: product.name,
      currentPrice: product.currentPrice,
      oldPrice: product.oldPrice,
      unit: product.unit || "kg",
      imageUrl: product.imageUrl,
      badgeText: product.badgeText || "OFERTA",
      badgeColor: product.badgeColor || "#dc2626",
      ...insertionPoint(art),
      scale: 1,
    } as Omit<ProductCanvasElement, "id">);
  };

  // Inserts product as 3 separate, individually resizable elements (Image, Name Text, Price Text)
  const addProductSeparated = (
    artworkId: string,
    product: {
      name: string;
      currentPrice: number;
      oldPrice?: number;
      unit: string;
      imageUrl: string;
      badgeText?: string;
    },
  ) => {
    const art = artworks.find((a) => a.id === artworkId);
    if (!art) return;

    const baseXPct = insertionPoint(art).xPct;
    const isHorizontal = art.widthMeters > 3;

    // 1. Individual Image Element
    const imgId = `el-img-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const imgElement: ImageCanvasElement = {
      id: imgId,
      type: "image",
      url: product.imageUrl,
      name: product.name,
      showWhiteCard: false,
      hasShadow: true,
      xPct: isHorizontal ? baseXPct - 5 : baseXPct,
      yPct: isHorizontal ? 50 : 40,
      scale: 1,
    };

    // 2. Individual Name Text Element
    const nameId = `el-txt-name-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const nameElement: TextCanvasElement = {
      id: nameId,
      role: "name",
      maxWidthPct: isHorizontal ? 20 : 80,
      type: "text",
      text: product.name.toUpperCase(),
      fontFamily: "Montserrat",
      fontSize: 28,
      color: "#0f172a",
      isBold: true,
      strokeWidth: 0,
      xPct: isHorizontal ? baseXPct - 5 : baseXPct,
      yPct: isHorizontal ? 20 : 15,
      scale: 1,
    };

    // 3. Individual Price Text Element
    const priceId = `el-txt-price-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const priceFormatted = `R$ ${product.currentPrice.toFixed(2).replace(".", ",")}${product.unit ? ` /${product.unit}` : ""}`;
    const priceElement: TextCanvasElement = {
      id: priceId,
      role: "price",
      maxWidthPct: isHorizontal ? 20 : 80,
      type: "text",
      text: priceFormatted,
      fontFamily: "Bebas Neue",
      fontSize: 54,
      color: "#dc2626",
      isBold: true,
      strokeWidth: 1.5,
      strokeColor: "#000000",
      xPct: isHorizontal ? baseXPct + 5 : baseXPct,
      yPct: isHorizontal ? 50 : 75,
      scale: 1,
    };

    const currentElements = art.design.elements || [];
    updateArtworkDesign(artworkId, {
      elements: [...currentElements, imgElement, nameElement, priceElement],
    });

    // Select the image element initially so user can adjust its size or remove background
    setActiveElementId(imgId);
  };

  // Convert a locked composite product element into 3 individual free elements
  const separateProductIntoElements = (
    artworkId: string,
    elementId: string,
  ) => {
    const art = artworks.find((a) => a.id === artworkId);
    if (!art) return;

    const sourceEl = (art.design.elements || []).find(
      (e) => e.id === elementId,
    );
    if (!sourceEl || sourceEl.type !== "product") return;

    const prod = sourceEl as ProductCanvasElement;
    const isHorizontal = art.widthMeters > 3;

    // Image
    const imgId = `el-img-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const imgElement: ImageCanvasElement = {
      id: imgId,
      type: "image",
      url: prod.imageUrl,
      name: prod.name,
      showWhiteCard: false,
      hasShadow: true,
      xPct: isHorizontal ? Math.max(5, prod.xPct - 4) : prod.xPct,
      yPct: prod.yPct,
      scale: prod.scale || 1,
    };

    // Name Text
    const nameId = `el-txt-name-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const nameElement: TextCanvasElement = {
      id: nameId,
      type: "text",
      text: prod.name.toUpperCase(),
      fontFamily: "Montserrat",
      fontSize: 26,
      color: "#0f172a",
      isBold: true,
      strokeWidth: 0,
      xPct: isHorizontal ? Math.max(5, prod.xPct - 4) : prod.xPct,
      yPct: Math.max(10, prod.yPct - 24),
      scale: 1,
    };

    // Price Text
    const priceId = `el-txt-price-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const priceFormatted = `R$ ${prod.currentPrice.toFixed(2).replace(".", ",")}${prod.unit ? ` /${prod.unit}` : ""}`;
    const priceElement: TextCanvasElement = {
      id: priceId,
      type: "text",
      text: priceFormatted,
      fontFamily: "Bebas Neue",
      fontSize: 52,
      color: "#dc2626",
      isBold: true,
      strokeWidth: 1.5,
      strokeColor: "#000000",
      xPct: isHorizontal ? Math.min(95, prod.xPct + 4) : prod.xPct,
      yPct: Math.min(90, prod.yPct + 24),
      scale: 1,
    };

    const remaining = (art.design.elements || []).filter(
      (e) => e.id !== elementId,
    );
    updateArtworkDesign(artworkId, {
      elements: [...remaining, imgElement, nameElement, priceElement],
    });

    setActiveElementId(imgId);
  };

  const realignElements = (artworkId: string) => {
    const art = artworks.find((a) => a.id === artworkId);
    if (!art || !art.design.elements) return;

    updateArtworkDesign(artworkId, { elements: arrangeBanner(art) });
  };

  const resetAllData = () => {
    localStorage.removeItem(STORAGE_KEYS.LOCATIONS);
    localStorage.removeItem(STORAGE_KEYS.ARTWORKS);
    localStorage.removeItem(STORAGE_KEYS.ORDERS);
    history.current.clear();
    setLocations(INITIAL_LOCATIONS);
    setArtworks(INITIAL_ARTWORKS);
    setPrintOrders([]);
    setActiveArtworkId("art-1-feirao");
    setActiveElementId(null);
  };

  return (
    <BannerContext.Provider
      value={{
        locations,
        artworks,
        activeArtworkId,
        activeArtwork,
        activeElementId,
        undoDesign: () => restoreDesign(false),
        redoDesign: () => restoreDesign(true),
        canUndo:
          !!activeArtwork &&
          (history.current.get(activeArtwork.id)?.past.length || 0) > 0,
        canRedo:
          !!activeArtwork &&
          (history.current.get(activeArtwork.id)?.future.length || 0) > 0,
        catalogProducts,
        printOrders,
        setActiveArtworkId,
        setActiveElementId,
        updateArtwork,
        updateArtworkDesign,
        createNewArtwork,
        duplicateArtwork,
        deleteArtwork,
        markAsInstalled,
        markAsSentToPrint,
        addElement,
        updateElement,
        removeElement,
        duplicateElement,
        moveElementPosition,
        addTextElement,
        addImageElement,
        addProductElement,
        addProductSeparated,
        separateProductIntoElements,
        realignElements,
        bgRemoverTarget,
        openBgRemover,
        closeBgRemover,
        applyBgRemoverResult,
        resetAllData,
      }}
    >
      {children}
    </BannerContext.Provider>
  );
};

export const useBanners = () => {
  const context = useContext(BannerContext);
  if (!context) {
    throw new Error("useBanners must be used within a BannerProvider");
  }
  return context;
};
