"use client";

import { useEffect, useState } from "react";
import { collectionGroup, limit, onSnapshot, orderBy, query, updateDoc, where, type DocumentReference } from "firebase/firestore";
import { OrderCard } from "@/components/OrderCard";
import { db, errorText } from "@/lib/firebase";
import { parseOrder, TABS, type Order } from "@/lib/orders";

type Row = { ref: DocumentReference; order: Order };
type Result = { key: string; rows: Row[]; error: string };
const PAGE = 30;

export default function PedidosPage() {
  const [tab, setTab] = useState(TABS[0]);
  const [max, setMax] = useState(PAGE);
  const [result, setResult] = useState<Result | null>(null);

  // En tiempo real: los pedidos nuevos aparecen solos
  useEffect(() => {
    const q = query(collectionGroup(db, "pedidos"), where("estado", "in", tab.statuses), orderBy("fecha", "desc"), limit(max));
    return onSnapshot(
      q,
      (s) => setResult({ key: tab.id, error: "", rows: s.docs.map((d) => ({ ref: d.ref, order: parseOrder(d.id, d.data()) })) }),
      (e) => {
        console.error(e);
        setResult({ key: tab.id, error: errorText(e), rows: [] });
      },
    );
  }, [tab, max]);

  const current = result?.key === tab.id ? result : null;

  return (
    <>
      <h1>Pedidos</h1>
      <div className="tabs" role="group" aria-label="Estado">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-pressed={t.id === tab.id} onClick={() => { setTab(t); setMax(PAGE); }}>{t.label}</button>
        ))}
      </div>
      {!current && <p role="status">Cargando pedidos…</p>}
      {current?.error && <p role="alert" className="error">{current.error}</p>}
      {current && !current.error && current.rows.length === 0 && <p className="muted">No hay pedidos aquí.</p>}
      {current?.rows.map(({ ref, order }) => (
        <OrderCard
          key={ref.path}
          order={order}
          onStatus={async (estado) => {
            try {
              await updateDoc(ref, { estado });
            } catch (e) {
              throw new Error(errorText(e));
            }
          }}
        />
      ))}
      {current && current.rows.length === max && <button type="button" className="button button-line" onClick={() => setMax(max + PAGE)}>Ver más pedidos</button>}
    </>
  );
}
