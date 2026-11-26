// =============================================================================
// InfoContactoScreen.js — Datos de la sucursal y formulario de contacto
// -----------------------------------------------------------------------------
// ScrollView con dirección, teléfono, correo y horario (acciones nativas vía
// Linking: llamar, enviar correo, abrir mapas) y el formulario de mensajes que
// reemplaza contacto.html + guardar_mensaje.php (tabla `mensajes_contacto`).
// =============================================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Linking,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, SHADOW } from '../theme/colors';

// Datos de la sucursal (del sitio actual)
const NEGOCIO = {
  direccion: 'Calle de las Fuentes #310, Fidel Velázquez, Aguascalientes, Ags.',
  telefono: '4499123456',
  telefonoVisible: '(449) 912-3456',
  correo: 'contacto@carniceriasanjuan.com',
  horario: [
    { dias: 'Lunes a Sábado', horas: '7:00 AM – 8:00 PM' },
    { dias: 'Domingo', horas: '8:00 AM – 3:00 PM' },
  ],
};

const MAX_MENSAJE = 150; // límite de la columna `mensaje` varchar(150)

// Abre una URL nativa (tel:, mailto:, maps, WhatsApp).
// Nota: usamos openURL + try/catch en lugar de canOpenURL porque en Android 11+
// canOpenURL devuelve false si el esquema no está declarado en <queries> del manifiesto.
const abrirEnlace = async (url) => {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('No disponible', 'Tu dispositivo no puede abrir este enlace.');
  }
};

// Fila de información con ícono y acción opcional
const FilaInfo = ({ icono, titulo, valor, onPress, accion }) => (
  <TouchableOpacity style={styles.fila} onPress={onPress} disabled={!onPress} activeOpacity={0.7}>
    <View style={styles.filaIcono}>
      <Ionicons name={icono} size={22} color={COLORS.primario} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.filaTitulo}>{titulo}</Text>
      <Text style={styles.filaValor}>{valor}</Text>
    </View>
    {accion && <Text style={styles.filaAccion}>{accion}</Text>}
  </TouchableOpacity>
);

export default function InfoContactoScreen() {
  // useState: estado del formulario de contacto (mismos campos que la tabla heredada)
  const [form, setForm] = useState({ nombre: '', telefono: '', correo: '', mensaje: '' });
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  const actualizar = (campo) => (valor) => setForm((prev) => ({ ...prev, [campo]: valor }));

  // URL de mapas según plataforma (Apple Maps en iOS, Google Maps en Android)
  const urlMapa = Platform.select({
    ios: `http://maps.apple.com/?q=${encodeURIComponent(NEGOCIO.direccion)}`,
    default: `geo:0,0?q=${encodeURIComponent(NEGOCIO.direccion)}`,
  });

  const validar = () => {
    const e = {};
    if (!form.nombre.trim()) e.nombre = 'El nombre es obligatorio.';
    if (form.telefono.replace(/\D/g, '').length !== 10) e.telefono = 'Ingresa un teléfono de 10 dígitos.';
    if (form.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo)) e.correo = 'Correo no válido.';
    if (!form.mensaje.trim()) e.mensaje = 'Escribe tu mensaje.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const enviarMensaje = () => {
    if (!validar()) return;
    setEnviando(true);
    // TODO: Integrar petición POST a MongoDB aquí (ej. POST /api/mensajes-contacto
    //       con { nombre, telefono, correo, mensaje }). Estos mensajes se consultarán
    //       después desde el panel de administración (equivalente a mensajes.php).
    setTimeout(() => {
      setEnviando(false);
      setForm({ nombre: '', telefono: '', correo: '', mensaje: '' });
      Alert.alert('¡Mensaje enviado!', 'Gracias por escribirnos. Te responderemos a la brevedad.');
    }, 900);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          <Text style={styles.etiqueta}>— ESTAMOS PARA SERVIRLES</Text>
          <Text style={styles.titulo}>Contáctanos</Text>
          <Text style={styles.subtitulo}>
            Contamos con estacionamiento al frente y todas las medidas de sanidad para un servicio impecable.
          </Text>

          {/* ---------- Información de la sucursal ---------- */}
          <View style={styles.tarjeta}>
            <FilaInfo
              icono="location-outline"
              titulo="Dirección"
              valor={NEGOCIO.direccion}
              onPress={() => abrirEnlace(urlMapa)}
              accion="Mapa"
            />
            <View style={styles.separador} />
            <FilaInfo
              icono="call-outline"
              titulo="Teléfono directo"
              valor={NEGOCIO.telefonoVisible}
              onPress={() => abrirEnlace(`tel:${NEGOCIO.telefono}`)}
              accion="Llamar"
            />
            <View style={styles.separador} />
            <FilaInfo
              icono="logo-whatsapp"
              titulo="WhatsApp"
              valor="Pedidos y cotizaciones"
              onPress={() => abrirEnlace(`https://wa.me/52${NEGOCIO.telefono}`)}
              accion="Abrir"
            />
            <View style={styles.separador} />
            <FilaInfo
              icono="mail-outline"
              titulo="Correo"
              valor={NEGOCIO.correo}
              onPress={() => abrirEnlace(`mailto:${NEGOCIO.correo}`)}
              accion="Escribir"
            />
          </View>

          {/* ---------- Horario ---------- */}
          <View style={[styles.tarjeta, styles.horario]}>
            <View style={styles.horarioCabecera}>
              <Ionicons name="time-outline" size={22} color={COLORS.acento} />
              <Text style={styles.horarioTitulo}>Horario de atención</Text>
            </View>
            {NEGOCIO.horario.map((h) => (
              <View key={h.dias} style={styles.horarioFila}>
                <Text style={styles.horarioDias}>{h.dias}</Text>
                <Text style={styles.horarioHoras}>{h.horas}</Text>
              </View>
            ))}
          </View>

          {/* ---------- Formulario ---------- */}
          <Text style={[styles.titulo, { fontSize: 20, marginTop: SPACING.lg }]}>Envíanos un mensaje</Text>
          <Text style={styles.subtitulo}>¿Dudas sobre disponibilidad, pedidos para eventos o sugerencias?</Text>

          <View style={styles.tarjeta}>
            <Text style={styles.label}>Nombre completo *</Text>
            <TextInput
              style={[styles.input, errores.nombre && styles.inputError]}
              value={form.nombre}
              onChangeText={actualizar('nombre')}
              placeholder="Tu nombre"
              placeholderTextColor={COLORS.textoSecundario}
              maxLength={100}
            />
            {errores.nombre && <Text style={styles.error}>{errores.nombre}</Text>}

            <Text style={styles.label}>Teléfono de contacto *</Text>
            <TextInput
              style={[styles.input, errores.telefono && styles.inputError]}
              value={form.telefono}
              onChangeText={(t) => actualizar('telefono')(t.replace(/[^\d]/g, ''))} // solo dígitos
              placeholder="10 dígitos"
              placeholderTextColor={COLORS.textoSecundario}
              keyboardType="phone-pad"
              maxLength={10}
            />
            {errores.telefono && <Text style={styles.error}>{errores.telefono}</Text>}

            <Text style={styles.label}>Correo electrónico</Text>
            <TextInput
              style={[styles.input, errores.correo && styles.inputError]}
              value={form.correo}
              onChangeText={actualizar('correo')}
              placeholder="Opcional"
              placeholderTextColor={COLORS.textoSecundario}
              keyboardType="email-address"
              autoCapitalize="none"
              maxLength={100}
            />
            {errores.correo && <Text style={styles.error}>{errores.correo}</Text>}

            <Text style={styles.label}>Mensaje *</Text>
            <TextInput
              style={[styles.input, styles.textarea, errores.mensaje && styles.inputError]}
              value={form.mensaje}
              onChangeText={actualizar('mensaje')}
              placeholder="¿En qué podemos ayudarte?"
              placeholderTextColor={COLORS.textoSecundario}
              multiline
              maxLength={MAX_MENSAJE}
              textAlignVertical="top" // Android: el texto empieza arriba del área
            />
            <View style={styles.contadorFila}>
              {errores.mensaje ? <Text style={styles.error}>{errores.mensaje}</Text> : <View />}
              <Text style={styles.contador}>{form.mensaje.length} / {MAX_MENSAJE}</Text>
            </View>

            <TouchableOpacity
              style={[styles.boton, enviando && { opacity: 0.7 }]}
              onPress={enviarMensaje}
              disabled={enviando}
            >
              {enviando ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="send" size={18} color="#fff" />
                  <Text style={styles.botonTexto}>Enviar mensaje</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.fondo },
  contenido: { padding: SPACING.lg, paddingBottom: SPACING.xl },
  etiqueta: { color: COLORS.acento, fontSize: 12, fontWeight: '700', letterSpacing: 2 },
  titulo: { fontSize: 26, fontWeight: '800', color: COLORS.texto },
  subtitulo: { color: COLORS.textoSecundario, marginTop: SPACING.xs, marginBottom: SPACING.md, lineHeight: 20 },
  tarjeta: { backgroundColor: COLORS.superficie, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, ...SHADOW },
  fila: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.sm },
  filaIcono: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.fondo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filaTitulo: { fontSize: 12, color: COLORS.textoSecundario, fontWeight: '700', textTransform: 'uppercase' },
  filaValor: { color: COLORS.texto, fontSize: 15, marginTop: 2 },
  filaAccion: { color: COLORS.primario, fontWeight: '800' },
  separador: { height: 1, backgroundColor: COLORS.borde, marginLeft: 58 },
  horario: { backgroundColor: COLORS.texto },
  horarioCabecera: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  horarioTitulo: { color: '#fff', fontWeight: '800', fontSize: 16 },
  horarioFila: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  horarioDias: { color: '#cfc9c2' },
  horarioHoras: { color: COLORS.acento, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.texto, marginTop: SPACING.sm, marginBottom: SPACING.xs },
  input: {
    borderWidth: 1,
    borderColor: COLORS.borde,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: Platform.OS === 'ios' ? 13 : 9,
    backgroundColor: COLORS.fondo,
    fontSize: 15,
    color: COLORS.texto,
  },
  inputError: { borderColor: COLORS.peligro },
  textarea: { height: 110 },
  error: { color: COLORS.peligro, fontSize: 12, marginTop: SPACING.xs },
  contadorFila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  contador: { fontSize: 12, color: COLORS.textoSecundario, marginTop: SPACING.xs },
  boton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.primario,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    marginTop: SPACING.md,
  },
  botonTexto: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
