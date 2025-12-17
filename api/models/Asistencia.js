const mongoose = require('mongoose');

const AsistenciaSchema = new mongoose.Schema({
    // Información del alumno
    alumno: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    alumnoNombre: {
        type: String,
        required: true
    },
    alumnoDNI: {
        type: String,
        required: true
    },
    curso: {
        type: String,
        required: true
    },
    nombreCurso: {
        type: String,
        required: true
    },
    
    // Información de la asistencia
    fecha: {
        type: Date,
        required: true
    },
    estado: {
        type: String,
        enum: ['puntual', 'tardio', 'ausente', 'justificado'],
        required: true
    },
    horaRegistro: {
        type: String
    },
    comentario: {
        type: String,
        trim: true
    },
    
    // Información del registro
    registradoPor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    registradoPorNombre: String,
    metodoRegistro: {
        type: String,
        enum: ['qr', 'manual'],
        required: true
    },
    
    // Relación con justificativo (si aplica)
    justificativo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Justificativo'
    },
    
    // Metadatos
    anioLectivo: {
        type: Number,
        required: true,
        default: new Date().getFullYear()
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Índices compuestos para búsquedas eficientes
AsistenciaSchema.index({ alumno: 1, fecha: 1 }, { unique: true });
AsistenciaSchema.index({ curso: 1, fecha: 1 });
AsistenciaSchema.index({ fecha: 1, estado: 1 });

module.exports = mongoose.model('Asistencia', AsistenciaSchema);