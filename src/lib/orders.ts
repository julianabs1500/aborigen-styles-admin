// Traduce los pedidos de Firestore (de la web nueva y de la tienda Ionic) a algo cómodo de pintar. Sin red.

// Los valores guardados son los de siempre, para que la tienda Ionic los siga entendiendo
export const STATUSES = [
  { value: "enviado", label: "Nuevo" },
  { value: "Visto", label: "En preparación" },
  { value: "En Camino", label: "En camino" },
  { value: "entregado", label: "Entregado" },
] as const;

export const TABS = [
  { id: "pendientes", label: "Por preparar", statuses: ["enviado", "Visto"] },
  { id: "camino", label: "En camino", statuses: ["En Camino"] },
  { id: "entregados", label: "Entregados", statuses: ["entregado"] },
];

export type Design = { views: string[]; files: string[]; notes: string };
export type OrderLine = { name: string; image: string; price: number; design: Design | null; items: { size: string; quantity: number; color: string }[] };
export type Order = {
  id: string;
  code: string;
  status: string;
  date: Date | null;
  total: number;
  paid: boolean;
  cash: boolean; // contra entrega
  test: boolean;
  customer: { name: string; email: string; phone: string; address: string; map: string | null; guest: boolean };
  lines: OrderLine[];
};

type Data = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const list = (v: unknown): Data[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
// Estas direcciones se abren al hacer clic: solo se aceptan https
const urls = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.startsWith("https://")) : []);

export function parseOrder(id: string, d: Data): Order {
  const c = (d.cliente ?? {}) as Data;
  const at = c.ubication as { lat?: unknown; lng?: unknown } | null | undefined;
  const date = d.fecha as { toDate?: () => Date } | undefined;
  return {
    id,
    code: id.slice(-6).toUpperCase(),
    status: str(d.estado),
    date: date?.toDate?.() ?? null,
    total: num(d.precioTotal),
    paid: d.pagado === true,
    cash: d.formaPago === "Contra entrega",
    test: d.prueba === true,
    customer: {
      name: str(c.name) || "Sin nombre",
      email: str(c.email),
      phone: str(c.phone),
      address: str(c.ubicationDescription),
      map: typeof at?.lat === "number" && typeof at.lng === "number" ? `https://www.google.com/maps/search/?api=1&query=${at.lat},${at.lng}` : null,
      guest: c.uid === "invitado",
    },
    lines: list(d.productos).map((p) => {
      const product = (p.producto ?? {}) as Data;
      const photo = Array.isArray(product.image) ? (product.image[0] as Data | string | undefined) : undefined;
      const views = urls(product.vistasUrl);
      const custom = product.productoPersonalizado === true;
      return {
        name: str(product.name) || "Producto",
        image: (custom && views[0]) || urls([typeof photo === "string" ? photo : photo?.url])[0] || "",
        price: num(product.price),
        design: custom ? { views, files: urls(product.estampadosUrl), notes: str(product.especificaciones) } : null,
        items: list(p.cantidad).map((q) => ({ size: str(q.talla), quantity: num(q.cantidad) || 1, color: str(q.color) })),
      };
    }),
  };
}

/** Enlace de WhatsApp. A los números españoles guardados sin prefijo se les pone el 34. */
export function whatsapp(phone: string): string | null {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  if (digits.length < 9) return null;
  return `https://wa.me/${digits.length === 9 ? `34${digits}` : digits}`;
}

const eur = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
export const formatPrice = (n: number) => eur.format(n);
export const formatDate = (d: Date | null) => d?.toLocaleString("es-ES", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) ?? "Sin fecha";
