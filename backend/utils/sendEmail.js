const nodemailer = require('nodemailer');

const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// ── Email de verificación de cuenta ─────────────────────────────────────────
const sendVerificationEmail = async (email, code) => {
  const transporter = createTransporter();

  const mailOptions = {
    from: `"Atelier Boutique" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `${code} es tu código de verificación — Atelier`,
    html: `
      <div style="background-color: #FBF8F3; padding: 40px 20px; font-family: 'Times New Roman', serif; color: #382923; max-width: 500px; margin: 0 auto; border-radius: 12px; border: 1px solid #EBE0D6;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="font-size: 26px; letter-spacing: 4px; text-transform: uppercase; margin: 0; color: #382923;">Atelier</h1>
          <p style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #7D6E65; margin-top: 4px;">Maison & Boutique</p>
        </div>
        
        <p style="font-size: 15px; line-height: 1.6; color: #382923; text-align: center;">
          Gracias por iniciar tu registro. Utiliza el siguiente código de seguridad para verificar tu cuenta:
        </p>

        <div style="background-color: #FFFFFF; border: 1px dashed #7D6E65; border-radius: 8px; padding: 18px; margin: 24px auto; text-align: center; width: fit-content;">
          <span style="font-family: monospace, sans-serif; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #382923;">
            ${code}
          </span>
        </div>

        <p style="font-size: 12px; text-align: center; color: #7D6E65; margin-top: 20px;">
          Este código es válido por <strong>15 minutos</strong>. Si no solicitaste este registro, desestima este mensaje.
        </p>

        <hr style="border: none; border-top: 1px solid #EBE0D6; margin: 24px 0;" />
        <p style="font-size: 10px; text-align: center; color: #B5A69C;">
          Atelier Boutique &bull; Acceso seguro con verificación de dos pasos
        </p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`[Email Service] Código de verificación enviado con éxito a: ${email}`);
  } catch (error) {
    console.error(`[Email Service] Error enviando correo a ${email}:`, error.message);
    throw error;
  }
};

// ── Email de recuperación de contraseña ─────────────────────────────────────
const sendPasswordResetEmail = async (email, code) => {
  const transporter = createTransporter();

  const mailOptions = {
    from: `"Atelier Boutique" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `${code} — Recuperación de contraseña · Atelier`,
    html: `
      <div style="background-color: #FBF8F3; padding: 40px 20px; font-family: 'Times New Roman', serif; color: #382923; max-width: 500px; margin: 0 auto; border-radius: 12px; border: 1px solid #EBE0D6;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="font-size: 26px; letter-spacing: 4px; text-transform: uppercase; margin: 0; color: #382923;">Atelier</h1>
          <p style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #7D6E65; margin-top: 4px;">Maison & Boutique</p>
        </div>

        <p style="font-size: 15px; line-height: 1.6; color: #382923; text-align: center;">
          Recibimos una solicitud para restablecer la contraseña de tu cuenta. Utiliza el siguiente código:
        </p>

        <div style="background-color: #FFFFFF; border: 1px dashed #C0A080; border-radius: 8px; padding: 18px; margin: 24px auto; text-align: center; width: fit-content;">
          <span style="font-family: monospace, sans-serif; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #8B4513;">
            ${code}
          </span>
        </div>

        <p style="font-size: 13px; text-align: center; color: #382923; margin-top: 8px;">
          Este código es válido por <strong>15 minutos</strong>.
        </p>

        <p style="font-size: 12px; text-align: center; color: #7D6E65; margin-top: 16px;">
          Si <strong>no</strong> solicitaste restablecer tu contraseña, ignorá este mensaje. Tu cuenta permanece segura.
        </p>

        <hr style="border: none; border-top: 1px solid #EBE0D6; margin: 24px 0;" />
        <p style="font-size: 10px; text-align: center; color: #B5A69C;">
          Atelier Boutique &bull; Seguridad de cuenta
        </p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`[Email Service] Código de recuperación enviado con éxito a: ${email}`);
  } catch (error) {
    console.error(`[Email Service] Error enviando email de recuperación a ${email}:`, error.message);
    throw error;
  }
};

// ── Utilidades para emails de pedidos ───────────────────────────────────────
const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const money = (n) => `$${Number(n || 0).toLocaleString('es-AR')}`;

const PAYMENT_LABELS = {
  mercadopago: 'Mercado Pago / Tarjetas',
  transferencia: 'Transferencia bancaria',
  whatsapp: 'Coordinación por WhatsApp'
};

const orderNumber = (order) => String(order._id).slice(-6).toUpperCase();

const orderItemsTable = (order) => `
  <table style="width: 100%; border-collapse: collapse; font-family: Arial, sans-serif; font-size: 13px; color: #382923;">
    ${order.items.map((i) => `
      <tr>
        <td style="padding: 8px 0; border-bottom: 1px solid #EBE0D6;">${escapeHtml(i.name)}<br />
          <span style="color: #7D6E65; font-size: 12px;">${escapeHtml(i.color)} · Talle ${escapeHtml(i.size)} · x${i.quantity}</span></td>
        <td style="padding: 8px 0; border-bottom: 1px solid #EBE0D6; text-align: right; white-space: nowrap;">${money(i.price * i.quantity)}</td>
      </tr>`).join('')}
    <tr><td style="padding: 6px 0; color: #7D6E65;">Subtotal</td><td style="text-align: right;">${money(order.subtotal)}</td></tr>
    <tr><td style="padding: 6px 0; color: #7D6E65;">Envío</td><td style="text-align: right;">${order.shippingCost ? money(order.shippingCost) : 'Sin cargo'}</td></tr>
    ${order.discount ? `<tr><td style="padding: 6px 0; color: #7D6E65;">Descuentos</td><td style="text-align: right;">−${money(order.discount)}</td></tr>` : ''}
    <tr><td style="padding: 10px 0; font-weight: bold; border-top: 1px solid #382923;">Total</td>
        <td style="padding: 10px 0; font-weight: bold; text-align: right; border-top: 1px solid #382923;">${money(order.total)}</td></tr>
  </table>`;

// ── Email de confirmación de pedido al comprador ────────────────────────────
const sendOrderConfirmationEmail = async (order, settings = {}) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;
  const transporter = createTransporter();
  const storeName = settings.storeName || 'Atelier Boutique';
  const bankInfo = (process.env.BANK_TRANSFER_INFO || '').replace(/\\n/g, '\n');

  let nextSteps = 'En breve nos comunicaremos para coordinar el pago y la entrega.';
  if (order.paymentMethod === 'transferencia') {
    nextSteps = bankInfo
      ? `Para confirmar tu compra, transferí <strong>${money(order.total)}</strong> a:<br /><span style="white-space: pre-line;">${escapeHtml(bankInfo)}</span><br />y envianos el comprobante por WhatsApp${settings.whatsappNumber ? ` al ${escapeHtml(settings.whatsappNumber)}` : ''}.`
      : `Te enviaremos los datos para la transferencia de <strong>${money(order.total)}</strong> por WhatsApp o email.`;
  } else if (order.paymentMethod === 'mercadopago') {
    nextSteps = order.mpInitPoint
      ? `Si todavía no completaste el pago, podés hacerlo desde este link de Mercado Pago:<br /><a href="${escapeHtml(order.mpInitPoint)}" style="color: #382923; font-weight: bold;">Pagar ${money(order.total)} con Mercado Pago</a><br />Te avisamos por email apenas se acredite.`
      : 'Te enviaremos el link de pago de Mercado Pago para completar tu compra.';
  }

  const a = order.customer.address || {};
  const deliveryText = order.deliveryMethod === 'retiro'
    ? `Retiro en boutique${settings.address ? `: ${escapeHtml(settings.address)}` : ''}`
    : `Envío a ${escapeHtml(a.street)} ${escapeHtml(a.number)}, ${escapeHtml(a.city)}${a.province ? `, ${escapeHtml(a.province)}` : ''} (CP ${escapeHtml(a.zipCode)})`;

  await transporter.sendMail({
    from: `"${storeName}" <${process.env.EMAIL_USER}>`,
    to: order.customer.email,
    subject: `Recibimos tu pedido #${orderNumber(order)} — ${storeName}`,
    html: `
      <div style="background-color: #FBF8F3; padding: 32px 20px; font-family: 'Times New Roman', serif; color: #382923; max-width: 560px; margin: 0 auto; border-radius: 12px; border: 1px solid #EBE0D6;">
        <h1 style="font-size: 24px; letter-spacing: 4px; text-transform: uppercase; text-align: center; margin: 0;">Atelier</h1>
        <p style="font-size: 15px; text-align: center; margin: 20px 0 4px;">¡Gracias por tu compra, ${escapeHtml(order.customer.name)}!</p>
        <p style="font-size: 13px; text-align: center; color: #7D6E65; margin: 0 0 20px;">Pedido <strong>#${orderNumber(order)}</strong></p>
        <div style="background: #FFFFFF; border: 1px solid #EBE0D6; border-radius: 8px; padding: 16px 18px;">
          ${orderItemsTable(order)}
        </div>
        <p style="font-family: Arial, sans-serif; font-size: 13px; line-height: 1.6; margin-top: 18px;">
          <strong>Pago:</strong> ${PAYMENT_LABELS[order.paymentMethod] || escapeHtml(order.paymentMethod)}<br />
          <strong>Entrega:</strong> ${deliveryText}
        </p>
        <p style="font-family: Arial, sans-serif; font-size: 13px; line-height: 1.6; background: #FFFFFF; border: 1px dashed #7D6E65; border-radius: 8px; padding: 12px 14px;">${nextSteps}</p>
        <hr style="border: none; border-top: 1px solid #EBE0D6; margin: 24px 0;" />
        <p style="font-size: 10px; text-align: center; color: #B5A69C;">${escapeHtml(storeName)}</p>
      </div>`
  });
  console.log(`[Email Service] Confirmación del pedido #${orderNumber(order)} enviada a ${order.customer.email}`);
};

// ── Aviso de nuevo pedido a la tienda ───────────────────────────────────────
const sendNewOrderNotification = async (order) => {
  const to = process.env.ORDER_NOTIFY_EMAIL || process.env.EMAIL_USER;
  if (!to || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;
  const transporter = createTransporter();
  const c = order.customer;
  await transporter.sendMail({
    from: `"Atelier Pedidos" <${process.env.EMAIL_USER}>`,
    to,
    subject: `Nuevo pedido #${orderNumber(order)} — ${money(order.total)} (${PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod})`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #382923; max-width: 560px;">
        <h2 style="margin: 0 0 8px;">Nuevo pedido #${orderNumber(order)}</h2>
        <p style="font-size: 13px; line-height: 1.6;">
          <strong>${escapeHtml(c.name)}</strong> · ${escapeHtml(c.email)} · ${escapeHtml(c.phone)} · DNI ${escapeHtml(c.dni)}<br />
          Entrega: ${order.deliveryMethod === 'retiro' ? 'Retiro en boutique' : `${escapeHtml(c.address?.street)} ${escapeHtml(c.address?.number)}, ${escapeHtml(c.address?.city)} (CP ${escapeHtml(c.address?.zipCode)})`}
        </p>
        ${orderItemsTable(order)}
      </div>`
  });
};

// ── Pago aprobado (Mercado Pago) ────────────────────────────────────────────
const sendPaymentApprovedEmail = async (order) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;
  const transporter = createTransporter();
  await transporter.sendMail({
    from: `"Atelier Boutique" <${process.env.EMAIL_USER}>`,
    to: order.customer.email,
    subject: `Pago confirmado — pedido #${orderNumber(order)}`,
    html: `
      <div style="background-color: #FBF8F3; padding: 32px 20px; font-family: 'Times New Roman', serif; color: #382923; max-width: 560px; margin: 0 auto; border-radius: 12px; border: 1px solid #EBE0D6;">
        <h1 style="font-size: 24px; letter-spacing: 4px; text-transform: uppercase; text-align: center; margin: 0;">Atelier</h1>
        <p style="font-size: 15px; text-align: center; margin: 20px 0 8px;">¡Recibimos tu pago, ${escapeHtml(order.customer.name)}!</p>
        <p style="font-family: Arial, sans-serif; font-size: 13px; text-align: center; color: #7D6E65;">
          Se acreditaron <strong>${money(order.total)}</strong> del pedido <strong>#${orderNumber(order)}</strong>. Ya estamos preparando tus prendas.
        </p>
        <div style="background: #FFFFFF; border: 1px solid #EBE0D6; border-radius: 8px; padding: 16px 18px; margin-top: 16px;">${orderItemsTable(order)}</div>
      </div>`
  });
  const notify = process.env.ORDER_NOTIFY_EMAIL || process.env.EMAIL_USER;
  await transporter.sendMail({
    from: `"Atelier Pedidos" <${process.env.EMAIL_USER}>`,
    to: notify,
    subject: `Pago aprobado: pedido #${orderNumber(order)} — ${money(order.total)}`,
    html: `<p style="font-family: Arial, sans-serif;">Mercado Pago aprobó el pago del pedido #${orderNumber(order)} de ${escapeHtml(order.customer.name)}. El pedido quedó como <strong>Pagado</strong>.</p>`
  });
};

module.exports = {
  sendPaymentApprovedEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendOrderConfirmationEmail,
  sendNewOrderNotification
};