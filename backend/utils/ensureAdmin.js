const Admin = require('../models/Admin');

/**
 * Crea el usuario administrador al arrancar si se definieron ADMIN_EMAIL y ADMIN_PASSWORD
 * y todavía no existe un admin con ese email. No modifica un admin existente.
 * Pensado para el primer arranque en producción (base vacía) sin correr el seed de ejemplo.
 */
const ensureAdmin = async () => {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password) return;

  if (password.length < 8) {
    console.error(' ADMIN_PASSWORD debe tener al menos 8 caracteres: no se creó el admin.');
    return;
  }

  try {
    const exists = await Admin.findOne({ email });
    if (exists) return;
    await Admin.create({ email, password, name: process.env.ADMIN_NAME || 'Administración' });
    console.log(` Admin creado: ${email}`);
  } catch (error) {
    console.error(` No se pudo crear el admin: ${error.message}`);
  }
};

module.exports = ensureAdmin;
