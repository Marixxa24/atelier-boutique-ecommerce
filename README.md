# atelier-boutique-ecommerce
ecommerce boutique de indumentaria con estética editorial, carrito lateral interactivo y gestión de stock por talles y colores en starck MERN

## Puesta en marcha

### Backend (`/backend`)
1. Copiá `.env.example` a `.env` y completá los valores. Obligatorios: `MONGO_URI` y `JWT_SECRET`.
   Para que funcionen el registro (código por email) y los emails de pedidos hacen falta `EMAIL_USER` y `EMAIL_PASS`
   (en Gmail, una "contraseña de aplicación").
2. `npm install` y `npm run seed` (crea el admin `admin@atelier.com` / `password123` y productos de ejemplo).
   **Cambiá esa contraseña antes de publicar la tienda.**
3. `npm start`.

### Frontend (`/frontend`)
1. Copiá `.env.example` a `.env` y poné en `VITE_API_URL` la URL pública de la API (con `/api` al final).
2. `npm install` y `npm run build`; publicá la carpeta `dist/`.

### Producción
- `NODE_ENV=production` y `CLIENT_URL` con el dominio de la tienda (restringe CORS).
- `BANK_TRANSFER_INFO` con CBU/alias para que el email de confirmación incluya los datos de transferencia.
- `ORDER_NOTIFY_EMAIL` para recibir un aviso por cada pedido nuevo.
- **Mercado Pago (Checkout Pro):** cargá `MP_ACCESS_TOKEN` (Credenciales de tu aplicación en Mercado Pago Developers).
  Con `API_PUBLIC_URL` (https) Mercado Pago avisa cada pago y el pedido pasa solo a **Pagado**; configurá también
  `MP_WEBHOOK_SECRET` para validar esos avisos. Sin `MP_ACCESS_TOKEN`, los pedidos con Mercado Pago quedan pendientes
  y se cobran de forma manual.

## Publicar en Vercel

Se usan **dos proyectos de Vercel** que salen del mismo repositorio de GitHub:

| Proyecto | Root Directory | Qué es |
|---|---|---|
| `atelier-api` | `backend` | La API Express (Vercel la detecta sola y la corre como una función) |
| `atelier-tienda` | `frontend` | La tienda React/Vite (sitio estático; `vercel.json` hace que `/pedido/:id`, `/admin`, etc. no den 404 al recargar) |

1. **Base de datos:** creá un cluster gratis en MongoDB Atlas y, en *Network Access*, permití `0.0.0.0/0`
   (Vercel no tiene IP fija). Copiá el connection string para `MONGO_URI`.
2. **API:** en Vercel → *Add New → Project* → importá el repo, *Root Directory* = `backend`. Variables:
   `MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production`, `EMAIL_USER`, `EMAIL_PASS`, `GOOGLE_CLIENT_ID`,
   `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `BANK_TRANSFER_INFO`, `ORDER_NOTIFY_EMAIL`.
   Cuando tengas la URL (ej. `https://atelier-api.vercel.app`), agregá `API_PUBLIC_URL` con esa URL.
   Probá `https://atelier-api.vercel.app/api/health`.
3. **Tienda:** importá el repo de nuevo, *Root Directory* = `frontend`. Variables:
   `VITE_API_URL=https://atelier-api.vercel.app/api` y `VITE_GOOGLE_CLIENT_ID`.
4. Volvé a la API y poné `CLIENT_URL` con la URL de la tienda (ej. `https://atelier-tienda.vercel.app`);
   redeployá la API para que tome el cambio.
5. Cargá datos: `MONGO_URI=... npm run seed` desde `backend/` en tu compu, y cambiá la contraseña del admin.

Notas: las variables `VITE_*` se leen al compilar, así que después de cambiarlas hay que redeployar la tienda.
Las funciones de Vercel aceptan cuerpos de hasta 4,5 MB, así que las fotos de productos tienen que pesar menos que eso.
