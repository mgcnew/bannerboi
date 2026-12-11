import React, { useState, useEffect } from 'react';
import { BannerArtwork, CanvasElement, TextCanvasElement, ImageCanvasElement, ProductCanvasElement } from '../../types/banner';
import { useBanners } from '../../context/BannerContext';
import { CATALOG_PRODUCTS, CatalogItem } from '../../data/initialData';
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
} from 'lucide-react';

interface BannerSidebarProps {
  artwork: BannerArtwork;
}

export const BannerSidebar: React.FC<BannerSidebarProps> = ({ artwork }) => {
  const {
    activeElementId,
    setActiveElementId,
    updateElement,
    removeElement,
    duplicateElement,
    addTextElement,
    addImageElement,
    addProductSeparated,
    separateProductIntoElements,
    openBgRemover,
    updateArtworkDesign,
  } = useBanners();

  const [activeTab, setActiveTab] = useState<'text' | 'image' | 'background'>('text');
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [selectedCatalogItem, setSelectedCatalogItem] = useState<CatalogItem | null>(null);

  // Quick text & price input states
  const [customTextInput, setCustomTextInput] = useState('SUPER OFERTA');
  const [customPriceInput, setCustomPriceInput] = useState('39,90');
  const [customPriceUnit, setCustomPriceUnit] = useState('kg');

  const elements = artwork.design.elements || [];
  const selectedElement = elements.find(el => el.id === activeElementId);

  // Automatically switch tab when an element is clicked / focused on canvas
  useEffect(() => {
    if (selectedElement) {
      if (selectedElement.type === 'text') setActiveTab('text');
      else if (selectedElement.type === 'image' || selectedElement.type === 'product') setActiveTab('image');
    }
  }, [selectedElement?.id, selectedElement?.type]);

  // Upload handler for individual free image
  const handleUploadImageFile = (e: React.ChangeEvent<HTMLInputElement>, openRemoverRightAway: boolean = false) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = evt => {
        if (evt.target?.result) {
          const dataUrl = evt.target.result as string;
          const newId = `el-img-${Date.now()}`;
          addImageElement(artwork.id, dataUrl, file.name);
          setActiveTab('image');

          if (openRemoverRightAway) {
            setTimeout(() => {
              openBgRemover(newId, dataUrl, file.name);
            }, 100);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <aside className="w-80 lg:w-96 bg-slate-900 border-l border-slate-800 flex flex-col h-full overflow-hidden text-slate-200 select-none">
      {/* Top Navigation Tabs */}
      <div className="flex border-b border-slate-800 bg-slate-950/70 p-1.5 gap-1 shrink-0">
        <button
          onClick={() => setActiveTab('text')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-1 text-xs font-bold rounded-lg transition ${
            activeTab === 'text'
              ? 'bg-amber-500 text-black shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Type className="w-3.5 h-3.5" />
          <span>Textos & Preços</span>
        </button>

        <button
          onClick={() => setActiveTab('image')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-1 text-xs font-bold rounded-lg transition ${
            activeTab === 'image'
              ? 'bg-amber-500 text-black shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Imagens & Fotos</span>
        </button>

        <button
          onClick={() => setActiveTab('background')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-1 text-xs font-bold rounded-lg transition ${
            activeTab === 'background'
              ? 'bg-amber-500 text-black shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Fundo da Faixa</span>
        </button>
      </div>

      {/* Active Selected Element Status Header */}
      {selectedElement && (
        <div className="px-4 py-2.5 bg-blue-950 border-b border-blue-800 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-2 truncate">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-400 animate-pulse shrink-0" />
            <span className="text-blue-100 font-bold truncate">
              {selectedElement.type === 'text'
                ? `Texto Focado: "${(selectedElement as TextCanvasElement).text}"`
                : selectedElement.type === 'image'
                ? `Foto Focada: "${(selectedElement as ImageCanvasElement).name || 'Foto'}"`
                : `Produto: "${(selectedElement as ProductCanvasElement).name}"`}
            </span>
          </div>
          <button
            onClick={() => setActiveElementId(null)}
            className="text-[10px] text-blue-200 hover:text-white bg-blue-900/80 px-2 py-0.5 rounded transition shrink-0 ml-2 font-bold"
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
        {activeTab === 'text' && (
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                Inserir Texto ou Preço Individual
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Insira textos, títulos ou preços soltos na faixa e ajuste o tamanho individual de cada um.
              </p>
            </div>

            {/* Quick Add Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => addTextElement(artwork.id, customTextInput || 'NOVO TEXTO', 'title')}
                className="py-2.5 px-3 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow"
              >
                <Plus className="w-4 h-4 text-black" />
                <span>+ Texto / Título</span>
              </button>

              <button
                onClick={() => addTextElement(artwork.id, `R$ ${customPriceInput}${customPriceUnit ? ` /${customPriceUnit}` : ''}`, 'price')}
                className="py-2.5 px-3 bg-red-600 hover:bg-red-500 text-white font-black text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow"
              >
                <DollarSign className="w-4 h-4" />
                <span>+ Preço Avulso</span>
              </button>
            </div>

            {/* Quick Preset Badges */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => addTextElement(artwork.id, 'OFERTA', 'sub')}
                className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[11px] font-bold transition text-center"
              >
                + Selo &quot;OFERTA&quot;
              </button>
              <button
                onClick={() => addTextElement(artwork.id, 'DESCONTO', 'sub')}
                className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[11px] font-bold transition text-center"
              >
                + Selo &quot;DESCONTO&quot;
              </button>
              <button
                onClick={() => addTextElement(artwork.id, 'LANÇAMENTO', 'sub')}
                className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[11px] font-bold transition text-center"
              >
                + Selo &quot;LANÇAMENTO&quot;
              </button>
            </div>

            {/* IF A TEXT ELEMENT IS SELECTED -> SHOW COMPLETE CONTROLS */}
            {selectedElement && selectedElement.type === 'text' ? (
              <div className="p-4 bg-amber-500/10 border-2 border-amber-500/50 rounded-2xl space-y-3.5">
                <div className="flex items-center justify-between pb-2 border-b border-amber-500/20">
                  <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                    <Sliders className="w-4 h-4" />
                    Ajustar Tamanho & Texto
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => duplicateElement(artwork.id, selectedElement.id)}
                      className="p-1.5 hover:bg-slate-800 text-slate-300 rounded transition"
                      title="Duplicar texto"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removeElement(artwork.id, selectedElement.id)}
                      className="p-1.5 hover:bg-red-500/20 text-red-400 rounded transition"
                      title="Excluir texto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Edit Text Content */}
                <div>
                  <label className="text-[11px] font-bold text-slate-300">Escrever Texto / Preço:</label>
                  <textarea
                    rows={2}
                    value={(selectedElement as TextCanvasElement).text}
                    onChange={e =>
                      updateElement(artwork.id, selectedElement.id, { text: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-sm font-bold text-white focus:border-amber-400 outline-none uppercase"
                  />
                </div>

                {/* Direct Size Adjustments */}
                <div className="space-y-1.5 p-3 bg-slate-950/70 border border-slate-800 rounded-xl">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-amber-300">
                      Tamanho do Texto:
                    </label>
                    <span className="text-xs font-mono font-black text-white px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                      {(selectedElement as TextCanvasElement).fontSize} px
                    </span>
                  </div>

                  <input
                    type="range"
                    min="14"
                    max="140"
                    value={(selectedElement as TextCanvasElement).fontSize}
                    onChange={e =>
                      updateElement(artwork.id, selectedElement.id, {
                        fontSize: parseInt(e.target.value),
                      })
                    }
                    className="w-full accent-amber-400 cursor-pointer h-2"
                  />

                  {/* Quick Size Preset Buttons */}
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {[
                      { label: 'P (24)', size: 24 },
                      { label: 'M (48)', size: 48 },
                      { label: 'G (72)', size: 72 },
                      { label: 'GG (100)', size: 100 },
                    ].map(preset => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          updateElement(artwork.id, selectedElement.id, { fontSize: preset.size })
                        }
                        className={`py-1 rounded text-[10px] font-bold transition ${
                          (selectedElement as TextCanvasElement).fontSize === preset.size
                            ? 'bg-amber-500 text-black'
                            : 'bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font Family */}
                <div>
                  <label className="text-[11px] font-bold text-slate-300">Estilo da Fonte:</label>
                  <select
                    value={(selectedElement as TextCanvasElement).fontFamily || 'Bebas Neue'}
                    onChange={e =>
                      updateElement(artwork.id, selectedElement.id, { fontFamily: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:border-amber-400 outline-none"
                  >
                    <option value="Bebas Neue">Bebas Neue (Ideal para Preço e Título de Varejo)</option>
                    <option value="Montserrat">Montserrat (Moderno e Limpo)</option>
                    <option value="Archivo Black">Archivo Black (Pesado e de Alto Impacto)</option>
                    <option value="Oswald">Oswald (Condensado)</option>
                    <option value="Inter">Inter (Padrão)</option>
                  </select>
                </div>

                {/* Colors */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300">Cor do Texto:</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="color"
                        value={(selectedElement as TextCanvasElement).color || '#000000'}
                        onChange={e =>
                          updateElement(artwork.id, selectedElement.id, { color: e.target.value })
                        }
                        className="w-8 h-8 rounded cursor-pointer bg-transparent"
                      />
                      <span className="text-xs font-mono">
                        {(selectedElement as TextCanvasElement).color}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-300">Contorno:</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="color"
                        value={(selectedElement as TextCanvasElement).strokeColor || '#000000'}
                        onChange={e =>
                          updateElement(artwork.id, selectedElement.id, {
                            strokeColor: e.target.value,
                            strokeWidth: 2,
                          })
                        }
                        className="w-8 h-8 rounded cursor-pointer bg-transparent"
                      />
                      <button
                        onClick={() =>
                          updateElement(artwork.id, selectedElement.id, { strokeWidth: 0 })
                        }
                        className="text-[10px] text-slate-400 hover:text-white bg-slate-800 px-2 py-1 rounded"
                      >
                        Sem contorno
                      </button>
                    </div>
                  </div>
                </div>

                {/* Position X and Y Sliders */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
                  <div>
                    <span className="text-[10px] text-slate-400">Posição Horizontal (X):</span>
                    <input
                      type="range"
                      min="2"
                      max="98"
                      value={selectedElement.xPct}
                      onChange={e =>
                        updateElement(artwork.id, selectedElement.id, {
                          xPct: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400">Posição Vertical (Y):</span>
                    <input
                      type="range"
                      min="5"
                      max="95"
                      value={selectedElement.yPct}
                      onChange={e =>
                        updateElement(artwork.id, selectedElement.id, {
                          yPct: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-400">
                💡 Clique em qualquer texto na faixa para selecioná-lo e abrir seus controles de tamanho e cor.
              </div>
            )}

            {/* List of text elements on the banner */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block">
                Textos Existentes na Faixa ({elements.filter(e => e.type === 'text').length}):
              </span>
              {elements
                .filter(e => e.type === 'text')
                .map(el => {
                  const textEl = el as TextCanvasElement;
                  const isSelected = activeElementId === el.id;

                  return (
                    <div
                      key={el.id}
                      onClick={() => setActiveElementId(el.id)}
                      className={`p-2.5 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                        isSelected
                          ? 'border-amber-400 bg-slate-800 text-white shadow'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate flex-1">
                        <Type className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="text-xs font-bold truncate">{textEl.text}</span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {textEl.fontSize}px
                        </span>
                      </div>
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          removeElement(artwork.id, el.id);
                        }}
                        className="p-1 hover:bg-red-500/20 text-slate-500 hover:text-red-400 rounded transition"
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
        {activeTab === 'image' && (
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                Inserir Imagem / Foto Individual
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Suba a foto do produto isolada (sem card forçado). Ajuste o tamanho, arraste e remova o fundo com 1 clique!
              </p>
            </div>

            {/* Direct Upload Button */}
            <div className="space-y-2">
              <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-amber-500/60 hover:border-amber-400 rounded-2xl bg-amber-500/5 hover:bg-amber-500/10 cursor-pointer transition group">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-110 transition">
                  <Upload className="w-5 h-5" />
                </div>
                <span className="text-xs font-black text-amber-300 mt-2">
                  Subir Foto do Meu Computador / Celular
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">
                  PNG transparente, JPG ou WebP
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={e => handleUploadImageFile(e, false)}
                />
              </label>

              {/* Quick Catalog Photos Button */}
              <button
                onClick={() => setShowCatalogModal(true)}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>Escolher da Galeria de Fotos Avulsas</span>
              </button>
            </div>

            {/* IF A COMPOSITE PRODUCT IS SELECTED -> SHOW SPLIT OPTION */}
            {selectedElement && selectedElement.type === 'product' && (
              <div className="p-3.5 bg-emerald-500/10 border-2 border-emerald-500/50 rounded-2xl space-y-2">
                <span className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                  <Split className="w-4 h-4" />
                  Produto Agrupado Selecionado
                </span>
                <p className="text-[11px] text-slate-300">
                  Deseja separar este produto em Foto e Preço avulsos para ajustar cada um com liberdade total?
                </p>
                <button
                  onClick={() => separateProductIntoElements(artwork.id, selectedElement.id)}
                  className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow"
                >
                  <Split className="w-3.5 h-3.5" />
                  <span>Separar em Elementos Individuais</span>
                </button>
              </div>
            )}

            {/* IF AN IMAGE ELEMENT IS SELECTED -> SHOW COMPLETE CONTROLS */}
            {selectedElement && selectedElement.type === 'image' ? (
              <div className="p-4 bg-amber-500/10 border-2 border-amber-500/50 rounded-2xl space-y-3.5">
                <div className="flex items-center justify-between pb-2 border-b border-amber-500/20">
                  <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                    <Sliders className="w-4 h-4" />
                    Ajustar Foto Selecionada
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => duplicateElement(artwork.id, selectedElement.id)}
                      className="p-1.5 hover:bg-slate-800 text-slate-300 rounded transition"
                      title="Duplicar imagem"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removeElement(artwork.id, selectedElement.id)}
                      className="p-1.5 hover:bg-red-500/20 text-red-400 rounded transition"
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
                    className="w-16 h-16 object-contain bg-white rounded-xl p-1 border border-slate-700 shadow-md"
                  />
                  <div className="flex-1 space-y-1">
                    <p className="text-xs font-bold text-white truncate">
                      {(selectedElement as ImageCanvasElement).name || 'Foto Selecionada'}
                    </p>
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold cursor-pointer transition">
                      <Upload className="w-3 h-3 text-amber-400" />
                      <span>Trocar Arquivo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = evt => {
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
                  className="w-full py-2.5 px-3 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2 group"
                >
                  <Wand2 className="w-4 h-4 text-slate-950 group-hover:rotate-12 transition-transform" />
                  <span>Remover Fundo da Imagem (IA / Varinha Mágica)</span>
                </button>

                {/* Direct Image Size Slider & Buttons */}
                <div className="space-y-2 p-3 bg-slate-950/70 border border-slate-800 rounded-xl">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-amber-300">
                      Tamanho da Foto na Faixa:
                    </label>
                    <span className="text-xs font-mono font-black text-white px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                      {Math.round((selectedElement.scale || 1) * 100)}%
                    </span>
                  </div>

                  <input
                    type="range"
                    min="0.25"
                    max="2.5"
                    step="0.05"
                    value={selectedElement.scale || 1}
                    onChange={e =>
                      updateElement(artwork.id, selectedElement.id, {
                        scale: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-amber-400 cursor-pointer h-2"
                  />

                  {/* Size Preset Buttons */}
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {[
                      { label: 'Pequena', val: 0.6 },
                      { label: 'Média', val: 1.0 },
                      { label: 'Grande', val: 1.4 },
                      { label: 'Destaque', val: 1.8 },
                    ].map(p => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() =>
                          updateElement(artwork.id, selectedElement.id, { scale: p.val })
                        }
                        className={`py-1 rounded text-[10px] font-bold transition ${
                          Math.abs((selectedElement.scale || 1) - p.val) < 0.1
                            ? 'bg-amber-500 text-black'
                            : 'bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Position Coordinates */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
                  <div>
                    <span className="text-[10px] text-slate-400">Posição Horizontal (X):</span>
                    <input
                      type="range"
                      min="2"
                      max="98"
                      value={selectedElement.xPct}
                      onChange={e =>
                        updateElement(artwork.id, selectedElement.id, {
                          xPct: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400">Posição Vertical (Y):</span>
                    <input
                      type="range"
                      min="5"
                      max="95"
                      value={selectedElement.yPct}
                      onChange={e =>
                        updateElement(artwork.id, selectedElement.id, {
                          yPct: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-400">
                💡 Clique em qualquer foto na faixa para selecioná-la e ajustar seu tamanho ou remover o fundo.
              </div>
            )}

            {/* List of images on the banner */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block">
                Fotos Existentes na Faixa ({elements.filter(e => e.type === 'image').length}):
              </span>
              {elements
                .filter(e => e.type === 'image')
                .map(el => {
                  const imgEl = el as ImageCanvasElement;
                  const isSelected = activeElementId === el.id;

                  return (
                    <div
                      key={el.id}
                      onClick={() => setActiveElementId(el.id)}
                      className={`p-2 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                        isSelected
                          ? 'border-amber-400 bg-slate-800 text-white shadow'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <img
                          src={imgEl.url}
                          alt="Thumbnail"
                          className="w-8 h-8 object-contain bg-white rounded p-0.5"
                        />
                        <span className="text-xs font-bold truncate">
                          {imgEl.name || 'Foto'}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {Math.round((el.scale || 1) * 100)}%
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            openBgRemover(imgEl.id, imgEl.url, imgEl.name);
                          }}
                          className="p-1 hover:bg-amber-400/20 text-amber-400 rounded transition"
                          title="Remover fundo desta foto"
                        >
                          <Wand2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            removeElement(artwork.id, el.id);
                          }}
                          className="p-1 hover:bg-red-500/20 text-slate-500 hover:text-red-400 rounded transition"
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
        {activeTab === 'background' && (
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                Fundo da Faixa
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Fundo <strong>Branco Puro (#ffffff)</strong> para máximo contraste e legibilidade na fachada.
              </p>
            </div>

            <div className="p-3 bg-white text-slate-950 rounded-xl border border-slate-300 shadow flex items-center justify-between">
              <div>
                <span className="text-xs font-black block">Fundo Branco Oficial</span>
                <span className="text-[10px] text-slate-600 block">#ffffff</span>
              </div>
              <button
                onClick={() =>
                  updateArtworkDesign(artwork.id, {
                    backgroundColor: '#ffffff',
                    pattern: 'none',
                  })
                }
                className="px-3 py-1.5 bg-slate-950 text-white font-bold text-xs rounded-lg hover:bg-slate-800 transition"
              >
                Restaurar Branco
              </button>
            </div>

            {/* Custom Background Color */}
            <div className="pt-2 border-t border-slate-800">
              <label className="text-[11px] font-bold text-slate-400 block">
                Alterar Cor do Fundo:
              </label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="color"
                  value={artwork.design.backgroundColor || '#ffffff'}
                  onChange={e =>
                    updateArtworkDesign(artwork.id, { backgroundColor: e.target.value })
                  }
                  className="w-8 h-8 rounded cursor-pointer bg-transparent"
                />
                <span className="text-xs font-mono text-slate-300">
                  {artwork.design.backgroundColor || '#ffffff'}
                </span>
              </div>
            </div>

            {/* Top / bottom accent line */}
            <div>
              <label className="text-[11px] font-bold text-slate-400 block">
                Filete Superior/Inferior:
              </label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="color"
                  value={artwork.design.secondaryColor || '#dc2626'}
                  onChange={e =>
                    updateArtworkDesign(artwork.id, { secondaryColor: e.target.value })
                  }
                  className="w-8 h-8 rounded cursor-pointer bg-transparent"
                />
                <button
                  onClick={() => updateArtworkDesign(artwork.id, { secondaryColor: 'transparent' })}
                  className="text-[11px] text-slate-400 hover:text-white px-2 py-1 bg-slate-800 rounded"
                >
                  Sem filete
                </button>
              </div>
            </div>

            {/* Guides */}
            <div className="pt-3 border-t border-slate-800 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                Acabamento Gráfico
              </span>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-200">Guia de Ilhós no Visualizador</p>
                  <p className="text-[10px] text-slate-400">Ilhós metálico a cada 50cm</p>
                </div>
                <input
                  type="checkbox"
                  checked={artwork.design.showGrommetsGuide}
                  onChange={e =>
                    updateArtworkDesign(artwork.id, { showGrommetsGuide: e.target.checked })
                  }
                  className="w-4 h-4 accent-amber-500 rounded"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-200">Margem de Bainha (Sangria 5cm)</p>
                  <p className="text-[10px] text-slate-400">Solda reforçada na borda</p>
                </div>
                <input
                  type="checkbox"
                  checked={artwork.design.showBleedGuide}
                  onChange={e =>
                    updateArtworkDesign(artwork.id, { showBleedGuide: e.target.checked })
                  }
                  className="w-4 h-4 accent-amber-500 rounded"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Catalog Modal with INDIVIDUAL Insertion Options */}
      {showCatalogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl p-5 max-h-[88vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                Escolher Item do Catálogo para Inserir na Faixa
              </h3>
              <button
                onClick={() => {
                  setShowCatalogModal(false);
                  setSelectedCatalogItem(null);
                }}
                className="text-slate-400 hover:text-white text-xs font-bold px-2 py-1 bg-slate-800 rounded"
              >
                Fechar
              </button>
            </div>

            <p className="text-xs text-slate-400 mt-2">
              Você pode inserir <strong>apenas a foto avulsa</strong>, <strong>apenas o preço avulso</strong>, ou <strong>tudo separado</strong> com total liberdade para redimensionar cada um:
            </p>

            <div className="flex-1 overflow-y-auto mt-3 space-y-2.5 pr-1">
              {CATALOG_PRODUCTS.map(cat => (
                <div
                  key={cat.id}
                  className="p-3 bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="w-14 h-14 object-contain bg-white rounded-xl p-1 shrink-0"
                    />
                    <div>
                      <p className="text-xs font-black text-white">{cat.name}</p>
                      <p className="text-xs font-bold text-red-500">
                        R$ {cat.suggestedPrice.toFixed(2).replace('.', ',')} /{cat.unit}
                      </p>
                      <span className="text-[10px] text-slate-500 uppercase">{cat.category}</span>
                    </div>
                  </div>

                  {/* Individual Insertion Action Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto justify-end">
                    <button
                      onClick={() => {
                        addImageElement(artwork.id, cat.imageUrl, cat.name);
                        setShowCatalogModal(false);
                        setActiveTab('image');
                      }}
                      className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[11px] font-bold transition"
                      title="Insere apenas a foto avulsa para você redimensionar"
                    >
                      + Só a Foto
                    </button>

                    <button
                      onClick={() => {
                        addTextElement(artwork.id, `R$ ${cat.suggestedPrice.toFixed(2).replace('.', ',')} /${cat.unit}`, 'price');
                        setShowCatalogModal(false);
                        setActiveTab('text');
                      }}
                      className="px-2.5 py-1.5 bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 rounded-lg text-[11px] font-bold transition"
                      title="Insere apenas o preço avulso"
                    >
                      + Só o Preço
                    </button>

                    <button
                      onClick={() => {
                        addProductSeparated(artwork.id, {
                          name: cat.name,
                          currentPrice: cat.suggestedPrice,
                          unit: cat.unit,
                          imageUrl: cat.imageUrl,
                        });
                        setShowCatalogModal(false);
                        setActiveTab('image');
                      }}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-black rounded-lg text-[11px] transition shadow"
                      title="Insere Foto + Nome + Preço como elementos avulsos separados"
                    >
                      + Inserir Separados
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
