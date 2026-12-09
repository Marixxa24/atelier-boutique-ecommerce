const mongoose = require('mongoose');
const ensureAdmin = require('../utils/ensureAdmin');

const connectDB = async () => {
  try {
    // Conexión directa a la base de datos usando la variable de entorno MONGO_URI
    const conn = await mongoose.connect(process.env.MONGO_URI);
    
    // Confirmación en consola del host conectado y la base de datos activa
    console.log(` MongoDB Conectado: ${conn.connection.host} / BD: ${conn.connection.name}`);

    // Primer arranque: crea el admin desde ADMIN_EMAIL / ADMIN_PASSWORD si no existe
    await ensureAdmin();
  } catch (error) {
    // Captura fallas de red, credenciales incorrectas o restricciones de IP
    console.error(` Error al conectar a MongoDB: ${error.message}`);
    console.error(` Verifica que la variable MONGO_URI esté configurada correctamente en el archivo .env`);
    process.exit(1);
  }
};

module.exports = connectDB;
