// La URL puede verse en la app; jamás poner aquí MONGODB_URI ni contraseñas.
const BASE_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/$/, '');
let tokenDeSesion = null; // Se borra al cerrar/recargar: inicio de sesión nuevo.

export const guardarSesion = (token) => { tokenDeSesion = token; };
export const cerrarSesionApi = () => { tokenDeSesion = null; };

async function solicitar(ruta, opciones = {}) {
  if (!BASE_URL) {
    throw new Error('Falta EXPO_PUBLIC_API_URL en el archivo .env del proyecto.');
  }
  let respuesta;
  try {
    respuesta = await fetch(`${BASE_URL}${ruta}`, {
      method: opciones.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(tokenDeSesion ? { Authorization: `Bearer ${tokenDeSesion}` } : {}),
      },
      ...(opciones.body !== undefined ? { body: JSON.stringify(opciones.body) } : {}),
    });
  } catch {
    throw new Error('No fue posible contactar el servidor. Comprueba la IP, Wi-Fi y que Node.js esté encendido.');
  }
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw new Error(datos.error || `Error ${respuesta.status}`);
  return datos;
}

export const registrarUsuario = (datos) => solicitar('/api/auth/registro', { method: 'POST', body: datos });
export const iniciarSesionApi = (correo, password) => solicitar('/api/auth/login', { method: 'POST', body: { correo, password } });
export const listarProductos = () => solicitar('/api/productos');
export const agregarProducto = (datos) => solicitar('/api/productos', { method: 'POST', body: datos });
export const editarProducto = (id, datos) => solicitar(`/api/productos/${encodeURIComponent(id)}`, { method: 'PUT', body: datos });
export const borrarProducto = (id) => solicitar(`/api/productos/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const modificarStock = (id, delta) => solicitar(`/api/productos/${encodeURIComponent(id)}/stock`, { method: 'PATCH', body: { delta } });
export const enviarPedido = (items) => solicitar('/api/pedidos', { method: 'POST', body: { items } });

export const listarMisPedidos = () => solicitar('/api/pedidos');
