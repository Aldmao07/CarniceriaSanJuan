// =============================================================================
// NosotrosScreen.js — Historia, misión, visión y valores
// -----------------------------------------------------------------------------
// Sección informativa con ScrollView. El contenido proviene de nosotros.html
// del sitio heredado. Es estático, por eso no requiere hooks de estado.
// =============================================================================

import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, SHADOW } from '../theme/colors';

// TODO: Cuando exista el módulo "Información del Negocio" en el backend,
//       obtener estos textos con GET a MongoDB (ej. /api/negocio/nosotros)
//       para que el administrador pueda editarlos sin publicar una nueva versión de la app.
const VALORES = [
  { id: 'v1', titulo: 'Calidad', texto: 'Selección minuciosa para que solo lo mejor llegue a su hogar.', icono: 'ribbon-outline' },
  { id: 'v2', titulo: 'Frescura', texto: 'Procesamiento diario riguroso para mantener sabor y textura.', icono: 'snow-outline' },
  { id: 'v3', titulo: 'Honestidad', texto: 'Pesos exactos y transparencia en precios y procedencia.', icono: 'scale-outline' },
  { id: 'v4', titulo: 'Servicio', texto: 'Atención cercana y familiar que entiende sus preferencias.', icono: 'heart-outline' },
];

const CIFRAS = [
  { id: 'c1', valor: '1998', etiqueta: 'Año de fundación' },
  { id: 'c2', valor: '25+', etiqueta: 'Años de tradición' },
  { id: 'c3', valor: '100%', etiqueta: 'Corte del día' },
];

// Subcomponente para encabezados de sección (etiqueta dorada + título)
const EncabezadoSeccion = ({ etiqueta, titulo }) => (
  <View style={styles.encabezado}>
    <Text style={styles.etiqueta}>{etiqueta}</Text>
    <Text style={styles.titulo}>{titulo}</Text>
  </View>
);

export default function NosotrosScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.contenido} showsVerticalScrollIndicator={false}>
        {/* ---------- Historia ---------- */}
        <EncabezadoSeccion etiqueta="— NUESTRAS RAÍCES" titulo="Nuestra historia" />
        <View style={styles.tarjetaHistoria}>
          <Text style={styles.historiaSub}>Fundada en 1998 por la familia Saucedo</Text>
          <Text style={styles.parrafo}>
            Nuestra historia comienza con el sueño de ofrecer un servicio de carnicería diferente en
            Aguascalientes: un lugar donde la calidad excepcional y la calidez del trato familiar se
            encontraran bajo un mismo techo. Don Andrés Saucedo y su familia iniciaron este camino
            seleccionando personalmente los mejores ganados de la región.
          </Text>
          <Text style={styles.parrafo}>
            Con los años nos hemos convertido en un referente de confianza en nuestra comunidad. Hoy
            combinamos las técnicas artesanales tradicionales con las normas más estrictas de higiene,
            asegurando la frescura absoluta en cada compra.
          </Text>
        </View>

        {/* ---------- Cifras destacadas ---------- */}
        <View style={styles.cifras}>
          {CIFRAS.map((c) => (
            <View key={c.id} style={styles.cifra}>
              <Text style={styles.cifraValor}>{c.valor}</Text>
              <Text style={styles.cifraEtiqueta}>{c.etiqueta}</Text>
            </View>
          ))}
        </View>

        {/* ---------- Misión y visión ---------- */}
        <View style={[styles.bloque, styles.bloqueMision]}>
          <View style={styles.bloqueCabecera}>
            <Ionicons name="flag-outline" size={22} color={COLORS.acento} />
            <Text style={styles.bloqueTituloClaro}>Misión</Text>
          </View>
          <Text style={styles.bloqueTextoClaro}>
            Ofrecer productos cárnicos de la más alta calidad, con un servicio cercano y personalizado,
            manteniendo la frescura diaria, la higiene impecable y un comercio honesto que nutra a las
            familias de nuestra comunidad.
          </Text>
        </View>

        <View style={styles.bloque}>
          <View style={styles.bloqueCabecera}>
            <Ionicons name="eye-outline" size={22} color={COLORS.primario} />
            <Text style={styles.bloqueTitulo}>Visión</Text>
          </View>
          <Text style={styles.bloqueTexto}>
            Ser la carnicería de confianza preferida por las familias de nuestra comunidad, reconocida por
            la excelencia de nuestros productos artesanales, la innovación en el servicio y nuestro
            compromiso con la tradición.
          </Text>
        </View>

        {/* ---------- Valores ---------- */}
        <EncabezadoSeccion etiqueta="NUESTROS PILARES" titulo="Nuestros valores" />
        {VALORES.map((v) => (
          <View key={v.id} style={styles.valor}>
            <View style={styles.valorIcono}>
              <Ionicons name={v.icono} size={22} color={COLORS.primario} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.valorTitulo}>{v.titulo}</Text>
              <Text style={styles.valorTexto}>{v.texto}</Text>
            </View>
          </View>
        ))}

        {/* ---------- Equipo ---------- */}
        <EncabezadoSeccion etiqueta="RESPALDO PROFESIONAL" titulo="Nuestro equipo" />
        <View style={styles.equipo}>
          <Ionicons name="people" size={34} color={COLORS.acento} />
          <Text style={styles.equipoTitulo}>Maestros Carniceros San Juan</Text>
          <Text style={styles.equipoTexto}>
            Profesionales apasionados del corte, listos para recomendarle el grosor y la pieza ideal para
            cada receta.
          </Text>
        </View>

        {/* Llamado a la acción */}
        <TouchableOpacity style={styles.cta} onPress={() => navigation.navigate('InfoContacto')}>
          <Text style={styles.ctaTexto}>Visítanos o contáctanos</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.fondo },
  contenido: { padding: SPACING.lg, paddingBottom: SPACING.xl },
  encabezado: { marginTop: SPACING.lg, marginBottom: SPACING.md },
  etiqueta: { color: COLORS.acento, fontSize: 12, fontWeight: '700', letterSpacing: 2 },
  titulo: { fontSize: 24, fontWeight: '800', color: COLORS.texto, marginTop: 2 },
  tarjetaHistoria: { backgroundColor: COLORS.superficie, borderRadius: RADIUS.lg, padding: SPACING.lg, ...SHADOW },
  historiaSub: { fontWeight: '800', color: COLORS.primario, marginBottom: SPACING.sm, fontSize: 16 },
  parrafo: { color: COLORS.texto, lineHeight: 22, marginBottom: SPACING.sm },
  cifras: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: SPACING.lg },
  cifra: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    marginHorizontal: SPACING.xs,
    borderRadius: RADIUS.md,
    backgroundColor: '#F3E6D3',
  },
  cifraValor: { fontSize: 24, fontWeight: '800', color: COLORS.primario },
  cifraEtiqueta: { fontSize: 12, color: COLORS.textoSecundario, textAlign: 'center' },
  bloque: {
    backgroundColor: COLORS.superficie,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borde,
  },
  bloqueMision: { backgroundColor: COLORS.primario, borderColor: COLORS.primario },
  bloqueCabecera: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  bloqueTitulo: { fontSize: 18, fontWeight: '800', color: COLORS.texto },
  bloqueTituloClaro: { fontSize: 18, fontWeight: '800', color: '#fff' },
  bloqueTexto: { color: COLORS.texto, lineHeight: 22 },
  bloqueTextoClaro: { color: '#f5e9dc', lineHeight: 22 },
  valor: {
    flexDirection: 'row',
    gap: SPACING.md,
    backgroundColor: COLORS.superficie,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    alignItems: 'center',
  },
  valorIcono: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.fondo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valorTitulo: { fontWeight: '800', color: COLORS.texto },
  valorTexto: { color: COLORS.textoSecundario, marginTop: 2, lineHeight: 19 },
  equipo: {
    alignItems: 'center',
    backgroundColor: COLORS.texto,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  equipoTitulo: { color: '#fff', fontWeight: '800', fontSize: 18, marginTop: SPACING.sm },
  equipoTexto: { color: '#cfc9c2', textAlign: 'center', marginTop: SPACING.xs, lineHeight: 20 },
  cta: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.primario,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    marginTop: SPACING.lg,
  },
  ctaTexto: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
