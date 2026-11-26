// =============================================================================
// colors.js — Paleta y tokens de diseño de Carnicería San Juan
// -----------------------------------------------------------------------------
// Colores tomados del sitio web heredado (css/*.css) para mantener la identidad
// visual de la marca en la app móvil: vino/guinda, crema y dorado.
// =============================================================================

export const COLORS = {
  primario: '#6B1E21',       // Guinda institucional (botones, encabezados)
  primarioOscuro: '#4E1517', // Estado "presionado" del botón primario
  acento: '#DFAA67',         // Dorado (detalles, etiquetas, precios destacados)
  fondo: '#F8F4EC',          // Crema claro (fondo general de pantallas)
  superficie: '#FFFFFF',     // Tarjetas y campos de formulario
  borde: '#EAE4DA',          // Bordes suaves y separadores
  texto: '#181518',          // Texto principal
  textoSecundario: '#73706D',// Texto de apoyo / descripciones
  peligro: '#B3261E',        // Acciones destructivas (baja de producto)
  exito: '#2E7D32',          // Confirmaciones
};

// Espaciados y radios reutilizables para que todas las pantallas sean consistentes
export const SPACING = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const RADIUS = { sm: 8, md: 12, lg: 20, pill: 999 };

// Sombra estándar multiplataforma (iOS usa shadow*, Android usa elevation)
export const SHADOW = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.08,
  shadowRadius: 8,
  elevation: 3,
};
