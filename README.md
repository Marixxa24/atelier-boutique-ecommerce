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

## Publicar (tienda en Vercel, API en Render)

1. **Base de datos:** cluster gratis en MongoDB Atlas. En *Network Access* permití `0.0.0.0/0`
   (Render y Vercel no tienen IP fija). El connection string va en `MONGO_URI`.
2. **API en Render:** *New → Web Service* → este repo. *Root Directory* `backend`, *Build Command* `npm install`,
   *Start Command* `npm start`. Variables: `MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production`, `EMAIL_USER`,
   `EMAIL_PASS`, `GOOGLE_CLIENT_ID`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `BANK_TRANSFER_INFO`,
   `ORDER_NOTIFY_EMAIL`, y `API_PUBLIC_URL` con la URL que te da Render (ej. `https://atelier-api.onrender.com`).
   Probá `https://<tu-api>.onrender.com/api/health`.
   En el plan gratis de Render la API "se duerme" tras 15 minutos sin uso y tarda ~1 minuto en despertar.
3. **Tienda en Vercel:** *Add New → Project* → este repo, *Root Directory* `frontend` (preset Vite).
   Variables: `VITE_API_URL=https://<tu-api>.onrender.com/api` y `VITE_GOOGLE_CLIENT_ID`.
   `frontend/vercel.json` hace que rutas como `/pedido/:id` o `/admin` no den 404 al recargar.
4. En Render, `CLIENT_URL` = URL de la tienda en Vercel (ej. `https://atelier-boutique.vercel.app`), para CORS
   y para la vuelta desde Mercado Pago.
5. Admin inicial: en Render agregá `ADMIN_EMAIL` y `ADMIN_PASSWORD` (mínimo 8 caracteres). Al arrancar, la API crea
   ese admin si no existe; después podés borrar `ADMIN_PASSWORD`. Los productos se cargan desde `/admin`.
   (`npm run seed` carga datos de ejemplo con `password123`: no lo uses en la base real.)

Las variables `VITE_*` se leen al compilar: si las cambiás, redeployá la tienda en Vercel.
