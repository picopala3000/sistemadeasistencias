const express = require('express');
const router = express.Router();
const { proteger } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/authMiddleware');
const {
    crearJustificativo,
    getJustificativosAlumno,
    getJustificativosCurso,
    revisarJustificativo
} = require('../controllers/justificativoController');

// Rutas para alumnos
router.post('/', proteger, authorize('alumno'), crearJustificativo);
router.get('/alumno', proteger, authorize('alumno'), getJustificativosAlumno);

// Rutas para preceptores
router.get('/curso', proteger, authorize('preceptor'), getJustificativosCurso);
router.put('/:id/revisar', proteger, authorize('preceptor'), revisarJustificativo);

module.exports = router;    