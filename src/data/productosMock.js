// =============================================================================
// productosMock.js — Datos de prueba (mock) del catálogo e inventario
// -----------------------------------------------------------------------------
// Estos datos SOLO sirven para inicializar el estado local (useState) de
// ProductosScreen y AdminInventarioScreen mientras no exista backend.
// La estructura respeta la tabla `productos` del sistema PHP/MySQL heredado
// (id, nombre, descripcion, precio, categoria, imagen) y agrega `stock` y
// `unidad`, útiles para el control de inventario.
//
// TODO: Reemplazar este arreglo por una petición GET a la API de MongoDB
//       (ej. GET /api/productos) cuando se integre el backend.
// =============================================================================

export const PRODUCTOS_MOCK = [
  {
    id: '1',
    nombre: 'Pechuga de Pollo',
    descripcion: 'Pechuga fresca sin hueso, ideal para asar, empanizar o a la plancha.',
    precio: 145.0,
    unidad: 'kg',
    categoria: 'Aves',
    stock: 38,
    imagen: require('../../assets/productos/pechuga_pollo.png'),
  },
  {
    id: '2',
    nombre: 'Chuleta de Puerco',
    descripcion: 'Chuleta de lomo con hueso, corte uniforme y jugoso.',
    precio: 125.0,
    unidad: 'kg',
    categoria: 'Cerdo',
    stock: 25,
    imagen: require('../../assets/productos/chuleta_puerco.png'),
  },
  {
    id: '3',
    nombre: 'Chorizo Artesanal',
    descripcion: 'Receta de la casa con chiles secos y especias, preparado diariamente.',
    precio: 160.0,
    unidad: 'kg',
    categoria: 'Embutidos',
    stock: 14,
    imagen: require('../../assets/productos/chorizo_artesanal.png'),
  },
  {
    id: '4',
    nombre: 'Arrachera Marinada',
    descripcion: 'Arrachera de res en nuestro marinado tradicional, lista para el asador.',
    precio: 340.0,
    unidad: 'kg',
    categoria: 'Marinados',
    stock: 20,
    imagen: require('../../assets/productos/arrachera_marinada.png'),
  },
  {
    id: '5',
    nombre: 'Ribeye',
    descripcion: 'Corte premium con excelente marmoleo, madurado para máxima suavidad.',
    precio: 480.0,
    unidad: 'kg',
    categoria: 'Res Premium',
    stock: 6,
    imagen: require('../../assets/productos/ribeye.png'),
  },
];

// Categorías disponibles para el selector del panel de administración
export const CATEGORIAS = ['Aves', 'Cerdo', 'Res Premium', 'Marinados', 'Embutidos', 'General'];

// Umbral a partir del cual se considera que un producto tiene stock bajo
export const STOCK_BAJO = 10;

// Utilidad: formatea un número como moneda mexicana (ej. 340 -> "$340.00")
export const formatoMXN = (valor) =>
  `$${Number(valor).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
