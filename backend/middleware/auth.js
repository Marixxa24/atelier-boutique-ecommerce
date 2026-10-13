const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const Customer = require('../models/Customer');

/**
 * Middleware para rutas privadas del ADMIN.
 * Verifica que el token tenga role: 'admin'.
 */
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (decoded.role !== 'admin') {
        return res.status(403).json({ message: 'Acceso denegado: se requiere rol de administrador' });
      }

      req.admin = await Admin.findById(decoded.id).select('-password');
      if (!req.admin) {
        return res.status(401).json({ message: 'Administrador no encontrado' });
      }
      return next();
    } catch (error) {
      return res.status(401).json({ message: 'No autorizado, token inválido o expirado' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'No autorizado, no se proporcionó token' });
  }
};

/**
 * Middleware para rutas privadas del CLIENTE (tienda pública).
 * Verifica que el token tenga role: 'customer'.
 */
const protectCustomer = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (decoded.role !== 'customer') {
        return res.status(403).json({ message: 'Acceso denegado: se requiere sesión de cliente' });
      }

      req.customer = await Customer.findById(decoded.id).select('-password');
      if (!req.customer) {
        return res.status(401).json({ message: 'Cliente no encontrado' });
      }
      return next();
    } catch (error) {
      return res.status(401).json({ message: 'No autorizado, token inválido o expirado' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'No autorizado, no se proporcionó token' });
  }
};

module.exports = { protect, protectCustomer };
