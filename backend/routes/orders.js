const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const StoreSettings = require('../models/StoreSettings');
const { protect } = require('../middleware/auth');
const { sendOrderConfirmationEmail, sendNewOrderNotification } = require('../utils/sendEmail');
const mercadopago = require('../utils/mercadopago');

// Devuelve el cliente logueado si viene un token de cliente válido (opcional en checkout)
const getOptionalCustomer = async (req) => {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  try {
    const decoded = jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET);
    if (decoded.role !== 'customer') return null;
    return await Customer.findById(decoded.id);
  } catch {
    return null;
  }
};

const VALID_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Descuenta stock de forma atómica: solo descuenta si hay stock suficiente en ese momento.
const decrementStock = (item) =>
  Product.updateOne(
    {
      _id: item.product,
      inventory: {
        $elemMatch: {
          color: { $regex: `^${escapeRegex(item.color)}$`, $options: 'i' },
          [`sizes.${item.size}`]: { $gte: item.quantity }
        }
      }
    },
    { $inc: { [`inventory.$.sizes.${item.size}`]: -item.quantity } }
  );

const incrementStock = (item) =>
  Product.updateOne(
    { _id: item.product, 'inventory.color': { $regex: `^${escapeRegex(item.color)}$`, $options: 'i' } },
    { $inc: { [`inventory.$.sizes.${item.size}`]: item.quantity } }
  );

// @route POST /api/orders
// @desc Create new guest or customer order with atomic stock validation and deduction
router.post('/', async (req, res) => {
  try {
    const { customer, items, paymentMethod, deliveryMethod } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'No hay artículos en la bolsa de compras' });
    }

    if (!customer || !customer.name || !customer.email || !customer.phone || !customer.dni) {
      return res.status(400).json({ message: 'Todos los datos de contacto del comprador son requeridos' });
    }

    const allowedPayments = ['mercadopago', 'transferencia', 'whatsapp'];
    const payment = allowedPayments.includes(paymentMethod) ? paymentMethod : 'mercadopago';
    const delivery = deliveryMethod === 'retiro' ? 'retiro' : 'envio';

    if (delivery === 'envio') {
      const a = customer.address || {};
      if (!a.street || !a.number || !a.city || !a.zipCode) {
        return res.status(400).json({ message: 'La dirección de envío está incompleta' });
      }
    }

    const settings = (await StoreSettings.findOne({ singleton: true })) || new StoreSettings();

    // 1. Validate real-time stock and build items list with authoritative prices
    let calculatedSubtotal = 0;
    const validatedItems = [];

    for (const item of items) {
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        return res.status(400).json({ message: 'Cantidad inválida en uno de los productos' });
      }
      if (!VALID_SIZES.includes(item.size)) {
        return res.status(400).json({ message: `Talle inválido: ${item.size}` });
      }

      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(400).json({ message: `El producto "${item.name || item.product}" ya no está disponible.` });
      }

      if (product.status !== 'Activo') {
        return res.status(400).json({ message: `El producto "${product.name}" está desactivado.` });
      }

      const invColor = product.inventory.find(i => i.color.toLowerCase() === String(item.color || '').toLowerCase());
      if (!invColor) {
        return res.status(400).json({ message: `Color "${item.color}" no disponible para "${product.name}".` });
      }

      const availableStock = invColor.sizes[item.size] || 0;
      if (availableStock < quantity) {
        return res.status(400).json({
          message: `Stock insuficiente para "${product.name}" (${item.color} - Talle ${item.size}). Disponible: ${availableStock}, Solicitado: ${quantity}`
        });
      }

      calculatedSubtotal += product.price * quantity;

      validatedItems.push({
        product: product._id,
        name: product.name,
        color: invColor.color,
        size: item.size,
        quantity,
        price: product.price
      });
    }

    // 2. Shipping: gratis en retiro o por encima del umbral configurado
    const shippingCost = delivery === 'retiro' || calculatedSubtotal >= settings.freeShippingThreshold
      ? 0
      : settings.flatShippingCost;

    // 3. Descuentos (mismas reglas que muestra la tienda)
    const transferDiscount = payment === 'transferencia'
      ? Math.round(calculatedSubtotal * (settings.transferDiscountPercent / 100))
      : 0;

    const account = await getOptionalCustomer(req);
    const memberDiscount = account && !account.loginDiscountUsed
      ? Math.round(calculatedSubtotal * (settings.loginDiscountPercent / 100))
      : 0;

    const discount = transferDiscount + memberDiscount;
    const calculatedTotal = Math.max(0, calculatedSubtotal + shippingCost - discount);

    // 4. Descontar stock de forma atómica (evita vender dos veces la última unidad)
    const decremented = [];
    for (const item of validatedItems) {
      const result = await decrementStock(item);
      if (result.modifiedCount !== 1) {
        await Promise.all(decremented.map(incrementStock));
        return res.status(409).json({
          message: `"${item.name}" (${item.color} - Talle ${item.size}) se acaba de agotar. Actualizá tu bolsa e intentá de nuevo.`
        });
      }
      decremented.push(item);
    }

    // 5. Create and save Order
    let createdOrder;
    try {
      const order = new Order({
        customer,
        customerAccount: account?._id,
        items: validatedItems,
        subtotal: calculatedSubtotal,
        shippingCost,
        discount,
        memberDiscount,
        transferDiscount,
        total: calculatedTotal,
        paymentMethod: payment,
        deliveryMethod: delivery,
        status: 'Pendiente'
      });
      createdOrder = await order.save();
    } catch (err) {
      await Promise.all(decremented.map(incrementStock));
      throw err;
    }

    // 6. Actualizar la cuenta del cliente (descuento de bienvenida consumido, estadísticas)
    if (account) {
      await Customer.updateOne(
        { _id: account._id },
        {
          $inc: { ordersCount: 1, totalSpent: calculatedTotal },
          ...(memberDiscount > 0 ? { $set: { loginDiscountUsed: true } } : {})
        }
      );
    }

    // 7. Pago online con Mercado Pago (Checkout Pro)
    let paymentUrl = null;
    if (payment === 'mercadopago' && mercadopago.isConfigured()) {
      try {
        const pref = await mercadopago.createPreference(createdOrder, settings);
        createdOrder.mpPreferenceId = pref.id;
        createdOrder.mpInitPoint = pref.init_point;
        await createdOrder.save();
        paymentUrl = pref.init_point;
      } catch (err) {
        // El pedido queda registrado; la tienda puede enviar el link de pago manualmente
        console.error('[MercadoPago] Error creando la preferencia:', err.message, err.details || '');
      }
    }

    // 8. Emails de confirmación (no bloquean la respuesta si fallan)
    sendOrderConfirmationEmail(createdOrder, settings).catch((e) =>
      console.error('[Email Service] Error enviando confirmación de pedido:', e.message)
    );
    sendNewOrderNotification(createdOrder).catch((e) =>
      console.error('[Email Service] Error enviando aviso de nuevo pedido:', e.message)
    );

    res.status(201).json({ ...createdOrder.toObject(), paymentUrl });
  } catch (error) {
    console.error('Order creation error:', error);
    res.status(400).json({ message: 'Error al procesar el pedido' });
  }
});

// @route GET /api/orders
// @desc Get all orders with optional status filter (Admin)
// @access Private
router.get('/', protect, async (req, res) => {
  try {
    const { status, search } = req.query;
    const filter = {};

    if (status && status !== 'Todos') {
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        { 'customer.name': { $regex: search, $options: 'i' } },
        { 'customer.email': { $regex: search, $options: 'i' } },
        { 'customer.dni': { $regex: search, $options: 'i' } },
        { _id: search.length === 24 ? search : null }
      ].filter(cond => Object.values(cond)[0] !== null);
    }

    const orders = await Order.find(filter).populate('items.product', 'images sku name').sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Error del servidor al obtener pedidos', error: error.message });
  }
});

// @route GET /api/orders/:id
// @desc Get single order by ID (Admin: contiene datos personales del comprador)
// @access Private
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('items.product', 'images sku name');
    if (!order) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener detalle del pedido', error: error.message });
  }
});

// @route PUT /api/orders/:id/status
// @desc Update order status (Admin)
// @access Private
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Pendiente', 'Pagado', 'Enviado', 'Completado', 'Cancelado'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `Estado inválido. Opciones: ${validStatuses.join(', ')}` });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    if (order.status === 'Cancelado' && status !== 'Cancelado') {
      return res.status(400).json({ message: 'Un pedido cancelado no puede reactivarse. Creá un pedido nuevo.' });
    }

    // Al cancelar, devolver las unidades al stock
    if (status === 'Cancelado' && order.status !== 'Cancelado') {
      await Promise.all(order.items.map((item) => incrementStock(item)));
    }

    order.status = status;
    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (error) {
    res.status(400).json({ message: 'Error al actualizar estado del pedido', error: error.message });
  }
});

module.exports = router;
