const User = require('../models/User');
const Curso = require('../models/Curso');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// ========== FUNCIONES AUXILIARES ==========
const generarToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'secreto_temporal', {
        expiresIn: '30d'
    });
};

// Generar código de curso temporal (para validaciones)
const generarCodigoCursoTemporal = (anio, division, especialidad, turno) => {
    // Convertir división a número
    const divisionNum = parseInt(division);
    
    // Para 1ro y 2do: año + D + división + turno
    if (anio <= 2) {
        const siglaTurno = turno === 'Mañana' ? 'M' : 'T';
        return `${anio}D${divisionNum}${siglaTurno}`;
    }
    
    // Para 3ro a 6to: año + especialidad + división + turno
    const siglas = {
        'Computación': 'C',
        'Construcciones': 'O',
        'Eléctrica': 'E',
        'Mecánica': 'M',
        'Electrónica': 'L',
        'Química': 'Q'
    };
    
    const siglaEspecialidad = siglas[especialidad] || '';
    const siglaTurno = turno === 'Mañana' ? 'M' : 'T';
    
    return `${anio}${siglaEspecialidad}${divisionNum}${siglaTurno}`;
};

// Validaciones específicas para la escuela
const validarEstructuraEscolar = (anio, division, especialidad) => {
    // Convertir a números
    const anioNum = parseInt(anio);
    const divisionNum = parseInt(division);
    
    // Validar año (1-6)
    if (anioNum < 1 || anioNum > 6) {
        return { valido: false, mensaje: 'El año debe estar entre 1 y 6' };
    }
    
    // Validar divisiones según el año
    if (anioNum <= 2) {
        // 1ro y 2do: divisiones 1-12
        if (isNaN(divisionNum) || divisionNum < 1 || divisionNum > 12) {
            return { valido: false, mensaje: 'Para 1° y 2° año, la división debe ser un número entre 1 y 12' };
        }
        
        // No debe tener especialidad en 1ro y 2do
        if (especialidad && especialidad !== '') {
            return { valido: false, mensaje: '1° y 2° año no tienen especialidad' };
        }
        
    } else {
        // 3ro a 6to: divisiones 1-2 (excepto Eléctrica solo 1)
        if (isNaN(divisionNum)) {
            return { valido: false, mensaje: 'La división debe ser un número' };
        }
        
        if (especialidad === 'Eléctrica') {
            // Eléctrica solo tiene 1 división
            if (divisionNum !== 1) {
                return { valido: false, mensaje: 'La especialidad Eléctrica solo tiene 1° división' };
            }
        } else {
            // Otras especialidades tienen divisiones 1 y 2
            if (divisionNum < 1 || divisionNum > 2) {
                return { valido: false, mensaje: 'Para 3° a 6° año, la división debe ser 1 o 2' };
            }
        }
        
        // Validar que tenga especialidad
        if (!especialidad || especialidad === '') {
            return { valido: false, mensaje: 'A partir de 3° año debe seleccionar una especialidad' };
        }
    }
    
    return { valido: true };
};

// ========== CONTROLADORES ==========

// Registrar usuario - VERSIÓN SIMPLIFICADA
const registrarUsuario = async (req, res) => {
    try {
        console.log('📝 Datos recibidos para registro:', req.body);
        
        const { 
            nombre, 
            email, 
            dni, 
            anio, 
            division, 
            especialidad, 
            turno, 
            password, 
            role, 
            anioLectivo 
        } = req.body;

        // Convertir tipos
        const usuarioData = {
            nombre: nombre.trim(),
            email: email.toLowerCase().trim(),
            dni: dni.trim(),
            anio: parseInt(anio),
            division: parseInt(division), // ← IMPORTANTE: Convertir a número
            especialidad: especialidad || '',
            turno: turno || 'Mañana',
            password: password,
            role: role || 'alumno',
            anioLectivo: anioLectivo || new Date().getFullYear()
        };
        
        console.log('📝 Datos procesados:', usuarioData);

        // Validaciones básicas
        if (!nombre || !email || !dni || !anio || !division || !password) {
            return res.status(400).json({
                success: false,
                mensaje: 'Por favor complete todos los campos requeridos (*)'
            });
        }

        // Validar estructura escolar
        const validacion = validarEstructuraEscolar(parseInt(anio), division, especialidad);
        if (!validacion.valido) {
            return res.status(400).json({
                success: false,
                mensaje: validacion.mensaje
            });
        }

        // Verificar si ya existe por email o DNI
        const existeEmail = await User.findOne({ email: email.toLowerCase() });
        const existeDNI = await User.findOne({ dni: dni.trim() });
        
        if (existeEmail) {
            return res.status(400).json({
                success: false,
                mensaje: 'El email ya está registrado'
            });
        }
        
        if (existeDNI) {
            return res.status(400).json({
                success: false,
                mensaje: 'El DNI ya está registrado'
            });
        }

        // Validaciones específicas por rol
        const codigoCursoTemp = generarCodigoCursoTemporal(
            parseInt(anio), 
            division, 
            especialidad || '', 
            turno || 'Mañana'
        );

        if (role === 'preceptor') {
            // Verificar que no haya otro preceptor en el mismo curso
            const preceptorExistente = await User.findOne({
                role: 'preceptor',
                'cursoAsignado.codigoCurso': codigoCursoTemp,
                anioLectivo: anioLectivo || new Date().getFullYear()
            });
            
            if (preceptorExistente) {
                return res.status(400).json({
                    success: false,
                    mensaje: 'Ya existe un preceptor asignado a este curso'
                });
            }
        } else if (role === 'alumno') {
            // Verificar límite de alumnos en el curso (máximo 40)
            const alumnosEnCurso = await User.countDocuments({
                role: 'alumno',
                codigoCurso: codigoCursoTemp,
                anioLectivo: anioLectivo || new Date().getFullYear()
            });
            
            if (alumnosEnCurso >= 40) {
                return res.status(400).json({
                    success: false,
                    mensaje: 'El curso ha alcanzado el límite máximo de alumnos (40)'
                });
            }
        }

        // Encriptar contraseña
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // Crear usuario
        const usuario = new User({
            nombre: nombre.trim(),
            email: email.toLowerCase().trim(),
            dni: dni.trim(),
            anio: parseInt(anio),
            division: parseInt(division),
            especialidad: especialidad || '',
            turno: turno || 'Mañana',
            password: passwordHash,
            role: role || 'alumno',
            anioLectivo: anioLectivo || new Date().getFullYear()
        });

        // Guardar usuario (el middleware generará el código de curso automáticamente)
        await usuario.save();
        console.log('✅ Usuario creado con código de curso:', usuario.codigoCurso);

        // Crear o actualizar documento Curso
        try {
            const cursoData = {
                codigo: usuario.codigoCurso,
                nombre: usuario.getNombreCurso(),
                anio: usuario.anio,
                division: usuario.division.toString(),
                especialidad: usuario.especialidad || '',
                turno: usuario.turno,
                anioLectivo: usuario.anioLectivo,
                activo: true,
                fechaCreacion: new Date()
            };

            if (role === 'preceptor') {
                cursoData.preceptor = usuario._id;
                cursoData.preceptorNombre = usuario.nombre;
            }

            await Curso.findOneAndUpdate(
                { 
                    codigo: usuario.codigoCurso,
                    anioLectivo: usuario.anioLectivo 
                },
                cursoData,
                { upsert: true, new: true }
            );

            // Si es alumno, incrementar contador en Curso
            if (role === 'alumno') {
                await Curso.findOneAndUpdate(
                    { 
                        codigo: usuario.codigoCurso,
                        anioLectivo: usuario.anioLectivo 
                    },
                    { $inc: { cantidadAlumnos: 1 } }
                );
            }
        } catch (cursoError) {
            console.error('⚠️ Error al crear/actualizar curso:', cursoError);
            // No fallamos el registro por error en curso
        }

        // Generar token
        const token = generarToken(usuario._id);
        
        return res.status(201).json({
            success: true,
            mensaje: 'Usuario registrado exitosamente',
            token,
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                email: usuario.email,
                dni: usuario.dni,
                anio: usuario.anio,
                division: usuario.division,
                especialidad: usuario.especialidad,
                turno: usuario.turno,
                codigoCurso: usuario.codigoCurso,
                nombreCurso: usuario.getNombreCurso(),
                role: usuario.role,
                anioLectivo: usuario.anioLectivo,
                preceptorAsignado: usuario.preceptorAsignado,
                cursoAsignado: usuario.cursoAsignado,
                fechaRegistro: usuario.fechaRegistro
            }
        });

    } catch (error) {
        console.error('❌ Error en registro:', error);
        
        // Error de duplicado de MongoDB
        if (error.code === 11000) {
            const campo = Object.keys(error.keyPattern)[0];
            if (campo === 'email') {
                return res.status(400).json({
                    success: false,
                    mensaje: 'El email ya está registrado'
                });
            } else if (campo === 'dni') {
                return res.status(400).json({
                    success: false,
                    mensaje: 'El DNI ya está registrado'
                });
            }
        }
        
        // Error de validación del middleware (preceptor duplicado)
        if (error.message && error.message.includes('Ya existe un preceptor asignado a este curso')) {
            return res.status(400).json({
                success: false,
                mensaje: 'Ya existe un preceptor asignado a este curso'
            });
        }
        
        // Error de validación de Mongoose
        if (error.name === 'ValidationError') {
            const errores = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                mensaje: 'Error de validación',
                errores: errores.length > 0 ? errores : [error.message]
            });
        }
        
        // Error general
        return res.status(500).json({
            success: false,
            mensaje: 'Error del servidor al registrar usuario'
        });
    }
};

// Login usuario - CORREGIDO
const loginUsuario = async (req, res) => {
    try {
        console.log('🔐 Datos recibidos para login:', req.body);
        
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                mensaje: 'Por favor ingrese email y contraseña'
            });
        }

        // Buscar usuario con contraseña
        const usuario = await User.findOne({ email: email.toLowerCase() }).select('+password');
        
        if (!usuario) {
            console.log('❌ Usuario no encontrado:', email);
            return res.status(401).json({
                success: false,
                mensaje: 'Credenciales incorrectas'
            });
        }

        // Comparar contraseñas
        const esValida = await bcrypt.compare(password, usuario.password);
        
        if (!esValida) {
            console.log('❌ Contraseña incorrecta para:', email);
            return res.status(401).json({
                success: false,
                mensaje: 'Credenciales incorrectas'
            });
        }

        // CORRECCIÓN: Actualizar último login usando updateOne para evitar middleware pre-save
        await User.updateOne(
            { _id: usuario._id },
            { $set: { ultimoLogin: new Date() } }
        );

        // Generar token
        const token = generarToken(usuario._id);

        console.log('✅ Login exitoso para:', {
            email: usuario.email,
            role: usuario.role,
            curso: usuario.getNombreCurso()
        });
        
        return res.json({
            success: true,
            mensaje: 'Inicio de sesión exitoso',
            token,
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                email: usuario.email,
                dni: usuario.dni,
                anio: usuario.anio,
                division: usuario.division,
                especialidad: usuario.especialidad,
                turno: usuario.turno,
                codigoCurso: usuario.codigoCurso,
                nombreCurso: usuario.getNombreCurso(),
                role: usuario.role,
                anioLectivo: usuario.anioLectivo,
                preceptorAsignado: usuario.preceptorAsignado,
                cursoAsignado: usuario.cursoAsignado,
                fechaRegistro: usuario.fechaRegistro
            }
        });

    } catch (error) {
        console.error('❌ Error en login:', error);
        return res.status(500).json({
            success: false,
            mensaje: 'Error del servidor: ' + error.message
        });
    }
};

// Obtener perfil
const obtenerPerfil = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                mensaje: 'No autenticado'
            });
        }

        const usuario = await User.findById(req.user.id);
        
        if (!usuario) {
            return res.status(404).json({
                success: false,
                mensaje: 'Usuario no encontrado'
            });
        }

        return res.json({
            success: true,
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                email: usuario.email,
                dni: usuario.dni,
                anio: usuario.anio,
                division: usuario.division,
                especialidad: usuario.especialidad,
                turno: usuario.turno,
                codigoCurso: usuario.codigoCurso,
                nombreCurso: usuario.getNombreCurso(),
                role: usuario.role,
                anioLectivo: usuario.anioLectivo,
                preceptorAsignado: usuario.preceptorAsignado,
                cursoAsignado: usuario.cursoAsignado,
                fechaRegistro: usuario.fechaRegistro,
                ultimoLogin: usuario.ultimoLogin
            }
        });

    } catch (error) {
        console.error('❌ Error obteniendo perfil:', error);
        return res.status(500).json({
            success: false,
            mensaje: 'Error del servidor'
        });
    }
};

// Obtener alumnos de un curso (para preceptores)
const obtenerAlumnosCurso = async (req, res) => {
    try {
        const preceptor = await User.findById(req.user.id);
        
        if (!preceptor || preceptor.role !== 'preceptor') {
            return res.status(403).json({
                success: false,
                mensaje: 'Acceso denegado'
            });
        }

        const codigoCurso = preceptor.cursoAsignado?.codigoCurso || preceptor.codigoCurso;
        
        if (!codigoCurso) {
            return res.status(400).json({
                success: false,
                mensaje: 'Preceptor no tiene curso asignado'
            });
        }

        const alumnos = await User.find({
            role: 'alumno',
            codigoCurso,
            anioLectivo: preceptor.anioLectivo
        }).select('-password').sort('nombre');

        return res.json({
            success: true,
            count: alumnos.length,
            curso: {
                codigo: codigoCurso,
                nombre: preceptor.getNombreCurso()
            },
            alumnos
        });

    } catch (error) {
        console.error('❌ Error obteniendo alumnos:', error);
        return res.status(500).json({
            success: false,
            mensaje: 'Error del servidor'
        });
    }
};

// Obtener preceptor de un curso (para alumnos)
const obtenerPreceptorCurso = async (req, res) => {
    try {
        const alumno = await User.findById(req.user.id);
        
        if (!alumno || alumno.role !== 'alumno') {
            return res.status(403).json({
                success: false,
                mensaje: 'Acceso denegado'
            });
        }

        const preceptor = await User.findOne({
            role: 'preceptor',
            'cursoAsignado.codigoCurso': alumno.codigoCurso,
            anioLectivo: alumno.anioLectivo
        }).select('-password');

        if (!preceptor) {
            return res.status(404).json({
                success: false,
                mensaje: 'No hay preceptor asignado para este curso'
            });
        }

        return res.json({
            success: true,
            preceptor: {
                id: preceptor._id,
                nombre: preceptor.nombre,
                email: preceptor.email,
                cursoAsignado: preceptor.cursoAsignado
            }
        });

    } catch (error) {
        console.error('❌ Error obteniendo preceptor:', error);
        return res.status(500).json({
            success: false,
            mensaje: 'Error del servidor'
        });
    }
};

// Verificar disponibilidad de curso
const verificarCursoDisponible = async (req, res) => {
    try {
        const { anio, division, especialidad, turno, anioLectivo, role } = req.body;
        
        if (!anio || !division || !turno) {
            return res.status(400).json({
                success: false,
                mensaje: 'Faltan datos del curso'
            });
        }

        const codigoCurso = generarCodigoCursoTemporal(
            parseInt(anio),
            division,
            especialidad || '',
            turno
        );

        const anioLectivoActual = anioLectivo || new Date().getFullYear();

        // Verificar si ya existe un preceptor
        const preceptorExistente = await User.findOne({
            role: 'preceptor',
            'cursoAsignado.codigoCurso': codigoCurso,
            anioLectivo: anioLectivoActual
        });
        
        // Verificar límite de alumnos
        const alumnosEnCurso = await User.countDocuments({
            codigoCurso,
            role: 'alumno',
            anioLectivo: anioLectivoActual
        });
        
        const cupoDisponible = alumnosEnCurso < 40;
        const puedeRegistrarse = true;

        // Validaciones específicas según rol
        let mensajeValidacion = '';
        
        if (role === 'preceptor' && preceptorExistente) {
            mensajeValidacion = 'Ya existe un preceptor asignado a este curso';
        } else if (role === 'alumno' && !cupoDisponible) {
            mensajeValidacion = 'El curso ha alcanzado el límite máximo de alumnos (40)';
        }

        return res.json({
            success: true,
            curso: {
                codigo: codigoCurso,
                nombre: `${anio}° año ${especialidad ? especialidad + ' - ' : ''}${division}° División (${turno})`,
                preceptorAsignado: !!preceptorExistente,
                cupoDisponible,
                alumnosRegistrados: alumnosEnCurso,
                cupoMaximo: 40,
                puedeRegistrarse: mensajeValidacion === '',
                mensajeValidacion: mensajeValidacion || 'Curso disponible'
            }
        });

    } catch (error) {
        console.error('❌ Error verificando curso:', error);
        return res.status(500).json({
            success: false,
            mensaje: 'Error del servidor'
        });
    }
};

// ========== EXPORTACIONES ==========
module.exports = {
    registrarUsuario,
    loginUsuario,
    obtenerPerfil,
    obtenerAlumnosCurso,
    obtenerPreceptorCurso,
    verificarCursoDisponible
};