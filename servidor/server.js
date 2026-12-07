require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');
const { conectar, db } = require('./db');

const app = express();
app.use(cors()); // Desarrollo local: restringir orígenes para producción.
app.use(express.json({ limit: '32kb' }));
const secreto = process.env.JWT_SECRET;
if (!secreto || secreto.length < 32 || secreto.includes('REEMPLAZA')) {
  throw new Error('Configura un JWT_SECRET aleatorio de al menos 32 caracteres en servidor/.env');
}
const error = (res, codigo, mensaje) => res.status(codigo).json({ error: mensaje });
const ruta = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
const emailValido = (c) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);
const normalizar = (p) => ({ ...p, id: String(p._id), _id: undefined });
const objetoId = (texto) => ObjectId.isValid(texto) ? new ObjectId(texto) : null;

function autenticar(req, res, next) {
  const token = (req.headers.authorization || '').match(/^Bearer (.+)$/)?.[1];
  if (!token) return error(res, 401, 'Inicia sesión para continuar.');
  try { req.usuario = jwt.verify(token, secreto); next(); }
  catch { return error(res, 401, 'La sesión caducó. Inicia sesión nuevamente.'); }
}
function administrador(req, res, next) {
  if (req.usuario?.rol !== 'administrador') return error(res, 403, 'Acceso reservado al administrador.');
  next();
}
function productoValido(body) {
  const nombre = String(body?.nombre || '').trim();
  const descripcion = String(body?.descripcion || '').trim();
  const categoria = String(body?.categoria || 'General').trim();
  const unidad = String(body?.unidad || 'kg').trim();
  const precio = Number(body?.precio);
  const stock = Number(body?.stock);
  if (nombre.length < 3 || nombre.length > 100) throw Object.assign(new Error('Nombre de producto inválido.'), { status: 400 });
  if (descripcion.length > 500 || !categoria || categoria.length > 50 || !['kg', 'pza'].includes(unidad)) throw Object.assign(new Error('Descripción, categoría o unidad inválida.'), { status: 400 });
  if (!Number.isFinite(precio) || precio <= 0 || !Number.isFinite(stock) || stock < 0) throw Object.assign(new Error('Precio o existencia inválidos.'), { status: 400 });
  return { nombre, nombreClave: nombre.toLowerCase(), descripcion, categoria, unidad, precio, stock };
}

app.get('/api/health', ruta(async (req, res) => {
  await db().command({ ping: 1 });
  res.json({ ok: true, base: 'MongoDB', mensaje: 'API conectada a MongoDB Atlas' });
}));

app.post('/api/auth/registro', ruta(async (req, res) => {
  const nombre = String(req.body?.nombre || '').trim();
  const correo = String(req.body?.correo || '').trim().toLowerCase();
  const password = req.body?.password;
  if (nombre.length < 3 || nombre.length > 50 || !emailValido(correo) || correo.length > 100 || typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return error(res, 400, 'Revisa el nombre, correo y contraseña (mínimo 8 caracteres).');
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await db().collection('usuarios').insertOne({ nombre, nombreClave: nombre.toLowerCase(), correo, passwordHash, rol: 'usuario', creadoEn: new Date() });
  res.status(201).json({ mensaje: 'Usuario registrado correctamente.' });
}));

app.post('/api/auth/login', ruta(async (req, res) => {
  const correo = String(req.body?.correo || '').trim().toLowerCase();
  const password = req.body?.password;
  if (!emailValido(correo) || typeof password !== 'string') return error(res, 400, 'Correo o contraseña inválidos.');
  const usuario = await db().collection('usuarios').findOne({ correo });
  if (!usuario || !(await bcrypt.compare(password, usuario.passwordHash))) return error(res, 401, 'Correo o contraseña incorrectos.');
  const sesion = { id: String(usuario._id), rol: usuario.rol };
  const token = jwt.sign(sesion, secreto, { expiresIn: '8h' });
  res.json({ token, usuario: { id: sesion.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol } });
}));

app.get('/api/productos', ruta(async (req, res) => {
  const datos = await db().collection('productos').find({ activo: { $ne: false } }).sort({ nombre: 1 }).toArray();
  res.json(datos.map(normalizar));
}));

app.post('/api/productos', autenticar, administrador, ruta(async (req, res) => {
  const datos = productoValido(req.body);
  const resultado = await db().collection('productos').insertOne({ ...datos, activo: true, imagenClave: null, creadoEn: new Date() });
  res.status(201).json({ id: String(resultado.insertedId), mensaje: 'Producto agregado.' });
}));

app.put('/api/productos/:id', autenticar, administrador, ruta(async (req, res) => {
  const id = objetoId(req.params.id);
  if (!id) return error(res, 400, 'ID de producto inválido.');
  const datos = productoValido(req.body);
  const resultado = await db().collection('productos').updateOne({ _id: id, activo: { $ne: false } }, { $set: datos });
  if (!resultado.matchedCount) return error(res, 404, 'Producto no encontrado.');
  res.json({ mensaje: 'Producto actualizado.' });
}));

app.delete('/api/productos/:id', autenticar, administrador, ruta(async (req, res) => {
  const id = objetoId(req.params.id);
  if (!id) return error(res, 400, 'ID de producto inválido.');
  const resultado = await db().collection('productos').updateOne({ _id: id, activo: { $ne: false } }, { $set: { activo: false } });
  if (!resultado.matchedCount) return error(res, 404, 'Producto no encontrado.');
  res.json({ mensaje: 'Producto retirado del catálogo.' });
}));

app.patch('/api/productos/:id/stock', autenticar, administrador, ruta(async (req, res) => {
  const id = objetoId(req.params.id);
  const delta = Number(req.body?.delta);
  if (!id || !Number.isFinite(delta) || delta === 0 || Math.abs(delta) > 1000) return error(res, 400, 'Ajuste de stock inválido.');
  const resultado = await db().collection('productos').updateOne(
    { _id: id, activo: { $ne: false }, stock: { $gte: Math.max(0, -delta) } },
    { $inc: { stock: delta } }
  );
  if (!resultado.modifiedCount) return error(res, 409, 'No se pudo ajustar el stock (producto inexistente o existencia insuficiente).');
  res.json({ mensaje: 'Existencia actualizada.' });
}));

// El ticket usa los importes definitivos del pedido, no los del carrito.
function ticketDePedido(pedido, nombreAlternativo = 'Cliente') {
  return {
    id: String(pedido._id),
    folio: String(pedido._id).toUpperCase(),
    cliente: pedido.cliente || nombreAlternativo,
    creadoEn: pedido.creadoEn,
    estado: pedido.estado,
    productos: pedido.productos.map((p) => ({
      productoId: String(p.productoId), nombre: p.nombre, kg: p.kg,
      unidad: p.unidad || 'kg', precio: p.precio, subtotal: p.subtotal,
    })),
    total: pedido.total,
  };
}

// Cada usuario puede consultar únicamente sus propios pedidos, incluso antiguos.
app.get('/api/pedidos', autenticar, ruta(async (req, res) => {
  const usuarioId = objetoId(req.usuario.id);
  if (!usuarioId) return error(res, 401, 'Sesión inválida.');
  const usuario = await db().collection('usuarios').findOne({ _id: usuarioId }, { projection: { nombre: 1 } });
  if (!usuario) return error(res, 401, 'La cuenta ya no existe.');
  const pedidos = await db().collection('pedidos').find({ usuarioId })
    .sort({ creadoEn: -1, _id: -1 }).limit(50).toArray();
  res.set('Cache-Control', 'no-store');
  res.json(pedidos.map((p) => ticketDePedido(p, usuario.nombre)));
}));

app.post('/api/pedidos', autenticar, ruta(async (req, res) => {
  const usuarioId = objetoId(req.usuario.id);
  if (!usuarioId) return error(res, 401, 'Sesión inválida.');
  const usuario = await db().collection('usuarios').findOne({ _id: usuarioId }, { projection: { nombre: 1 } });
  if (!usuario) return error(res, 401, 'La cuenta ya no existe.');
  const items = req.body?.items;
  if (!Array.isArray(items) || items.length < 1 || items.length > 40) return error(res, 400, 'El pedido debe tener productos.');
  const vistos = new Set();
  for (const item of items) {
    if (!item || !objetoId(item.productoId) || !Number.isFinite(item.kg) || item.kg < 0.5 || (item.kg * 2) % 1 !== 0 || vistos.has(item.productoId)) {
      return error(res, 400, 'Hay productos o cantidades inválidas.');
    }
    vistos.add(item.productoId);
  }
  // La sesión de MongoDB se crea con el cliente compartido (Atlas replica set).
  const { client } = require('./db');
  const session = client.startSession();
  let respuesta;
  try {
    await session.withTransaction(async () => {
      const detalle = [];
      let total = 0;
      for (const item of items) {
        const producto = await db().collection('productos').findOneAndUpdate(
          { _id: new ObjectId(item.productoId), activo: { $ne: false }, stock: { $gte: item.kg } },
          { $inc: { stock: -item.kg } },
          { session, returnDocument: 'before' }
        );
        if (!producto) throw Object.assign(new Error('No hay inventario suficiente para uno de los productos.'), { status: 409 });
        const subtotal = Math.round(producto.precio * item.kg * 100) / 100;
        detalle.push({ productoId: producto._id, nombre: producto.nombre, kg: item.kg, unidad: producto.unidad || 'kg', precio: producto.precio, subtotal });
        total += subtotal;
      }
      total = Math.round(total * 100) / 100;
      const pedido = { usuarioId, cliente: usuario.nombre, productos: detalle, total, estado: 'pendiente', creadoEn: new Date() };
      const resultado = await db().collection('pedidos').insertOne(pedido, { session });
      respuesta = ticketDePedido({ ...pedido, _id: resultado.insertedId });
    });
  } finally { await session.endSession(); }
  res.set('Cache-Control', 'no-store');
  res.status(201).json(respuesta);
}));

app.use((err, req, res, next) => {
  if (err?.code === 11000) return error(res, 409, 'Ya existe una cuenta o producto con ese nombre o correo.');
  if (err?.status && err.status < 500) return error(res, err.status, err.message);
  console.error('Error en API:', err.message);
  return error(res, 500, 'Error interno del servidor. Revisa la terminal de Node.js.');
});

conectar()
  .then(() => app.listen(Number(process.env.PORT || 3001), '0.0.0.0', () => console.log(`Servidor MongoDB listo en puerto ${process.env.PORT || 3001}`)))
  .catch((err) => { console.error('MongoDB no conectó:', err.message); process.exit(1); });
