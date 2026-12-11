import React, { useEffect, useRef } from "react";
import { BannerArtwork } from "../../types/banner";
import { prepareArtworkAssets } from "../../utils/canvasAssets";
import { renderBannerToCanvas } from "../../utils/canvasRenderer";

export function CampaignPreview({
  artwork,
  compact = false,
}: {
  artwork: BannerArtwork;
  compact?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancelled = false;
    let revision = 0;
    const paint = () => {
      const version = ++revision;
      const buffer = document.createElement("canvas");
      renderBannerToCanvas({
        canvas: buffer,
        artwork,
        targetWidthPx: compact ? 800 : 2000,
        waitForAssets: false,
        showBleedMarks: false,
        showGrommets: false,
      }).then(() => {
        if (cancelled || version !== revision || !canvas.current) return;
        canvas.current.width = buffer.width;
        canvas.current.height = buffer.height;
        canvas.current.getContext("2d")?.drawImage(buffer, 0, 0);
      });
    };
    paint();
    prepareArtworkAssets(artwork, () => {
      if (!cancelled) paint();
    });
    return () => {
      cancelled = true;
    };
  }, [artwork, compact]);
  return (
    <div className={`campaign-preview ${compact ? "compact" : ""}`}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={`Prévia: ${artwork.title || "nova campanha"}`}
        style={{
          aspectRatio: `${artwork.widthMeters}/${artwork.heightMeters}`,
        }}
      />
    </div>
  );
}
