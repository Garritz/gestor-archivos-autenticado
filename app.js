// app.js - Servidor principal de la API REST
require('dotenv').config();
const express = require('express');
const fileUpload = require('express-fileupload');
const userRoutes = require('./routes/userRoutes');
const fileRoutes = require('./routes/fileRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares globales
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuración de file-upload
app.use(fileUpload({
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB máximo
    abortOnLimit: true,
    createParentPath: true,
    useTempFiles: true,
    tempFileDir: '/tmp/'
}));

// Rutas de la API
app.use('/api/users', userRoutes);
app.use('/api/files', fileRoutes);

// Ruta de bienvenida
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'API REST - Sistema de gestión de archivos y usuarios',
        version: '1.0.0',
        endpoints: {
            users: '/api/users',
            files: '/api/files'
        }
    });
});

// Manejo de rutas no encontradas
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Ruta no encontrada',
        path: req.originalUrl
    });
});

// Manejo global de errores
app.use((err, req, res, next) => {
    console.error('Error:', err.message);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
    console.log(`Entorno: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;