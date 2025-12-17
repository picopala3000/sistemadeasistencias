const Justificativo = require('../models/Justificativo');
const Asistencia = require('../models/Asistencia');
const User = require('../models/User');

// @desc    Crear justificativo
// @route   POST /api/justificativos
// @access  Private (alumno)
exports.crearJustificativo = async (req, res) => {
    try {
        const alumnoId = req.user.id;
        const alumno = await User.findById(alumnoId);
        
        if (!alumno) {
            return res.status(404).json({
                success: false,
                mensaje: 'Alumno no encontrado'
            });
        }

        const { 
            fechaInasistencia, 
            tipo, 
            motivo, 
            descripcion,
            archivo 
        } = req.body;

        // Validar fecha de inasistencia (no puede ser futura)
        const fechaInasistenciaDate = new Date(fechaInasistencia);
        if (fechaInasistenciaDate > new Date()) {
            return res.status(400).json({
                success: false,
                mensaje: 'La fecha de inasistencia no puede ser futura'
            });
        }

        // Crear justificativo
        const justificativo = await Justificativo.create({
            alumno: alumnoId,
            alumnoNombre: alumno.nombre,
            alumnoDNI: alumno.dni,
            curso: alumno.codigoCurso,
            nombreCurso: alumno.getNombreCurso(),
            fechaInasistencia: fechaInasistenciaDate,
            tipo,
            motivo,
            descripcion,
            archivo,
            estado: 'pendiente',
            anioLectivo: alumno.anioLectivo
        });

        // Actualizar asistencia correspondiente si existe
        await Asistencia.findOneAndUpdate(
            {
                alumno: alumnoId,
                fecha: {
                    $gte: new Date(fechaInasistenciaDate.setHours(0, 0, 0, 0)),
                    $lt: new Date(fechaInasistenciaDate.setHours(23, 59, 59, 999))
                }
            },
            {
                estado: 'justificado',
                justificativo: justificativo._id
            },
            { new: true }
        );

        res.status(201).json({
            success: true,
            mensaje: 'Justificativo creado exitosamente',
            justificativo
        });

    } catch (error) {
        console.error('Error al crear justificativo:', error);
        res.status(500).json({
            success: false,
            mensaje: 'Error al crear justificativo'
        });
    }
};

// @desc    Obtener justificativos del alumno
// @route   GET /api/justificativos/alumno
// @access  Private (alumno)
exports.getJustificativosAlumno = async (req, res) => {
    try {
        const alumnoId = req.user.id;
        
        const justificativos = await Justificativo.find({ 
            alumno: alumnoId 
        }).sort({ fechaInasistencia: -1 });

        res.json({
            success: true,
            count: justificativos.length,
            justificativos
        });

    } catch (error) {
        console.error('Error al obtener justificativos:', error);
        res.status(500).json({
            success: false,
            mensaje: 'Error al obtener justificativos'
        });
    }
};

// @desc    Obtener justificativos del curso (preceptor)
// @route   GET /api/justificativos/curso
// @access  Private (preceptor)
exports.getJustificativosCurso = async (req, res) => {
    try {
        const preceptorId = req.user.id;
        const preceptor = await User.findById(preceptorId);
        
        if (!preceptor || preceptor.role !== 'preceptor') {
            return res.status(403).json({
                success: false,
                mensaje: 'Acceso denegado'
            });
        }

        const cursoCodigo = preceptor.cursoAsignado?.codigoCurso;
        
        if (!cursoCodigo) {
            return res.status(400).json({
                success: false,
                mensaje: 'Preceptor no tiene curso asignado'
            });
        }

        const justificativos = await Justificativo.find({ 
            curso: cursoCodigo,
            estado: 'pendiente'
        }).sort({ fechaSubida: -1 });

        res.json({
            success: true,
            count: justificativos.length,
            justificativos
        });

    } catch (error) {
        console.error('Error al obtener justificativos del curso:', error);
        res.status(500).json({
            success: false,
            mensaje: 'Error al obtener justificativos'
        });
    }
};

// @desc    Aprobar/rechazar justificativo
// @route   PUT /api/justificativos/:id/revisar
// @access  Private (preceptor)
exports.revisarJustificativo = async (req, res) => {
    try {
        const preceptorId = req.user.id;
        const { id } = req.params;
        const { estado, comentario } = req.body;

        if (!['aprobado', 'rechazado'].includes(estado)) {
            return res.status(400).json({
                success: false,
                mensaje: 'Estado inválido'
            });
        }

        const preceptor = await User.findById(preceptorId);
        const justificativo = await Justificativo.findById(id);

        if (!justificativo) {
            return res.status(404).json({
                success: false,
                mensaje: 'Justificativo no encontrado'
            });
        }

        // Verificar que el preceptor sea del mismo curso
        if (justificativo.curso !== preceptor.cursoAsignado?.codigoCurso) {
            return res.status(403).json({
                success: false,
                mensaje: 'No tienes permiso para revisar este justificativo'
            });
        }

        // Actualizar justificativo
        justificativo.estado = estado;
        justificativo.preceptor = preceptorId;
        justificativo.preceptorNombre = preceptor.nombre;
        justificativo.comentarioPreceptor = comentario;
        justificativo.fechaRevision = new Date();

        await justificativo.save();

        // Si es aprobado, actualizar todas las asistencias correspondientes
        if (estado === 'aprobado') {
            await Asistencia.updateMany(
                {
                    alumno: justificativo.alumno,
                    fecha: justificativo.fechaInasistencia,
                    estado: 'ausente'
                },
                {
                    estado: 'justificado',
                    justificativo: justificativo._id
                }
            );
        }

        res.json({
            success: true,
            mensaje: `Justificativo ${estado}`,
            justificativo
        });

    } catch (error) {
        console.error('Error al revisar justificativo:', error);
        res.status(500).json({
            success: false,
            mensaje: 'Error al revisar justificativo'
        });
    }
};