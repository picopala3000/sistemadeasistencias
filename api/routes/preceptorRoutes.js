const express = require('express');
const router = express.Router();
const { proteger } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/authMiddleware');
const {
    getAlumnosCurso,
    registrarAsistencia,
    getAsistenciasCurso
} = require('../controllers/preceptorController');

// Obtener alumnos del curso del preceptor
router.get('/alumnos', proteger, authorize('preceptor'), getAlumnosCurso);

// Registrar asistencia
router.post('/asistencias', proteger, authorize('preceptor'), registrarAsistencia);

// Obtener asistencias del curso
router.get('/asistencias', proteger, authorize('preceptor'), getAsistenciasCurso);

module.exports = router;