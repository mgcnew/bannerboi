import React, { useState, useRef, useEffect, useCallback } from 'react';
import { processBackgroundRemoval, RemoveBgOptions } from '../../utils/backgroundRemover';
import confetti from 'canvas-confetti';
import {
  Wand2,
  Sliders,
  Check,
  RotateCcw,
  Sparkles,
  MousePointerClick,
  Layers,
  Eye,
  X,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Info,
} from 'lucide-react';

interface BackgroundRemoverModalProps {
  imageUrl: string;
  imageName?: string;
  onApply: (transparentDataUrl: string) => void;
  onClose: () => void;
}

export const BackgroundRemoverModal: React.FC<BackgroundRemoverModalProps> = ({
  imageUrl,
  imageName = 'Imagem',
  onApply,
  onClose,
}) => {
  const [tolerance, setTolerance] = useState<number>(25); // 0 to 100
  const [feather, setFeather] = useState<number>(2); // 0 to 5
  const [defringe, setDefringe] = useState<boolean>(true);
  const [mode, setMode] = useState<'auto_border' | 'click_point' | 'color_key'>('auto_border');
  const [clickPoint, setClickPoint] = useState<{ x: number; y: number } | undefined>(undefined);
  const [compareOriginal, setCompareOriginal] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Load source image once into offscreen canvas
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        originalCanvasRef.current = canvas;
        setImageLoaded(true);
      }
    };
    img.src = imageUrl;
  }, [imageUrl]);

  // Re-process whenever parameters change
  const runRemoval = useCallback(() => {
    if (!originalCanvasRef.current || !previewCanvasRef.current) return;

    const source = originalCanvasRef.current;
    const target = previewCanvasRef.current;

    if (compareOriginal) {
      target.width = source.width;
      target.height = source.height;
      const ctx = target.getContext('2d');
      ctx?.drawImage(source, 0, 0);
      return;
    }

    const options: RemoveBgOptions = {
      tolerance,
      feather,
      defringe,
      mode,
      clickPoint,
    };

    const result = processBackgroundRemoval(source, options);

    target.width = result.width;
    target.height = result.height;
    const ctx = target.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.drawImage(result, 0, 0);
    }
  }, [tolerance, feather, defringe, mode, clickPoint, compareOriginal]);

  useEffect(() => {
    if (imageLoaded) {
      runRemoval();
    }
  }, [imageLoaded, runRemoval]);

  // Handle click on canvas for magic wand mode
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode !== 'click_point' || !previewCanvasRef.current || !originalCanvasRef.current) return;

    const rect = previewCanvasRef.current.getBoundingClientRect();
    const scaleX = originalCanvasRef.current.width / rect.width;
    const scaleY = originalCanvasRef.current.height / rect.height;

    const x = Math.floor((e.clientX - rect.left) * scaleX);
    const y = Math.floor((e.clientY - rect.top) * scaleY);

    setClickPoint({ x, y });
  };

  const handleApply = () => {
    if (!previewCanvasRef.current) return;
    setIsProcessing(true);
    try {
      const dataUrl = previewCanvasRef.current.toDataURL('image/png');
      onApply(dataUrl);

      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
      });
      onClose();
    } catch (err) {
      console.error('Error applying transparent image', err);
      alert('Não foi possível gerar a imagem recortada.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in select-none">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/20">
              <Wand2 className="w-5 h-5 text-black" />
            </div>
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                Removedor de Fundo Inteligente
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                  Alta Definição
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Isole o produto com transparência perfeita para destacar na sua faixa
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
          {/* Main Visual Preview Area with Checkered Background */}
          <div className="flex-1 flex flex-col bg-slate-950/90 relative p-4 sm:p-6 items-center justify-center overflow-auto min-h-[300px]">
            {/* Top Preview Status */}
            <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
              <button
                type="button"
                onMouseDown={() => setCompareOriginal(true)}
                onMouseUp={() => setCompareOriginal(false)}
                onTouchStart={() => setCompareOriginal(true)}
                onTouchEnd={() => setCompareOriginal(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold rounded-xl transition shadow backdrop-blur-md"
              >
                <Eye className="w-3.5 h-3.5 text-amber-400" />
                <span>Segure para Ver Original</span>
              </button>

              {mode === 'click_point' && (
                <span className="text-xs font-bold text-amber-300 bg-amber-500/20 px-3 py-1 rounded-xl border border-amber-500/30 animate-pulse">
                  Clique no fundo da foto para remover essa cor!
                </span>
              )}
            </div>

            {/* Checkered Canvas Container */}
            <div
              className="relative max-w-full max-h-[480px] rounded-2xl shadow-2xl border-2 border-slate-700 overflow-hidden flex items-center justify-center"
              style={{
                // Classic transparency grid (xadrez)
                backgroundImage: `
                  linear-gradient(45deg, #1e293b 25%, transparent 25%), 
                  linear-gradient(-45deg, #1e293b 25%, transparent 25%), 
                  linear-gradient(45deg, transparent 75%, #1e293b 75%), 
                  linear-gradient(-45deg, transparent 75%, #1e293b 75%)
                `,
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                backgroundColor: '#0f172a',
              }}
            >
              <canvas
                ref={previewCanvasRef}
                onClick={handleCanvasClick}
                className={`max-w-full max-h-[480px] object-contain block transition-transform ${
                  mode === 'click_point' ? 'cursor-crosshair' : 'cursor-default'
                }`}
              />
            </div>

            <p className="text-[11px] text-slate-500 mt-2">
              As áreas quadriculadas representam a transparência real que aparecerá na sua faixa.
            </p>
          </div>

          {/* Controls Panel */}
          <div className="w-full md:w-80 lg:w-88 bg-slate-900 border-t md:border-t-0 md:border-l border-slate-800 p-5 overflow-y-auto space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                Método de Recorte
              </span>

              {/* Mode Buttons */}
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('auto_border');
                    setClickPoint(undefined);
                  }}
                  className={`p-3 rounded-xl border text-left transition flex items-center gap-3 ${
                    mode === 'auto_border'
                      ? 'border-amber-400 bg-amber-500/10 text-white'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="p-2 rounded-lg bg-amber-500 text-black font-black">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="text-xs block text-white">Automático das Bordas</strong>
                    <span className="text-[10px] text-slate-400 block">
                      Remove o fundo externo sem afetar detalhes brancos internos do produto.
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('click_point');
                  }}
                  className={`p-3 rounded-xl border text-left transition flex items-center gap-3 ${
                    mode === 'click_point'
                      ? 'border-amber-400 bg-amber-500/10 text-white'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="p-2 rounded-lg bg-sky-500 text-black font-black">
                    <MousePointerClick className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="text-xs block text-white">Varinha Mágica (Clique)</strong>
                    <span className="text-[10px] text-slate-400 block">
                      Clique no ponto exato do fundo para remover aquela cor contínua.
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('color_key');
                    setClickPoint(undefined);
                  }}
                  className={`p-3 rounded-xl border text-left transition flex items-center gap-3 ${
                    mode === 'color_key'
                      ? 'border-amber-400 bg-amber-500/10 text-white'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="p-2 rounded-lg bg-emerald-500 text-black font-black">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="text-xs block text-white">Fundo Branco / Estúdio</strong>
                    <span className="text-[10px] text-slate-400 block">
                      Ideal para fotos de estúdio com fundo branco uniforme.
                    </span>
                  </div>
                </button>
              </div>

              {/* Sensitivity / Tolerance Slider */}
              <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5" />
                    Sensibilidade / Tolerância:
                  </label>
                  <span className="text-xs font-mono font-bold text-white px-2 py-0.5 rounded bg-slate-800">
                    {tolerance}%
                  </span>
                </div>

                <input
                  type="range"
                  min="5"
                  max="80"
                  value={tolerance}
                  onChange={e => setTolerance(parseInt(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer h-2"
                />

                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Mais Conservador</span>
                  <span>Mais Agressivo</span>
                </div>
              </div>

              {/* Edge Feathering Slider */}
              <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-300">
                    Suavização de Borda (Feather):
                  </label>
                  <span className="text-xs font-mono font-bold text-white px-2 py-0.5 rounded bg-slate-800">
                    {feather} px
                  </span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="5"
                  step="1"
                  value={feather}
                  onChange={e => setFeather(parseInt(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer h-2"
                />

                <span className="text-[10px] text-slate-400 block">
                  Elimina serrilhados e deixa o contorno do produto natural.
                </span>
              </div>

              {/* Defringe Checkbox */}
              <label className="flex items-center gap-3 p-3 bg-slate-950/70 border border-slate-800 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={defringe}
                  onChange={e => setDefringe(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <div>
                  <strong className="text-xs block text-white">Limpeza de Halo (Defringe)</strong>
                  <span className="text-[10px] text-slate-400 block">
                    Remove resíduos brancos ou claros em volta do recorte.
                  </span>
                </div>
              </label>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-slate-800 space-y-2">
              <button
                type="button"
                onClick={handleApply}
                disabled={isProcessing}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-black text-xs font-black rounded-xl transition flex items-center justify-center gap-2 shadow-xl hover:shadow-amber-500/20"
              >
                <Check className="w-4 h-4 text-black" />
                <span>{isProcessing ? 'Processando...' : 'Aplicar Imagem sem Fundo'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTolerance(25);
                  setFeather(2);
                  setDefringe(true);
                  setMode('auto_border');
                  setClickPoint(undefined);
                }}
                className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 border border-slate-700"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                <span>Restaurar Ajustes Iniciais</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
