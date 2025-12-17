const express = require('express');
const router = express.Router();
const { proteger } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/authMiddleware');

// Proteger todas las rutas y verificar que sea alumno
router.use(proteger);
router.use(authorize('alumno'));

// Obtener asistencias del alumno
router.get('/asistencias', async (req, res) => {
    try {
        // Lógica para obtener asistencias del alumno
        res.json({
            success: true,
            asistencias: [] // Datos de ejemplo
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            mensaje: 'Error al obtener asistencias'
        });
    }
});

// Subir justificativo
router.post('/justificativos', async (req, res) => {
    try {
        // Lógica para subir justificativos
        res.json({
            success: true,
            mensaje: 'Justificativo subido exitosamente'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            mensaje: 'Error al subir justificativo'
        });
    }
});

module.exports = router;    