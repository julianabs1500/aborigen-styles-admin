"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { ProductEditor } from "@/components/ProductEditor";
import { db, errorText } from "@/lib/firebase";
import { emptyForm, toForm, type ProductForm } from "@/lib/products";

export default function ProductoPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === "nuevo";
  const [form, setForm] = useState<ProductForm | null>(isNew ? emptyForm : null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isNew) return;
    getDoc(doc(db, "productos", id))
      .then((s) => (s.exists() ? setForm(toForm(s.data())) : setError("Este producto ya no existe.")))
      .catch((e) => setError(errorText(e)));
  }, [id, isNew]);

  return (
    <>
      <p><Link href="/productos">Volver a productos</Link></p>
      {error && <p role="alert" className="error">{error}</p>}
      {!form && !error && <p role="status">Cargando…</p>}
      {form && <ProductEditor id={isNew ? null : id} initial={form} />}
    </>
  );
}
