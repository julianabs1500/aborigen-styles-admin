# Administración de Aborigen Styles

Proyecto independiente de la tienda (`aborigen-next`). Comparte con ella la base de datos de Firebase, nada más.

```bash
npm install
npm run dev
```

Abre http://localhost:3001 y entra con tu cuenta de administrador de siempre.

## Seguridad

Separar el proyecto hace que el código del panel no llegue a los clientes, pero **lo que protege los datos son las reglas de Firebase**.
Cualquiera puede hablar con Firestore sin pasar por este panel, así que publícalas antes de usarlo en serio:

1. En Firebase > Authentication > Usuarios, comprueba que tu UID es el que aparece en `firestore.rules`, `storage.rules` y `.env.local`.
2. En Firebase > Firestore > Reglas y en Storage > Reglas, guarda una copia de las actuales.
3. `firebase deploy --only firestore:rules,storage`
4. Comprueba que la tienda, los pedidos y este panel siguen funcionando. Si algo falla, vuelve a pegar la copia.

Publícalas después de las funciones de `aborigen-next`: con estas reglas los pedidos ya solo los crea la función de Stripe.

Recomendado: publica el panel en un dominio propio (por ejemplo `admin.aborigenstyles.com`) y usa una contraseña que no uses en otro sitio.
