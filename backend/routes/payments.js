const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Order = require('../models/Order');
const { getPayment, isValidSignature, isConfigured } = require('../utils/mercadopago');
const { sendPaymentApprovedEmail } = require('../utils/sendEmail');

/**
 * Consulta el pago en Mercado Pago (fuente de verdad) y actualiza el pedido.
 * Devuelve el pedido actualizado o null si el pago no corresponde a un pedido.
 */
const syncPayment = async (paymentId) => {
  const payment = await getPayment(paymentId);
  const orderId = payment.external_reference;
  if (!orderId || !mongoose.isValidObjectId(orderId)) return null;

  const order = await Order.findById(orderId);
  if (!order) return null;

  order.mpPaymentId = String(payment.id);
  order.paymentStatus = payment.status; // approved | pending | in_process | rejected | cancelled | refunded ...

  let justPaid = false;
  if (payment.status === 'approved' && order.status === 'Pendiente') {
    if (Number(payment.transaction_amount) + 0.01 < Number(order.total)) {
      console.error(`[MercadoPago] Monto pagado (${payment.transaction_amount}) menor al total del pedido ${order._id} (${order.total})`);
    } else {
      order.status = 'Pagado';
      order.paidAt = payment.date_approved ? new Date(payment.date_approved) : new Date();
      justPaid = true;
    }
  }

  await order.save();

  if (justPaid) {
    sendPaymentApprovedEmail(order).catch((e) =>
      console.error('[Email Service] Error enviando confirmación de pago:', e.message)
    );
  }
  return order;
};

// @route POST /api/payments/mercadopago/webhook
// @desc  Notificaciones de Mercado Pago (configurar API_PUBLIC_URL con https)
router.post('/mercadopago/webhook', async (req, res) => {
  const type = req.query.type || req.query.topic || req.body?.type || req.body?.topic;
  const dataId = req.query['data.id'] || req.body?.data?.id || req.query.id;

  if (type !== 'payment' || !dataId) {
    return res.sendStatus(200); // Otros avisos (merchant_order, etc.) no se usan
  }

  if (!isValidSignature(req, req.query['data.id'] || dataId)) {
    console.warn('[MercadoPago] Webhook con firma inválida descartado');
    return res.sendStatus(401);
  }

  try {
    await syncPayment(dataId);
    res.sendStatus(200);
  } catch (error) {
    console.error('[MercadoPago] Error procesando webhook:', error.message);
    // 500 => Mercado Pago reintenta más tarde
    res.sendStatus(500);
  }
});

// @route GET /api/payments/orders/:id/status
// @desc  Estado público de un pedido para la página de vuelta de Mercado Pago (sin datos personales).
//        Si llega payment_id, se verifica contra Mercado Pago (sirve aunque el webhook no esté configurado).
router.get('/orders/:id/status', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    let order = null;
    const paymentId = req.query.payment_id;
    if (paymentId && /^\d+$/.test(String(paymentId)) && isConfigured()) {
      try {
        const synced = await syncPayment(paymentId);
        if (synced && String(synced._id) === req.params.id) order = synced;
      } catch (e) {
        console.error('[MercadoPago] No se pudo verificar el pago:', e.message);
      }
    }
    if (!order) order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Pedido no encontrado' });

    res.json({
      _id: order._id,
      number: String(order._id).slice(-6).toUpperCase(),
      status: order.status,
      paymentStatus: order.paymentStatus || null,
      paymentMethod: order.paymentMethod,
      total: order.total,
      paymentUrl: order.status === 'Pendiente' && order.paymentMethod === 'mercadopago' ? order.mpInitPoint || null : null
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al consultar el pedido' });
  }
});

module.exports = router;
