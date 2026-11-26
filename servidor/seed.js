require('dotenv').config();
const bcrypt = require('bcryptjs');
const { conectar, db, client } = require('./db');
const ejemplos = [
  { nombre: 'Pechuga de Pollo', descripcion: 'Pechuga fresca sin hueso, ideal para asar, empanizar o a la plancha.', precio: 145, unidad: 'kg', categoria: 'Aves', stock: 38, imagenClave: 'pechuga_pollo' },
  { nombre: 'Chuleta de Puerco', descripcion: 'Chuleta de lomo con hueso, corte uniforme y jugoso.', precio: 125, unidad: 'kg', categoria: 'Cerdo', stock: 25, imagenClave: 'chuleta_puerco' },
  { nombre: 'Chorizo Artesanal', descripcion: 'Receta de la casa con chiles secos y especias, preparado diariamente.', precio: 160, unidad: 'kg', categoria: 'Embutidos', stock: 14, imagenClave: 'chorizo_artesanal' },
  { nombre: 'Arrachera Marinada', descripcion: 'Arrachera de res en nuestro marinado tradicional, lista para el asador.', precio: 340, unidad: 'kg', categoria: 'Marinados', stock: 20, imagenClave: 'arrachera_marinada' },
  { nombre: 'Ribeye', descripcion: 'Corte premium con excelente marmoleo, madurado para máxima suavidad.', precio: 480, unidad: 'kg', categoria: 'Res Premium', stock: 6, imagenClave: 'ribeye' },
];
async function main() {
  await conectar();
  for (const producto of ejemplos) {
    await db().collection('productos').updateOne(
      { nombreClave: producto.nombre.toLowerCase() },
      { $setOnInsert: { ...producto, nombreClave: producto.nombre.toLowerCase(), activo: true, creadoEn: new Date() } },
      { upsert: true }
    );
  }
  console.log('Productos de ejemplo listos en MongoDB (sin borrar modificaciones).');
  const nombre = String(process.env.ADMIN_NOMBRE || '').trim();
  const correo = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const clave = process.env.ADMIN_PASSWORD || '';
  if (nombre && correo && clave.length >= 8 && !clave.includes('REEMPLAZA')) {
    const previo = await db().collection('usuarios').findOne({ correo });
    if (previo) console.log('El correo de administrador ya existe; no se modificó su contraseña ni rol.');
    else {
      await db().collection('usuarios').insertOne({ nombre, nombreClave: nombre.toLowerCase(), correo, passwordHash: await bcrypt.hash(clave, 12), rol: 'administrador', creadoEn: new Date() });
      console.log('Cuenta administradora creada correctamente.');
    }
  } else console.log('Cuenta administradora no creada: configura ADMIN_* en servidor/.env.');
}
main().catch(e => { console.error('Error al preparar datos:', e.message); process.exitCode = 1; }).finally(()=>client.close());
