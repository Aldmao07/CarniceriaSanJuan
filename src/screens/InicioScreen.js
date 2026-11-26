// =============================================================================
// InicioScreen.js — Pantalla principal de bienvenida
// -----------------------------------------------------------------------------
// Muestra la portada (hero), accesos rápidos a las secciones, especialidades y
// los pilares "¿Por qué elegirnos?" del index.php heredado. Si el usuario es
// administrador, aparece el acceso al panel de inventario.
// =============================================================================

import React, { useLayoutEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ImageBackground,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, SHADOW } from '../theme/colors';
import { cerrarSesionApi } from '../api/cliente';

// Contenido estático de la portada (tomado del sitio web actual)
const ACCESOS = [
  { id: 'prod', titulo: 'Productos', icono: 'basket-outline', ruta: 'Productos' },
  { id: 'nos', titulo: 'Nosotros', icono: 'people-outline', ruta: 'Nosotros' },
  { id: 'cont', titulo: 'Contacto', icono: 'call-outline', ruta: 'InfoContacto' },
];

const ESPECIALIDADES = [
  { id: 'e1', titulo: 'Cortes Premium', texto: 'Ribeye, New York, Arrachera y Tomahawk con el mejor marmoleo.', icono: 'flame-outline' },
  { id: 'e2', titulo: 'Carnes Marinadas', texto: 'Recetas tradicionales preparadas a diario, listas para asar.', icono: 'leaf-outline' },
  { id: 'e3', titulo: 'De Temporada', texto: 'Chorizos gourmet y embutidos artesanales de la casa.', icono: 'star-outline' },
];

const PILARES = [
  { id: 'p1', titulo: 'Calidad Garantizada', icono: 'ribbon-outline' },
  { id: 'p2', titulo: 'Cortes Frescos Diario', icono: 'time-outline' },
  { id: 'p3', titulo: 'Atención Personalizada', icono: 'cut-outline' },
  { id: 'p4', titulo: 'Precios Justos', icono: 'pricetag-outline' },
];

export default function InicioScreen({ navigation, route }) {
  // Parámetros que llegan desde LoginScreen. Si vienen vacíos, es un invitado.
  // TODO: Leer usuario y rol desde un AuthContext global en lugar de route.params.
  const { nombreUsuario, rol } = route.params ?? {};
  const esAdmin = rol === 'administrador';

  // useLayoutEffect: se ejecuta ANTES de pintar la pantalla; ideal para configurar
  // el header de navegación (botón de cerrar sesión) sin parpadeo visual.
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={cerrarSesion} style={{ paddingHorizontal: SPACING.sm }}>
          <Ionicons name={nombreUsuario ? 'log-out-outline' : 'log-in-outline'} size={24} color="#fff" />
        </TouchableOpacity>
      ),
    });
  }, [navigation, nombreUsuario]);

  const cerrarSesion = () => {
    if (!nombreUsuario) {
      cerrarSesionApi();
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
      return;
    }
    if (typeof window !== 'undefined' && window.confirm) {
      if (window.confirm('¿Deseas cerrar sesión?')) {
        cerrarSesionApi();
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
      }
      return;
    }
    Alert.alert('Cerrar sesión', '¿Deseas salir de tu cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        // TODO: Invalidar token en el servidor (POST /api/auth/logout) y limpiar SecureStore.
        onPress: () => { cerrarSesionApi(); navigation.reset({ index: 0, routes: [{ name: 'Login' }] }); },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* ---------- Hero con imagen del sitio heredado ---------- */}
        <ImageBackground source={require('../../assets/hero.png')} style={styles.hero} resizeMode="cover">
          <View style={styles.heroOverlay}>
            <Text style={styles.heroEtiqueta}>— TRADICIÓN EN AGUASCALIENTES</Text>
            <Text style={styles.heroTitulo}>
              {nombreUsuario ? `¡Hola, ${nombreUsuario}!` : 'Carnicería San Juan'}
            </Text>
            <Text style={styles.heroTexto}>
              Tradición y calidad en cada corte desde 1998. Carne fresca, marinados artesanales y servicio de primera.
            </Text>
            <TouchableOpacity style={styles.heroBoton} onPress={() => navigation.navigate('Productos')}>
              <Text style={styles.heroBotonTexto}>Ver productos</Text>
              <Ionicons name="arrow-forward" size={18} color={COLORS.texto} />
            </TouchableOpacity>
          </View>
        </ImageBackground>

        <View style={styles.cuerpo}>
          {/* ---------- Acceso de administrador (solo rol administrador) ---------- */}
          {esAdmin && (
            <TouchableOpacity
              style={styles.adminBanner}
              onPress={() => navigation.navigate('AdminInventario')}
              activeOpacity={0.85}
            >
              <Ionicons name="shield-checkmark" size={26} color={COLORS.acento} />
              <View style={{ flex: 1 }}>
                <Text style={styles.adminTitulo}>Panel de inventario</Text>
                <Text style={styles.adminTexto}>Altas, bajas y cambios de productos</Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color="#fff" />
            </TouchableOpacity>
          )}

          {/* ---------- Accesos rápidos ---------- */}
          <View style={styles.accesos}>
            {ACCESOS.map((a) => (
              <TouchableOpacity key={a.id} style={styles.acceso} onPress={() => navigation.navigate(a.ruta)}>
                <View style={styles.accesoIcono}>
                  <Ionicons name={a.icono} size={24} color={COLORS.primario} />
                </View>
                <Text style={styles.accesoTexto}>{a.titulo}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ---------- Especialidades (carrusel horizontal) ---------- */}
          <Text style={styles.seccionEtiqueta}>NUESTRO SURTIDO</Text>
          <Text style={styles.seccionTitulo}>Nuestras especialidades</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carrusel}>
            {ESPECIALIDADES.map((e) => (
              <View key={e.id} style={styles.especialidad}>
                <Ionicons name={e.icono} size={28} color={COLORS.acento} />
                <Text style={styles.especialidadTitulo}>{e.titulo}</Text>
                <Text style={styles.especialidadTexto}>{e.texto}</Text>
              </View>
            ))}
          </ScrollView>

          {/* ---------- ¿Por qué elegirnos? (cuadrícula 2x2) ---------- */}
          <Text style={styles.seccionEtiqueta}>VALOR RECONOCIDO</Text>
          <Text style={styles.seccionTitulo}>¿Por qué elegirnos?</Text>
          <View style={styles.grid}>
            {PILARES.map((p) => (
              <View key={p.id} style={styles.pilar}>
                <Ionicons name={p.icono} size={24} color={COLORS.primario} />
                <Text style={styles.pilarTexto}>{p.titulo}</Text>
              </View>
            ))}
          </View>

          {/* ---------- Horario rápido ---------- */}
          <View style={styles.horario}>
            <Ionicons name="time-outline" size={22} color={COLORS.primario} />
            <View style={{ flex: 1 }}>
              <Text style={styles.horarioTitulo}>Hoy abrimos</Text>
              <Text style={styles.horarioTexto}>Lun–Sáb 7:00–20:00 · Dom 8:00–15:00</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.fondo },
  hero: { height: 340 },
  heroOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: SPACING.lg,
    backgroundColor: 'rgba(24,21,24,0.55)', // oscurece la foto para que el texto sea legible
  },
  heroEtiqueta: { color: COLORS.acento, fontSize: 12, letterSpacing: 2, fontWeight: '700' },
  heroTitulo: { color: '#fff', fontSize: 32, fontWeight: '800', marginTop: SPACING.xs },
  heroTexto: { color: '#f1ece4', fontSize: 15, marginTop: SPACING.sm, lineHeight: 21 },
  heroBoton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.acento,
    paddingVertical: 12,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.pill,
    marginTop: SPACING.md,
  },
  heroBotonTexto: { fontWeight: '700', color: COLORS.texto },
  cuerpo: { padding: SPACING.lg },
  adminBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.primario,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOW,
  },
  adminTitulo: { color: '#fff', fontWeight: '800', fontSize: 16 },
  adminTexto: { color: '#f1d9c0', fontSize: 13 },
  accesos: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.lg },
  acceso: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: COLORS.superficie,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    marginHorizontal: SPACING.xs,
    ...SHADOW,
  },
  accesoIcono: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.fondo,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs,
  },
  accesoTexto: { fontWeight: '600', color: COLORS.texto },
  seccionEtiqueta: { color: COLORS.acento, fontSize: 12, letterSpacing: 2, fontWeight: '700', marginTop: SPACING.sm },
  seccionTitulo: { fontSize: 22, fontWeight: '800', color: COLORS.texto, marginBottom: SPACING.md },
  carrusel: { paddingBottom: SPACING.lg, gap: SPACING.md },
  especialidad: {
    width: 220,
    backgroundColor: COLORS.superficie,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primario,
    ...SHADOW,
  },
  especialidadTitulo: { fontWeight: '800', fontSize: 16, color: COLORS.texto, marginTop: SPACING.sm },
  especialidadTexto: { color: COLORS.textoSecundario, marginTop: SPACING.xs, lineHeight: 19 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  pilar: {
    width: '48%',
    backgroundColor: COLORS.superficie,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    alignItems: 'flex-start',
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borde,
  },
  pilarTexto: { fontWeight: '700', color: COLORS.texto },
  horario: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: '#F3E6D3',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.sm,
  },
  horarioTitulo: { fontWeight: '800', color: COLORS.primario },
  horarioTexto: { color: COLORS.texto },
});
