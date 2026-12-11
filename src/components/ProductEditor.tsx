"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { collection, deleteDoc, doc, getDocs, setDoc, Timestamp, updateDoc } from "firebase/firestore";
import { db, errorText } from "@/lib/firebase";
import { uploadModel, uploadPhoto } from "@/lib/files";
import { toDoc, validate, type Photo, type ProductForm } from "@/lib/products";

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];
const LABEL: Record<string, string> = { "3d": "Personalizable en 3D", unica: "Única" };
const SIZES = ["xs", "s", "m", "l", "xl", "xxl", "xxxl", "unica"];

export function ProductEditor({ id, initial }: { id: string | null; initial: ProductForm }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [f, setF] = useState(initial);
  const [options, setOptions] = useState({ styles: [] as string[], categories: [] as string[] });
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [color, setColor] = useState("#000000");
  const set = (p: Partial<ProductForm>) => setF((s) => ({ ...s, ...p }));

  // Estilos y categorías que ya tienes en Firestore
  useEffect(() => {
    const names = async (c: string) => (await getDocs(collection(db, c))).docs.map((d) => String(d.data().name ?? "")).filter(Boolean);
    Promise.all([names("styles"), names("categorias")])
      .then(([styles, categories]) => setOptions({ styles, categories: categories.filter((c) => c !== "todo" && c !== "promociones") }))
      .catch(() => {}); // se pueden usar los que ya tenga el producto
  }, []);

  const addPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    setError("");
    const problems: string[] = [];
    for (const [i, file] of files.entries()) {
      setBusy(`Subiendo foto ${i + 1} de ${files.length}…`);
      try {
        const url = await uploadPhoto(file);
        setF((s) => ({ ...s, photos: [...s.photos, { url, genders: [] }] }));
      } catch (err) {
        problems.push((err as { code?: string }).code ? errorText(err) : (err as Error).message);
      }
    }
    setBusy("");
    setError([...new Set(problems)].join(" "));
  };

  const addModel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    setBusy("Subiendo modelo…");
    try {
      set({ modelUrl: await uploadModel(file) });
    } catch (err) {
      setError((err as { code?: string }).code ? errorText(err) : (err as Error).message);
    }
    setBusy("");
  };

  const photo = (i: number, p: Partial<Photo>) => set({ photos: f.photos.map((x, k) => (k === i ? { ...x, ...p } : x)) });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validate(f);
    setError(problem ?? "");
    if (problem) return;
    setBusy("Guardando…");
    try {
      if (id) {
        await updateDoc(doc(db, "productos", id), toDoc(f));
      } else {
        const ref = doc(collection(db, "productos"));
        await setDoc(ref, { ...toDoc(f), id: ref.id, date: Timestamp.now(), mtlUrl: null, imagenMolde: null });
      }
      router.push("/productos");
    } catch (err) {
      setError(errorText(err));
      setBusy("");
    }
  };

  const remove = async () => {
    dialog.current?.close();
    setBusy("Eliminando…");
    try {
      await deleteDoc(doc(db, "productos", id!));
      router.push("/productos");
    } catch (err) {
      setError(errorText(err));
      setBusy("");
    }
  };

  const checks = (legend: string, key: "genders" | "styles" | "sizes", values: string[]) => (
    <fieldset>
      <legend>{legend}</legend>
      <div className="checks">
        {values.map((v) => (
          <label key={v}>
            <input type="checkbox" checked={f[key].includes(v)} onChange={() => set({ [key]: toggle(f[key], v) })} />
            {LABEL[v] ?? (key === "sizes" ? v.toUpperCase() : v.charAt(0).toUpperCase() + v.slice(1))}
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <form className="editor" onSubmit={save} noValidate>
      <h1>{id ? initial.name : "Producto nuevo"}</h1>

      <fieldset>
        <legend>Fotos</legend>
        <p className="muted">La primera es la que se ve en la tienda.</p>
        <ul className="photos">
          {f.photos.map((p, i) => (
            <li key={p.url}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`Foto ${i + 1}`} />
              <div className="checks">
                {["hombre", "mujer"].map((g) => (
                  <label key={g}><input type="checkbox" checked={p.genders.includes(g)} onChange={() => photo(i, { genders: toggle(p.genders, g) })} />{g === "hombre" ? "Hombre" : "Mujer"}</label>
                ))}
              </div>
              <div className="row">
                {i > 0 && <button type="button" className="link" onClick={() => set({ photos: [f.photos[i], ...f.photos.filter((_, k) => k !== i)] })}>Poner primera</button>}
                <button type="button" className="link" onClick={() => set({ photos: f.photos.filter((_, k) => k !== i) })}>Quitar</button>
              </div>
            </li>
          ))}
        </ul>
        <label className="button button-line">Añadir fotos<input type="file" multiple accept="image/png,image/jpeg,image/webp" className="hidden-input" disabled={!!busy} onChange={addPhotos} /></label>
      </fieldset>

      <label>Nombre<input value={f.name} onChange={(e) => set({ name: e.target.value })} /></label>
      <label>Descripción<textarea rows={6} value={f.description} onChange={(e) => set({ description: e.target.value })} /></label>
      <div className="cols">
        <label>Precio (€)<input inputMode="decimal" value={f.price} onChange={(e) => set({ price: e.target.value })} /></label>
        <label>Precio anterior, si está de oferta (€)<input inputMode="decimal" value={f.priceBefore} onChange={(e) => set({ priceBefore: e.target.value })} /></label>
        <label>Categoría
          <select value={f.category} onChange={(e) => set({ category: e.target.value })}>
            <option value="" disabled>Elige una</option>
            {union(["camisetas", "buzos", "chaquetas", f.category].filter(Boolean), options.categories).map((c) => <option key={c} value={c}>{c === "buzos" ? "sudaderas" : c}</option>)}
          </select>
        </label>
      </div>

      {checks("Para", "genders", union(["mujeres", "hombres"], f.genders))}
      {checks("Estilo", "styles", union(union(["urbano", "oversize", "underground", "3d"], options.styles), f.styles))}
      {checks("Tallas", "sizes", union(SIZES, f.sizes))}

      <fieldset>
        <legend>Colores a elegir</legend>
        <p className="muted">Déjalo vacío si solo hay uno.</p>
        <div className="row">
          {f.colors.map((c) => <button key={c} type="button" className="swatch" style={{ background: c }} aria-label={`Quitar color ${c}`} title="Quitar" onClick={() => set({ colors: f.colors.filter((x) => x !== c) })} />)}
          <input type="color" value={color} aria-label="Color nuevo" onChange={(e) => setColor(e.target.value)} />
          <button type="button" className="button button-line" onClick={() => set({ colors: union(f.colors, [color]) })}>Añadir color</button>
        </div>
      </fieldset>

      {f.styles.includes("3d") && f.sizes.length > 0 && (
        <fieldset>
          <legend>Ancho de la prenda por talla (cm)</legend>
          <p className="muted">Mídela en plano, de lado a lado por el pecho. Es lo máximo que podrá medir un diseño. Si lo dejas vacío se usa una medida orientativa.</p>
          <div className="widths">
            {f.sizes.map((s) => <label key={s}>{LABEL[s] ?? s.toUpperCase()}<input inputMode="decimal" value={f.widths[s] ?? ""} onChange={(e) => set({ widths: { ...f.widths, [s]: e.target.value } })} /></label>)}
          </div>
        </fieldset>
      )}

      {f.styles.includes("3d") && (
        <fieldset>
          <legend>Modelo 3D</legend>
          <p>{f.modelUrl ? "Este producto ya tiene modelo." : "Sube el archivo .obj de la prenda."}</p>
          <label className="button button-line">{f.modelUrl ? "Cambiar modelo" : "Subir modelo"}<input type="file" accept=".obj" className="hidden-input" disabled={!!busy} onChange={addModel} /></label>
        </fieldset>
      )}

      <div className="checks">
        <label><input type="checkbox" checked={f.visible} onChange={(e) => set({ visible: e.target.checked })} />Visible en la tienda</label>
      </div>

      <div className="editor-foot">
        {error && <p role="alert" className="error">{error}</p>}
        <div className="row">
          <button type="submit" className="button" disabled={!!busy}>{busy || "Guardar producto"}</button>
          {id && <button type="button" className="link danger" disabled={!!busy} onClick={() => dialog.current?.showModal()}>Eliminar producto</button>}
        </div>
      </div>

      <dialog ref={dialog} aria-labelledby="del">
        <h2 id="del">¿Eliminar {initial.name}?</h2>
        <p>Dejará de verse en la tienda y no se puede recuperar. Los pedidos que ya lo incluyen no cambian.</p>
        <div className="row">
          <button type="button" className="button button-danger" onClick={remove}>Eliminar producto</button>
          <button type="button" className="button button-line" onClick={() => dialog.current?.close()}>Cancelar</button>
        </div>
      </dialog>
    </form>
  );
}
