const jwt = require('jsonwebtoken');

/**
 * Genera un JWT firmado con rol diferenciado para admin o customer.
 * @param {string} id - MongoDB _id del usuario
 * @param {'admin'|'customer'} role - Rol del usuario
 * @param {string} expiresIn - Tiempo de expiración (default: '7d' admin / '30d' customer)
 */
const generateToken = (id, role = 'customer', expiresIn) => {
  const expiry = expiresIn || (role === 'admin' ? '7d' : '30d');
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET,
    { expiresIn: expiry }
  );
};

module.exports = generateToken;
