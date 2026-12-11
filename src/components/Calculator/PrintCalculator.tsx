import React, { useState } from 'react';
import { useBanners } from '../../context/BannerContext';
import {
  Calculator,
  Layers,
  CircleDot,
  DollarSign,
  TrendingDown,
  Info,
  Check,
  Send,
  Building,
} from 'lucide-react';

export const PrintCalculator: React.FC = () => {
  const { locations } = useBanners();

  const [pricePerM2, setPricePerM2] = useState<number>(45.00);
  const [swapsPerMonth, setSwapsPerMonth] = useState<number>(2); // 2 trocas no mês (a cada 15 dias)
  const [includeBleed, setIncludeBleed] = useState<boolean>(true);
  const [grommetCost, setGrommetCost] = useState<number>(0.80); // R$ 0,80 por ilhós se cobrado avulso

  // Specific dimensions requested by user
  const faixa1Width = 8.65;
  const faixa1Height = 0.70;
  const faixa1Area = faixa1Width * faixa1Height; // 6.055 m²
  const faixa1Grommets = Math.round(faixa1Width / 0.5) * 2 + 4; // ~38 ilhoses

  const faixa2Width = 8.50;
  const faixa2Height = 0.70;
  const faixa2Area = faixa2Width * faixa2Height; // 5.950 m²
  const faixa2Grommets = Math.round(faixa2Width / 0.5) * 2 + 4; // ~38 ilhoses

  const bannerVertWidth = 0.80;
  const bannerVertHeight = 1.00;
  const bannerVertArea = bannerVertWidth * bannerVertHeight; // 0.800 m²

  const totalFrontFacadeArea = faixa1Area + faixa2Area; // 12.005 m²
  const totalFrontCostSingleBatch = totalFrontFacadeArea * pricePerM2;
  const totalMonthlyFacadeCost = totalFrontCostSingleBatch * swapsPerMonth;

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-6 text-slate-100">
      <div>
        <h2 className="text-xl font-black text-white flex items-center gap-2">
          <Calculator className="w-6 h-6 text-amber-400" />
          Calculadora Gráfica & Consumo de Lona de Fachada
        </h2>
        <p className="text-xs text-slate-400">
          Metragem quadrada exata das medidas da sua loja (8,65m e 8,50m) e estimativa de custos periódicos
        </p>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Faixa 1 Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 rounded bg-amber-500 text-black font-black text-[10px] uppercase">
              Faixa Frontal 1
            </span>
            <span className="text-xs text-amber-400 font-mono font-bold">
              8,65m × 0,70m
            </span>
          </div>

          <div>
            <span className="text-[11px] text-slate-400">Área Exata por Impressão:</span>
            <p className="text-2xl font-black text-white font-mono">{faixa1Area.toFixed(3)} m²</p>
          </div>

          <div className="pt-2 border-t border-slate-800 text-xs space-y-1 text-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-400">Ilhós a cada 50cm:</span>
              <strong className="text-emerald-400">{faixa1Grommets} un</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Custo estimado unitário:</span>
              <strong className="text-amber-300 font-mono">
                R$ {(faixa1Area * pricePerM2).toFixed(2).replace('.', ',')}
              </strong>
            </div>
          </div>
        </div>

        {/* Faixa 2 Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 rounded bg-emerald-500 text-black font-black text-[10px] uppercase">
              Faixa Frontal 2
            </span>
            <span className="text-xs text-emerald-400 font-mono font-bold">
              8,50m × 0,70m
            </span>
          </div>

          <div>
            <span className="text-[11px] text-slate-400">Área Exata por Impressão:</span>
            <p className="text-2xl font-black text-white font-mono">{faixa2Area.toFixed(3)} m²</p>
          </div>

          <div className="pt-2 border-t border-slate-800 text-xs space-y-1 text-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-400">Ilhós a cada 50cm:</span>
              <strong className="text-emerald-400">{faixa2Grommets} un</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Custo estimado unitário:</span>
              <strong className="text-amber-300 font-mono">
                R$ {(faixa2Area * pricePerM2).toFixed(2).replace('.', ',')}
              </strong>
            </div>
          </div>
        </div>

        {/* Banner Vertical Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 rounded bg-blue-500 text-black font-black text-[10px] uppercase">
              Banner Vertical
            </span>
            <span className="text-xs text-blue-400 font-mono font-bold">
              0,80m × 1,00m
            </span>
          </div>

          <div>
            <span className="text-[11px] text-slate-400">Área Unitária:</span>
            <p className="text-2xl font-black text-white font-mono">{bannerVertArea.toFixed(3)} m²</p>
          </div>

          <div className="pt-2 border-t border-slate-800 text-xs space-y-1 text-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-400">Acabamento:</span>
              <strong className="text-slate-200">Bastão/Corda ou Ilhós</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Custo estimado unitário:</span>
              <strong className="text-amber-300 font-mono">
                R$ {(bannerVertArea * pricePerM2).toFixed(2).replace('.', ',')}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Budget Simulator */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
        <h3 className="font-bold text-base text-white flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-emerald-400" />
          Simulador de Orçamento Mensal para Trocas Periódicas
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Preço Médio por m² cobrado pela Gráfica (R$):
            </label>
            <input
              type="number"
              value={pricePerM2}
              onChange={e => setPricePerM2(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm font-bold text-white focus:border-amber-400 outline-none"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Média no Brasil: R$ 35,00 a R$ 55,00 por m² em lona 440g
            </span>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Frequência de Troca no Mês (Ambas as Faixas):
            </label>
            <select
              value={swapsPerMonth}
              onChange={e => setSwapsPerMonth(parseInt(e.target.value))}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm font-bold text-white focus:border-amber-400 outline-none"
            >
              <option value="1">1 troca por mês (Campanha Mensal - 30 dias)</option>
              <option value="2">2 trocas por mês (Campanha Quinzenal - 15 dias)</option>
              <option value="4">4 trocas por mês (Campanha Semanal - 7 dias)</option>
            </select>
          </div>

          <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex flex-col justify-center">
            <span className="text-[11px] text-amber-300 font-bold uppercase tracking-wider">
              Investimento Mensal Previsto:
            </span>
            <p className="text-2xl sm:text-3xl font-black text-amber-400 font-mono mt-1">
              R$ {totalMonthlyFacadeCost.toFixed(2).replace('.', ',')}
            </p>
            <span className="text-[10px] text-slate-400 mt-0.5">
              Para {(totalFrontFacadeArea * swapsPerMonth).toFixed(2)} m² de lonas impressas/mês
            </span>
          </div>
        </div>
      </div>

      {/* Technical Print Guide for Front Facades */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="font-bold text-base text-white flex items-center gap-2">
          <Info className="w-5 h-5 text-sky-400" />
          Guia Técnico Recomendado para Faixas de 8,65m e 8,50m
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300">
          <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2">
            <h4 className="font-bold text-amber-300 text-sm">Resistência Contra Ventania na Fachada:</h4>
            <p>
              Faixas longas com mais de 8 metros sofrem grande arrasto aerodinâmico pelo vento. A recomendação profissional é:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-400">
              <li>Lona Frontlight com gramatura mínima de <strong>440g</strong>.</li>
              <li>Bainha soldada com fita de reforço interno de 3 a 5cm nas 4 bordas.</li>
              <li>Ilhós de alumínio antiferrugem a cada <strong>50 cm</strong> com ilhós duplo nos 4 cantos.</li>
              <li>Fixação com abraçadeiras plásticas de nylon UV ou corda elástica espiral.</li>
            </ul>
          </div>

          <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2">
            <h4 className="font-bold text-sky-300 text-sm">Fechamento do Arquivo para Gráficas:</h4>
            <p>
              O editor FaixaPro gera arquivos compatíveis com o padrão RIP das principais impressoras de grande formato (Roland, Mimaki, Flora):
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-400">
              <li>Resolução em proporção 1:1 com 100 a 150 DPI reais.</li>
              <li>Marcas de furação de ilhós já posicionadas nas coordenadas certas.</li>
              <li>Margem de segurança para textos de no mínimo 6 cm afastados da borda.</li>
              <li>Exportação instantânea em PDF técnico e PNG de altíssima definição.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
