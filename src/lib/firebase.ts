import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "aborigen-99669";
const app = getApps().length
  ? getApp()
  : initializeApp({
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      storageBucket: `${projectId}.appspot.com`,
    });

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Solo decide qué pantalla se ve. Los permisos de verdad están en firestore.rules y storage.rules
export const ADMIN_UIDS = (process.env.NEXT_PUBLIC_ADMIN_UIDS || "Zkn1jf9dwaZwPPshVXxoUBj5XpT2").split(",").map((u) => u.trim());

const ERRORS: Record<string, string> = {
  "permission-denied": "Esta cuenta no tiene permiso. Revisa que su UID esté en las reglas de Firebase.",
  "storage/unauthorized": "Esta cuenta no tiene permiso para subir archivos. Revisa las reglas de Storage.",
  "failed-precondition": "A Firestore le falta un índice. El enlace para crearlo está en la consola del navegador.",
  unavailable: "No hay conexión con Firebase.",
};
export const errorText = (e: unknown) => ERRORS[(e as { code?: string })?.code ?? ""] ?? "No se pudo completar. Inténtalo de nuevo.";
