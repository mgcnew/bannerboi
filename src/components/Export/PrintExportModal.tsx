import React, { useState, useRef, useEffect, useCallback } from 'react';
import { BannerArtwork } from '../../types/banner';
import { useBanners } from '../../context/BannerContext';
import { renderBannerToCanvas } from '../../utils/canvasRenderer';
import { jsPDF } from 'jspdf';
import confetti from 'canvas-confetti';
import {
  Download,
  FileCheck,
  Send,
  Printer,
  Copy,
  Check,
  Maximize,
  Info,
  X,
  ShieldCheck,
  Eye,
  RotateCcw,
  Edit3,
  ExternalLink,
} from 'lucide-react';

interface PrintExportModalProps {
  artwork: BannerArtwork;
  onClose: () => void;
}

export const PrintExportModal: React.FC<PrintExportModalProps> = ({ artwork, onClose }) => {
  const { markAsSentToPrint, locations } = useBanners();

  const [isExporting, setIsExporting] = useState(false);
  const [copiedWhatsapp, setCopiedWhatsapp] = useState(false);
  const [printShopName, setPrintShopName] = useState(artwork.printShopName || 'Gráfica Central de Lonas');
  const [costPerM2, setCostPerM2] = useState<number>(45.00); // R$ 45,00 por m²
  const [materialType, setMaterialType] = useState('Lona Frontlight 440g Fosca (Anti-reflexo)');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // IMPORTANT: For actual printing on plotters/vinyl, artworks MUST be 100% clean
  // without fake simulated metal eyelets or dotted cut lines permanently inked on the canvas.
  // We strictly default to false (or false if disabled in the visualizer).
  const [includeGrommetsMarks, setIncludeGrommetsMarks] = useState<boolean>(false);
  const [includeBleedMarks, setIncludeBleedMarks] = useState<boolean>(false);

  const loc = locations.find(l => l.id === artwork.locationId);
  const totalM2 = Number((artwork.widthMeters * artwork.heightMeters).toFixed(3));
  const estimatedCost = Number((totalM2 * costPerM2).toFixed(2));
  const totalGrommets = Math.round(artwork.widthMeters / 0.5) * 2 + 4;

  const hiddenCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  // Helper to generate the default briefing message
  const buildDefaultBriefing = useCallback((shop: string, material: string, cost: number) => {
    return `Olá ${shop}! Gostaria de orçamento e prazo para impressão desta faixa/banner de fachada:

🏷️ *CAMPANHA:* ${artwork.title}
📐 *MEDIDAS EXATAS:* ${artwork.widthMeters.toFixed(2).replace('.', ',')} metros de largura x ${artwork.heightMeters.toFixed(2).replace('.', ',')} metros de altura
📏 *ÁREA TOTAL:* ${totalM2.toFixed(2).replace('.', ',')} m²
📍 *LOCAL DE INSTALAÇÃO:* ${loc?.name || 'Fachada da Loja'}
🪡 *ACABAMENTO:* Bainha com reforço soldado + Ilhós metálico a cada 50cm (~${totalGrommets} ilhoses)
📦 *MATERIAL:* ${material}
💰 *VALOR ESTIMADO:* R$ ${cost.toFixed(2).replace('.', ',')}

A arte já está em alta definição pronta para impressão direta na lona (arquivo 100% limpo sem furos desenhados). Poderia me confirmar se consegue rodar?`;
  }, [artwork.title, artwork.widthMeters, artwork.heightMeters, totalM2, loc?.name, totalGrommets]);

  // WhatsApp text state that user can manually edit freely
  const [whatsappText, setWhatsappText] = useState<string>(() => 
    buildDefaultBriefing(printShopName, materialType, estimatedCost)
  );
  const [hasManuallyEditedText, setHasManuallyEditedText] = useState(false);

  // Automatically update text if user hasn't customized it manually
  useEffect(() => {
    if (!hasManuallyEditedText) {
      setWhatsappText(buildDefaultBriefing(printShopName, materialType, estimatedCost));
    }
  }, [printShopName, materialType, estimatedCost, hasManuallyEditedText, buildDefaultBriefing]);

  const handleResetBriefing = () => {
    setWhatsappText(buildDefaultBriefing(printShopName, materialType, estimatedCost));
    setHasManuallyEditedText(false);
  };

  // Render live preview inside modal
  useEffect(() => {
    let isCancelled = false;
    const renderPreview = async () => {
      if (!previewCanvasRef.current) return;
      await renderBannerToCanvas({
        canvas: previewCanvasRef.current,
        artwork,
        targetWidthPx: 1200,
        showBleedMarks: includeBleedMarks,
        showGrommets: includeGrommetsMarks,
        isHighResExport: false,
      });
    };

    renderPreview();
    return () => {
      isCancelled = true;
    };
  }, [artwork, includeGrommetsMarks, includeBleedMarks]);

  // Generate high-resolution canvas render for file download
  const generateExportCanvas = async (): Promise<HTMLCanvasElement> => {
    const canvas = hiddenCanvasRef.current || document.createElement('canvas');
    let targetWidthPx = 4800; // Ultra high resolution for print

    if (artwork.widthMeters > 3) {
      targetWidthPx = 6000; // ~6000x485 for 8.65m banner
    } else {
      targetWidthPx = 3200;
    }

    await renderBannerToCanvas({
      canvas,
      artwork,
      targetWidthPx,
      showBleedMarks: includeBleedMarks,
      showGrommets: includeGrommetsMarks,
      isHighResExport: true,
    });

    return canvas;
  };

  // Export as PNG
  const handleDownloadPNG = async () => {
    setIsExporting(true);
    try {
      const canvas = await generateExportCanvas();
      const link = document.createElement('a');
      const cleanTag = !includeGrommetsMarks ? 'LIMPO' : 'COM_GUIAS';
      const filename = `BANNER_${artwork.title.replace(/[^a-zA-Z0-9]/g, '_')}_${artwork.widthMeters}x${artwork.heightMeters}m_${cleanTag}.png`;
      link.download = filename;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();

      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.7 },
      });
    } catch (e) {
      console.error('Error exporting PNG', e);
      setErrorMessage('Erro ao gerar imagem de alta resolução.');
    } finally {
      setIsExporting(false);
    }
  };

  // Export as Technical PDF
  const handleDownloadPDF = async () => {
    setIsExporting(true);
    setErrorMessage(null);
    try {
      const canvas = await generateExportCanvas();
      const imgData = canvas.toDataURL('image/jpeg', 0.95);

      // Setup PDF in landscape or portrait matching banner
      const isLandscape = artwork.widthMeters >= artwork.heightMeters;
      const pdf = new jsPDF({
        orientation: isLandscape ? 'landscape' : 'portrait',
        unit: 'mm',
        format: isLandscape ? [297, 420] : [420, 297], // A3 standard technical sheet
      });

      // Header Technical Data
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(16);
      pdf.text(`FICHA TÉCNICA DE IMPRESSÃO - ${artwork.title.toUpperCase()}`, 15, 18);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(80, 80, 80);
      pdf.text(`Local de Aplicação: ${loc?.name || 'Fachada'} | Dimensão Nominal: ${artwork.widthMeters.toFixed(2).replace('.', ',')}m x ${artwork.heightMeters.toFixed(2).replace('.', ',')}m`, 15, 25);
      pdf.text(`Área Total: ${totalM2.toFixed(2).replace('.', ',')} m² | Acabamento: Solda nas bordas + Ilhós a cada 50cm (~${totalGrommets} ilhoses)`, 15, 30);
      pdf.text(`Material Indicado: ${materialType} | Escala da Arte: 1:1 pronto para rasgo e impressão`, 15, 35);

      // Render image preview centered
      const pageWidth = pdf.internal.pageSize.getWidth();
      const margin = 15;
      const availableW = pageWidth - margin * 2;
      const aspect = canvas.width / canvas.height;
      const renderW = availableW;
      const renderH = availableW / aspect;
      const startY = 45;

      pdf.addImage(imgData, 'JPEG', margin, startY, renderW, renderH);

      // Technical footer box
      const footerY = startY + renderH + 12;
      pdf.setDrawColor(200, 200, 200);
      pdf.rect(15, footerY, pageWidth - 30, 28);

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9);
      pdf.setTextColor(0, 0, 0);
      pdf.text('OBSERVAÇÕES PARA O OPERADOR DA IMPRESSORA / GRÁFICA:', 18, footerY + 7);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(60, 60, 60);
      pdf.text('1. Adicionar 50mm de sangria branca/solda no perímetro caso seja necessário bainha com solda térmica.', 18, footerY + 13);
      pdf.text(`2. Furação de ilhós antiferrugem indicada a cada 50cm em todo o perímetro para suportar vento na fachada da loja.`, 18, footerY + 18);
      pdf.text(`3. Ordem gerada pelo sistema FaixaPro em ${new Date().toLocaleDateString('pt-BR')} para ${printShopName}.`, 18, footerY + 23);

      const filename = `FICHA_TECNICA_${artwork.title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
      pdf.save(filename);

      confetti({
        particleCount: 70,
        spread: 70,
        origin: { y: 0.7 },
      });
    } catch (e) {
      console.error('Error creating PDF', e);
      setErrorMessage('Erro ao gerar PDF para impressão.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyWhatsApp = () => {
    navigator.clipboard.writeText(whatsappText);
    setCopiedWhatsapp(true);
    setTimeout(() => setCopiedWhatsapp(false), 3000);
  };

  const handleSendToPrintShop = () => {
    markAsSentToPrint(artwork.id, printShopName, estimatedCost);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-stone-900/45 backdrop-blur-sm animate-in fade-in select-none">
      <canvas ref={hiddenCanvasRef} className="hidden" />

      <div role="dialog" aria-modal="true" aria-label="Exportar para impressão" className="bg-white border border-stone-200 rounded-xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-lg overflow-hidden text-stone-800">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-stone-50/70">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base text-stone-900">
                Exportar Arquivo para Impressão Gráfica
              </h2>
              <p className="text-xs text-stone-600">
                Dimensões milimétricas precisas para lona vinílica e fachada
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar exportação"
            className="p-1.5 hover:bg-stone-100 text-stone-600 hover:text-stone-900 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMessage && (
            <div className="p-3 bg-red-500/20 border border-red-500/40 rounded-xl text-red-800 text-xs flex items-center justify-between">
              <span>{errorMessage}</span>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-red-700 hover:text-stone-900 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Live Output Preview Box */}
          <div className="p-4 bg-stone-50/80 border border-stone-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-amber-800" />
                Pré-visualização do Arquivo de Saída:
              </span>
              {!includeGrommetsMarks ? (
                <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Arte 100% Limpa (Sem ilhós impresso)
                </span>
              ) : (
                <span className="text-xs font-bold text-amber-800 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                  ⚠️ Com círculos de ilhós desenhados
                </span>
              )}
            </div>

            {/* Canvas Preview Container */}
            <div className="bg-white rounded-xl p-3 border border-stone-200 flex items-center justify-center overflow-hidden">
              <canvas
                ref={previewCanvasRef}
                className="max-h-40 max-w-full object-contain bg-white rounded shadow"
              />
            </div>
          </div>

          {/* Technical Specs Card */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-stone-50/60 border border-stone-200 rounded-xl">
              <span className="text-xs font-semibold text-stone-600 block">Medida Exata:</span>
              <strong className="text-base text-amber-800 font-mono">
                {artwork.widthMeters.toFixed(2).replace('.', ',')} × {artwork.heightMeters.toFixed(2).replace('.', ',')}m
              </strong>
              <span className="text-[11px] text-stone-500 block mt-0.5">
                {(artwork.widthMeters * 1000).toFixed(0)} × {(artwork.heightMeters * 1000).toFixed(0)} mm
              </span>
            </div>

            <div className="p-3 bg-stone-50/60 border border-stone-200 rounded-xl">
              <span className="text-xs font-semibold text-stone-600 block">Metragem (m²):</span>
              <strong className="text-base text-stone-900 font-mono">
                {totalM2.toFixed(2).replace('.', ',')} m²
              </strong>
              <span className="text-[11px] text-stone-500 block mt-0.5">
                Cálculo de consumo de lona
              </span>
            </div>

            <div className="p-3 bg-stone-50/60 border border-stone-200 rounded-xl">
              <span className="text-xs font-semibold text-stone-600 block">Ilhós para Fixação:</span>
              <strong className="text-base text-emerald-700 font-mono">
                ~{totalGrommets} un
              </strong>
              <span className="text-[11px] text-stone-500 block mt-0.5">
                Furação física na lona
              </span>
            </div>

            <div className="p-3 bg-stone-50/60 border border-stone-200 rounded-xl">
              <span className="text-xs font-semibold text-stone-600 block">Custo Estimado:</span>
              <strong className="text-base text-amber-800 font-mono">
                R$ {estimatedCost.toFixed(2).replace('.', ',')}
              </strong>
              <span className="text-[11px] text-stone-500 block mt-0.5">
                Base: R$ {costPerM2.toFixed(2)}/m²
              </span>
            </div>
          </div>

          {/* Print Options Configuration */}
          <div className="p-4 bg-stone-50/40 border border-stone-200 rounded-xl space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
              <Maximize className="w-3.5 h-3.5 text-amber-800" />
              Configurações de Acabamento & Gráfica
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-stone-600">Nome da Gráfica Parceira:</label>
                <input
                  type="text"
                  value={printShopName}
                  onChange={e => setPrintShopName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-stone-900 focus:border-amber-400 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-600">Preço Médio por m² (R$):</label>
                <input
                  type="number"
                  step="1"
                  value={costPerM2}
                  onChange={e => setCostPerM2(parseFloat(e.target.value) || 0)}
                  className="w-full mt-1 px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-stone-900 focus:border-amber-400 outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-stone-600">Especificação do Material:</label>
                <select
                  value={materialType}
                  onChange={e => setMaterialType(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-stone-900 focus:border-amber-400 outline-none"
                >
                  <option value="Lona Frontlight 440g Fosca (Anti-reflexo)">
                    Lona Frontlight 440g Fosca (Mais resistente a sol e chuva na fachada)
                  </option>
                  <option value="Lona Frontlight 380g Brilho">
                    Lona Frontlight 380g Brilho (Econômica para trocas de curto prazo)
                  </option>
                  <option value="Lona Blackout 500g">
                    Lona Blackout 500g (Totalmente opaca, bloqueia luz traseira)
                  </option>
                </select>
              </div>
            </div>

            {/* Checkboxes: Clean print by default */}
            <div className="pt-2 border-t border-stone-200 space-y-2">
              <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeGrommetsMarks}
                  onChange={e => setIncludeGrommetsMarks(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span>Desenhar círculos de ilhós na imagem (desmarque para exportar arte limpa sem furos impressos)</span>
              </label>

              <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBleedMarks}
                  onChange={e => setIncludeBleedMarks(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span>Desenhar linha tracejada de sangria/solda na imagem</span>
              </label>

              <p className="text-xs text-stone-500 italic">
                💡 Recomendação: deixe as duas opções desmarcadas para que a gráfica receba a arte 100% limpa. Os ilhoses e a solda são aplicados fisicamente na lona após a impressão.
              </p>
            </div>
          </div>

          {/* Editable WhatsApp Briefing */}
          <div className="p-4 bg-emerald-950/20 border border-emerald-800/40 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5" />
                  Briefing para Envio no WhatsApp da Gráfica:
                </span>
                <span className={`text-[11px] px-2 py-0.5 rounded-full font-bold border ${
                  hasManuallyEditedText
                    ? 'bg-amber-500/10 text-amber-800 border-amber-500/30'
                    : 'bg-emerald-500/10 text-emerald-800 border-emerald-500/30'
                }`}>
                  {hasManuallyEditedText ? '✏️ Editado manualmente' : 'Automático'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {hasManuallyEditedText && (
                  <button
                    type="button"
                    onClick={handleResetBriefing}
                    className="flex items-center gap-1 text-xs font-bold text-stone-700 hover:text-stone-900 bg-stone-100/80 hover:bg-stone-200 px-2 py-1 rounded-lg transition"
                    title="Desfazer edições e restaurar o texto gerado automaticamente"
                  >
                    <RotateCcw className="w-3 h-3 text-amber-800" />
                    <span>Restaurar Padrão</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopyWhatsApp}
                  className="flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-900/60 hover:bg-emerald-800/80 px-2.5 py-1 rounded-lg transition shadow-xs"
                >
                  {copiedWhatsapp ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-700" />
                      <span>Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copiar Texto</span>
                    </>
                  )}
                </button>

                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(whatsappText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs font-bold text-black bg-emerald-400 hover:bg-emerald-300 px-2.5 py-1 rounded-lg transition shadow-xs"
                  title="Abrir WhatsApp com esta mensagem pré-preenchida"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Abrir no WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Editable Textarea */}
            <div className="relative">
              <textarea
                value={whatsappText}
                onChange={e => {
                  setWhatsappText(e.target.value);
                  setHasManuallyEditedText(true);
                }}
                rows={10}
                placeholder="Digite ou edite as instruções da mensagem aqui..."
                className="w-full text-xs font-mono text-emerald-900 bg-stone-50/80 p-3.5 rounded-xl border border-emerald-200 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20 outline-none resize-y leading-relaxed"
              />
            </div>

            <p className="text-xs text-stone-600 flex items-center gap-1.5">
              <Edit3 className="w-3 h-3 text-amber-800 shrink-0" />
              <span>
                Você pode clicar no texto acima e editar qualquer informação (preço, prazo, forma de pagamento, endereço ou observações) antes de copiar ou enviar.
              </span>
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between px-6 py-4 border-t border-stone-200 bg-stone-50/80 gap-3">
          <div className="flex items-center gap-2">
            <button
              disabled={isExporting}
              onClick={handleSendToPrintShop}
              className="flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-lg transition"
              title="Registra a ordem e altera o status para 'Enviado para Gráfica'"
            >
              <FileCheck className="w-4 h-4 text-sky-700" />
              <span>Marcar como Enviado p/ Gráfica</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              disabled={isExporting}
              onClick={handleDownloadPDF}
              className="flex items-center gap-2 px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-900 text-xs font-bold rounded-xl border border-stone-300 hover:border-stone-300 transition shadow"
            >
              <Download className="w-4 h-4 text-amber-800" />
              <span>Baixar PDF Técnico</span>
            </button>

            <button
              disabled={isExporting}
              onClick={handleDownloadPNG}
              className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold rounded-xl transition shadow-sm hover:shadow-amber-500/20"
            >
              <Download className="w-4 h-4 text-black" />
              <span>{isExporting ? 'Renderizando...' : 'Baixar Imagem Alta Resolução (PNG Limpo)'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
