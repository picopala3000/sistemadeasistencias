const jwt = require('jsonwebtoken');
const User = require('../models/User');

const proteger = async (req, res, next) => {
    try {
        let token;

        // Verificar si hay token en los headers
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                mensaje: 'No autorizado, no hay token'
            });
        }

        // Verificar token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secreto_temporal');
        
        // Obtener usuario del token
        req.user = await User.findById(decoded.id).select('-password');
        
        if (!req.user) {
            return res.status(401).json({
                success: false,
                mensaje: 'Usuario no encontrado'
            });
        }

        next();
    } catch (error) {
        console.error('Error en middleware de autenticación:', error);
        
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                mensaje: 'Token inválido'
            });
        }
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                mensaje: 'Token expirado'
            });
        }

        return res.status(401).json({
            success: false,
            mensaje: 'No autorizado'
        });
    }
};

const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                mensaje: 'No autenticado'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                mensaje: `Acceso denegado. Rol requerido: ${roles.join(', ')}`
            });
        }

        next();
    };
};

module.exports = { proteger, authorize };