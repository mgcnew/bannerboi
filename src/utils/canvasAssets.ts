import { BannerArtwork } from "../types/banner";
const images = new Map<string, HTMLImageElement>();
const failures = new Set<string>();
const pending = new Map<string, Promise<HTMLImageElement>>();
export const getCachedImage = (src: string) => images.get(src);
export const imageFailed = (src: string) => failures.has(src);
export const cachedImageAspect = (src: string) => {
  const img = images.get(src);
  return img ? img.naturalWidth / img.naturalHeight : 1;
};
export function loadImage(src: string): Promise<HTMLImageElement> {
  if (!src) return Promise.reject(new Error("Imagem não informada"));
  if (failures.has(src))
    return Promise.reject(new Error("Imagem indisponível"));
  const cached = images.get(src);
  if (cached) return Promise.resolve(cached);
  const existing = pending.get(src);
  if (existing) return existing;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timeout = setTimeout(() => {
      failures.add(src);
      pending.delete(src);
      reject(new Error("Tempo esgotado ao carregar imagem"));
    }, 8000);
    img.onload = () => {
      clearTimeout(timeout);
      failures.delete(src);
      images.set(src, img);
      pending.delete(src);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timeout);
      failures.add(src);
      pending.delete(src);
      reject(new Error("Não foi possível carregar a imagem"));
    };
    img.src = src;
  });
  pending.set(src, promise);
  return promise;
}
export async function prepareArtworkAssets(
  art: BannerArtwork,
  onReady?: () => void,
) {
  const requests = art.design.elements.map((el) =>
    el.type === "text"
      ? document.fonts.load(
          `${el.isBold ? 900 : 700} 100px '${el.fontFamily || "Bebas Neue"}'`,
        )
      : el.type === "product"
        ? Promise.allSettled([
            document.fonts.load("900 100px 'Montserrat'"),
            document.fonts.load("700 100px 'Bebas Neue'"),
            el.imageUrl ? loadImage(el.imageUrl) : Promise.resolve(),
          ])
        : loadImage(el.url),
  );
  requests.forEach((request) =>
    request.then(
      () => onReady?.(),
      () => onReady?.(),
    ),
  );
  await Promise.allSettled(requests);
}
