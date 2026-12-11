"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { ADMIN_UIDS, auth } from "@/lib/firebase";

/** Cierra el paso a quien no sea administrador. Los datos, además, los protegen las reglas de Firebase. */
export function Panel({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        if (!u) router.replace("/login");
      }),
    [router],
  );

  if (!user) return <p className="center" role="status">Cargando…</p>;
  if (!ADMIN_UIDS.includes(user.uid)) {
    return (
      <div className="center">
        <h1>Esta cuenta no es de administrador</h1>
        <p>Has entrado como {user.email}. Su UID es <code>{user.uid}</code></p>
        <button type="button" className="button" onClick={() => signOut(auth)}>Entrar con otra cuenta</button>
      </div>
    );
  }
  return (
    <>
      <header className="top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-blanco.png" alt="Aborigen Styles" width={165} height={24} />
        <nav aria-label="Principal">
          <Link href="/" aria-current={path === "/" ? "page" : undefined}>Pedidos</Link>
          <Link href="/productos" aria-current={path.startsWith("/productos") ? "page" : undefined}>Productos</Link>
        </nav>
        <button type="button" className="top-out" onClick={() => signOut(auth)}>Cerrar sesión</button>
      </header>
      <main>{children}</main>
    </>
  );
}
