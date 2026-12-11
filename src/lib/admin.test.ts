import { describe, expect, it } from "vitest";
import { parseOrder, whatsapp } from "./orders";
import { toDoc, toForm, validate } from "./products";

const doc = {
  name: "Dóberman", price: 20, priceBefore: null, offer: false, category: "camisetas", description: "x", colors: false, availableColors: [],
  gender: ["hombres"], style: ["urbano"], sizes: ["m", "l"], objUrl: null, oculto: false, anchos: { m: 45, l: 48.5 },
  image: [{ url: "https://a/1.png", gender: "unisex" }, { url: "https://a/2.png", gender: ["hombre"] }],
};

describe("productos", () => {
  it("abrir y guardar sin cambios no altera el producto", () => expect(toDoc(toForm(doc))).toEqual({ ...doc }));
  it("admite precios con coma y calcula la oferta", () => {
    const d = toDoc({ ...toForm(doc), price: "19,90", priceBefore: "25" });
    expect(d.price).toBe(19.9);
    expect(d.offer).toBe(true);
  });
  it("avisa de lo que falta", () => {
    const f = toForm(doc);
    expect(validate(f)).toBe(null);
    for (const bad of [{ name: "" }, { price: "0" }, { price: "abc" }, { priceBefore: "10" }, { photos: [] }, { category: "" }, { sizes: [] }, { styles: ["3d"] }]) {
      expect(typeof validate({ ...f, ...bad })).toBe("string");
    }
  });
});

describe("pedidos", () => {
  const order = parseOrder("cs_live_abc123XYZ", {
    estado: "enviado", precioTotal: 30, pagado: true, fecha: { toDate: () => new Date(0) },
    cliente: { uid: "invitado", name: "Ana", phone: "+34 600 11 22 33", ubicationDescription: "Calle 1" },
    productos: [{
      producto: { name: "Polo", price: 30, productoPersonalizado: true, vistasUrl: ["https://a/v.jpg"], estampadosUrl: ["https://a/e.png", "javascript:alert(1)"], especificaciones: "n", image: [{ url: "https://a/p.jpg" }] },
      cantidad: [{ talla: "m", cantidad: 1, color: "#fff" }],
    }],
  });
  it("lee un pedido personalizado de un invitado", () => {
    expect(order.customer.guest).toBe(true);
    expect(order.lines[0].image).toBe("https://a/v.jpg");
    expect(order.lines[0].design!.files).toEqual(["https://a/e.png"]);
  });
  it("no se rompe con pedidos antiguos incompletos", () => {
    const o = parseOrder("x", { productos: [{ producto: { name: "A" } }, null] });
    expect(o.lines.length).toBe(1);
    expect(o.date).toBe(null);
  });
  it("prepara el enlace de WhatsApp", () => {
    expect(whatsapp(order.customer.phone)).toBe("https://wa.me/34600112233");
    expect(whatsapp("600112233")).toBe("https://wa.me/34600112233");
    expect(whatsapp("")).toBe(null);
  });
});
