// Formulario de producto <-> documento de Firestore, con los mismos campos que ya usan las dos tiendas. Sin red.

export type Photo = { url: string; genders: string[] }; // "hombre" | "mujer"; vacío = para todos
export type ProductForm = {
  name: string;
  description: string;
  price: string;
  priceBefore: string;
  category: string;
  genders: string[];
  styles: string[];
  sizes: string[];
  colors: string[];
  photos: Photo[];
  modelUrl: string;
  visible: boolean;
  widths: Record<string, string>; // ancho en cm por talla, para el diseñador 3D
};

export const emptyForm: ProductForm = {
  name: "", description: "", price: "", priceBefore: "", category: "", genders: [], styles: [], sizes: [], colors: [], photos: [], modelUrl: "", visible: true, widths: {},
};

type Data = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const strs = (v: unknown) => (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === "string" && x !== "");

export function toForm(d: Data): ProductForm {
  return {
    name: str(d.name).trim(),
    description: str(d.description),
    price: str(d.price).replace(".", ","),
    priceBefore: str(d.priceBefore).replace(".", ","),
    category: str(d.category),
    genders: strs(d.gender),
    styles: strs(d.style),
    sizes: strs(d.sizes),
    colors: d.colors === true ? strs(d.availableColors) : [],
    photos: (Array.isArray(d.image) ? d.image : [])
      .map((i: string | Data): Photo => (typeof i === "string" ? { url: i, genders: [] } : { url: str(i?.url), genders: strs(i?.gender).filter((g) => g !== "unisex") }))
      .filter((i) => i.url),
    modelUrl: str(d.objUrl),
    visible: d.oculto !== true,
    widths: Object.fromEntries(Object.entries((d.anchos ?? {}) as Data).map(([k, v]) => [k, str(v).replace(".", ",")])),
  };
}

const money = (s: string) => (s.trim() ? Number(s.trim().replace(",", ".")) : NaN);

export function validate(f: ProductForm): string | null {
  if (f.name.trim().length < 2) return "Escribe el nombre del producto.";
  const price = money(f.price);
  if (!(price >= 0.5)) return "El precio debe ser de 0,50 € como mínimo.";
  if (f.priceBefore.trim() && !(money(f.priceBefore) > price)) return "El precio anterior debe ser mayor que el precio actual.";
  if (!f.category) return "Elige la categoría.";
  if (!f.photos.length) return "Añade al menos una foto.";
  if (!f.genders.length) return "Marca si es para hombre, mujer o ambos.";
  if (!f.styles.length) return "Marca al menos un estilo.";
  if (!f.sizes.length) return "Marca al menos una talla.";
  if (f.sizes.some((s) => f.widths[s]?.trim() && !(money(f.widths[s]) >= 10 && money(f.widths[s]) <= 120))) return "Revisa los anchos por talla: deben estar entre 10 y 120 cm.";
  if (f.styles.includes("3d") && !f.modelUrl) return "Los productos personalizables necesitan el modelo 3D (.obj).";
  return null;
}

/** Solo los campos del formulario: los demás que tenga el documento no se tocan. */
export function toDoc(f: ProductForm) {
  const price = money(f.price);
  const before = money(f.priceBefore);
  const offer = before > price;
  return {
    name: f.name.trim(),
    description: f.description.trim(),
    price,
    priceBefore: offer ? before : null,
    offer,
    category: f.category,
    oculto: !f.visible, // la tienda nueva no lo enseña ni lo vende
    gender: f.genders,
    style: f.styles,
    sizes: f.sizes,
    colors: f.colors.length > 0,
    availableColors: f.colors,
    image: f.photos.map((p) => ({ url: p.url, gender: p.genders.length ? p.genders : "unisex" })),
    objUrl: f.modelUrl || null,
    anchos: Object.fromEntries(f.sizes.filter((s) => f.widths[s]?.trim()).map((s) => [s, money(f.widths[s])])),
  };
}
