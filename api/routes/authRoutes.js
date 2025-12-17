const express = require('express');
const router = express.Router();
const { proteger } = require('../middleware/authMiddleware');
const {
    registrarUsuario,
    loginUsuario,
    obtenerPerfil,
    obtenerAlumnosCurso,
    obtenerPreceptorCurso,
    verificarCursoDisponible
} = require('../controllers/authController');

// Rutas públicas
router.post('/registro', registrarUsuario);
router.post('/login', loginUsuario);
router.post('/verificar-curso', verificarCursoDisponible);

// Rutas protegidas
router.get('/perfil', proteger, obtenerPerfil);
router.get('/alumnos-curso', proteger, obtenerAlumnosCurso);
router.get('/preceptor-curso', proteger, obtenerPreceptorCurso);

module.exports = router;