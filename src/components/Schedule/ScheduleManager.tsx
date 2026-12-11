import React, { useState } from 'react';
import { useBanners } from '../../context/BannerContext';
import { BannerArtwork, BannerLocation } from '../../types/banner';
import {
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Printer,
  Sparkles,
  ArrowRight,
  Plus,
  RotateCw,
  Building,
  Store,
  FileText,
  Sliders,
  DollarSign,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

interface ScheduleManagerProps {
  onOpenEditorForArt: (artId: string) => void;
  onCreateNewArtForLocation: (locId: string) => void;
  onOpenExportModal: (artwork: BannerArtwork) => void;
}

const getArtSummary = (art?: BannerArtwork) => {
  if (!art) {
    return {
      title: 'NENHUMA ARTE INSTALADA',
      subtitle: 'Clique para criar design',
      productCount: 0,
      imageCount: 0,
      bg: '#ffffff',
    };
  }
  const textEl = art.design.elements?.find(e => e.type === 'text') as any;
  const prod = art.design.elements?.find(e => e.type === 'product') as any;
  const prodCount = art.design.elements?.filter(e => e.type === 'product').length || 0;
  const imageCount = art.design.elements?.filter(e => e.type === 'image').length || 0;

  return {
    title: textEl?.text || art.title,
    subtitle: prod ? `Destaque: ${prod.name} (R$ ${prod.currentPrice.toFixed(2).replace('.', ',')})` : 'Campanha de Fachada',
    productCount: prodCount,
    imageCount: imageCount,
    bg: art.design.backgroundColor || '#ffffff',
  };
};

export const ScheduleManager: React.FC<ScheduleManagerProps> = ({
  onOpenEditorForArt,
  onCreateNewArtForLocation,
  onOpenExportModal,
}) => {
  const { locations, artworks, markAsInstalled, createNewArtwork } = useBanners();

  const [selectedLocationId, setSelectedLocationId] = useState<string>('faixa-1');
  const [showSwapModalForLoc, setShowSwapModalForLoc] = useState<BannerLocation | null>(null);

  // Helper to calculate days remaining
  const calculateDaysRemaining = (scheduledReplaceDate?: string): { days: number; text: string; status: 'overdue' | 'warning' | 'ok' } => {
    if (!scheduledReplaceDate) return { days: 999, text: 'Sem data de troca', status: 'ok' };
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(scheduledReplaceDate);
    target.setHours(0, 0, 0, 0);

    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { days: diffDays, text: `Vencida há ${Math.abs(diffDays)} dia(s)`, status: 'overdue' };
    } else if (diffDays === 0) {
      return { days: 0, text: 'Vence hoje! Troca urgente', status: 'warning' };
    } else if (diffDays <= 4) {
      return { days: diffDays, text: `Troca em ${diffDays} dias`, status: 'warning' };
    } else {
      return { days: diffDays, text: `Válida por mais ${diffDays} dias`, status: 'ok' };
    }
  };

  const selectedLocation = locations.find(l => l.id === selectedLocationId) || locations[0];

  // Get active art for location
  const getActiveArtForLocation = (loc: BannerLocation): BannerArtwork | undefined => {
    return artworks.find(a => a.id === loc.activeArtId) || artworks.find(a => a.locationId === loc.id && a.status === 'installed');
  };

  // Group artworks by status for pipeline
  const pipeline = {
    planning: artworks.filter(a => a.status === 'planning'),
    ready_to_print: artworks.filter(a => a.status === 'ready_to_print'),
    sent_to_print: artworks.filter(a => a.status === 'sent_to_print'),
    ready_to_install: artworks.filter(a => a.status === 'ready_to_install'),
    installed: artworks.filter(a => a.status === 'installed'),
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-8 text-slate-100">
      {/* Top Banner Alert Bar if any banner is overdue or expiring */}
      {artworks.some(a => a.status === 'installed' && calculateDaysRemaining(a.scheduledReplaceDate).status !== 'ok') && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-amber-300 text-sm">
                Atenção ao Cronograma de Reposição da Fachada!
              </h4>
              <p className="text-xs text-slate-300">
                Há faixas que atingiram o período limite de campanha e precisam ser substituídas para manter as ofertas atualizadas.
              </p>
            </div>
          </div>
          <button
            onClick={() => setSelectedLocationId('faixa-2')}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold rounded-xl transition"
          >
            Ver Detalhes da Troca
          </button>
        </div>
      )}

      {/* SECTION 1: VISUAL STOREFRONT FACADE INTERACTIVE MOCKUP */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Store className="w-5 h-5 text-amber-400" />
              Visão Geral da Fachada & Pontos de Exibição
            </h2>
            <p className="text-xs text-slate-400">
              Monitore em tempo real as 2 faixas frontais e os banners verticais instalados na sua loja
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Ciclos de reposição configurados:</span>
            <span className="text-xs font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
              Faixas: 15 dias • Banners: 30 dias
            </span>
          </div>
        </div>

        {/* Illustrated Storefront Facade */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
          {/* Store Roof / Header Structure */}
          <div className="h-6 bg-slate-800 rounded-t-lg border-b-2 border-amber-500 flex items-center justify-center">
            <span className="text-[11px] font-black tracking-widest text-slate-400 uppercase">
              ESTRUTURA DECORATIVA DA FACHADA
            </span>
          </div>

          {/* Faixa 1 (8,65m x 0,70m) */}
          {(() => {
            const loc1 = locations.find(l => l.id === 'faixa-1')!;
            const art1 = getActiveArtForLocation(loc1);
            const statusInfo = art1 ? calculateDaysRemaining(art1.scheduledReplaceDate) : null;
            const summary1 = getArtSummary(art1);

            return (
              <div
                onClick={() => setSelectedLocationId('faixa-1')}
                className={`p-3.5 rounded-xl border-2 transition cursor-pointer relative overflow-hidden group ${
                  selectedLocationId === 'faixa-1'
                    ? 'border-amber-400 bg-slate-900 shadow-xl ring-2 ring-amber-400/20'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-amber-500 text-black font-black text-[11px] uppercase tracking-wider">
                      {loc1.name} (8,65m × 0,70m)
                    </span>
                    <span className="text-xs text-slate-400">
                      Área: <strong>6,06 m²</strong> • Acabamento com ilhós a cada 50cm
                    </span>
                  </div>

                  {statusInfo && (
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                        statusInfo.status === 'overdue'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                          : statusInfo.status === 'warning'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      {statusInfo.text}
                    </span>
                  )}
                </div>

                {/* Banner preview strip with white background default */}
                <div
                  className="h-14 sm:h-16 w-full rounded-lg flex items-center justify-between px-4 relative shadow-inner overflow-hidden border border-slate-300"
                  style={{ backgroundColor: summary1.bg }}
                >
                  <div className="flex items-center gap-3 z-10">
                    <div className="w-8 h-8 rounded bg-red-600 text-white font-black text-xs flex items-center justify-center shadow">
                      ★
                    </div>
                    <div>
                      <p className="font-bebas text-lg sm:text-xl tracking-wider leading-none text-slate-900 font-black">
                        {summary1.title}
                      </p>
                      <p className="text-[10px] text-red-600 font-bold uppercase tracking-wide">
                        {summary1.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 z-10">
                    <span className="text-[11px] bg-slate-900/80 text-white px-2.5 py-1 rounded backdrop-blur-xs font-mono font-bold">
                      {summary1.productCount} produto(s)
                    </span>
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        if (art1) onOpenEditorForArt(art1.id);
                      }}
                      className="px-2.5 py-1 bg-amber-500 text-black hover:bg-amber-400 rounded text-xs font-bold transition flex items-center gap-1 shadow"
                    >
                      <span>Editar Arte</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Faixa 2 (8,50m x 0,70m) */}
          {(() => {
            const loc2 = locations.find(l => l.id === 'faixa-2')!;
            const art2 = getActiveArtForLocation(loc2);
            const statusInfo = art2 ? calculateDaysRemaining(art2.scheduledReplaceDate) : null;
            const summary2 = getArtSummary(art2);

            return (
              <div
                onClick={() => setSelectedLocationId('faixa-2')}
                className={`p-3.5 rounded-xl border-2 transition cursor-pointer relative overflow-hidden group ${
                  selectedLocationId === 'faixa-2'
                    ? 'border-emerald-400 bg-slate-900 shadow-xl ring-2 ring-emerald-400/20'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-500 text-black font-black text-[11px] uppercase tracking-wider">
                      {loc2.name} (8,50m × 0,70m)
                    </span>
                    <span className="text-xs text-slate-400">
                      Área: <strong>5,95 m²</strong> • Acabamento com ilhós a cada 50cm
                    </span>
                  </div>

                  {statusInfo && (
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                        statusInfo.status === 'overdue'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                          : statusInfo.status === 'warning'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                          : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      {statusInfo.text}
                    </span>
                  )}
                </div>

                {/* Banner preview strip */}
                <div
                  className="h-14 sm:h-16 w-full rounded-lg flex items-center justify-between px-4 relative shadow-inner overflow-hidden border border-slate-300"
                  style={{ backgroundColor: summary2.bg }}
                >
                  <div className="flex items-center gap-3 z-10">
                    <div className="w-8 h-8 rounded bg-emerald-600 text-white font-black text-xs flex items-center justify-center shadow">
                      ★
                    </div>
                    <div>
                      <p className="font-bebas text-lg sm:text-xl tracking-wider leading-none text-slate-900 font-black">
                        {summary2.title}
                      </p>
                      <p className="text-[10px] text-emerald-700 font-bold uppercase tracking-wide">
                        {summary2.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 z-10">
                    <span className="text-[11px] bg-slate-900/80 text-white px-2.5 py-1 rounded backdrop-blur-xs font-mono font-bold">
                      {summary2.productCount} produto(s)
                    </span>
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        if (art2) onOpenEditorForArt(art2.id);
                      }}
                      className="px-2.5 py-1 bg-emerald-500 text-black hover:bg-emerald-400 rounded text-xs font-bold transition flex items-center gap-1 shadow"
                    >
                      <span>Editar Arte</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Vertical Banners Row (0,80m x 1,00m) & Entrance Simulation */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {/* Banner Vertical 1 (0.80 x 1.00m) */}
            {(() => {
              const locV1 = locations.find(l => l.id === 'banner-vertical-1');
              if (!locV1) return null;
              const artV1 = getActiveArtForLocation(locV1);
              const statusV1 = artV1 ? calculateDaysRemaining(artV1.scheduledReplaceDate) : null;
              const summaryV1 = getArtSummary(artV1);

              return (
                <div
                  onClick={() => setSelectedLocationId(locV1.id)}
                  className={`p-3 rounded-xl border-2 transition cursor-pointer flex flex-col justify-between ${
                    selectedLocationId === locV1.id
                      ? 'border-blue-400 bg-slate-900 shadow'
                      : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold text-blue-300 uppercase">
                        {locV1.name} (0,80m × 1,00m)
                      </span>
                      {statusV1 && (
                        <span className="text-[10px] text-slate-400 font-semibold">
                          {statusV1.text}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mb-2">Totem / Coluna Entrada</p>
                  </div>

                  <div
                    className="h-28 rounded-lg flex flex-col items-center justify-center p-2 text-center border border-slate-300 relative"
                    style={{ backgroundColor: summaryV1.bg }}
                  >
                    <p className="font-bebas text-base leading-tight text-slate-900 font-black">
                      {summaryV1.title}
                    </p>
                    <p className="text-[10px] text-blue-700 font-bold mt-1">
                      {summaryV1.subtitle}
                    </p>
                  </div>

                  <button
                    onClick={e => {
                      e.stopPropagation();
                      if (artV1) onOpenEditorForArt(artV1.id);
                    }}
                    className="mt-2 w-full py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 rounded-lg transition"
                  >
                    Editar Banner
                  </button>
                </div>
              );
            })()}

            {/* Store Central Entrance Simulation */}
            <div className="border border-dashed border-slate-800 rounded-xl p-4 flex flex-col items-center justify-center text-center bg-slate-900/30">
              <Building className="w-8 h-8 text-slate-600 mb-2" />
              <p className="text-xs font-bold text-slate-300">PORTAS DE ACESSO DA LOJA</p>
              <p className="text-[11px] text-slate-500 mt-1 max-w-xs">
                As faixas de 8,65m e 8,50m ficam posicionadas imediatamente acima da entrada para captar a atenção do tráfego na rua.
              </p>
            </div>

            {/* Banner Vertical 2 (0.80 x 1.00m) */}
            {(() => {
              const locV2 = locations.find(l => l.id === 'banner-vertical-2');
              if (!locV2) return null;
              const artV2 = getActiveArtForLocation(locV2);
              const statusV2 = artV2 ? calculateDaysRemaining(artV2.scheduledReplaceDate) : null;
              const summaryV2 = getArtSummary(artV2);

              return (
                <div
                  onClick={() => setSelectedLocationId(locV2.id)}
                  className={`p-3 rounded-xl border-2 transition cursor-pointer flex flex-col justify-between ${
                    selectedLocationId === locV2.id
                      ? 'border-purple-400 bg-slate-900 shadow'
                      : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold text-purple-300 uppercase">
                        {locV2.name} (0,80m × 1,00m)
                      </span>
                      {statusV2 && (
                        <span className="text-[10px] text-slate-400 font-semibold">
                          {statusV2.text}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mb-2">Vitrine / Calçada</p>
                  </div>

                  <div
                    className="h-28 rounded-lg flex flex-col items-center justify-center p-2 text-center border border-slate-300 relative"
                    style={{ backgroundColor: summaryV2.bg }}
                  >
                    <p className="font-bebas text-base leading-tight text-slate-900 font-black">
                      {summaryV2.title}
                    </p>
                    <p className="text-[10px] text-orange-700 font-bold mt-1">
                      {summaryV2.subtitle}
                    </p>
                  </div>

                  <button
                    onClick={e => {
                      e.stopPropagation();
                      if (artV2) onOpenEditorForArt(artV2.id);
                    }}
                    className="mt-2 w-full py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 rounded-lg transition"
                  >
                    Editar Banner
                  </button>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {/* SECTION 2: REPLACEMENT AUTOMATION & SCHEDULE DETAILS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Selected Location Action Center */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                Local Selecionado:
              </span>
              <h3 className="font-bold text-base text-white">{selectedLocation.name}</h3>
            </div>
            <span className="px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono text-xs font-bold">
              {selectedLocation.widthMeters.toFixed(2).replace('.', ',')} × {selectedLocation.heightMeters.toFixed(2).replace('.', ',')}m
            </span>
          </div>

          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="flex justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-400">Ciclo de Reposição Automática:</span>
              <strong className="text-white">{selectedLocation.replacementCycleDays} dias</strong>
            </div>

            <div className="flex justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-400">Metragem Quadrada da Lona:</span>
              <strong className="text-white">
                {(selectedLocation.widthMeters * selectedLocation.heightMeters).toFixed(2).replace('.', ',')} m²
              </strong>
            </div>

            <div className="flex justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-400">Fixação recomendada:</span>
              <strong className="text-emerald-400">Ilhós metálico a cada 50cm</strong>
            </div>
          </div>

          {/* Active campaign on this spot */}
          {(() => {
            const activeArt = getActiveArtForLocation(selectedLocation);
            const statusInfo = activeArt ? calculateDaysRemaining(activeArt.scheduledReplaceDate) : null;

            return (
              <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide block">
                  Arte em Exibição Atualmente:
                </span>
                {activeArt ? (
                  <>
                    <p className="text-sm font-bold text-white">{activeArt.title}</p>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400">Instalada em:</span>
                      <span className="text-slate-200 font-mono">{activeArt.installedDate || 'Recente'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400">Data Limite de Troca:</span>
                      <span className="text-amber-400 font-mono font-bold">
                        {activeArt.scheduledReplaceDate || 'A definir'}
                      </span>
                    </div>

                    <div className="pt-2 flex gap-2">
                      <button
                        onClick={() => onOpenEditorForArt(activeArt.id)}
                        className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition"
                      >
                        Abrir no Editor
                      </button>
                      <button
                        onClick={() => onOpenExportModal(activeArt)}
                        className="flex-1 py-1.5 bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold rounded-lg transition flex items-center justify-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Exportar</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">Nenhuma arte ativa no momento.</p>
                )}
              </div>
            );
          })()}

          {/* Quick Swap / New Campaign Actions */}
          <div className="space-y-2 pt-2">
            <button
              onClick={() => setShowSwapModalForLoc(selectedLocation)}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-black text-xs font-black rounded-xl transition flex items-center justify-center gap-2 shadow-lg"
            >
              <RotateCw className="w-4 h-4 text-black" />
              <span>Agendar Nova Troca de Faixa</span>
            </button>

            <button
              onClick={() => onCreateNewArtForLocation(selectedLocation.id)}
              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 border border-slate-700"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              <span>Criar Nova Arte do Zero ({selectedLocation.widthMeters.toFixed(2).replace('.', ',')}m)</span>
            </button>
          </div>
        </div>

        {/* Pipeline & Production Stages for All Banners */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-400" />
                Pipeline de Produção & Troca de Banners
              </h3>
              <p className="text-xs text-slate-400">
                Acompanhe o status de cada arte desde o rascunho até a instalação na fachada
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400">
              {artworks.length} artes cadastradas
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {/* Column 1: Planejadas / Rascunhos */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 flex flex-col space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  1. Em Planejamento
                </span>
                <span className="text-xs font-mono px-1.5 py-0.2 bg-slate-800 rounded text-slate-400">
                  {pipeline.planning.length}
                </span>
              </div>

              <div className="space-y-2 flex-1 overflow-y-auto max-h-72 pr-1">
                {pipeline.planning.map(art => (
                  <div
                    key={art.id}
                    onClick={() => onOpenEditorForArt(art.id)}
                    className="p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-600 rounded-lg cursor-pointer transition text-xs space-y-1"
                  >
                    <p className="font-bold text-white truncate">{art.title}</p>
                    <p className="text-[10px] text-slate-400">
                      {art.widthMeters.toFixed(2).replace('.', ',')} × {art.heightMeters.toFixed(2).replace('.', ',')}m
                    </p>
                    <div className="pt-1 flex items-center justify-between text-[10px] text-amber-400 font-semibold">
                      <span>Editar design</span>
                      <ChevronRight className="w-3 h-3" />
                    </div>
                  </div>
                ))}
                {pipeline.planning.length === 0 && (
                  <p className="text-[11px] text-slate-500 py-4 text-center">Nenhuma arte em rascunho.</p>
                )}
              </div>
            </div>

            {/* Column 2: Na Gráfica / Pronta p/ Imprimir */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 flex flex-col space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                  <Printer className="w-3.5 h-3.5 text-sky-400" />
                  2. Gráfica / Impressão
                </span>
                <span className="text-xs font-mono px-1.5 py-0.2 bg-sky-950 text-sky-400 rounded">
                  {pipeline.sent_to_print.length + pipeline.ready_to_install.length}
                </span>
              </div>

              <div className="space-y-2 flex-1 overflow-y-auto max-h-72 pr-1">
                {[...pipeline.sent_to_print, ...pipeline.ready_to_install].map(art => (
                  <div
                    key={art.id}
                    className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white truncate">{art.title}</span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold uppercase">
                        {art.status === 'sent_to_print' ? 'Na Gráfica' : 'Recebido'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      {art.printShopName || 'Gráfica Master'} • R$ {art.printCost ? art.printCost.toFixed(2) : '--'}
                    </p>
                    <button
                      onClick={() => markAsInstalled(art.id, art.locationId)}
                      className="w-full py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded text-[10px] transition"
                    >
                      ✓ Marcar como Instalado na Loja
                    </button>
                  </div>
                ))}
                {pipeline.sent_to_print.length === 0 && pipeline.ready_to_install.length === 0 && (
                  <p className="text-[11px] text-slate-500 py-4 text-center">Nenhum pedido em produção.</p>
                )}
              </div>
            </div>

            {/* Column 3: Instaladas na Fachada (Ativas) */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 flex flex-col space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  3. Ativas na Fachada
                </span>
                <span className="text-xs font-mono px-1.5 py-0.2 bg-emerald-950 text-emerald-400 rounded">
                  {pipeline.installed.length}
                </span>
              </div>

              <div className="space-y-2 flex-1 overflow-y-auto max-h-72 pr-1">
                {pipeline.installed.map(art => {
                  const rem = calculateDaysRemaining(art.scheduledReplaceDate);
                  return (
                    <div
                      key={art.id}
                      className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white truncate">{art.title}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {locations.find(l => l.id === art.locationId)?.name}
                      </p>
                      <div
                        className={`text-[10px] font-bold px-2 py-0.5 rounded flex items-center justify-between ${
                          rem.status === 'overdue'
                            ? 'bg-red-500/20 text-red-400'
                            : rem.status === 'warning'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-emerald-500/20 text-emerald-400'
                        }`}
                      >
                        <span>{rem.text}</span>
                      </div>
                      <div className="flex gap-1 pt-1">
                        <button
                          onClick={() => onOpenEditorForArt(art.id)}
                          className="flex-1 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] font-semibold"
                        >
                          Ver Arte
                        </button>
                        <button
                          onClick={() => onOpenExportModal(art)}
                          className="px-2 py-1 bg-amber-500 hover:bg-amber-400 text-black rounded text-[10px] font-bold"
                          title="Exportar arquivo para reimpressão"
                        >
                          <Printer className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SWAP / REPLACEMENT MODAL */}
      {showSwapModalForLoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-base text-white">
                  Realizar Troca Periódica da Faixa
                </h3>
                <p className="text-xs text-slate-400">
                  {showSwapModalForLoc.name} ({showSwapModalForLoc.widthMeters.toFixed(2).replace('.', ',')} × {showSwapModalForLoc.heightMeters.toFixed(2).replace('.', ',')}m)
                </p>
              </div>
              <button
                onClick={() => setShowSwapModalForLoc(null)}
                className="text-slate-400 hover:text-white text-xs font-bold px-2 py-1 bg-slate-800 rounded"
              >
                Cancelar
              </button>
            </div>

            <p className="text-xs text-slate-300">
              Ao selecionar uma nova arte abaixo para substituir a atual, o sistema define a data de instalação como <strong>HOJE</strong> e agenda automaticamente a data de troca para <strong>daqui a {showSwapModalForLoc.replacementCycleDays} dias</strong>.
            </p>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {artworks
                .filter(a => a.widthMeters === showSwapModalForLoc.widthMeters)
                .map(art => (
                  <div
                    key={art.id}
                    onClick={() => {
                      markAsInstalled(art.id, showSwapModalForLoc.id);
                      setShowSwapModalForLoc(null);
                    }}
                    className="p-3 bg-slate-950/70 border border-slate-800 hover:border-amber-400 rounded-xl cursor-pointer transition flex items-center justify-between group"
                  >
                    <div>
                      <p className="text-xs font-bold text-white group-hover:text-amber-300">{art.title}</p>
                      <p className="text-[11px] text-slate-400">
                        {art.design.elements?.length || 0} elementos • Status: {art.status}
                      </p>
                    </div>
                    <button className="px-3 py-1.5 bg-amber-500 group-hover:bg-amber-400 text-black text-xs font-bold rounded-lg transition">
                      Instalar Agora
                    </button>
                  </div>
                ))}
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
              <span className="text-xs text-slate-400">Prefere criar uma arte nova?</span>
              <button
                onClick={() => {
                  const newArt = createNewArtwork(showSwapModalForLoc.id);
                  setShowSwapModalForLoc(null);
                  onOpenEditorForArt(newArt.id);
                }}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg transition flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400" />
                <span>Criar Nova Campanha</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
