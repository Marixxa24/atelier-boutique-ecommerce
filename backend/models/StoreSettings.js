const mongoose = require('mongoose');

const hexColor = (def) => ({
  type: String,
  default: def,
  match: [/^#[0-9A-Fa-f]{6}$/, 'Color inválido (usá formato #RRGGBB)']
});

// Paleta de la tienda, editable desde el admin. Los valores por defecto son
// la paleta original de Atelier.
const themeSchema = new mongoose.Schema({
  background: hexColor('#FBF8F3'),
  surface: hexColor('#FFFFFF'),
  surfaceSoft: hexColor('#F6EFE9'),
  primary: hexColor('#382923'),
  primaryHover: hexColor('#261C18'),
  textMuted: hexColor('#7D6E65'),
  border: hexColor('#EBE0D6'),
  accent: hexColor('#BF775D'),
  alert: hexColor('#B81D24')
}, { _id: false });

const storeSettingsSchema = new mongoose.Schema({
  // Singleton — siempre un único documento
  singleton: { type: Boolean, default: true, unique: true },

  // Logística
  freeShippingThreshold: { type: Number, default: 50000 },
  flatShippingCost: { type: Number, default: 3500 },

  // Descuentos
  transferDiscountPercent: { type: Number, default: 10 },
  loginDiscountPercent: { type: Number, default: 5 },

  // Datos de contacto y tienda
  storeName: { type: String, default: 'ATELIER Boutique' },
  whatsappNumber: { type: String, default: '+54 9 11 4455-6677' },
  address: { type: String, default: 'Av. Alvear 1750, Recoleta, Buenos Aires' },

  // Colores de la marca
  theme: { type: themeSchema, default: () => ({}) }
}, { timestamps: true });

module.exports = mongoose.model('StoreSettings', storeSettingsSchema);
