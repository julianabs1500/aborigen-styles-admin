"use client";

import { useState } from "react";
import { download } from "@/lib/files";
import { formatDate, formatPrice, STATUSES, whatsapp, type Order } from "@/lib/orders";

const isHex = (c: string) => /^#[0-9a-f]{3,8}$/i.test(c);

export function OrderCard({ order, onStatus }: { order: Order; onStatus: (status: string) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { customer: c } = order;
  const wa = whatsapp(c.phone);

  const change = async (status: string) => {
    setBusy(true);
    setError("");
    try {
      await onStatus(status);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };

  const save = async (url: string, name: string) => {
    setError("");
    try {
      await download(url, name);
    } catch {
      setError("No se pudo descargar el archivo. Revisa tu conexión.");
    }
  };

  return (
    <article className="order">
      <header className="order-head">
        <div>
          <h2>{c.name}</h2>
          <p className="muted">Pedido {order.code}, {formatDate(order.date)}</p>
        </div>
        <div className="order-state">
          <strong>{formatPrice(order.total)}</strong>
          {order.test && <span className="warn">Pedido de prueba</span>}
          {order.cash ? <span className="warn">Cobrar al entregar</span> : !order.paid && <span className="warn">Pago sin confirmar</span>}
          <select value={order.status} disabled={busy} aria-label={`Estado del pedido de ${c.name}`} onChange={(e) => change(e.target.value)}>
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </header>

      <ul className="order-lines">
        {order.lines.map((l, i) => (
          <li key={i}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {l.image ? <img src={l.image} alt="" className="order-img" loading="lazy" /> : <div className="order-img" />}
            <div className="order-body">
              <h3>{l.name}</h3>
              {l.items.map((q, k) => (
                <p key={k}>
                  {q.quantity} × {q.size ? `talla ${q.size.toUpperCase()}` : "talla única"}
                  {isHex(q.color) && <span className="color"><i style={{ background: q.color }} />{q.color}</span>}
                </p>
              ))}
              {l.design && (
                <div className="design">
                  {l.design.views.length > 0 && (
                    <div className="design-views">
                      {l.design.views.map((v, k) => (
                        <a key={v} href={v} target="_blank" rel="noreferrer">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={v} alt={`Diseño, vista ${k + 1}`} loading="lazy" />
                        </a>
                      ))}
                    </div>
                  )}
                  {l.design.notes && <p className="design-notes">{l.design.notes}</p>}
                  <div className="row">
                    {l.design.files.map((f, k) => (
                      <button key={f} type="button" className="button" onClick={() => save(f, `pedido-${order.code}-estampado-${k + 1}`)}>
                        Descargar estampado{l.design!.files.length > 1 ? ` ${k + 1}` : ""}
                      </button>
                    ))}
                  </div>
                  {!l.design.files.length && <p className="error">Este diseño no tiene archivos para imprimir. Pídeselos al cliente.</p>}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>

      <footer className="order-foot">
        <p>{c.address || <span className="muted">Sin dirección guardada</span>}</p>
        <p className="row">
          {c.map && <a href={c.map} target="_blank" rel="noreferrer">Ver en el mapa</a>}
          {wa && <a href={wa} target="_blank" rel="noreferrer">WhatsApp {c.phone}</a>}
          {c.email && <a href={`mailto:${c.email}`}>{c.email}</a>}
          {c.guest && <span className="muted">Compró sin cuenta</span>}
        </p>
        {error && <p role="alert" className="error">{error}</p>}
      </footer>
    </article>
  );
}
