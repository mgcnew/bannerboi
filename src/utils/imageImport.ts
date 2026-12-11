export interface ImportedImage {
  url: string;
  name: string;
}
const MAX_BYTES = 5 * 1024 * 1024;

export async function prepareImportedImage(
  blob: Blob,
  name = "Imagem colada",
): Promise<ImportedImage> {
  if (blob.size > MAX_BYTES) throw new Error("Use uma imagem de até 5 MB.");
  if (
    ![
      "image/png",
      "image/jpeg",
      "image/webp",
      "application/octet-stream",
      "",
    ].includes(blob.type)
  )
    throw new Error("Use uma imagem PNG, JPG ou WebP.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    throw new Error(
      "Não foi possível abrir a imagem. Use um arquivo PNG, JPG ou WebP.",
    );
  }
  try {
    const ratio = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Não foi possível preparar a imagem.");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return { url: canvas.toDataURL("image/webp", 0.85), name };
  } finally {
    bitmap.close();
  }
}

export async function importImageURL(
  value: string,
  signal: AbortSignal,
): Promise<ImportedImage> {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error(
      "Informe o link completo da imagem, começando com https:// ou http://.",
    );
  }
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new Error("Use um link de imagem com https:// ou http://.");
  let response: Response;
  try {
    response = await fetch(url.href, {
      signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
  } catch {
    throw new Error(
      "Não foi possível acessar a imagem. Confira o link; se o site bloquear o acesso, baixe a foto e use Arquivo.",
    );
  }
  if (!response.ok)
    throw new Error(
      "O link não retornou uma imagem disponível. Confira o endereço.",
    );
  if (Number(response.headers.get("content-length")) > MAX_BYTES)
    throw new Error("Use uma imagem de até 5 MB.");
  const blob = await response.blob();
  if (blob.type.includes("text/html"))
    throw new Error(
      "Esse link abre uma página. Copie o endereço direto da imagem.",
    );
  return prepareImportedImage(
    blob,
    decodeURIComponent(url.pathname.split("/").pop() || "Imagem por URL"),
  );
}
