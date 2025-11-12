// routes/fileRoutes.js - Rutas para manejo de archivos
const express = require('express');
const router = express.Router();
const fileController = require('../controllers/fileController');
const authMiddleware = require('../middleware/authMiddleware');

// Todas las rutas de archivos requieren autenticación
router.post('/upload', authMiddleware, fileController.uploadFile);
router.get('/', authMiddleware, fileController.listFiles);
router.get('/:filename', authMiddleware, fileController.getFile);
router.delete('/:filename', authMiddleware, fileController.deleteFile);

module.exports = router;