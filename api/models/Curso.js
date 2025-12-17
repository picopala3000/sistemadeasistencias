const mongoose = require('mongoose');

const CursoSchema = new mongoose.Schema({
    codigo: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true
    },
    nombre: {
        type: String,
        required: true
    },
    anio: {
        type: Number,
        required: true,
        min: 1,
        max: 6
    },
    division: {
        type: String,
        required: true
    },
    especialidad: {
        type: String,
        enum: ['', 'Computación', 'Construcciones', 'Eléctrica', 'Mecánica', 'Electrónica', 'Química'],
        default: ''
    },
    turno: {
        type: String,
        enum: ['Mañana', 'Tarde'],
        default: 'Mañana'
    },
    preceptor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    preceptorNombre: String,
    cantidadAlumnos: {
        type: Number,
        default: 0,
        min: 0,
        max: 40
    },
    anioLectivo: {
        type: Number,
        required: true
    },
    horario: {
        type: String
    },
    aula: {
        type: String
    },
    activo: {
        type: Boolean,
        default: true
    },
    fechaCreacion: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Índice compuesto para búsquedas eficientes
CursoSchema.index({ codigo: 1, anioLectivo: 1 }, { unique: true });
CursoSchema.index({ anio: 1, division: 1, especialidad: 1, turno: 1, anioLectivo: 1 });

module.exports = mongoose.model('Curso', CursoSchema);