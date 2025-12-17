const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
    // Información Personal
    nombre: {
        type: String,
        required: [true, 'Por favor ingrese su nombre completo'],
        trim: true
    },
    email: {
        type: String,
        required: [true, 'Por favor ingrese su email'],
        unique: true,
        lowercase: true,
        match: [/^\S+@\S+\.\S+$/, 'Por favor ingrese un email válido']
    },
    dni: {
        type: String,
        required: [true, 'Por favor ingrese su DNI'],
        unique: true,
        trim: true
    },
    
    // Información Escolar
    anio: {
        type: Number,
        required: [true, 'Por favor ingrese el año'],
        min: 1,
        max: 6
    },
    division: {
        type: Number,
        required: [true, 'Por favor ingrese la división'],
        min: 1,
        max: 12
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
    
    // Código único del curso - HAZ QUE NO SEA REQUERIDO EN EL ESQUEMA
    codigoCurso: {
        type: String,
        uppercase: true,
        trim: true
    },
    
    // Preceptor asignado (para alumnos)
    preceptorAsignado: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    
    // Curso asignado (para preceptores)
    cursoAsignado: {
        codigoCurso: String,
        nombreCurso: String
    },
    
    // Seguridad
    password: {
        type: String,
        required: [true, 'Por favor ingrese una contraseña'],
        minlength: 6,
        select: true // IMPORTANTE: Cambiado a true para poder seleccionarlo en login
    },
    role: {
        type: String,
        enum: ['admin', 'preceptor', 'alumno'],
        default: 'alumno'
    },
    
    // Metadatos
    anioLectivo: {
        type: Number,
        required: true,
        default: new Date().getFullYear()
    },
    fechaRegistro: {
        type: Date,
        default: Date.now
    },
    ultimoLogin: {
        type: Date
    },
    activo: {
        type: Boolean,
        default: true
    }
});

// MIDDLEWARE PRE-SAVE CORREGIDO - SOLUCIÓN COMPLETA
UserSchema.pre('save', async function(next) {
    try {
        console.log('🔄 Pre-save middleware ejecutándose para:', this.email);
        console.log('Es nuevo usuario?', this.isNew);
        console.log('Campos modificados:', this.modifiedPaths());
        
        // IMPORTANTE: Solo generar código de curso si es un nuevo usuario
        if (this.isNew) {
            // Generar código de curso para nuevo usuario
            this.codigoCurso = this.generarCodigoCurso();
            console.log('✅ Código de curso generado para nuevo usuario:', this.codigoCurso);
            
            // Para ALUMNOS nuevos: Buscar preceptor asignado
            if (this.role === 'alumno') {
                const preceptorExistente = await mongoose.model('User').findOne({
                    role: 'preceptor',
                    'cursoAsignado.codigoCurso': this.codigoCurso,
                    anioLectivo: this.anioLectivo
                });
                
                if (preceptorExistente) {
                    this.preceptorAsignado = preceptorExistente._id;
                    console.log('✅ Preceptor asignado para alumno:', preceptorExistente.nombre);
                }
            }
            
            // Para PRECEPTORES nuevos: Validar que no haya otro preceptor
            if (this.role === 'preceptor') {
                const otroPreceptor = await mongoose.model('User').findOne({
                    role: 'preceptor',
                    'cursoAsignado.codigoCurso': this.codigoCurso,
                    anioLectivo: this.anioLectivo,
                    _id: { $ne: this._id }
                });
                
                if (otroPreceptor) {
                    console.error('❌ Ya existe preceptor en este curso:', otroPreceptor.nombre);
                    return next(new Error('Ya existe un preceptor asignado a este curso'));
                }
                
                this.cursoAsignado = {
                    codigoCurso: this.codigoCurso,
                    nombreCurso: this.getNombreCurso()
                };
                console.log('✅ Curso asignado para preceptor:', this.cursoAsignado);
            }
        } else {
            // Para usuarios existentes, solo regenerar código si campos relevantes cambiaron
            const camposRelevantes = ['anio', 'division', 'especialidad', 'turno', 'role'];
            const camposModificadosRelevantes = this.modifiedPaths().filter(campo => 
                camposRelevantes.includes(campo)
            );
            
            if (camposModificadosRelevantes.length > 0) {
                console.log('🔄 Campos relevantes modificados, regenerando código de curso...');
                this.codigoCurso = this.generarCodigoCurso();
                console.log('✅ Nuevo código de curso generado:', this.codigoCurso);
                
                // Actualizar relaciones si se cambió el curso
                if (this.role === 'alumno') {
                    // Buscar nuevo preceptor para el alumno
                    const preceptorExistente = await mongoose.model('User').findOne({
                        role: 'preceptor',
                        'cursoAsignado.codigoCurso': this.codigoCurso,
                        anioLectivo: this.anioLectivo
                    });
                    
                    this.preceptorAsignado = preceptorExistente ? preceptorExistente._id : null;
                    console.log('✅ Preceptor actualizado para alumno:', preceptorExistente?.nombre || 'No asignado');
                }
                
                if (this.role === 'preceptor') {
                    // Actualizar curso asignado para preceptor
                    this.cursoAsignado = {
                        codigoCurso: this.codigoCurso,
                        nombreCurso: this.getNombreCurso()
                    };
                    console.log('✅ Curso actualizado para preceptor:', this.cursoAsignado);
                }
            }
        }
        
        next();
    } catch (error) {
        console.error('❌ Error en pre-save middleware:', error);
        next(error);
    }
});

// Encriptar contraseña antes de guardar - MIDDLEWARE SEPARADO
UserSchema.pre('save', async function(next) {
    // Solo encriptar si la contraseña fue modificada y es un nuevo usuario
    if (!this.isModified('password') || !this.isNew) {
        return next();
    }
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        console.log('🔒 Contraseña encriptada para nuevo usuario');
        next();
    } catch (error) {
        next(error);
    }
});

// Método para generar código de curso
UserSchema.methods.generarCodigoCurso = function() {
    console.log('🔧 Generando código de curso para:', {
        anio: this.anio,
        division: this.division,
        especialidad: this.especialidad,
        turno: this.turno
    });
    
    let codigo = '';
    
    // Para 1ro y 2do: año + 'D' + división + turno
    if (this.anio <= 2) {
        const siglaTurno = this.turno === 'Mañana' ? 'M' : 'T';
        codigo = `${this.anio}D${this.division}${siglaTurno}`;
    } else {
        // Para 3ro en adelante: año + especialidad + división + turno
        const siglaEspecialidad = this.getSiglaEspecialidad(this.especialidad);
        const siglaTurno = this.turno === 'Mañana' ? 'M' : 'T';
        
        if (!siglaEspecialidad && this.anio >= 3) {
            throw new Error('Especialidad no válida para generar código de curso');
        }
        
        codigo = `${this.anio}${siglaEspecialidad}${this.division}${siglaTurno}`;
    }
    
    console.log('🔧 Código generado:', codigo);
    return codigo.toUpperCase();
};

// Método para obtener sigla de especialidad
UserSchema.methods.getSiglaEspecialidad = function(especialidad) {
    const siglas = {
        'Computación': 'C',
        'Construcciones': 'O',
        'Eléctrica': 'E',
        'Mecánica': 'M',
        'Electrónica': 'L',
        'Química': 'Q'
    };
    return siglas[especialidad] || '';
};

// Método para obtener nombre completo del curso
UserSchema.methods.getNombreCurso = function() {
    let nombre = `${this.anio}° año`;
    
    if (this.anio <= 2) {
        nombre += `, División ${this.division}`;
    } else {
        if (this.especialidad) {
            nombre += ` ${this.especialidad}`;
        }
        nombre += `, ${this.division}° División`;
    }
    
    nombre += ` (${this.turno})`;
    
    return nombre;
};

// Método para comparar contraseñas
UserSchema.methods.compararPassword = async function(passwordIngresada) {
    try {
        return await bcrypt.compare(passwordIngresada, this.password);
    } catch (error) {
        console.error('Error comparando password:', error);
        return false;
    }
};

module.exports = mongoose.model('User', UserSchema);