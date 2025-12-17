const mongoose = require('mongoose');
require('dotenv').config();

async function debugPassword() {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/SistemaDeAsistencias');
        console.log('✅ Conectado a MongoDB');

        const User = require('./models/User');
        
        // Buscar tu usuario específico
        const user = await User.findOne({ 
            email: 'federicoayala600@gmail.com' 
        }).select('+password');
        
        if (!user) {
            console.log('❌ Usuario no encontrado');
            return;
        }

        console.log('\n🔍 INFORMACIÓN DEL USUARIO:');
        console.log('==========================');
        console.log(`👤 Nombre: ${user.nombre}`);
        console.log(`📧 Email: ${user.email}`);
        console.log(`🎓 Rol: ${user.role}`);
        console.log(`📅 Fecha registro: ${user.fechaRegistro}`);
        
        console.log('\n🔐 INFORMACIÓN DE CONTRASEÑA:');
        console.log('============================');
        console.log(`🔑 Hash almacenado: ${user.password}`);
        console.log(`📏 Longitud hash: ${user.password.length} caracteres`);
        
        // Verificar formato del hash
        console.log('\n🔍 ANÁLISIS DEL HASH:');
        console.log('====================');
        console.log(`✅ Empieza con $2b$: ${user.password.startsWith('$2b$')}`);
        console.log(`✅ Empieza con $2a$: ${user.password.startsWith('$2a$')}`);
        console.log(`✅ Empieza con $2y$: ${user.password.startsWith('$2y$')}`);
        
        // Mostrar estructura del hash
        const parts = user.password.split('$');
        console.log('\n🧩 ESTRUCTURA DEL HASH (partes $ separadas):');
        parts.forEach((part, i) => {
            console.log(`  ${i}. "${part}"`);
        });
        
        if (parts.length >= 4) {
            console.log(`\n📊 Versión bcrypt: ${parts[1]}`);
            console.log(`📊 Coste (rounds): ${parts[2]}`);
            console.log(`📊 Salt: ${parts[3].substring(0, 22)}...`);
        }

        await mongoose.disconnect();
        console.log('\n✅ Análisis completado');

    } catch (error) {
        console.error('❌ Error:', error);
    }
}

debugPassword();