// =============================================================================
// RegistroScreen.js — Alta de nuevos clientes
// -----------------------------------------------------------------------------
// Replica los campos de la tabla `usuarios` del sistema heredado
// (nombre_usuario, correo, password) con validación local y confirmación de
// contraseña. Reemplaza registro.html + registrar_usuario.php.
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
import { registrarUsuario } from '../api/cliente';

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Componente reutilizable para cada campo del formulario (evita repetir JSX).
// forwardRef permite que el padre enfoque el siguiente input desde el teclado.
const Campo = React.forwardRef(({ etiqueta, icono, error, derecha, ...inputProps }, ref) => (
  <View>
    <Text style={styles.etiqueta}>{etiqueta}</Text>
    <View style={[styles.campo, error && styles.campoError]}>
      <Ionicons name={icono} size={20} color={COLORS.textoSecundario} />
      <TextInput
        ref={ref}
        style={styles.input}
        placeholderTextColor={COLORS.textoSecundario}
        {...inputProps}
      />
      {derecha}
    </View>
    {error ? <Text style={styles.error}>{error}</Text> : null}
  </View>
));

export default function RegistroScreen({ navigation }) {
  // useState con un solo objeto para todo el formulario: más fácil de limpiar/enviar.
  const [form, setForm] = useState({ nombre: '', correo: '', password: '', confirmar: '' });
  const [errores, setErrores] = useState({});
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [aceptaTerminos, setAceptaTerminos] = useState(false);
  const [cargando, setCargando] = useState(false);

  // useRef: referencias para saltar al siguiente campo con la tecla "siguiente"
  const correoRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmarRef = useRef(null);

  // Actualiza un solo campo del objeto `form` conservando los demás
  const actualizar = (campo) => (valor) => setForm((prev) => ({ ...prev, [campo]: valor }));

  const validar = () => {
    const e = {};
    if (form.nombre.trim().length < 3) e.nombre = 'El nombre de usuario debe tener al menos 3 caracteres.';
    if (!REGEX_CORREO.test(form.correo.trim())) e.correo = 'Ingresa un correo válido.';
    if (form.password.length < 8) e.password = 'La contraseña debe tener al menos 8 caracteres.';
    if (form.confirmar !== form.password) e.confirmar = 'Las contraseñas no coinciden.';
    if (!aceptaTerminos) e.terminos = 'Debes aceptar el aviso de privacidad.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const manejarRegistro = async () => {
    if (!validar()) return;
    setCargando(true);
    try {
      await registrarUsuario({
        nombre: form.nombre.trim(),
        correo: form.correo.trim().toLowerCase(),
        password: form.password,
      });
      if (Platform.OS === 'web') {
        window.alert('Cuenta creada. Ahora inicia sesión.');
        navigation.navigate('Login');
      } else {
        Alert.alert('Cuenta creada', 'Ahora puedes iniciar sesión.', [
          { text: 'Continuar', onPress: () => navigation.navigate('Login') },
        ]);
      }
    } catch (error) {
      if (Platform.OS === 'web') window.alert(error.message);
      else Alert.alert('No se pudo registrar', error.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          <Text style={styles.titulo}>Crea tu cuenta</Text>
          <Text style={styles.subtitulo}>Haz pedidos y guarda tus cortes favoritos.</Text>

          <View style={styles.tarjeta}>
            <Campo
              etiqueta="Nombre de usuario"
              icono="person-outline"
              placeholder="Ej. memo_saucedo"
              value={form.nombre}
              onChangeText={actualizar('nombre')}
              autoCapitalize="none"
              maxLength={50} // límite de la columna varchar(50) heredada
              returnKeyType="next"
              onSubmitEditing={() => correoRef.current?.focus()}
              error={errores.nombre}
            />
            <Campo
              ref={correoRef}
              etiqueta="Correo electrónico"
              icono="mail-outline"
              placeholder="tucorreo@ejemplo.com"
              value={form.correo}
              onChangeText={actualizar('correo')}
              keyboardType="email-address"
              autoCapitalize="none"
              maxLength={100}
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              error={errores.correo}
            />
            <Campo
              ref={passwordRef}
              etiqueta="Contraseña"
              icono="lock-closed-outline"
              placeholder="Mínimo 8 caracteres"
              value={form.password}
              onChangeText={actualizar('password')}
              secureTextEntry={!mostrarPassword}
              autoCapitalize="none"
              returnKeyType="next"
              onSubmitEditing={() => confirmarRef.current?.focus()}
              error={errores.password}
              derecha={
                <TouchableOpacity onPress={() => setMostrarPassword((v) => !v)}>
                  <Ionicons
                    name={mostrarPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={COLORS.textoSecundario}
                  />
                </TouchableOpacity>
              }
            />
            <Campo
              ref={confirmarRef}
              etiqueta="Confirmar contraseña"
              icono="shield-checkmark-outline"
              placeholder="Repite tu contraseña"
              value={form.confirmar}
              onChangeText={actualizar('confirmar')}
              secureTextEntry={!mostrarPassword}
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={manejarRegistro}
              error={errores.confirmar}
            />

            {/* Checkbox personalizado (React Native no trae uno nativo multiplataforma) */}
            <TouchableOpacity style={styles.checkFila} onPress={() => setAceptaTerminos((v) => !v)}>
              <Ionicons
                name={aceptaTerminos ? 'checkbox' : 'square-outline'}
                size={22}
                color={aceptaTerminos ? COLORS.primario : COLORS.textoSecundario}
              />
              <Text style={styles.checkTexto}>Acepto el aviso de privacidad y los términos de uso.</Text>
            </TouchableOpacity>
            {errores.terminos ? <Text style={styles.error}>{errores.terminos}</Text> : null}

            <TouchableOpacity
              style={[styles.boton, cargando && { opacity: 0.7 }]}
              onPress={manejarRegistro}
              disabled={cargando}
              activeOpacity={0.85}
            >
              {cargando ? <ActivityIndicator color="#fff" /> : <Text style={styles.botonTexto}>Registrarme</Text>}
            </TouchableOpacity>
          </View>

          <View style={styles.pie}>
            <Text style={styles.pieTexto}>¿Ya tienes cuenta? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.enlace}>Inicia sesión</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.fondo },
  flex: { flex: 1 },
  contenido: { padding: SPACING.lg, paddingBottom: SPACING.xl },
  titulo: { fontSize: 28, fontWeight: '800', color: COLORS.primario },
  subtitulo: { color: COLORS.textoSecundario, marginTop: SPACING.xs, marginBottom: SPACING.lg },
  tarjeta: { backgroundColor: COLORS.superficie, borderRadius: RADIUS.lg, padding: SPACING.lg, ...SHADOW },
  etiqueta: { fontSize: 13, fontWeight: '600', color: COLORS.texto, marginBottom: SPACING.xs, marginTop: SPACING.md },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borde,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.fondo,
  },
  campoError: { borderColor: COLORS.peligro },
  input: { flex: 1, paddingVertical: Platform.OS === 'ios' ? 14 : 10, fontSize: 15, color: COLORS.texto },
  error: { color: COLORS.peligro, fontSize: 12, marginTop: SPACING.xs },
  checkFila: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: SPACING.lg },
  checkTexto: { flex: 1, color: COLORS.textoSecundario, fontSize: 13 },
  boton: {
    backgroundColor: COLORS.primario,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  botonTexto: { color: '#fff', fontSize: 16, fontWeight: '700' },
  pie: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.lg },
  pieTexto: { color: COLORS.textoSecundario },
  enlace: { color: COLORS.primario, fontWeight: '700' },
});
