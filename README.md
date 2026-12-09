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
