const express = require('express');
const router = express.Router();
const Admin = require('../models/Admin');
const generateToken = require('../utils/generateToken');
const { protect } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

// Frena intentos de adivinar la contraseña del panel: 10 intentos fallidos cada 15 minutos por IP
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  message: { message: 'Demasiados intentos fallidos. Intentá de nuevo en 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false
});

// @route POST /api/auth/login
// @desc Auth admin & get token
// @access Public
router.post('/login', adminLoginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email y contraseña son requeridos' });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase().trim() });

    if (admin && (await admin.matchPassword(password))) {
      res.json({
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: 'admin',
        token: generateToken(admin._id, 'admin'),
      });
    } else {
      // Mensaje genérico — no revela si existe el email o no
      res.status(401).json({ message: 'Credenciales inválidas' });
    }
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// @route GET /api/auth/me
// @desc Get admin profile
// @access Private (Admin)
router.get('/me', protect, async (req, res) => {
  res.json(req.admin);
});

module.exports = router;
