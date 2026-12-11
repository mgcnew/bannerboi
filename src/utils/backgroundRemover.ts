export interface RemoveBgOptions {
  tolerance: number; // 0 to 100
  feather: number; // 0 to 10 px
  defringe: boolean;
  mode: 'auto_border' | 'click_point' | 'color_key';
  clickPoint?: { x: number; y: number };
  targetColor?: { r: number; g: number; b: number };
}

// Color distance helper in RGB space
const colorDistance = (
  r1: number, g1: number, b1: number,
  r2: number, g2: number, b2: number
): number => {
  // Euclidean distance normalized to 0..100
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db) / 4.4167; // max distance is ~441.67
};

export const processBackgroundRemoval = (
  sourceCanvas: HTMLCanvasElement,
  options: RemoveBgOptions
): HTMLCanvasElement => {
  const width = sourceCanvas.width;
  const height = sourceCanvas.height;

  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = width;
  outputCanvas.height = height;

  const outCtx = outputCanvas.getContext('2d');
  const srcCtx = sourceCanvas.getContext('2d');
  if (!outCtx || !srcCtx) return sourceCanvas;

  const srcImgData = srcCtx.getImageData(0, 0, width, height);
  const srcData = srcImgData.data;

  const outImgData = outCtx.createImageData(width, height);
  const outData = outImgData.data;

  // Copy RGB, init alpha
  for (let i = 0; i < srcData.length; i += 4) {
    outData[i] = srcData[i];
    outData[i + 1] = srcData[i + 1];
    outData[i + 2] = srcData[i + 2];
    outData[i + 3] = srcData[i + 3];
  }

  const { tolerance, feather, mode, clickPoint, defringe } = options;

  if (mode === 'auto_border' || mode === 'click_point') {
    // Breadth-First Flood Fill on boundary or clicked point
    // Visited mask (0: unvisited, 1: background, 2: foreground)
    const mask = new Uint8Array(width * height);
    const queue: number[] = [];

    // Determine target sample colors
    let sampleColors: { r: number; g: number; b: number }[] = [];

    if (mode === 'click_point' && clickPoint) {
      const idx = (clickPoint.y * width + clickPoint.x) * 4;
      sampleColors.push({
        r: srcData[idx],
        g: srcData[idx + 1],
        b: srcData[idx + 2],
      });
      queue.push(clickPoint.y * width + clickPoint.x);
    } else {
      // Auto Border mode: sample corners and perimeter
      const cornerCoords = [
        [0, 0],
        [width - 1, 0],
        [0, height - 1],
        [width - 1, height - 1],
        [Math.floor(width / 2), 0],
        [Math.floor(width / 2), height - 1],
        [0, Math.floor(height / 2)],
        [width - 1, Math.floor(height / 2)],
      ];

      for (const [cx, cy] of cornerCoords) {
        const idx = (cy * width + cx) * 4;
        sampleColors.push({
          r: srcData[idx],
          g: srcData[idx + 1],
          b: srcData[idx + 2],
        });
      }

      // Add all boundary pixels to queue
      for (let x = 0; x < width; x++) {
        queue.push(x); // top row
        queue.push((height - 1) * width + x); // bottom row
      }
      for (let y = 1; y < height - 1; y++) {
        queue.push(y * width); // left edge
        queue.push(y * width + (width - 1)); // right edge
      }
    }

    // Process queue
    let head = 0;
    while (head < queue.length) {
      const pixelIndex = queue[head++];
      if (mask[pixelIndex] !== 0) continue;

      const px = pixelIndex % width;
      const py = Math.floor(pixelIndex / width);
      const dataIdx = pixelIndex * 4;

      const r = srcData[dataIdx];
      const g = srcData[dataIdx + 1];
      const b = srcData[dataIdx + 2];
      const a = srcData[dataIdx + 3];

      if (a < 10) {
        mask[pixelIndex] = 1;
        continue;
      }

      // Check min distance to any sample background color
      let minDistance = 999;
      for (const sc of sampleColors) {
        const dist = colorDistance(r, g, b, sc.r, sc.g, sc.b);
        if (dist < minDistance) minDistance = dist;
      }

      if (minDistance <= tolerance) {
        mask[pixelIndex] = 1; // mark as background

        // Add neighbors
        if (px > 0 && mask[pixelIndex - 1] === 0) queue.push(pixelIndex - 1);
        if (px < width - 1 && mask[pixelIndex + 1] === 0) queue.push(pixelIndex + 1);
        if (py > 0 && mask[pixelIndex - width] === 0) queue.push(pixelIndex - width);
        if (py < height - 1 && mask[pixelIndex + width] === 0) queue.push(pixelIndex + width);
      } else {
        mask[pixelIndex] = 2; // foreground boundary
      }
    }

    // Apply alpha mask with optional feathering
    for (let py = 0; py < height; py++) {
      for (let px = 0; px < width; px++) {
        const pIndex = py * width + px;
        const dIdx = pIndex * 4;

        if (mask[pIndex] === 1) {
          outData[dIdx + 3] = 0; // Fully transparent
        } else if (mask[pIndex] === 2 && feather > 0) {
          // Check proximity to background for smooth feathering
          let bgNeighborCount = 0;
          const radius = Math.min(3, Math.max(1, Math.round(feather)));
          let totalChecked = 0;

          for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
              const nx = px + dx;
              const ny = py + dy;
              if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                totalChecked++;
                if (mask[ny * width + nx] === 1) bgNeighborCount++;
              }
            }
          }

          if (bgNeighborCount > 0) {
            const alphaFactor = 1 - bgNeighborCount / totalChecked;
            outData[dIdx + 3] = Math.round(srcData[dIdx + 3] * Math.pow(alphaFactor, 1.2));

            // Defringe: soften fringe color
            if (defringe && alphaFactor < 0.8) {
              outData[dIdx] = Math.round(outData[dIdx] * 0.95);
              outData[dIdx + 1] = Math.round(outData[dIdx + 1] * 0.95);
              outData[dIdx + 2] = Math.round(outData[dIdx + 2] * 0.95);
            }
          }
        }
      }
    }
  } else if (mode === 'color_key') {
    // Global color key (e.g. Pure White / Chroma)
    const target = options.targetColor || { r: 255, g: 255, b: 255 };

    for (let i = 0; i < srcData.length; i += 4) {
      const r = srcData[i];
      const g = srcData[i + 1];
      const b = srcData[i + 2];
      const dist = colorDistance(r, g, b, target.r, target.g, target.b);

      if (dist <= tolerance) {
        outData[i + 3] = 0;
      } else if (dist <= tolerance + feather * 3) {
        const factor = (dist - tolerance) / (feather * 3);
        outData[i + 3] = Math.round(srcData[i + 3] * factor);
      }
    }
  }

  outCtx.putImageData(outImgData, 0, 0);
  return outputCanvas;
};
