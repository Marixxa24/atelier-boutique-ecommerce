const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const StoreSettings = require('../models/StoreSettings');

// Helper: obtener o crear el único documento de configuración
const getOrCreateSettings = async () => {
  let settings = await StoreSettings.findOne({ singleton: true });
  if (!settings) {
    settings = await StoreSettings.create({ singleton: true });
  }
  return settings;
};

// ────────────────────────────────────────────────
// @route GET /api/settings
// @desc  Obtener configuración pública de la tienda
// @access Public
// ────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json(settings);
  } catch (error) {
    console.error('Settings GET error:', error);
    res.status(500).json({ message: 'Error al obtener configuración' });
  }
});

// ────────────────────────────────────────────────
// @route PUT /api/settings
// @desc  Actualizar configuración de la tienda — Solo admin
// @access Private (Admin)
// ────────────────────────────────────────────────
router.put('/', protect, async (req, res) => {
  try {
    const {
      freeShippingThreshold,
      flatShippingCost,
      transferDiscountPercent,
      loginDiscountPercent,
      storeName,
      whatsappNumber,
      address,
      theme
    } = req.body;

    const settings = await getOrCreateSettings();

    if (freeShippingThreshold !== undefined) settings.freeShippingThreshold = Number(freeShippingThreshold);
    if (flatShippingCost !== undefined)      settings.flatShippingCost      = Number(flatShippingCost);
    if (transferDiscountPercent !== undefined) settings.transferDiscountPercent = Number(transferDiscountPercent);
    if (loginDiscountPercent !== undefined)  settings.loginDiscountPercent  = Number(loginDiscountPercent);
    if (storeName !== undefined)             settings.storeName             = storeName.trim();
    if (whatsappNumber !== undefined)        settings.whatsappNumber        = whatsappNumber.trim();
    if (address !== undefined)               settings.address               = address.trim();

    if (theme !== undefined) {
      if (!theme || typeof theme !== 'object') {
        return res.status(400).json({ message: 'La paleta de colores es inválida' });
      }
      const allowed = Object.keys(StoreSettings.schema.path('theme').schema.paths);
      if (!settings.theme) settings.theme = {};
      for (const key of allowed) {
        if (theme[key] === undefined) continue;
        const value = String(theme[key]).trim();
        if (!/^#[0-9A-Fa-f]{6}$/.test(value)) {
          return res.status(400).json({ message: `Color inválido en "${key}": usá formato #RRGGBB` });
        }
        settings.theme[key] = value.toUpperCase();
      }
    }

    await settings.save();

    res.json({ message: 'Configuración guardada correctamente', settings });
  } catch (error) {
    console.error('Settings PUT error:', error);
    res.status(500).json({ message: 'Error al guardar configuración' });
  }
});

module.exports = router;
