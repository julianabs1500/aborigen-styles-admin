"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db, errorText } from "@/lib/firebase";
import { formatPrice } from "@/lib/orders";
import { toDoc, toForm } from "@/lib/products";

type Row = { id: string; name: string; price: number; image: string; tags: string; hidden: boolean };

export default function ProductosPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");

  useEffect(
    () =>
      onSnapshot(
        collection(db, "productos"),
        (s) =>
          setRows(
            s.docs
              .map((d) => {
                const f = toForm(d.data());
                return { id: d.id, name: f.name || "Sin nombre", price: toDoc(f).price || 0, image: f.photos[0]?.url ?? "", tags: [f.category === "buzos" ? "sudaderas" : f.category, ...f.genders, ...f.styles].filter(Boolean).join(", "), hidden: !f.visible };
              })
              .sort((a, b) => a.name.localeCompare(b.name, "es")),
          ),
        (e) => setError(errorText(e)),
      ),
    [],
  );

  const shown = rows?.filter((r) => `${r.name} ${r.tags}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <>
      <div className="title-row">
        <h1>Productos</h1>
        <Link href="/productos/nuevo" className="button">Añadir producto</Link>
      </div>
      <input type="search" className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar producto" aria-label="Buscar producto" />
      {error && <p role="alert" className="error">{error}</p>}
      {!rows && !error && <p role="status">Cargando productos…</p>}
      {shown?.length === 0 && <p className="muted">No hay productos que coincidan.</p>}
      <ul className="products">
        {shown?.map((r) => (
          <li key={r.id}>
            <Link href={`/productos/${r.id}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {r.image ? <img src={r.image} alt="" loading="lazy" /> : <span className="no-img" />}
              <span><strong>{r.name}</strong>{r.hidden && <span className="warn">Oculto en la tienda</span>}<span className="muted">{r.tags}</span></span>
              <strong>{formatPrice(r.price)}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
