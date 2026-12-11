import React, { useEffect, useRef, useState } from "react";
import { ClipboardPaste, Link, Upload, ImagePlus } from "lucide-react";
import {
  ImportedImage,
  importImageURL,
  prepareImportedImage,
} from "../../utils/imageImport";

export function ImageImport({
  label,
  value,
  onImport,
  onBusyChange,
  compact = false,
}: {
  label: string;
  value?: string;
  onImport: (image: ImportedImage) => void;
  onBusyChange?: (busy: boolean) => void;
  compact?: boolean;
}) {
  const [mode, setMode] = useState<"paste" | "url" | null>(null);
  const [url, setURL] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pasteArea = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const busyCallback = useRef(onBusyChange);
  busyCallback.current = onBusyChange;
  const mounted = useRef(true);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      abort.current?.abort();
      if (pending.current) busyCallback.current?.(false);
    };
  }, []);
  const run = async (load: () => Promise<ImportedImage>) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    onBusyChange?.(true);
    try {
      const image = await load();
      if (mounted.current) {
        onImport(image);
        setMode(null);
        setURL("");
      }
    } catch (e) {
      if (mounted.current)
        setError(
          e instanceof Error
            ? e.message
            : "Não foi possível importar a imagem.",
        );
    } finally {
      pending.current = false;
      if (mounted.current) {
        setBusy(false);
        onBusyChange?.(false);
      }
    }
  };
  const showPaste = () => {
    setMode("paste");
    setError("");
    requestAnimationFrame(() => pasteArea.current?.focus());
  };
  const readClipboard = async () => {
    showPaste();
    if (!navigator.clipboard?.read) return;
    await run(async () => {
      let items: ClipboardItem[];
      try {
        items = await navigator.clipboard.read();
      } catch {
        throw new Error(
          "Clique na área de colagem e pressione Ctrl+V (ou ⌘V no Mac).",
        );
      }
      for (const item of items) {
        const type = ["image/png", "image/jpeg", "image/webp"].find((type) =>
          item.types.includes(type),
        );
        if (type) return prepareImportedImage(await item.getType(type));
      }
      throw new Error(
        "Copie a imagem primeiro e cole nesta área. Para um link, use URL.",
      );
    });
  };
  const loadURL = () =>
    run(async () => {
      abort.current?.abort();
      const controller = new AbortController();
      abort.current = controller;
      const timeout = window.setTimeout(() => controller.abort(), 12000);
      try {
        return await importImageURL(url, controller.signal);
      } catch (error) {
        if (controller.signal.aborted)
          throw new Error(
            "O carregamento demorou demais. Tente novamente ou use outro link.",
          );
        throw error;
      } finally {
        clearTimeout(timeout);
      }
    });
  const onPaste = (event: React.ClipboardEvent) => {
    if (pending.current) return;
    const file = Array.from(event.clipboardData.items)
      .find((item) => item.kind === "file" && item.type.startsWith("image/"))
      ?.getAsFile();
    if (file) {
      event.preventDefault();
      void run(() => prepareImportedImage(file, "Imagem colada"));
    }
  };
  return (
    <div
      className={`image-import ${compact ? "compact" : ""}`}
      onPaste={onPaste}
      aria-label={label}
      aria-busy={busy}
    >
      <label className="image-file-control">
        {value ? (
          <img src={value} alt={label} />
        ) : (
          <ImagePlus size={compact ? 23 : 28} />
        )}
        <span>
          {busy ? "Preparando…" : value ? "Trocar imagem" : "Enviar imagem"}
        </span>
        <input
          className="sr-only"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label={label}
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void run(() => prepareImportedImage(file, file.name));
            event.target.value = "";
          }}
        />
      </label>
      <div className="image-import-actions">
        <label title="Escolher arquivo">
          <Upload size={13} />
          <span>Arquivo</span>
          <input
            className="sr-only"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label={`Escolher arquivo — ${label}`}
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void run(() => prepareImportedImage(file, file.name));
              event.target.value = "";
            }}
          />
        </label>
        <button
          type="button"
          disabled={busy}
          aria-label={`Colar imagem — ${label}`}
          onClick={() => {
            void readClipboard();
          }}
        >
          <ClipboardPaste size={13} />
          <span>Colar</span>
        </button>
        <button
          type="button"
          disabled={busy}
          aria-label={`Imagem por URL — ${label}`}
          aria-expanded={mode === "url"}
          onClick={() => {
            setMode(mode === "url" ? null : "url");
            setError("");
          }}
        >
          <Link size={13} />
          <span>URL</span>
        </button>
      </div>
      {mode === "paste" && (
        <div
          ref={pasteArea}
          tabIndex={0}
          className="image-paste-zone"
          aria-label={`Área de colagem — ${label}`}
        >
          Copie uma imagem e pressione <strong>Ctrl+V</strong> ou{" "}
          <strong>⌘V</strong> aqui.
        </div>
      )}
      {mode === "url" && (
        <div className="image-url-controls">
          <input
            type="url"
            value={url}
            autoFocus
            aria-label={`URL da imagem — ${label}`}
            placeholder="https://site.com/foto.jpg"
            onChange={(event) => setURL(event.target.value)}
            disabled={busy}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void loadURL();
              }
            }}
          />
          <button
            type="button"
            onClick={() => {
              void loadURL();
            }}
            disabled={busy || !url.trim()}
          >
            {busy ? "Carregando…" : "Carregar imagem"}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="image-import-error">
          {error}
        </p>
      )}
      {!compact && (
        <p className="image-import-hint">
          PNG, JPG ou WebP · até 5 MB. Você também pode colar uma imagem nesta
          área.
        </p>
      )}
    </div>
  );
}
