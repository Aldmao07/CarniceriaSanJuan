// =============================================================================
// AdminInventarioScreen.js — Panel CRUD de inventario (solo administradores)
// -----------------------------------------------------------------------------
// Altas, bajas, cambios y consultas de productos adaptado a móvil:
//   • Tarjetas de resumen (total, valor de inventario, stock bajo)
//   • Búsqueda + FlatList de productos con acciones rápidas
//   • Ajuste rápido de stock (+/- 1 kg) sin abrir el formulario
//   • Modal tipo "bottom sheet" para alta/edición con validación
//   • Confirmación antes de dar de baja
// Reemplaza Altabasbajas.php del sitio heredado.
// =============================================================================

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Image,
  Modal,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, SHADOW } from '../theme/colors';
import { CATEGORIAS, STOCK_BAJO, formatoMXN } from '../data/productosMock';
import { listarProductos, agregarProducto, editarProducto, borrarProducto, modificarStock } from '../api/cliente';
import { adaptarProducto } from '../api/imagenes';

// Estado inicial (vacío) del formulario de alta
const FORM_VACIO = { nombre: '', descripcion: '', precio: '', stock: '', categoria: 'General', unidad: 'kg' };

// -----------------------------------------------------------------------------
// Fila del inventario. React.memo evita re-render si el producto no cambió.
// -----------------------------------------------------------------------------
const FilaInventario = React.memo(({ producto, onEditar, onEliminar, onAjustarStock }) => {
  const stockBajo = producto.stock <= STOCK_BAJO;
  return (
    <View style={styles.fila}>
      {producto.imagen ? (
        <Image source={producto.imagen} style={styles.miniatura} />
      ) : (
        <View style={[styles.miniatura, styles.miniaturaVacia]}>
          <Text style={styles.inicial}>{producto.nombre.charAt(0).toUpperCase()}</Text>
        </View>
      )}

      <View style={{ flex: 1 }}>
        <Text style={styles.filaNombre} numberOfLines={1}>{producto.nombre}</Text>
        <Text style={styles.filaMeta}>
          {producto.categoria} · {formatoMXN(producto.precio)}/{producto.unidad}
        </Text>

        {/* Ajuste rápido de stock */}
        <View style={styles.stockFila}>
          <TouchableOpacity style={styles.stockBtn} onPress={() => onAjustarStock(producto.id, -1)}>
            <Ionicons name="remove" size={16} color={COLORS.primario} />
          </TouchableOpacity>
          <Text style={[styles.stockValor, stockBajo && { color: COLORS.peligro }]}>
            {producto.stock} {producto.unidad}
          </Text>
          <TouchableOpacity style={styles.stockBtn} onPress={() => onAjustarStock(producto.id, 1)}>
            <Ionicons name="add" size={16} color={COLORS.primario} />
          </TouchableOpacity>
          {stockBajo && (
            <View style={styles.alerta}>
              <Ionicons name="warning" size={12} color={COLORS.peligro} />
              <Text style={styles.alertaTexto}>Bajo</Text>
            </View>
          )}
        </View>
      </View>

      {/* Acciones: editar (cambio) y eliminar (baja) */}
      <View style={styles.acciones}>
        <TouchableOpacity style={styles.accionBtn} onPress={() => onEditar(producto)} accessibilityLabel="Editar">
          <Ionicons name="create-outline" size={20} color={COLORS.primario} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.accionBtn, { backgroundColor: '#FBEAEA' }]}
          onPress={() => onEliminar(producto)}
          accessibilityLabel="Eliminar"
        >
          <Ionicons name="trash-outline" size={20} color={COLORS.peligro} />
        </TouchableOpacity>
      </View>
    </View>
  );
});

export default function AdminInventarioScreen() {
  // ---------------------------------------------------------------------------
  // Estado
  // ---------------------------------------------------------------------------
  // useState: inventario local inicializado con los datos mock.
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [soloStockBajo, setSoloStockBajo] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editandoId, setEditandoId] = useState(null); // null = alta, id = edición
  const [form, setForm] = useState(FORM_VACIO);
  const [errores, setErrores] = useState({});

  const mostrarError = (mensaje) => {
    if (Platform.OS === 'web') window.alert(mensaje);
    else Alert.alert('Error de inventario', mensaje);
  };

  const cargarInventario = useCallback(async () => {
    try {
      const datos = await listarProductos();
      setProductos(datos.map(adaptarProducto));
    } catch (error) { mostrarError(error.message); }
  }, []);

  useEffect(() => { cargarInventario(); }, [cargarInventario]);

  // ---------------------------------------------------------------------------
  // Datos derivados (useMemo: solo se recalculan cuando cambian sus dependencias)
  // ---------------------------------------------------------------------------
  const resumen = useMemo(
    () => ({
      total: productos.length,
      valor: productos.reduce((acc, p) => acc + p.precio * p.stock, 0),
      bajos: productos.filter((p) => p.stock <= STOCK_BAJO).length,
    }),
    [productos]
  );

  const productosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return productos.filter(
      (p) =>
        (!soloStockBajo || p.stock <= STOCK_BAJO) &&
        (p.nombre.toLowerCase().includes(texto) || p.categoria.toLowerCase().includes(texto))
    );
  }, [productos, busqueda, soloStockBajo]);

  // ---------------------------------------------------------------------------
  // Acciones CRUD
  // ---------------------------------------------------------------------------
  const abrirAlta = () => {
    setEditandoId(null);
    setForm(FORM_VACIO);
    setErrores({});
    setModalVisible(true);
  };

  // useCallback: referencias estables para que React.memo de FilaInventario funcione
  const abrirEdicion = useCallback((producto) => {
    setEditandoId(producto.id);
    // Los TextInput trabajan con strings, por eso convertimos números a texto
    setForm({
      nombre: producto.nombre,
      descripcion: producto.descripcion ?? '',
      precio: String(producto.precio),
      stock: String(producto.stock),
      categoria: producto.categoria,
      unidad: producto.unidad ?? 'kg',
    });
    setErrores({});
    setModalVisible(true);
  }, []);

  const confirmarBaja = useCallback((producto) => {
    const ejecutar = async () => {
      try {
        await borrarProducto(producto.id);
        await cargarInventario();
      } catch (error) { mostrarError(error.message); }
    };
    if (Platform.OS === 'web') {
      if (window.confirm(`¿Eliminar "${producto.nombre}" del inventario?`)) ejecutar();
    } else {
      Alert.alert('Dar de baja', `¿Eliminar "${producto.nombre}"?`, [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: ejecutar },
      ]);
    }
  }, [cargarInventario]);

  const ajustarStock = useCallback(async (id, delta) => {
    try {
      await modificarStock(id, delta);
      await cargarInventario();
    } catch (error) { mostrarError(error.message); }
  }, [cargarInventario]);

  const validar = () => {
    const e = {};
    const precio = parseFloat(form.precio.replace(',', '.'));
    const stock = parseFloat(form.stock.replace(',', '.'));
    if (form.nombre.trim().length < 3) e.nombre = 'Mínimo 3 caracteres.';
    // Evita duplicados por nombre (ignorando el producto que se está editando)
    else if (
      productos.some(
        (p) => p.nombre.toLowerCase() === form.nombre.trim().toLowerCase() && p.id !== editandoId
      )
    )
      e.nombre = 'Ya existe un producto con ese nombre.';
    if (isNaN(precio) || precio <= 0) e.precio = 'Precio inválido.';
    if (isNaN(stock) || stock < 0) e.stock = 'Stock inválido.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const guardar = async () => {
    if (!validar()) return;
    const datos = {
      nombre: form.nombre.trim(),
      descripcion: form.descripcion.trim(),
      precio: parseFloat(form.precio.replace(',', '.')),
      stock: parseFloat(form.stock.replace(',', '.')),
      categoria: form.categoria,
      unidad: form.unidad,
    };
    try {
      if (editandoId) await editarProducto(editandoId, datos);
      else await agregarProducto(datos);
      setModalVisible(false);
      await cargarInventario();
    } catch (error) { mostrarError(error.message); }
  };

  const actualizar = (campo) => (valor) => setForm((prev) => ({ ...prev, [campo]: valor }));

  const renderItem = useCallback(
    ({ item }) => (
      <FilaInventario
        producto={item}
        onEditar={abrirEdicion}
        onEliminar={confirmarBaja}
        onAjustarStock={ajustarStock}
      />
    ),
    [abrirEdicion, confirmarBaja, ajustarStock]
  );

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------
  const Encabezado = (
    <View>
      {/* Tarjetas de resumen */}
      <View style={styles.resumen}>
        <View style={styles.kpi}>
          <Ionicons name="layers-outline" size={20} color={COLORS.primario} />
          <Text style={styles.kpiValor}>{resumen.total}</Text>
          <Text style={styles.kpiEtiqueta}>Productos</Text>
        </View>
        <View style={styles.kpi}>
          <Ionicons name="cash-outline" size={20} color={COLORS.exito} />
          <Text style={styles.kpiValor} numberOfLines={1} adjustsFontSizeToFit>
            {formatoMXN(resumen.valor)}
          </Text>
          <Text style={styles.kpiEtiqueta}>Valor inventario</Text>
        </View>
        <TouchableOpacity
          style={[styles.kpi, soloStockBajo && styles.kpiActivo]}
          onPress={() => setSoloStockBajo((v) => !v)}
        >
          <Ionicons name="warning-outline" size={20} color={COLORS.peligro} />
          <Text style={[styles.kpiValor, { color: COLORS.peligro }]}>{resumen.bajos}</Text>
          <Text style={styles.kpiEtiqueta}>{soloStockBajo ? 'Filtrando' : 'Stock bajo'}</Text>
        </TouchableOpacity>
      </View>

      {/* Buscador */}
      <View style={styles.buscador}>
        <Ionicons name="search" size={20} color={COLORS.textoSecundario} />
        <TextInput
          style={styles.buscadorInput}
          placeholder="Buscar por nombre o categoría"
          placeholderTextColor={COLORS.textoSecundario}
          value={busqueda}
          onChangeText={setBusqueda}
        />
      </View>
      <Text style={styles.contador}>
        {productosFiltrados.length} de {productos.length} productos
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FlatList
        data={productosFiltrados}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={Encabezado}
        ListEmptyComponent={
          <View style={styles.vacio}>
            <Ionicons name="cube-outline" size={42} color={COLORS.textoSecundario} />
            <Text style={styles.vacioTexto}>No hay productos que coincidan.</Text>
          </View>
        }
        contentContainerStyle={styles.lista}
        keyboardShouldPersistTaps="handled"
      />

      {/* Botón flotante (FAB) para dar de alta */}
      <TouchableOpacity style={styles.fab} onPress={abrirAlta} activeOpacity={0.85} accessibilityLabel="Nuevo producto">
        <Ionicons name="add" size={30} color="#fff" />
      </TouchableOpacity>

      {/* ---------- Modal de alta / edición ---------- */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView
          style={styles.modalFondo}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalHoja}>
            <View style={styles.modalCabecera}>
              <Text style={styles.modalTitulo}>{editandoId ? 'Editar producto' : 'Nuevo producto'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={26} color={COLORS.texto} />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Nombre *</Text>
              <TextInput
                style={[styles.input, errores.nombre && styles.inputError]}
                value={form.nombre}
                onChangeText={actualizar('nombre')}
                placeholder="Ej. New York"
                placeholderTextColor={COLORS.textoSecundario}
                maxLength={100}
              />
              {errores.nombre && <Text style={styles.error}>{errores.nombre}</Text>}

              <Text style={styles.label}>Descripción</Text>
              <TextInput
                style={[styles.input, { height: 80 }]}
                value={form.descripcion}
                onChangeText={actualizar('descripcion')}
                placeholder="Breve descripción del corte"
                placeholderTextColor={COLORS.textoSecundario}
                multiline
                textAlignVertical="top"
                maxLength={255}
              />

              {/* Precio y stock en la misma fila */}
              <View style={styles.dosColumnas}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Precio (MXN/{form.unidad}) *</Text>
                  <TextInput
                    style={[styles.input, errores.precio && styles.inputError]}
                    value={form.precio}
                    onChangeText={actualizar('precio')}
                    placeholder="0.00"
                    placeholderTextColor={COLORS.textoSecundario}
                    keyboardType="decimal-pad"
                  />
                  {errores.precio && <Text style={styles.error}>{errores.precio}</Text>}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Stock ({form.unidad}) *</Text>
                  <TextInput
                    style={[styles.input, errores.stock && styles.inputError]}
                    value={form.stock}
                    onChangeText={actualizar('stock')}
                    placeholder="0"
                    placeholderTextColor={COLORS.textoSecundario}
                    keyboardType="decimal-pad"
                  />
                  {errores.stock && <Text style={styles.error}>{errores.stock}</Text>}
                </View>
              </View>

              {/* Unidad de venta: selector segmentado */}
              <Text style={styles.label}>Unidad de venta</Text>
              <View style={styles.segmento}>
                {['kg', 'pieza', 'paquete'].map((u) => (
                  <TouchableOpacity
                    key={u}
                    style={[styles.segmentoOpcion, form.unidad === u && styles.segmentoActivo]}
                    onPress={() => actualizar('unidad')(u)}
                  >
                    <Text style={[styles.segmentoTexto, form.unidad === u && { color: '#fff' }]}>{u}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Categoría: chips seleccionables (más cómodo que un <select> en móvil) */}
              <Text style={styles.label}>Categoría</Text>
              <View style={styles.chips}>
                {CATEGORIAS.map((c) => {
                  const activa = form.categoria === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      style={[styles.chip, activa && styles.chipActivo]}
                      onPress={() => actualizar('categoria')(c)}
                    >
                      <Text style={[styles.chipTexto, activa && { color: '#fff' }]}>{c}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity style={styles.botonGuardar} onPress={guardar} activeOpacity={0.85}>
                <Ionicons name="save-outline" size={20} color="#fff" />
                <Text style={styles.botonGuardarTexto}>
                  {editandoId ? 'Guardar cambios' : 'Dar de alta'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.fondo },
  lista: { padding: SPACING.md, paddingBottom: 110 },
  resumen: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md },
  kpi: {
    flex: 1,
    backgroundColor: COLORS.superficie,
    borderRadius: RADIUS.md,
    padding: SPACING.sm + 2,
    borderWidth: 1,
    borderColor: COLORS.borde,
  },
  kpiActivo: { borderColor: COLORS.peligro, backgroundColor: '#FDF2F2' },
  kpiValor: { fontSize: 18, fontWeight: '800', color: COLORS.texto, marginTop: 4 },
  kpiEtiqueta: { fontSize: 11, color: COLORS.textoSecundario },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.superficie,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borde,
  },
  buscadorInput: { flex: 1, paddingVertical: Platform.OS === 'ios' ? 12 : 8, fontSize: 15, color: COLORS.texto },
  contador: { color: COLORS.textoSecundario, fontSize: 12, marginVertical: SPACING.sm, marginLeft: SPACING.xs },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.superficie,
    borderRadius: RADIUS.md,
    padding: SPACING.sm + 2,
    marginBottom: SPACING.sm,
    ...SHADOW,
  },
  miniatura: { width: 64, height: 64, borderRadius: RADIUS.sm },
  miniaturaVacia: { backgroundColor: COLORS.primario, alignItems: 'center', justifyContent: 'center' },
  inicial: { color: COLORS.acento, fontSize: 26, fontWeight: '800' },
  filaNombre: { fontWeight: '800', color: COLORS.texto, fontSize: 15 },
  filaMeta: { color: COLORS.textoSecundario, fontSize: 12, marginTop: 2 },
  stockFila: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 6 },
  stockBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stockValor: { fontWeight: '700', color: COLORS.texto, minWidth: 48, textAlign: 'center' },
  alerta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FBEAEA',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  alertaTexto: { color: COLORS.peligro, fontSize: 11, fontWeight: '700' },
  acciones: { gap: SPACING.sm },
  accionBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.fondo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vacio: { alignItems: 'center', marginTop: SPACING.xl, gap: SPACING.sm },
  vacioTexto: { color: COLORS.textoSecundario },
  fab: {
    position: 'absolute',
    right: SPACING.lg,
    bottom: SPACING.xl,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primario,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW,
    elevation: 6,
  },
  modalFondo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalHoja: {
    backgroundColor: COLORS.superficie,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    padding: SPACING.lg,
    maxHeight: '90%',
  },
  modalCabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
  modalTitulo: { fontSize: 22, fontWeight: '800', color: COLORS.texto },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.texto, marginTop: SPACING.md, marginBottom: SPACING.xs },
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
  error: { color: COLORS.peligro, fontSize: 12, marginTop: SPACING.xs },
  dosColumnas: { flexDirection: 'row', gap: SPACING.md },
  segmento: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: COLORS.borde,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  segmentoOpcion: { flex: 1, paddingVertical: 10, alignItems: 'center', backgroundColor: COLORS.fondo },
  segmentoActivo: { backgroundColor: COLORS.primario },
  segmentoTexto: { fontWeight: '700', color: COLORS.texto },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borde,
    backgroundColor: COLORS.fondo,
  },
  chipActivo: { backgroundColor: COLORS.primario, borderColor: COLORS.primario },
  chipTexto: { fontWeight: '600', color: COLORS.texto },
  botonGuardar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.primario,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    marginTop: SPACING.lg,
    marginBottom: SPACING.md,
  },
  botonGuardarTexto: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
