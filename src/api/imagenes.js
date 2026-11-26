// React Native requiere rutas de imágenes estáticas en require().
const IMAGENES = {
  pechuga_pollo: require('../../assets/productos/pechuga_pollo.png'),
  chuleta_puerco: require('../../assets/productos/chuleta_puerco.png'),
  chorizo_artesanal: require('../../assets/productos/chorizo_artesanal.png'),
  arrachera_marinada: require('../../assets/productos/arrachera_marinada.png'),
  ribeye: require('../../assets/productos/ribeye.png'),
};
export const adaptarProducto = (producto) => ({
  ...producto,
  id: producto.id || producto._id,
  imagen: IMAGENES[producto.imagenClave] || null,
});
