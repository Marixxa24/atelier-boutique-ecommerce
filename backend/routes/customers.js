const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const { OAuth2Client } = require('google-auth-library');
const Customer = require('../models/Customer');
const generateToken = require('../utils/generateToken');
const { protect } = require('../middleware/auth');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/sendEmail');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// ── Rate limiters ────────────────────────────────────────────────────────────

// Máximo 10 intentos de registro por IP en 15 minutos
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: 'Demasiados intentos de registro. Intenta de nuevo en 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false
});

// Máximo 5 reenvíos de código por IP en 10 minutos
const resendLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  message: { message: 'Demasiados reenvíos de código. Intenta de nuevo en 10 minutos.' },
  standardHeaders: true,
  legacyHeaders: false
});

// Máximo 5 solicitudes de reset por IP en 15 minutos
const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { message: 'Demasiados intentos de recuperación. Intenta de nuevo en 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false
});

// Intentos de código (verificación / recuperación): máximo 10 por IP + email en 15 minutos
const codeAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => `${rateLimit.ipKeyGenerator(req.ip)}|${String(req.body?.email || '').toLowerCase().trim()}`,
  message: { message: 'Demasiados intentos con el código. Esperá 15 minutos o pedí un código nuevo.' },
  standardHeaders: true,
  legacyHeaders: false
});

// Intentos de login: máximo 20 por IP en 15 minutos
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: 'Demasiados intentos de inicio de sesión. Intentá de nuevo en 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false
});

// ── Validaciones ─────────────────────────────────────────────────────────────

// Nombre: solo letras (incluyendo acentos, ñ), espacios, guiones y apóstrofes. 2-60 chars.
const nameRegex = /^[a-záéíóúüñA-ZÁÉÍÓÚÜÑ\s'\-]{2,60}$/;

// Teléfono: dígitos, +, -, espacios, paréntesis. Longitud 7-20.
const phoneRegex = /^[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{2,4}[-\s\.]?[0-9]{2,4}[-\s\.]?[0-9]{0,4}$/;

// Contraseña fuerte: mínimo 8 chars, 1 mayúscula, 1 número.
const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;

// ────────────────────────────────────────────────
// @route POST /api/customers/register
// @desc  Registra cliente pendiente y envía código de verificación
// @access Public
// ────────────────────────────────────────────────
router.post('/register', registerLimiter, async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    // Campos obligatorios
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Nombre, email y contraseña son obligatorios' });
    }

    // Validar nombre
    const cleanName = name.trim();
    if (!nameRegex.test(cleanName)) {
      return res.status(400).json({
        message: 'El nombre solo puede contener letras, espacios y guiones (sin números ni símbolos)'
      });
    }

    // Validar contraseña fuerte
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message: 'La contraseña debe tener al menos 8 caracteres, una mayúscula y un número'
      });
    }

    // Validar teléfono si fue provisto
    if (phone && phone.trim()) {
      const cleanPhone = phone.trim();
      if (!phoneRegex.test(cleanPhone)) {
        return res.status(400).json({ message: 'El número de teléfono no es válido' });
      }
    }

    const cleanEmail = email.toLowerCase().trim();
    const existingCustomer = await Customer.findOne({ email: cleanEmail });

    // Generar código numérico de 6 dígitos con vencimiento a 15 minutos
    const verificationCode = crypto.randomInt(100000, 1000000).toString();
    const verificationExpires = new Date(Date.now() + 15 * 60 * 1000);

    if (existingCustomer) {
      if (existingCustomer.isVerified) {
        return res.status(400).json({ message: 'Ya existe una cuenta verificada con este email' });
      }

      // Si existía sin verificar, actualiza sus credenciales y renueva el código
      existingCustomer.name = cleanName;
      existingCustomer.password = password; // Se encripta con pre('save')
      existingCustomer.phone = phone ? phone.trim() : '';
      existingCustomer.verificationCode = verificationCode;
      existingCustomer.verificationExpires = verificationExpires;

      await existingCustomer.save();
      await sendVerificationEmail(cleanEmail, verificationCode);

      return res.status(200).json({
        message: 'Código de verificación reenviado a tu correo.',
        email: cleanEmail,
        requiresVerification: true
      });
    }

    // Nuevo cliente no verificado
    const customer = new Customer({
      name: cleanName,
      email: cleanEmail,
      password,
      phone: phone ? phone.trim() : '',
      isVerified: false,
      verificationCode,
      verificationExpires
    });

    await customer.save();
    await sendVerificationEmail(cleanEmail, verificationCode);

    // No se envía token hasta comprobar el email
    res.status(201).json({
      message: 'Registro exitoso. Te enviamos un código de verificación a tu correo.',
      email: cleanEmail,
      requiresVerification: true
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Error al procesar el registro. Verifica el correo ingresado.' });
  }
});

// ────────────────────────────────────────────────
// @route POST /api/customers/verify-email
// @desc  Valida el código de 6 dígitos y entrega el token JWT
// @access Public
// ────────────────────────────────────────────────
router.post('/verify-email', codeAttemptLimiter, async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ message: 'El email y el código son requeridos' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const customer = await Customer.findOne({ email: cleanEmail });

    if (!customer) {
      return res.status(404).json({ message: 'No se encontró la cuenta' });
    }

    if (customer.isVerified) {
      return res.status(400).json({ message: 'Esta cuenta ya ha sido verificada' });
    }

    if (customer.verificationCode !== code.trim()) {
      return res.status(400).json({ message: 'Código de verificación incorrecto' });
    }

    if (new Date() > new Date(customer.verificationExpires)) {
      return res.status(400).json({ message: 'El código ha expirado. Solicita uno nuevo.' });
    }

    // Activar la cuenta y limpiar datos temporales
    customer.isVerified = true;
    customer.verificationCode = undefined;
    customer.verificationExpires = undefined;
    // El descuento de bienvenida se consume con la primera compra (ver routes/orders.js)
    const discountJustApplied = !customer.loginDiscountUsed;
    customer.lastLogin = new Date();
    await customer.save();

    res.status(200).json({
      message: 'Cuenta verificada con éxito',
      _id: customer._id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      dni: customer.dni,
      address: customer.address,
      avatar: customer.avatar || null,
      loginDiscountUsed: customer.loginDiscountUsed,
      discountJustApplied,
      token: generateToken(customer._id, 'customer')
    });
  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({ message: 'Error al verificar código' });
  }
});

// ────────────────────────────────────────────────
// @route POST /api/customers/resend-code
// @desc  Reenvía un nuevo código si expiró el anterior
// @access Public
// ────────────────────────────────────────────────
router.post('/resend-code', resendLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    const cleanEmail = email.toLowerCase().trim();

    const customer = await Customer.findOne({ email: cleanEmail });
    if (!customer) {
      return res.status(404).json({ message: 'Cuenta no encontrada' });
    }

    if (customer.isVerified) {
      return res.status(400).json({ message: 'La cuenta ya está verificada' });
    }

    const newCode = crypto.randomInt(100000, 1000000).toString();
    customer.verificationCode = newCode;
    customer.verificationExpires = new Date(Date.now() + 15 * 60 * 1000);
    await customer.save();

    await sendVerificationEmail(cleanEmail, newCode);

    res.json({ message: 'Nuevo código enviado exitosamente' });
  } catch (error) {
    console.error('Resend code error:', error);
    res.status(500).json({ message: 'Error al reenviar código' });
  }
});

// ────────────────────────────────────────────────
// @route POST /api/customers/login
// @desc  Inicia sesión (Bloquea si la cuenta no fue verificada)
// @access Public
// ────────────────────────────────────────────────
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email y contraseña son requeridos' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const customer = await Customer.findOne({ email: cleanEmail });

    if (customer && (await customer.matchPassword(password))) {
      // Bloqueo de seguridad: si no verificó el correo, no puede ingresar
      if (!customer.isVerified) {
        return res.status(403).json({
          message: 'Tu cuenta aún no está verificada. Revisa tu email para ingresar el código.',
          unverified: true,
          email: customer.email
        });
      }

      // El descuento de bienvenida se consume con la primera compra (ver routes/orders.js)
      const discountJustApplied = !customer.loginDiscountUsed;

      customer.lastLogin = new Date();
      await customer.save();

      res.json({
        _id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        dni: customer.dni,
        address: customer.address,
        avatar: customer.avatar || null,
        ordersCount: customer.ordersCount,
        totalSpent: customer.totalSpent,
        loginDiscountUsed: customer.loginDiscountUsed,
        discountJustApplied,
        token: generateToken(customer._id, 'customer')
      });
    } else {
      res.status(401).json({ message: 'Credenciales inválidas. Verifica tu email y contraseña' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Error del servidor en login' });
  }
});

// ────────────────────────────────────────────────
// @route POST /api/customers/forgot-password
// @desc  Solicita código de recuperación de contraseña
// @access Public
// ────────────────────────────────────────────────
router.post('/forgot-password', resetLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'El email es requerido' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const customer = await Customer.findOne({ email: cleanEmail });

    // Por seguridad, siempre responder igual (no revelar si el email existe)
    if (!customer || !customer.isVerified) {
      return res.status(200).json({
        message: 'Si existe una cuenta con ese email, recibirás un código de recuperación.'
      });
    }

    // No permitir reset a cuentas de Google sin contraseña
    if (customer.googleId && !customer.password) {
      return res.status(400).json({
        message: 'Esta cuenta usa Google para iniciar sesión. Recupera el acceso desde Google.'
      });
    }

    const resetCode = crypto.randomInt(100000, 1000000).toString();
    customer.resetPasswordCode = resetCode;
    customer.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await customer.save();

    await sendPasswordResetEmail(cleanEmail, resetCode);

    res.status(200).json({
      message: 'Si existe una cuenta con ese email, recibirás un código de recuperación.',
      email: cleanEmail
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Error al procesar la solicitud de recuperación' });
  }
});

// ────────────────────────────────────────────────
// @route POST /api/customers/reset-password
// @desc  Resetea la contraseña con el código recibido por email
// @access Public
// ────────────────────────────────────────────────
router.post('/reset-password', codeAttemptLimiter, async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      return res.status(400).json({ message: 'Email, código y nueva contraseña son obligatorios' });
    }

    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        message: 'La contraseña debe tener al menos 8 caracteres, una mayúscula y un número'
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const customer = await Customer.findOne({ email: cleanEmail });

    if (!customer) {
      return res.status(404).json({ message: 'Cuenta no encontrada' });
    }

    if (!customer.resetPasswordCode || customer.resetPasswordCode !== code.trim()) {
      return res.status(400).json({ message: 'Código de recuperación incorrecto' });
    }

    if (new Date() > new Date(customer.resetPasswordExpires)) {
      return res.status(400).json({ message: 'El código ha expirado. Solicita uno nuevo.' });
    }

    // Actualizar contraseña y limpiar código de reset
    customer.password = newPassword; // Se hashea con pre('save')
    customer.resetPasswordCode = undefined;
    customer.resetPasswordExpires = undefined;
    await customer.save();

    res.status(200).json({ message: 'Contraseña actualizada con éxito. Ya podés iniciar sesión.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Error al restablecer la contraseña' });
  }
});

// ────────────────────────────────────────────────
// @route POST /api/customers/google-login
// @desc  Google ya valida el correo por su cuenta
// @access Public
// ────────────────────────────────────────────────
router.post('/google-login', async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({ message: 'Token de Google requerido' });
    }

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch (verifyError) {
      console.error('Google token verification failed:', verifyError.message);
      return res.status(401).json({ message: 'Token de Google inválido o expirado' });
    }

    const { sub: googleId, email, name, picture: avatar, email_verified } = payload;

    if (!email_verified) {
      return res.status(401).json({ message: 'La cuenta de Google no tiene el email verificado' });
    }

    let customer = await Customer.findOne({ email: email.toLowerCase() });

    if (customer) {
      customer.lastLogin = new Date();
      customer.isVerified = true; // Si entra con Google, está verificado
      if (!customer.googleId) customer.googleId = googleId;
      if (!customer.avatar && avatar) customer.avatar = avatar;
      await customer.save();
    } else {
      customer = new Customer({
        name: name || email.split('@')[0],
        email: email.toLowerCase(),
        googleId,
        avatar: avatar || null,
        isVerified: true, // Google ya validó su autenticidad
        lastLogin: new Date()
      });
      await customer.save();
    }

    res.json({
      _id: customer._id,
      name: customer.name,
      email: customer.email,
      avatar: customer.avatar,
      phone: customer.phone,
      dni: customer.dni,
      address: customer.address,
      ordersCount: customer.ordersCount,
      totalSpent: customer.totalSpent,
      loginDiscountUsed: customer.loginDiscountUsed,
      token: generateToken(customer._id, 'customer')
    });
  } catch (error) {
    console.error('Google login error:', error);
    res.status(500).json({ message: 'Error en autenticación con Google' });
  }
});

// ────────────────────────────────────────────────
// @route GET /api/customers
// @desc  Get all customers — Admin Panel
// ────────────────────────────────────────────────
router.get('/', protect, async (req, res) => {
  try {
    const customers = await Customer.find().select('-password').sort({ createdAt: -1 });
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener clientes' });
  }
});

// ────────────────────────────────────────────────
// @route GET /api/customers/stats/overview
// ────────────────────────────────────────────────
router.get('/stats/overview', protect, async (req, res) => {
  try {
    const totalCustomers = await Customer.countDocuments();
    const googleUsers = await Customer.countDocuments({ googleId: { $exists: true, $ne: null } });
    const directUsers = totalCustomers - googleUsers;

    res.json({ totalCustomers, googleUsers, directUsers });
  } catch (error) {
    res.status(500).json({ message: 'Error en estadísticas de clientes' });
  }
});

module.exports = router;
