const crypto = require('crypto');

const MP_API = 'https://api.mercadopago.com';

const isConfigured = () => Boolean(process.env.MP_ACCESS_TOKEN);

const mpFetch = async (path, options = {}) => {
  const res = await fetch(`${MP_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Mercado Pago respondió ${res.status}`);
    err.status = res.status;
    err.details = data;
    throw err;
  }
  return data;
};

// Primera URL de CLIENT_URL (dominio de la tienda) sin barra final
const getStoreUrl = () =>
  ((process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0] || '').trim().replace(/\/$/, '');

const isHttps = (url) => /^https:\/\//i.test(url || '');

/**
 * Crea una preferencia de Checkout Pro para el pedido y devuelve { id, init_point }.
 * El precio se cobra en una sola línea con el total ya calculado por el servidor
 * (incluye envío y descuentos), para que lo cobrado coincida siempre con el pedido.
 */
const createPreference = async (order, settings = {}) => {
  const storeUrl = getStoreUrl();
  const apiUrl = (process.env.API_PUBLIC_URL || '').replace(/\/$/, '');
  const number = String(order._id).slice(-6).toUpperCase();
  const resultUrl = `${storeUrl}/pedido/${order._id}`;

  const body = {
    items: [
      {
        id: String(order._id),
        title: `Pedido #${number} — ${settings.storeName || 'Atelier Boutique'}`,
        description: order.items.map((i) => `${i.name} (${i.color}, ${i.size}) x${i.quantity}`).join(', ').slice(0, 250),
        quantity: 1,
        currency_id: 'ARS',
        unit_price: Number(order.total)
      }
    ],
    payer: {
      name: order.customer.name,
      email: order.customer.email
    },
    external_reference: String(order._id),
    statement_descriptor: (settings.storeName || 'ATELIER').slice(0, 22),
    back_urls: {
      success: resultUrl,
      pending: resultUrl,
      failure: resultUrl
    },
    // El link vence a las 48 h; después el pedido se puede cancelar desde el panel
    expires: true,
    expiration_date_to: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString()
  };

  // Mercado Pago solo acepta estas opciones con URLs públicas (https)
  if (isHttps(storeUrl)) body.auto_return = 'approved';
  if (isHttps(apiUrl)) body.notification_url = `${apiUrl}/api/payments/mercadopago/webhook`;

  const pref = await mpFetch('/checkout/preferences', { method: 'POST', body: JSON.stringify(body) });
  return { id: pref.id, init_point: pref.init_point };
};

const getPayment = (paymentId) => mpFetch(`/v1/payments/${encodeURIComponent(paymentId)}`);

/**
 * Valida la firma x-signature de los webhooks si se configuró MP_WEBHOOK_SECRET.
 * Plantilla: id:{data.id};request-id:{x-request-id};ts:{ts};
 */
const isValidSignature = (req, dataId) => {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) return true;

  const signature = req.headers['x-signature'] || '';
  const requestId = req.headers['x-request-id'] || '';
  const parts = Object.fromEntries(
    signature.split(',').map((p) => p.split('=').map((s) => (s || '').trim()))
  );
  if (!parts.ts || !parts.v1) return false;

  let manifest = '';
  if (dataId) manifest += `id:${String(dataId).toLowerCase()};`;
  if (requestId) manifest += `request-id:${requestId};`;
  manifest += `ts:${parts.ts};`;

  const expected = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1));
  } catch {
    return false;
  }
};

module.exports = { isConfigured, createPreference, getPayment, isValidSignature, getStoreUrl };
