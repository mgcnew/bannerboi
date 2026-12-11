import React from 'react';
import { useBanners } from '../context/BannerContext';
import {
  Palette,
  Calendar,
  FolderKanban,
  Calculator,
  Printer,
  Sparkles,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';

interface HeaderProps {
  currentTab: 'editor' | 'schedule' | 'library' | 'calculator';
  onSelectTab: (tab: 'editor' | 'schedule' | 'library' | 'calculator') => void;
  onOpenExportModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  onOpenExportModal,
}) => {
  const { artworks, activeArtwork, setActiveArtworkId, resetAllData } = useBanners();

  // Check if any banner is overdue
  const hasExpiring = artworks.some(a => {
    if (a.status !== 'installed' || !a.scheduledReplaceDate) return false;
    const diff = new Date(a.scheduledReplaceDate).getTime() - new Date().getTime();
    return diff / (1000 * 60 * 60 * 24) <= 4;
  });

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 select-none">
      {/* Branding */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/20">
          <Palette className="w-5 h-5 text-slate-950" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-black text-base tracking-wide text-white leading-none">
              FaixaPro
            </h1>
            <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-1.5 py-0.5 rounded border border-amber-500/30">
              8,65m & 8,50m
            </span>
          </div>
          <p className="text-[11px] text-slate-400 leading-none mt-0.5">
            Planejador & Editor Gráfico de Fachada
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
        <button
          onClick={() => onSelectTab('editor')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition ${
            currentTab === 'editor'
              ? 'bg-amber-500 text-black shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-850'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Editor de Design</span>
        </button>

        <button
          onClick={() => onSelectTab('schedule')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition relative ${
            currentTab === 'schedule'
              ? 'bg-amber-500 text-black shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-850'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Cronograma & Fachada</span>
          {hasExpiring && (
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping absolute -top-0.5 -right-0.5" />
          )}
        </button>

        <button
          onClick={() => onSelectTab('library')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition ${
            currentTab === 'library'
              ? 'bg-amber-500 text-black shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-850'
          }`}
        >
          <FolderKanban className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Galeria</span>
          <span className="sm:hidden">Artes</span>
        </button>

        <button
          onClick={() => onSelectTab('calculator')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition ${
            currentTab === 'calculator'
              ? 'bg-amber-500 text-black shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-850'
          }`}
        >
          <Calculator className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Calculadora Gráfica</span>
          <span className="md:hidden">M²</span>
        </button>
      </nav>

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        {/* Banner selector if in editor */}
        {currentTab === 'editor' && (
          <select
            value={activeArtwork?.id || ''}
            onChange={e => setActiveArtworkId(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs font-bold text-white focus:border-amber-400 outline-none max-w-[200px] truncate"
          >
            {artworks.map(art => (
              <option key={art.id} value={art.id}>
                {art.title} ({art.widthMeters.toFixed(2).replace('.', ',')}m)
              </option>
            ))}
          </select>
        )}

        {/* Export button */}
        <button
          onClick={onOpenExportModal}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-black text-xs font-black rounded-lg transition shadow-md hover:shadow-amber-500/20"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Exportar p/ Gráfica</span>
        </button>

        {/* Reset button with confirmation */}
        <button
          onClick={() => {
            if (confirm('Deseja restaurar as faixas e dados para o padrão inicial?')) {
              resetAllData();
            }
          }}
          className="p-1.5 text-slate-500 hover:text-slate-300 hover:bg-slate-800 rounded-lg transition"
          title="Restaurar dados de exemplo"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
