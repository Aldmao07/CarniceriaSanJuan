// =============================================================================
// LoginScreen.js — Inicio de sesión
// -----------------------------------------------------------------------------
// Formulario de acceso con validación local, mostrar/ocultar contraseña y
// autenticación simulada (mock). Reemplaza validar_login.php del sitio heredado.
// =============================================================================

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, SHADOW } from '../theme/colors';
import { iniciarSesionApi, guardarSesion } from '../api/cliente';

// Expresión regular sencilla para validar el formato de correo
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen({ navigation }) {
  // useState: guarda el valor de cada campo; cada cambio re-renderiza la pantalla.
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false); // alterna el ícono de "ojo"
  const [errores, setErrores] = useState({});                    // mensajes de validación por campo
  const [cargando, setCargando] = useState(false);               // deshabilita el botón mientras "envía"

  // useRef: referencia al input de contraseña para enfocarlo al presionar "siguiente"
  // en el teclado. A diferencia de useState, cambiar un ref NO provoca re-render.
  const passwordRef = useRef(null);

  // Valida los campos y devuelve true si todo es correcto
  const validar = () => {
    const nuevosErrores = {};
    if (!correo.trim()) nuevosErrores.correo = 'Ingresa tu correo electrónico.';
    else if (!REGEX_CORREO.test(correo.trim())) nuevosErrores.correo = 'El correo no tiene un formato válido.';
    if (!password) nuevosErrores.password = 'Ingresa tu contraseña.';
    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const manejarLogin = async () => {
    if (!validar()) return;
    setCargando(true);
    try {
      const { token, usuario } = await iniciarSesionApi(correo.trim().toLowerCase(), password);
      guardarSesion(token);
      navigation.reset({
        index: 0,
        routes: [{ name: 'Inicio', params: { nombreUsuario: usuario.nombre, rol: usuario.rol } }],
      });
    } catch (error) {
      if (Platform.OS === 'web') window.alert(error.message);
      else Alert.alert('No se pudo iniciar sesión', error.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* KeyboardAvoidingView evita que el teclado tape los campos en iOS */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          {/* ---------- Encabezado con marca ---------- */}
          <View style={styles.logo}>
            <Ionicons name="restaurant" size={34} color={COLORS.acento} />
          </View>
          <Text style={styles.marcaSup}>CARNICERÍA</Text>
          <Text style={styles.marca}>San Juan</Text>
          <Text style={styles.subtitulo}>Inicia sesión para hacer tus pedidos</Text>

          {/* ---------- Tarjeta del formulario ---------- */}
          <View style={styles.tarjeta}>
            {/* Campo: correo */}
            <Text style={styles.etiqueta}>Correo electrónico</Text>
            <View style={[styles.campo, errores.correo && styles.campoError]}>
              <Ionicons name="mail-outline" size={20} color={COLORS.textoSecundario} />
              <TextInput
                style={styles.input}
                placeholder="tucorreo@ejemplo.com"
                placeholderTextColor={COLORS.textoSecundario}
                value={correo}
                onChangeText={setCorreo}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
            </View>
            {errores.correo && <Text style={styles.error}>{errores.correo}</Text>}

            {/* Campo: contraseña con botón para mostrar/ocultar */}
            <Text style={styles.etiqueta}>Contraseña</Text>
            <View style={[styles.campo, errores.password && styles.campoError]}>
              <Ionicons name="lock-closed-outline" size={20} color={COLORS.textoSecundario} />
              <TextInput
                ref={passwordRef}
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={COLORS.textoSecundario}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!mostrarPassword}
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={manejarLogin}
              />
              <TouchableOpacity
                onPress={() => setMostrarPassword((v) => !v)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                <Ionicons
                  name={mostrarPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textoSecundario}
                />
              </TouchableOpacity>
            </View>
            {errores.password && <Text style={styles.error}>{errores.password}</Text>}

            {/* Recuperación de contraseña (pendiente de backend) */}
            <TouchableOpacity
              style={styles.olvido}
              onPress={() =>
                // TODO: Integrar petición POST a MongoDB aquí para enviar correo de recuperación.
                Alert.alert('Recuperar contraseña', 'Esta función estará disponible próximamente.')
              }
            >
              <Text style={styles.enlace}>¿Olvidaste tu contraseña?</Text>
            </TouchableOpacity>

            {/* Botón principal */}
            <TouchableOpacity
              style={[styles.boton, cargando && styles.botonDeshabilitado]}
              onPress={manejarLogin}
              disabled={cargando}
              activeOpacity={0.85}
            >
              {cargando ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.botonTexto}>Iniciar sesión</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Enlace a registro */}
          <View style={styles.pie}>
            <Text style={styles.pieTexto}>¿Aún no tienes cuenta? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Registro')}>
              <Text style={styles.enlace}>Regístrate</Text>
            </TouchableOpacity>
          </View>

          {/* Entrar como invitado: permite ver el catálogo sin sesión */}
          <TouchableOpacity
            onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Inicio', params: {} }] })}
          >
            <Text style={styles.invitado}>Continuar como invitado</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// -----------------------------------------------------------------------------
// Estilos
// -----------------------------------------------------------------------------
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.fondo },
  flex: { flex: 1 },
  contenido: { flexGrow: 1, justifyContent: 'center', padding: SPACING.lg },
  logo: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primario,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  marcaSup: { textAlign: 'center', letterSpacing: 4, fontSize: 12, color: COLORS.textoSecundario },
  marca: { textAlign: 'center', fontSize: 34, fontWeight: '800', color: COLORS.primario },
  subtitulo: { textAlign: 'center', color: COLORS.textoSecundario, marginTop: SPACING.xs, marginBottom: SPACING.lg },
  tarjeta: { backgroundColor: COLORS.superficie, borderRadius: RADIUS.lg, padding: SPACING.lg, ...SHADOW },
  etiqueta: { fontSize: 13, fontWeight: '600', color: COLORS.texto, marginBottom: SPACING.xs, marginTop: SPACING.sm },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borde,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.fondo,
    gap: SPACING.sm,
  },
  campoError: { borderColor: COLORS.peligro },
  input: { flex: 1, paddingVertical: Platform.OS === 'ios' ? 14 : 10, fontSize: 15, color: COLORS.texto },
  error: { color: COLORS.peligro, fontSize: 12, marginTop: SPACING.xs },
  olvido: { alignSelf: 'flex-end', marginTop: SPACING.sm },
  enlace: { color: COLORS.primario, fontWeight: '700' },
  boton: {
    backgroundColor: COLORS.primario,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  botonDeshabilitado: { opacity: 0.7 },
  botonTexto: { color: '#fff', fontSize: 16, fontWeight: '700' },
  pie: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.lg },
  pieTexto: { color: COLORS.textoSecundario },
  invitado: { textAlign: 'center', color: COLORS.textoSecundario, marginTop: SPACING.md, textDecorationLine: 'underline' },
});
