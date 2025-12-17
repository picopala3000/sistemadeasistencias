const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function resetPassword() {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/SistemaDeAsistencias');
        console.log('✅ Conectado a MongoDB');

        const User = require('./models/User');
        
        // Contraseña nueva
        const nuevaPassword = 'Acuariomax01';
        
        // Crear hash correcto
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(nuevaPassword, salt);
        
        console.log('\n🔐 GENERANDO NUEVO HASH:');
        console.log('========================');
        console.log(`📝 Contraseña en texto: ${nuevaPassword}`);
        console.log(`🔑 Hash generado: ${passwordHash}`);
        console.log(`📏 Longitud hash: ${passwordHash.length}`);
        
        // Actualizar usuario
        const result = await User.updateOne(
            { email: 'precemarian@gmail.com' },
            { $set: { password: passwordHash } }
        );
        
        console.log('\n✅ RESULTADO DE ACTUALIZACIÓN:');
        console.log('============================');
        console.log(`📊 Usuarios encontrados: ${result.matchedCount}`);
        console.log(`📊 Usuarios actualizados: ${result.modifiedCount}`);
        
        if (result.matchedCount === 0) {
            console.log('⚠️  Usuario no encontrado. Creando uno nuevo...');
            
            // Crear usuario si no existe
            const newUser = new User({
                nombre: 'Federico Ayala',
                email: 'federicoayala600@gmail.com',
                dni: '12345678',
                anio: 1,
                division: '1',
                especialidad: '',
                turno: 'Mañana',
                password: passwordHash,
                role: 'alumno',
                anioLectivo: 2024
            });
            
            await newUser.save();
            console.log('✅ Nuevo usuario creado');
        }
        
        await mongoose.disconnect();
        console.log('\n🎉 ¡Listo! Ahora prueba login con:');
        console.log('📧 Email: federicoayala600@gmail.com');
        console.log('🔐 Contraseña: Acuariomax01');

    } catch (error) {
        console.error('❌ Error:', error);
    }
}

resetPassword();