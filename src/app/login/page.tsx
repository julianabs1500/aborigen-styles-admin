"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { browserSessionPersistence, setPersistence, signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await setPersistence(auth, browserSessionPersistence); // la sesión se cierra al cerrar el navegador
      await signInWithEmailAndPassword(auth, String(form.get("email")).trim(), String(form.get("password")));
      router.replace("/");
    } catch (err) {
      const code = (err as { code?: string }).code;
      setError(
        code === "auth/too-many-requests" ? "Demasiados intentos. Espera unos minutos."
          : code === "auth/network-request-failed" ? "No hay conexión. Inténtalo de nuevo."
            : "El correo o la contraseña no son correctos.",
      );
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <form onSubmit={submit}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-blanco.png" alt="Aborigen Styles" width={220} height={32} />
        <h1>Administración</h1>
        <label>Correo<input name="email" type="email" required autoComplete="username" /></label>
        <label>Contraseña<input name="password" type="password" required autoComplete="current-password" /></label>
        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit" className="button" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
      </form>
    </div>
  );
}
