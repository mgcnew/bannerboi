import React, { useState, useEffect } from "react";
import {
  BannerArtwork,
  CanvasElement,
  TextCanvasElement,
  ImageCanvasElement,
  ProductCanvasElement,
} from "../../types/banner";
import { useBanners } from "../../context/BannerContext";
import { CATALOG_PRODUCTS, CatalogItem } from "../../data/initialData";
import {
  Type,
  Image as ImageIcon,
  Palette,
  Upload,
  Plus,
  Trash2,
  Copy,
  Sliders,
  DollarSign,
  Minus,
  Check,
  Sparkles,
  Wand2,
  Split,
  Tag,
  ArrowRight,
} from "lucide-react";

interface BannerSidebarProps {
  artwork: BannerArtwork;
}

export const BannerSidebar: React.FC<BannerSidebarProps> = ({ artwork }) => {
  const {
    activeElementId,
    setActiveElementId,
    updateElement,
    updateArtworkDesign,
    addProductElement,
    removeElement,
    duplicateElement,
    addTextElement,
    addImageElement,
    addProductSeparated,
    separateProductIntoElements,
    openBgRemover,
  } = useBanners();

  const [activeTab, setActiveTab] = useState<"text" | "image" | "background">(
    "text",
  );
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [selectedCatalogItem, setSelectedCatalogItem] =
    useState<CatalogItem | null>(null);

  // Quick text & price input states
  const [customTextInput, setCustomTextInput] = useState("SUPER OFERTA");
  const [customPriceInput, setCustomPriceInput] = useState("39,90");
  const [customPriceUnit, setCustomPriceUnit] = useState("kg");

  const elements = artwork.design.elements || [];
  const selectedElement = elements.find((el) => el.id === activeElementId);

  // Automatically switch tab when an element is clicked / focused on canvas
  useEffect(() => {
    if (selectedElement) {
      if (selectedElement.type === "text") setActiveTab("text");
      else if (
        selectedElement.type === "image" ||
        selectedElement.type === "product"
      )
        setActiveTab("image");
    }
  }, [selectedElement?.id, selectedElement?.type]);

  // Upload handler for individual free image
  const handleUploadImageFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    openRemoverRightAway: boolean = false,
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result) {
          const dataUrl = evt.target.result as string;
          const newId = addImageElement(artwork.id, dataUrl, file.name);
          setActiveTab("image");

          if (openRemoverRightAway) {
            openBgRemover(newId, dataUrl, file.name);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <aside className="editor-sidebar" aria-label="Ferramentas de edição">
      <div className="sidebar-heading">
        <h2>Personalizar arte</h2>
        <p>Adicione conteúdo e ajuste os detalhes.</p>
      </div>
      {/* Top Navigation Tabs */}
      <div className="flex border-b border-stone-200 bg-stone-50/70 p-1.5 gap-1 shrink-0">
        <button
          aria-pressed={activeTab === "text"}
          onClick={() => setActiveTab("text")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-1 text-xs font-bold rounded-lg transition ${
            activeTab === "text"
              ? "bg-amber-500 text-black shadow"
              : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
          }`}
        >
          <Type className="w-3.5 h-3.5" />
          <span>Textos</span>
        </button>

        <button
          aria-pressed={activeTab === "image"}
          onClick={() => setActiveTab("image")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-1 text-xs font-bold rounded-lg transition ${
            activeTab === "image"
              ? "bg-amber-500 text-black shadow"
              : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Imagens</span>
        </button>

        <button
          aria-pressed={activeTab === "background"}
          onClick={() => setActiveTab("background")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-1 text-xs font-bold rounded-lg transition ${
            activeTab === "background"
              ? "bg-amber-500 text-black shadow"
              : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Fundo</span>
        </button>
      </div>

      <div className="px-5 py-3 border-b border-stone-200">
        <button
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-stone-100 hover:bg-stone-200 rounded-lg text-xs font-bold"
          onClick={() => setShowCatalogModal(true)}
        >
          <Plus size={16} />
          Adicionar produto do catálogo
        </button>
      </div>
      {/* Active Selected Element Status Header */}
      {selectedElement && (
        <div className="px-4 py-2.5 bg-blue-50 border-b border-blue-200 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-2 truncate">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-400  shrink-0" />
            <span className="text-blue-900 font-bold truncate">
              {selectedElement.type === "text"
                ? `Texto selecionado: "${(selectedElement as TextCanvasElement).text}"`
                : selectedElement.type === "image"
                  ? `Imagem selecionada: "${(selectedElement as ImageCanvasElement).name || "Foto"}"`
                  : `Produto: "${(selectedElement as ProductCanvasElement).name}"`}
            </span>
          </div>
          <button
            onClick={() => setActiveElementId(null)}
            className="text-[11px] text-blue-800 hover:text-stone-900 bg-blue-100/80 px-2 py-0.5 rounded transition shrink-0 ml-2 font-bold"
          >
            Desmarcar
          </button>
        </div>
      )}

      {/* Main Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* ========================================================= */}
        {/* TAB 1: TEXTOS & PREÇOS INDIVIDUAIS                        */}
        {/* ========================================================= */}
        {activeTab === "text" && (
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-stone-600 block">
                Adicionar conteúdo
              </span>
              <p className="text-xs text-stone-600 mt-0.5">
                Comece por um título ou preço. Depois, selecione na arte para
                editar.
              </p>
            </div>

            <div className="space-y-3">
              <label className="block text-xs text-stone-600">
                Texto do título
                <input
                  aria-label="Texto do novo título"
                  className="w-full mt-1 border border-stone-300 rounded-lg px-3 py-2 text-stone-900"
                  value={customTextInput}
                  onChange={(e) => setCustomTextInput(e.target.value)}
                />
              </label>
              <div className="grid grid-cols-[1fr_90px] gap-2">
                <label className="text-xs text-stone-600">
                  Preço
                  <input
                    aria-label="Preço do novo produto"
                    inputMode="decimal"
                    className="w-full mt-1 border border-stone-300 rounded-lg px-3 py-2 text-stone-900"
                    value={customPriceInput}
                    onChange={(e) => setCustomPriceInput(e.target.value)}
                  />
                </label>
                <label className="text-xs text-stone-600">
                  Unidade
                  <select
                    aria-label="Unidade do preço"
                    className="w-full mt-1 border border-stone-300 rounded-lg px-2 py-2 text-stone-900"
                    value={customPriceUnit}
                    onChange={(e) => setCustomPriceUnit(e.target.value)}
                  >
                    <option value="kg">kg</option>
                    <option value="un">un</option>
                    <option value="pct">pct</option>
                    <option value="">Sem</option>
                  </select>
                </label>
              </div>
            </div>
            {/* Quick Add Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() =>
                  addTextElement(
                    artwork.id,
                    customTextInput || "NOVO TEXTO",
                    "title",
                  )
                }
                className="py-2.5 px-3 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow"
              >
                <Plus className="w-4 h-4 text-black" />
                <span>Adicionar texto</span>
              </button>

              <button
                onClick={() =>
                  addTextElement(
                    artwork.id,
                    `R$ ${customPriceInput}${customPriceUnit ? ` /${customPriceUnit}` : ""}`,
                    "price",
                  )
                }
                className="py-2.5 px-3 bg-stone-100 hover:bg-stone-200 text-stone-900 border border-stone-300 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5"
              >
                <DollarSign className="w-4 h-4" />
                <span>Adicionar preço</span>
              </button>
            </div>

            {/* Quick Preset Badges */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => addTextElement(artwork.id, "OFERTA", "sub")}
                className="flex-1 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 rounded-lg text-xs font-bold transition text-center"
              >
                + Selo &quot;OFERTA&quot;
              </button>
              <button
                onClick={() => addTextElement(artwork.id, "DESCONTO", "sub")}
                className="flex-1 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 rounded-lg text-xs font-bold transition text-center"
              >
                + Selo &quot;DESCONTO&quot;
              </button>
              <button
                onClick={() => addTextElement(artwork.id, "LANÇAMENTO", "sub")}
                className="flex-1 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 rounded-lg text-xs font-bold transition text-center"
              >
                + Selo &quot;LANÇAMENTO&quot;
              </button>
            </div>

            {/* IF A TEXT ELEMENT IS SELECTED -> SHOW COMPLETE CONTROLS */}
            {selectedElement && selectedElement.type === "text" ? (
              <div className="p-4 bg-amber-500/10 border-2 border-amber-500/50 rounded-xl space-y-3.5">
                <div className="flex items-center justify-between pb-2 border-b border-amber-500/20">
                  <span className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                    <Sliders className="w-4 h-4" />
                    Ajustar Tamanho & Texto
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        duplicateElement(artwork.id, selectedElement.id)
                      }
                      className="p-1.5 hover:bg-stone-100 text-stone-700 rounded transition"
                      title="Duplicar texto"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() =>
                        removeElement(artwork.id, selectedElement.id)
                      }
                      className="p-1.5 hover:bg-red-500/20 text-red-700 rounded transition"
                      title="Excluir texto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Edit Text Content */}
                <div>
                  <label className="text-xs font-bold text-stone-700">
                    Escrever texto / preço:
                  </label>
                  <textarea
                    aria-label="Conteúdo do texto selecionado"
                    rows={2}
                    value={(selectedElement as TextCanvasElement).text}
                    onChange={(e) =>
                      updateElement(artwork.id, selectedElement.id, {
                        text: e.target.value,
                      })
                    }
                    className="w-full mt-1 px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm font-bold text-stone-900 focus:border-amber-400 outline-none uppercase"
                  />
                </div>

                {/* Direct Size Adjustments */}
                <div className="space-y-1.5 p-3 bg-stone-50/70 border border-stone-200 rounded-xl">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-amber-800">
                      Tamanho do Texto:
                    </label>
                    <span className="text-xs font-mono font-bold text-stone-900 px-2 py-0.5 rounded bg-stone-100 border border-stone-300">
                      {(selectedElement as TextCanvasElement).fontSize}
                    </span>
                  </div>

                  <input
                    type="range"
                    min="14"
                    max="140"
                    value={(selectedElement as TextCanvasElement).fontSize}
                    onChange={(e) =>
                      updateElement(artwork.id, selectedElement.id, {
                        fontSize: parseInt(e.target.value),
                        maxWidthPct: undefined,
                        maxHeightPct: undefined,
                      })
                    }
                    className="w-full accent-amber-600 cursor-pointer h-2"
                  />

                  {/* Quick Size Preset Buttons */}
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {[
                      { label: "P (24)", size: 24 },
                      { label: "M (48)", size: 48 },
                      { label: "G (72)", size: 72 },
                      { label: "GG (100)", size: 100 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          updateElement(artwork.id, selectedElement.id, {
                            fontSize: preset.size,
                            maxWidthPct: undefined,
                            maxHeightPct: undefined,
                          })
                        }
                        className={`py-1 rounded text-[11px] font-bold transition ${
                          (selectedElement as TextCanvasElement).fontSize ===
                          preset.size
                            ? "bg-amber-500 text-black"
                            : "bg-stone-100 text-stone-700 hover:text-stone-900"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font Family */}
                <div>
                  <label className="text-xs font-bold text-stone-700">
                    Estilo da Fonte:
                  </label>
                  <select
                    value={
                      (selectedElement as TextCanvasElement).fontFamily ||
                      "Bebas Neue"
                    }
                    onChange={(e) =>
                      updateElement(artwork.id, selectedElement.id, {
                        fontFamily: e.target.value,
                      })
                    }
                    className="w-full mt-1 px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs text-stone-900 focus:border-amber-400 outline-none"
                  >
                    <option value="Bebas Neue">
                      Bebas Neue (Ideal para Preço e Título de Varejo)
                    </option>
                    <option value="Montserrat">
                      Montserrat (Moderno e Limpo)
                    </option>
                    <option value="Archivo Black">
                      Archivo Black (Pesado e de Alto Impacto)
                    </option>
                    <option value="Oswald">Oswald (Condensado)</option>
                    <option value="Inter">Inter (Padrão)</option>
                  </select>
                </div>

                {/* Colors */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-stone-700">
                      Cor do Texto:
                    </label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="color"
                        value={
                          (selectedElement as TextCanvasElement).color ||
                          "#000000"
                        }
                        onChange={(e) =>
                          updateElement(artwork.id, selectedElement.id, {
                            color: e.target.value,
                          })
                        }
                        className="w-8 h-8 rounded cursor-pointer bg-transparent"
                      />
                      <span className="text-xs font-mono">
                        {(selectedElement as TextCanvasElement).color}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-stone-700">
                      Contorno:
                    </label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="color"
                        value={
                          (selectedElement as TextCanvasElement).strokeColor ||
                          "#000000"
                        }
                        onChange={(e) =>
                          updateElement(artwork.id, selectedElement.id, {
                            strokeColor: e.target.value,
                            strokeWidth: 2,
                          })
                        }
                        className="w-8 h-8 rounded cursor-pointer bg-transparent"
                      />
                      <button
                        onClick={() =>
                          updateElement(artwork.id, selectedElement.id, {
                            strokeWidth: 0,
                          })
                        }
                        className="text-[11px] text-stone-600 hover:text-stone-900 bg-stone-100 px-2 py-1 rounded"
                      >
                        Sem contorno
                      </button>
                    </div>
                  </div>
                </div>

                {/* Position X and Y Sliders */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-stone-200/80">
                  <div>
                    <span className="text-[11px] text-stone-600">
                      Posição Horizontal (X):
                    </span>
                    <input
                      type="range"
                      min="2"
                      max="98"
                      value={selectedElement.xPct}
                      onChange={(e) =>
                        updateElement(artwork.id, selectedElement.id, {
                          xPct: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-stone-600">
                      Posição Vertical (Y):
                    </span>
                    <input
                      type="range"
                      min="5"
                      max="95"
                      value={selectedElement.yPct}
                      onChange={(e) =>
                        updateElement(artwork.id, selectedElement.id, {
                          yPct: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-stone-50/60 border border-stone-200 rounded-xl text-xs text-stone-600">
                💡 Clique em qualquer texto na faixa para selecioná-lo e abrir
                seus controles de tamanho e cor.
              </div>
            )}

            {/* List of text elements on the banner */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-stone-600 uppercase tracking-wide block">
                Textos Existentes na Faixa (
                {elements.filter((e) => e.type === "text").length}):
              </span>
              {elements
                .filter((e) => e.type === "text")
                .map((el) => {
                  const textEl = el as TextCanvasElement;
                  const isSelected = activeElementId === el.id;

                  return (
                    <div
                      key={el.id}
                      onClick={() => setActiveElementId(el.id)}
                      className={`p-2.5 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                        isSelected
                          ? "border-amber-400 bg-stone-100 text-stone-900 shadow"
                          : "border-stone-200 bg-stone-50/60 hover:border-stone-300 text-stone-700"
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate flex-1">
                        <Type className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                        <span className="text-xs font-bold truncate">
                          {textEl.text}
                        </span>
                        <span className="text-[11px] text-stone-500 font-mono">
                          {textEl.fontSize}
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeElement(artwork.id, el.id);
                        }}
                        className="p-1 hover:bg-red-500/20 text-stone-500 hover:text-red-700 rounded transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: IMAGENS & FOTOS INDIVIDUAIS                        */}
        {/* ========================================================= */}
        {activeTab === "image" && (
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-stone-600 block">
                Inserir Imagem / Foto Individual
              </span>
              <p className="text-xs text-stone-600 mt-0.5">
                Suba a foto do produto isolada (sem card forçado). Ajuste o
                tamanho, arraste e remova o fundo com 1 clique!
              </p>
            </div>

            {/* Direct Upload Button */}
            <div className="space-y-2">
              <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-amber-500/60 hover:border-amber-400 rounded-xl bg-amber-500/5 hover:bg-amber-500/10 cursor-pointer transition group">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-800 group-hover:scale-110 transition">
                  <Upload className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-amber-800 mt-2">
                  Subir Foto do Meu Computador / Celular
                </span>
                <span className="text-[11px] text-stone-600 mt-0.5">
                  PNG transparente, JPG ou WebP
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadImageFile(e, false)}
                />
              </label>

              {/* Quick Catalog Photos Button */}
              <button
                onClick={() => setShowCatalogModal(true)}
                className="w-full py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow"
              >
                <Sparkles className="w-4 h-4 text-emerald-700" />
                <span>Escolher produto do catálogo</span>
              </button>
            </div>

            {/* IF A COMPOSITE PRODUCT IS SELECTED -> SHOW SPLIT OPTION */}
            {selectedElement && selectedElement.type === "product" && (
              <div className="p-3.5 bg-emerald-500/10 border-2 border-emerald-500/50 rounded-xl space-y-2">
                <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                  <Split className="w-4 h-4" />
                  Produto Agrupado Selecionado
                </span>
                <label className="block text-xs text-stone-600">
                  Nome
                  <input
                    aria-label="Nome do produto selecionado"
                    className="w-full mt-1 px-3 py-2 bg-white border border-stone-300 rounded-lg"
                    value={selectedElement.name}
                    onChange={(e) =>
                      updateElement(artwork.id, selectedElement.id, {
                        name: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="block text-xs text-stone-600">
                  Preço (R$)
                  <input
                    aria-label="Preço do produto selecionado"
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-full mt-1 px-3 py-2 bg-white border border-stone-300 rounded-lg"
                    value={selectedElement.currentPrice}
                    onChange={(e) =>
                      updateElement(artwork.id, selectedElement.id, {
                        currentPrice: Number(e.target.value),
                      })
                    }
                  />
                </label>
                <label className="block text-xs text-stone-600">
                  Tamanho
                  <input
                    aria-label="Tamanho do produto selecionado"
                    type="range"
                    min="0.1"
                    max="4"
                    step="0.01"
                    value={selectedElement.scale}
                    onChange={(e) =>
                      updateElement(artwork.id, selectedElement.id, {
                        scale: Number(e.target.value),
                      })
                    }
                    className="w-full"
                  />
                </label>
                <p className="text-xs text-stone-700">
                  Deseja separar este produto em Foto e Preço avulsos para
                  ajustar cada um com liberdade total?
                </p>
                <button
                  onClick={() =>
                    separateProductIntoElements(artwork.id, selectedElement.id)
                  }
                  className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow"
                >
                  <Split className="w-3.5 h-3.5" />
                  <span>Separar em Elementos Individuais</span>
                </button>
              </div>
            )}

            {/* IF AN IMAGE ELEMENT IS SELECTED -> SHOW COMPLETE CONTROLS */}
            {selectedElement && selectedElement.type === "image" ? (
              <div className="p-4 bg-amber-500/10 border-2 border-amber-500/50 rounded-xl space-y-3.5">
                <div className="flex items-center justify-between pb-2 border-b border-amber-500/20">
                  <span className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                    <Sliders className="w-4 h-4" />
                    Ajustar Foto Selecionada
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        duplicateElement(artwork.id, selectedElement.id)
                      }
                      className="p-1.5 hover:bg-stone-100 text-stone-700 rounded transition"
                      title="Duplicar imagem"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() =>
                        removeElement(artwork.id, selectedElement.id)
                      }
                      className="p-1.5 hover:bg-red-500/20 text-red-700 rounded transition"
                      title="Excluir imagem"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <img
                    src={(selectedElement as ImageCanvasElement).url}
                    alt="Preview"
                    className="w-16 h-16 object-contain bg-white rounded-xl p-1 border border-stone-300 shadow-md"
                  />
                  <div className="flex-1 space-y-1">
                    <p className="text-xs font-bold text-stone-900 truncate">
                      {(selectedElement as ImageCanvasElement).name ||
                        "Foto Selecionada"}
                    </p>
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-bold cursor-pointer transition">
                      <Upload className="w-3 h-3 text-amber-800" />
                      <span>Trocar Arquivo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (evt) => {
                              if (evt.target?.result) {
                                updateElement(artwork.id, selectedElement.id, {
                                  url: evt.target.result as string,
                                  name: file.name,
                                });
                              }
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                {/* BACKGROUND REMOVER CALLOUT BUTTON */}
                <button
                  type="button"
                  onClick={() => {
                    const imgEl = selectedElement as ImageCanvasElement;
                    openBgRemover(imgEl.id, imgEl.url, imgEl.name);
                  }}
                  className="w-full py-2.5 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-sm shadow-amber-500/20 transition flex items-center justify-center gap-2 group"
                >
                  <Wand2 className="w-4 h-4 text-slate-950 group-hover:rotate-12 transition-transform" />
                  <span>Remover fundo da imagem</span>
                </button>

                {/* Direct Image Size Slider & Buttons */}
                <div className="space-y-2 p-3 bg-stone-50/70 border border-stone-200 rounded-xl">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-amber-800">
                      Tamanho da Foto na Faixa:
                    </label>
                    <span className="text-xs font-mono font-bold text-stone-900 px-2 py-0.5 rounded bg-stone-100 border border-stone-300">
                      {Math.round((selectedElement.scale || 1) * 100)}%
                    </span>
                  </div>

                  <input
                    type="range"
                    min="0.25"
                    max="2.5"
                    step="0.05"
                    value={selectedElement.scale || 1}
                    onChange={(e) =>
                      updateElement(artwork.id, selectedElement.id, {
                        scale: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-amber-600 cursor-pointer h-2"
                  />

                  {/* Size Preset Buttons */}
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {[
                      { label: "Pequena", val: 0.6 },
                      { label: "Média", val: 1.0 },
                      { label: "Grande", val: 1.4 },
                      { label: "Destaque", val: 1.8 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() =>
                          updateElement(artwork.id, selectedElement.id, {
                            scale: p.val,
                          })
                        }
                        className={`py-1 rounded text-[11px] font-bold transition ${
                          Math.abs((selectedElement.scale || 1) - p.val) < 0.1
                            ? "bg-amber-500 text-black"
                            : "bg-stone-100 text-stone-700 hover:text-stone-900"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Position Coordinates */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-stone-200/80">
                  <div>
                    <span className="text-[11px] text-stone-600">
                      Posição Horizontal (X):
                    </span>
                    <input
                      type="range"
                      min="2"
                      max="98"
                      value={selectedElement.xPct}
                      onChange={(e) =>
                        updateElement(artwork.id, selectedElement.id, {
                          xPct: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-stone-600">
                      Posição Vertical (Y):
                    </span>
                    <input
                      type="range"
                      min="5"
                      max="95"
                      value={selectedElement.yPct}
                      onChange={(e) =>
                        updateElement(artwork.id, selectedElement.id, {
                          yPct: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-stone-50/60 border border-stone-200 rounded-xl text-xs text-stone-600">
                💡 Clique em qualquer foto na faixa para selecioná-la e ajustar
                seu tamanho ou remover o fundo.
              </div>
            )}

            {/* List of images on the banner */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-stone-600 uppercase tracking-wide block">
                Fotos Existentes na Faixa (
                {elements.filter((e) => e.type === "image").length}):
              </span>
              {elements
                .filter((e) => e.type === "image")
                .map((el) => {
                  const imgEl = el as ImageCanvasElement;
                  const isSelected = activeElementId === el.id;

                  return (
                    <div
                      key={el.id}
                      onClick={() => setActiveElementId(el.id)}
                      className={`p-2 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                        isSelected
                          ? "border-amber-400 bg-stone-100 text-stone-900 shadow"
                          : "border-stone-200 bg-stone-50/60 hover:border-stone-300 text-stone-700"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <img
                          src={imgEl.url}
                          alt="Thumbnail"
                          className="w-8 h-8 object-contain bg-white rounded p-0.5"
                        />
                        <span className="text-xs font-bold truncate">
                          {imgEl.name || "Foto"}
                        </span>
                        <span className="text-[11px] text-stone-500 font-mono">
                          {Math.round((el.scale || 1) * 100)}%
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openBgRemover(imgEl.id, imgEl.url, imgEl.name);
                          }}
                          className="p-1 hover:bg-amber-400/20 text-amber-800 rounded transition"
                          title="Remover fundo desta foto"
                        >
                          <Wand2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeElement(artwork.id, el.id);
                          }}
                          className="p-1 hover:bg-red-500/20 text-stone-500 hover:text-red-700 rounded transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: FUNDO DA FAIXA (BRANCO PADRÃO)                     */}
        {/* ========================================================= */}
        {activeTab === "background" && (
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-stone-600 block">
                Fundo da Faixa
              </span>
              <p className="text-xs text-stone-600 mt-0.5">
                Fundo <strong>Branco Puro (#ffffff)</strong> para máximo
                contraste e legibilidade na fachada.
              </p>
            </div>

            <div className="p-3 bg-white text-slate-950 rounded-xl border border-slate-300 shadow flex items-center justify-between">
              <div>
                <span className="text-xs font-bold block">
                  Fundo Branco Oficial
                </span>
                <span className="text-[11px] text-slate-600 block">
                  #ffffff
                </span>
              </div>
              <button
                onClick={() =>
                  updateArtworkDesign(artwork.id, {
                    backgroundColor: "#ffffff",
                    pattern: "none",
                  })
                }
                className="px-3 py-1.5 bg-stone-50 text-stone-900 font-bold text-xs rounded-lg hover:bg-stone-100 transition"
              >
                Restaurar Branco
              </button>
            </div>

            {/* Custom Background Color */}
            <div className="pt-2 border-t border-stone-200">
              <label className="text-xs font-bold text-stone-600 block">
                Alterar Cor do Fundo:
              </label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="color"
                  value={artwork.design.backgroundColor || "#ffffff"}
                  onChange={(e) =>
                    updateArtworkDesign(artwork.id, {
                      backgroundColor: e.target.value,
                    })
                  }
                  className="w-8 h-8 rounded cursor-pointer bg-transparent"
                />
                <span className="text-xs font-mono text-stone-700">
                  {artwork.design.backgroundColor || "#ffffff"}
                </span>
              </div>
            </div>

            {/* Top / bottom accent line */}
            <div>
              <label className="text-xs font-bold text-stone-600 block">
                Filete Superior/Inferior:
              </label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="color"
                  value={artwork.design.secondaryColor || "#dc2626"}
                  onChange={(e) =>
                    updateArtworkDesign(artwork.id, {
                      secondaryColor: e.target.value,
                    })
                  }
                  className="w-8 h-8 rounded cursor-pointer bg-transparent"
                />
                <button
                  onClick={() =>
                    updateArtworkDesign(artwork.id, {
                      secondaryColor: "transparent",
                    })
                  }
                  className="text-xs text-stone-600 hover:text-stone-900 px-2 py-1 bg-stone-100 rounded"
                >
                  Sem filete
                </button>
              </div>
            </div>

            {/* Guides */}
            <div className="pt-3 border-t border-stone-200 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-600 block">
                Acabamento Gráfico
              </span>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-stone-800">
                    Guia de Ilhós no Visualizador
                  </p>
                  <p className="text-[11px] text-stone-600">
                    Ilhós metálico a cada 50cm
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={artwork.design.showGrommetsGuide}
                  onChange={(e) =>
                    updateArtworkDesign(artwork.id, {
                      showGrommetsGuide: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-amber-500 rounded"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-stone-800">
                    Margem de Bainha (Sangria 5cm)
                  </p>
                  <p className="text-[11px] text-stone-600">
                    Solda reforçada na borda
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={artwork.design.showBleedGuide}
                  onChange={(e) =>
                    updateArtworkDesign(artwork.id, {
                      showBleedGuide: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-amber-500 rounded"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <details className="layers-panel">
        <summary>
          Camadas <span>{elements.length} elementos</span>
        </summary>
        <p>Os itens no topo ficam à frente na arte.</p>
        <div className="layers-list">
          {[...elements].reverse().map((el) => (
            <div
              className={`layer-row ${el.id === activeElementId ? "is-selected" : ""}`}
              key={el.id}
            >
              <button
                onClick={() => setActiveElementId(el.id)}
                className="layer-select"
                aria-pressed={el.id === activeElementId}
              >
                <span>
                  {el.type === "text" ? "T" : el.type === "product" ? "P" : "I"}
                </span>
                <span>
                  {el.type === "text" ? el.text : el.name || "Imagem"}
                </span>
              </button>
              <button
                aria-label={`Trazer para frente ${el.type === "text" ? el.text : el.name || "Imagem"}`}
                title="Trazer uma camada para frente"
                disabled={elements.indexOf(el) === elements.length - 1}
                onClick={() => {
                  const next = [...elements];
                  const i = next.indexOf(el);
                  [next[i], next[i + 1]] = [next[i + 1], next[i]];
                  updateArtworkDesign(artwork.id, { elements: next });
                }}
              >
                ↑
              </button>
              <button
                aria-label={`Enviar para trás ${el.type === "text" ? el.text : el.name || "Imagem"}`}
                title="Enviar uma camada para trás"
                disabled={elements.indexOf(el) === 0}
                onClick={() => {
                  const next = [...elements];
                  const i = next.indexOf(el);
                  [next[i], next[i - 1]] = [next[i - 1], next[i]];
                  updateArtworkDesign(artwork.id, { elements: next });
                }}
              >
                ↓
              </button>
            </div>
          ))}
        </div>
      </details>
      {/* Catalog Modal with INDIVIDUAL Insertion Options */}
      {showCatalogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/45 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white border border-stone-200 rounded-xl w-full max-w-xl p-5 max-h-[88vh] flex flex-col shadow-lg">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <h3 className="font-bold text-sm text-stone-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-700" />
                Adicionar produto à arte
              </h3>
              <button
                onClick={() => {
                  setShowCatalogModal(false);
                  setSelectedCatalogItem(null);
                }}
                className="text-stone-600 hover:text-stone-900 text-xs font-bold px-2 py-1 bg-stone-100 rounded"
              >
                Fechar
              </button>
            </div>

            <p className="text-xs text-stone-600 mt-2">
              Adicione o produto completo para mover foto, nome e preço juntos.
              Se preferir, insira apenas a foto ou o preço.
            </p>

            <div className="flex-1 overflow-y-auto mt-3 space-y-2.5 pr-1">
              {CATALOG_PRODUCTS.map((cat) => (
                <div
                  key={cat.id}
                  className="p-3 bg-stone-50/70 border border-stone-200 hover:border-stone-300 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="w-14 h-14 object-contain bg-white rounded-xl p-1 shrink-0"
                    />
                    <div>
                      <p className="text-xs font-bold text-stone-900">
                        {cat.name}
                      </p>
                      <p className="text-xs font-bold text-red-500">
                        R$ {cat.suggestedPrice.toFixed(2).replace(".", ",")} /
                        {cat.unit}
                      </p>
                      <span className="text-[11px] text-stone-500 uppercase">
                        {cat.category}
                      </span>
                    </div>
                  </div>

                  {/* Individual Insertion Action Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto justify-end">
                    <button
                      onClick={() => {
                        addImageElement(artwork.id, cat.imageUrl, cat.name);
                        setShowCatalogModal(false);
                        setActiveTab("image");
                      }}
                      className="px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 rounded-lg text-xs font-bold transition"
                      title="Insere apenas a foto avulsa para você redimensionar"
                    >
                      + Só a Foto
                    </button>

                    <button
                      onClick={() => {
                        addTextElement(
                          artwork.id,
                          `R$ ${cat.suggestedPrice.toFixed(2).replace(".", ",")} /${cat.unit}`,
                          "price",
                        );
                        setShowCatalogModal(false);
                        setActiveTab("text");
                      }}
                      className="px-2.5 py-1.5 bg-red-600/20 hover:bg-red-600/30 text-red-800 border border-red-500/40 rounded-lg text-xs font-bold transition"
                      title="Insere apenas o preço avulso"
                    >
                      + Só o Preço
                    </button>

                    <button
                      onClick={() => {
                        addProductElement(artwork.id, {
                          name: cat.name,
                          currentPrice: cat.suggestedPrice,
                          unit: cat.unit,
                          imageUrl: cat.imageUrl,
                        });
                        setShowCatalogModal(false);
                        setActiveTab("image");
                      }}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-lg text-xs transition shadow"
                      title="Adiciona foto, nome e preço em um único elemento"
                    >
                      Adicionar produto
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
