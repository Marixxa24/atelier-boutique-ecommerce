require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./config/db');


if (!process.env.JWT_SECRET || !process.env.MONGO_URI) {
  console.error(' Faltan variables de entorno obligatorias: JWT_SECRET y MONGO_URI. Revisá backend/.env (ver .env.example).');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';

// Necesario detrás de un proxy (Render, Railway, Nginx) para que el rate limit use la IP real
app.set('trust proxy', 1);

// Conectar a la Base de Datos MongoDB
connectDB();

// Middlewares
// Cabeceras de seguridad estándar (la API solo devuelve JSON)
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.disable('x-powered-by');

// CORS: en producción solo se aceptan los orígenes listados en CLIENT_URL (separados por coma)
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(cors({
  origin: allowedOrigins.length ? allowedOrigins : '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'API Atelier funcionando correctamente', 
    dbConnected: true,
    timestamp: new Date() 
  });
});

// Rutas de la API
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/payments', require('./routes/payments'));

// Manejo Global de Errores
app.use((err, req, res, next) => {
  console.error('Unhandled API error:', err);
  res.status(500).json({
    message: 'Error interno del servidor',
    ...(isProduction ? {} : { error: err.message })
  });
});

app.listen(PORT, () => {
  console.log(` Servidor Atelier API corriendo en http://localhost:${PORT}`);
});
