const express = require('express');
const mongoose = require('mongoose');
const morgan = require("morgan");
const bodyParser = require("body-parser");
require('dotenv').config();
const cors = require('cors');
const app = express();

// Importar rutas
const authRoutes = require('./routes/authRoutes');

// Middlewares
app.use(cors({
    origin: 'http://localhost:3000', // Permitir solo tu frontend
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Conexión a MongoDB local
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
  .then(() => console.log('✅ Conectado a MongoDB local'))
  .catch(err => {
      console.error('❌ Error MongoDB:', err.message);
      console.log('💡 Asegúrate de que MongoDB esté instalado y corriendo');
      console.log('💡 Ejecuta: brew services start mongodb-community (macOS)');
      console.log('💡 O: sudo systemctl start mongod (Linux)');
      console.log('💡 O: net start MongoDB (Windows)');
  });

// Rutas de API
app.use('/api/auth', authRoutes);  

// Ruta de prueba
app.get('/', (req, res) => {
    res.json({
        mensaje: 'Bienvenido al Sistema de Asistencias API',
        version: '1.0.0',
        endpoints: {
            registro: 'POST /api/auth/registro',
            login: 'POST /api/auth/login',
            perfil: 'GET /api/auth/perfil (protegido)'
        },
        baseDeDatos: 'MongoDB Local',
        estado: '🚀 Funcionando'
    });
});

// Ruta de prueba de API
app.get('/api/status', (req, res) => {
    res.json({
        success: true,
        mensaje: 'API funcionando correctamente',
        timestamp: new Date().toISOString(),
        baseDeDatos: mongoose.connection.readyState === 1 ? 'Conectada' : 'Desconectada'
    });
});

// Middleware para manejar errores 404
app.use((req, res) => {
    res.status(404).json({
        success: false,
        mensaje: `Ruta no encontrada: ${req.originalUrl}`
    });
});

// Middleware para manejar errores generales
app.use((err, req, res, next) => {
    console.error('Error general:', err.stack);
    
    res.status(err.statusCode || 500).json({
        success: false,
        mensaje: err.message || 'Error interno del servidor',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// Iniciar servidor
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    console.log(`📡 API disponible en http://localhost:${PORT}/api`);
    console.log(`🔗 Frontend: http://localhost:3000`);
    console.log(`🗄️  Base de datos: ${process.env.MONGO_URI || 'MongoDB Local'}`);
});