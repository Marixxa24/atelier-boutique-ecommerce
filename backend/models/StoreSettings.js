const mongoose = require('mongoose');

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
  address: { type: String, default: 'Av. Alvear 1750, Recoleta, Buenos Aires' }
}, { timestamps: true });

module.exports = mongoose.model('StoreSettings', storeSettingsSchema);
