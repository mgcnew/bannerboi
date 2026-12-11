import React, { useState } from 'react';
import { useBanners } from '../../context/BannerContext';
import { BannerArtwork } from '../../types/banner';
import {
  FolderKanban,
  Plus,
  Copy,
  Trash2,
  Printer,
  Edit3,
  CheckCircle,
  Clock,
  Search,
  Filter,
} from 'lucide-react';

interface ArtworkLibraryProps {
  onOpenEditorForArt: (artId: string) => void;
  onOpenExportModal: (art: BannerArtwork) => void;
  onCreateNewArt: () => void;
}

export const ArtworkLibrary: React.FC<ArtworkLibraryProps> = ({
  onOpenEditorForArt,
  onOpenExportModal,
  onCreateNewArt,
}) => {
  const { artworks, locations, duplicateArtwork, deleteArtwork, markAsInstalled } = useBanners();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'installed' | 'planning' | 'sent_to_print'>('all');

  const filteredArtworks = artworks.filter(art => {
    const mainText = art.design.elements?.find(e => e.type === 'text') as any;
    const matchesSearch = art.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (mainText?.text && mainText.text.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (selectedFilter === 'all') return matchesSearch;
    return matchesSearch && art.status === selectedFilter;
  });

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-6 text-slate-100">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <FolderKanban className="w-6 h-6 text-amber-400" />
            Biblioteca de Artes & Campanhas
          </h2>
          <p className="text-xs text-slate-400">
            Gerencie todas as faixas e banners criados, duplique para novas semanas ou envie para impressão
          </p>
        </div>

        <button
          onClick={onCreateNewArt}
          className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-black text-xs font-black rounded-xl transition flex items-center gap-2 shadow-lg"
        >
          <Plus className="w-4 h-4 text-black" />
          <span>Criar Nova Arte</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-3 rounded-xl">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome da arte ou chamada..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full bg-transparent text-xs text-white placeholder-slate-500 outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <button
            onClick={() => setSelectedFilter('all')}
            className={`px-2.5 py-1 rounded-lg font-semibold transition ${
              selectedFilter === 'all'
                ? 'bg-amber-500 text-black'
                : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            Todos ({artworks.length})
          </button>
          <button
            onClick={() => setSelectedFilter('installed')}
            className={`px-2.5 py-1 rounded-lg font-semibold transition ${
              selectedFilter === 'installed'
                ? 'bg-amber-500 text-black'
                : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            Na Fachada
          </button>
          <button
            onClick={() => setSelectedFilter('planning')}
            className={`px-2.5 py-1 rounded-lg font-semibold transition ${
              selectedFilter === 'planning'
                ? 'bg-amber-500 text-black'
                : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            Rascunhos
          </button>
        </div>
      </div>

      {/* Grid of Artworks */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredArtworks.map(art => {
          const loc = locations.find(l => l.id === art.locationId);
          const isWide = art.widthMeters > 3;

          return (
            <div
              key={art.id}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 flex flex-col justify-between space-y-3 transition shadow-lg group"
            >
              {/* Header Info */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20">
                    {art.widthMeters.toFixed(2).replace('.', ',')} × {art.heightMeters.toFixed(2).replace('.', ',')}m
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                      art.status === 'installed'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : art.status === 'sent_to_print'
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {art.status === 'installed' ? 'Ativo na Fachada' : art.status === 'sent_to_print' ? 'Na Gráfica' : 'Em Criação'}
                  </span>
                </div>

                <h3 className="font-bold text-sm text-white pt-1">{art.title}</h3>
                <p className="text-[11px] text-slate-400">{loc?.name || 'Local Não Definido'}</p>
              </div>

              {/* Graphic Mockup Preview */}
              {(() => {
                const textEl = art.design.elements?.find(e => e.type === 'text') as any;
                const prodCount = art.design.elements?.filter(e => e.type === 'product').length || 0;
                const imgCount = art.design.elements?.filter(e => e.type === 'image').length || 0;

                return (
                  <div
                    className="w-full rounded-xl overflow-hidden border border-slate-300 p-3 flex flex-col justify-center items-center text-center relative shadow-inner cursor-pointer"
                    style={{
                      backgroundColor: art.design.backgroundColor || '#ffffff',
                      minHeight: isWide ? '72px' : '110px',
                    }}
                    onClick={() => onOpenEditorForArt(art.id)}
                  >
                    <p className="font-bebas text-lg leading-tight tracking-wider text-slate-900 font-black">
                      {textEl?.text || art.title}
                    </p>
                    <div className="mt-2 text-[10px] bg-slate-900/80 px-2.5 py-0.5 rounded-full text-slate-200 font-semibold">
                      {prodCount} produto(s) • {imgCount} foto(s)
                    </div>
                  </div>
                );
              })()}

              {/* Footer Meta & Actions */}
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-500">
                  {(art.widthMeters * art.heightMeters).toFixed(2).replace('.', ',')} m²
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => duplicateArtwork(art.id)}
                    className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition"
                    title="Duplicar arte para reutilizar design"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => onOpenExportModal(art)}
                    className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-amber-400 rounded-lg transition"
                    title="Exportar arquivo para impressão"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => deleteArtwork(art.id)}
                    className="p-1.5 hover:bg-red-500/20 text-slate-500 hover:text-red-400 rounded-lg transition"
                    title="Excluir"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => onOpenEditorForArt(art.id)}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-lg transition flex items-center gap-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Editar</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
