import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { storage } from "./firebase";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// Foto de producto: se reduce a 1600 px para que la tienda cargue rápido
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024) return file;
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob((b) => ok(b ?? file), "image/webp", 0.88));
}

async function send(path: string, blob: Blob, contentType: string, contentEncoding?: string) {
  const r = ref(storage, path);
  await uploadBytes(r, blob, { contentType, cacheControl: "public,max-age=31536000", ...(contentEncoding && { contentEncoding }) });
  return getDownloadURL(r);
}

export async function uploadPhoto(file: File) {
  if (!EXT[file.type]) throw new Error(`${file.name}: usa una foto JPG, PNG o WebP.`);
  if (file.size > 20 * 1024 * 1024) throw new Error(`${file.name}: pesa más de 20 MB.`);
  const blob = await shrink(file);
  return send(`productos/${crypto.randomUUID()}.${EXT[blob.type] ?? EXT[file.type]}`, blob, blob.type || file.type);
}

const MB = 1024 * 1024;

/**
 * El .obj es texto y se comprime muy bien (suele quedar en la quinta parte). Se sube comprimido con gzip y
 * marcado como tal: el navegador del cliente lo descomprime solo al descargarlo, así que la tienda no cambia.
 */
export async function uploadModel(file: File) {
  if (!/\.obj$/i.test(file.name)) throw new Error("El modelo tiene que ser un archivo .obj.");
  if (file.size > 300 * MB) throw new Error("El modelo pesa más de 300 MB. Redúcelo en Blender (modificador Decimate) antes de subirlo.");
  const gz = await new Response(file.stream().pipeThrough(new CompressionStream("gzip"))).blob();
  // Sin límite para poder probar la malla. Pesado (más de 25 MB comprimido) carga lento en móviles: redúcelo antes de publicarlo
  if (gz.size > 25 * MB) console.warn(`Modelo de ${Math.round(gz.size / MB)} MB comprimido: tardará en cargar en móviles`);
  return send(`modelos3d/objetos/${crypto.randomUUID()}.obj`, gz, "model/obj", "gzip");
}

/** Descarga con nombre propio. Un enlace normal abriría la imagen en vez de guardarla. */
export async function download(url: string, name: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("No se pudo descargar el archivo.");
  const blob = await res.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${name}.${EXT[blob.type] ?? "png"}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
