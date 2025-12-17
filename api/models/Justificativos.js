const mongoose = require('mongoose');

const JustificativoSchema = new mongoose.Schema({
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
    
    // Información del justificativo
    fechaInasistencia: {
        type: Date,
        required: true
    },
    tipo: {
        type: String,
        enum: ['medico', 'familiar', 'personal', 'otro'],
        required: true
    },
    motivo: {
        type: String,
        required: true,
        trim: true
    },
    descripcion: {
        type: String,
        required: true,
        trim: true
    },
    
    // Archivo adjunto
    archivo: {
        nombre: String,
        url: String,
        tipo: String,
        tamaño: Number
    },
    
    // Estado del justificativo
    estado: {
        type: String,
        enum: ['pendiente', 'aprobado', 'rechazado'],
        default: 'pendiente'
    },
    fechaSubida: {
        type: Date,
        default: Date.now
    },
    fechaRevision: Date,
    
    // Información del preceptor/revisor
    preceptor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    preceptorNombre: String,
    comentarioPreceptor: {
        type: String,
        trim: true
    },
    
    // Metadatos
    anioLectivo: {
        type: Number,
        required: true,
        default: new Date().getFullYear()
    },
    activo: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Índices para búsquedas eficientes
JustificativoSchema.index({ alumno: 1, estado: 1 });
JustificativoSchema.index({ curso: 1, estado: 1 });
JustificativoSchema.index({ fechaInasistencia: 1 });
JustificativoSchema.index({ preceptor: 1, estado: 1 });

module.exports = mongoose.model('Justificativo', JustificativoSchema);