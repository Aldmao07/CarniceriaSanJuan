// =============================================================================
// ProductosScreen.js — Catálogo de productos con carrito
// -----------------------------------------------------------------------------
// Lista de cortes en FlatList con búsqueda, filtro por categoría, selector de
// cantidad (kg) y carrito local. Reemplaza productos.php + js/productos.js.
// =============================================================================

import React, { useState, useMemo, useCallback, useLayoutEffect, useRef } from 'react';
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
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, SHADOW } from '../theme/colors';
import { formatoMXN } from '../data/productosMock';
import { useFocusEffect } from '@react-navigation/native';
import { listarProductos, enviarPedido, listarMisPedidos } from '../api/cliente';
import { adaptarProducto } from '../api/imagenes';
import TicketPedido from '../components/TicketPedido';
import { fechaTicket } from '../utils/ticket';

// Incremento de cantidad: en carnicería se vende por peso, usamos pasos de 0.5 kg
const PASO_KG = 0.5;

// -----------------------------------------------------------------------------
// Tarjeta individual de producto.
// React.memo evita volver a renderizar tarjetas cuyas props no cambiaron
// (mejora el rendimiento del FlatList cuando el carrito se actualiza).
// -----------------------------------------------------------------------------
const TarjetaProducto = React.memo(({ producto, enCarrito, onAgregar }) => {
  // Estado local por tarjeta: la cantidad elegida antes de agregar
  const [cantidad, setCantidad] = useState(1);
  const agotado = producto.stock <= 0;

  return (
    <View style={styles.tarjeta}>
      {/* Imagen del corte; si es un producto nuevo sin foto, mostramos un placeholder */}
      {producto.imagen ? (
        <Image source={producto.imagen} style={styles.imagen} resizeMode="cover" />
      ) : (
        <View style={[styles.imagen, styles.imagenVacia]}>
          <Ionicons name="image-outline" size={36} color={COLORS.textoSecundario} />
        </View>
      )}

      <View style={styles.categoriaChip}>
        <Text style={styles.categoriaTexto}>{producto.categoria}</Text>
      </View>

      <View style={styles.tarjetaCuerpo}>
        <Text style={styles.nombre}>{producto.nombre}</Text>
        <Text style={styles.descripcion} numberOfLines={2}>{producto.descripcion}</Text>

        <View style={styles.filaPrecio}>
          <Text style={styles.precio}>
            {formatoMXN(producto.precio)}
            <Text style={styles.unidad}> / {producto.unidad}</Text>
          </Text>
          {enCarrito > 0 && (
            <Text style={styles.enCarrito}>{enCarrito} {producto.unidad} en carrito</Text>
          )}
        </View>

        {/* Selector de cantidad + botón agregar */}
        <View style={styles.filaAcciones}>
          <View style={styles.stepper}>
            <TouchableOpacity
              style={styles.stepperBtn}
              onPress={() => setCantidad((c) => Math.max(PASO_KG, c - PASO_KG))}
              accessibilityLabel="Disminuir cantidad"
            >
              <Ionicons name="remove" size={18} color={COLORS.primario} />
            </TouchableOpacity>
            <Text style={styles.stepperValor}>{cantidad.toFixed(1)} kg</Text>
            <TouchableOpacity
              style={styles.stepperBtn}
              onPress={() => setCantidad((c) => Math.min(producto.stock, c + PASO_KG))}
              accessibilityLabel="Aumentar cantidad"
            >
              <Ionicons name="add" size={18} color={COLORS.primario} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.botonAgregar, agotado && styles.botonDeshabilitado]}
            onPress={() => onAgregar(producto, cantidad)}
            disabled={agotado}
            activeOpacity={0.85}
          >
            <Ionicons name="cart-outline" size={18} color="#fff" />
            <Text style={styles.botonAgregarTexto}>{agotado ? 'Agotado' : 'Agregar'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});

export default function ProductosScreen({ navigation }) {
  // useState: catálogo inicializado con los datos mock.
  // TODO: Sustituir por GET a MongoDB (ej. useEffect(() => fetch('/api/productos')...), []).
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaActiva, setCategoriaActiva] = useState('Todas');
  // Carrito como objeto { [idProducto]: cantidadKg } para búsquedas O(1)
  const [carrito, setCarrito] = useState({});
  const [verCarrito, setVerCarrito] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const bloqueoPedido = useRef(false);
  const [ticket, setTicket] = useState(null);
  const [verHistorial, setVerHistorial] = useState(false);
  const [historial, setHistorial] = useState([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [errorHistorial, setErrorHistorial] = useState('');

  const abrirHistorial = useCallback(async () => {
    setHistorial([]);
    setErrorHistorial('');
    setVerHistorial(true);
    setCargandoHistorial(true);
    try { setHistorial(await listarMisPedidos()); }
    catch (e) { setErrorHistorial(e.message); }
    finally { setCargandoHistorial(false); }
  }, []);

  useFocusEffect(useCallback(() => {
    let activo = true;
    listarProductos()
      .then((datos) => { if (activo) setProductos(datos.map(adaptarProducto)); })
      .catch((error) => {
        if (activo) {
          if (Platform.OS === 'web') window.alert(error.message);
          else Alert.alert('Error al cargar productos', error.message);
        }
      });
    return () => { activo = false; };
  }, []));

  // useMemo: calcula la lista de categorías solo cuando cambian los productos
  const categorias = useMemo(
    () => ['Todas', ...new Set(productos.map((p) => p.categoria))],
    [productos]
  );

  // useMemo: filtra el catálogo solo cuando cambia la búsqueda, la categoría o los productos,
  // no en cada render (por ejemplo, al modificar el carrito).
  const productosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return productos.filter(
      (p) =>
        (categoriaActiva === 'Todas' || p.categoria === categoriaActiva) &&
        p.nombre.toLowerCase().includes(texto)
    );
  }, [productos, busqueda, categoriaActiva]);

  // Totales del carrito derivados del estado (no se guardan por separado)
  const { totalArticulos, totalImporte } = useMemo(() => {
    let articulos = 0;
    let importe = 0;
    Object.entries(carrito).forEach(([id, kg]) => {
      const p = productos.find((x) => x.id === id);
      if (p) {
        articulos += 1;
        importe += p.precio * kg;
      }
    });
    return { totalArticulos: articulos, totalImporte: importe };
  }, [carrito, productos]);

  // useCallback: mantiene la misma referencia de la función entre renders para que
  // React.memo de TarjetaProducto funcione correctamente.
  const agregarAlCarrito = useCallback((producto, kg) => {
    setCarrito((prev) => {
      const nuevaCantidad = Math.min(producto.stock, (prev[producto.id] ?? 0) + kg);
      return { ...prev, [producto.id]: nuevaCantidad };
    });
  }, []);

  const quitarDelCarrito = (id) =>
    setCarrito((prev) => {
      const copia = { ...prev };
      delete copia[id];
      return copia;
    });

  const confirmarPedido = async () => {
    const items = Object.entries(carrito).map(([productoId, kg]) => ({ productoId, kg }));
    if (!items.length || bloqueoPedido.current) return;
    bloqueoPedido.current = true;
    setEnviando(true);
    try {
      const pedido = await enviarPedido(items);
      setCarrito({});
      setVerCarrito(false);
      // Una respuesta antigua de la API aún permite confirmar la compra.
      if (Array.isArray(pedido.productos)) setTicket(pedido);
      else {
        const mensaje = `Pedido registrado. Total: ${formatoMXN(pedido.total)}. El servidor todavía no devuelve el ticket.`;
        if (Platform.OS === 'web') window.alert(mensaje);
        else Alert.alert('Pedido registrado', mensaje);
      }
      // Un fallo al recargar el catálogo no significa que el pedido haya fallado.
      listarProductos().then((datos) => setProductos(datos.map(adaptarProducto))).catch(() => {});
    } catch (error) {
      if (Platform.OS === 'web') window.alert(error.message);
      else Alert.alert('No se pudo confirmar el pedido', error.message);
    } finally {
      bloqueoPedido.current = false;
      setEnviando(false);
    }
  };

  // useLayoutEffect: coloca el ícono del carrito con contador en el header
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <TouchableOpacity onPress={abrirHistorial} accessibilityLabel="Mis tickets" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="receipt-outline" size={22} color="#fff" />
            <Text style={{ color: '#fff', fontWeight: '600' }}>Mis tickets</Text>
          </TouchableOpacity>
        <TouchableOpacity onPress={() => setVerCarrito(true)} accessibilityLabel="Carrito" style={{ paddingHorizontal: SPACING.sm }}>
          <Ionicons name="cart" size={24} color="#fff" />
          {totalArticulos > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeTexto}>{totalArticulos}</Text>
            </View>
          )}
        </TouchableOpacity>
        </View>
      ),
    });
  }, [navigation, totalArticulos, abrirHistorial]);

  // renderItem envuelto en useCallback para no recrearlo en cada render
  const renderItem = useCallback(
    ({ item }) => (
      <TarjetaProducto producto={item} enCarrito={carrito[item.id] ?? 0} onAgregar={agregarAlCarrito} />
    ),
    [carrito, agregarAlCarrito]
  );

  // Encabezado del FlatList: buscador y chips de categoría (se desplaza con la lista)
  const Encabezado = (
    <View>
      <View style={styles.buscador}>
        <Ionicons name="search" size={20} color={COLORS.textoSecundario} />
        <TextInput
          style={styles.buscadorInput}
          placeholder="Buscar cortes…"
          placeholderTextColor={COLORS.textoSecundario}
          value={busqueda}
          onChangeText={setBusqueda}
          returnKeyType="search"
        />
        {busqueda.length > 0 && (
          <TouchableOpacity onPress={() => setBusqueda('')}>
            <Ionicons name="close-circle" size={20} color={COLORS.textoSecundario} />
          </TouchableOpacity>
        )}
      </View>
      <FlatList
        data={categorias}
        horizontal
        keyExtractor={(c) => c}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        renderItem={({ item }) => {
          const activa = item === categoriaActiva;
          return (
            <TouchableOpacity
              style={[styles.chip, activa && styles.chipActivo]}
              onPress={() => setCategoriaActiva(item)}
            >
              <Text style={[styles.chipTexto, activa && styles.chipTextoActivo]}>{item}</Text>
            </TouchableOpacity>
          );
        }}
      />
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
            <Ionicons name="search-outline" size={40} color={COLORS.textoSecundario} />
            <Text style={styles.vacioTexto}>No encontramos cortes con ese nombre.</Text>
          </View>
        }
        contentContainerStyle={styles.lista}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />

      {/* Barra inferior flotante con el total cuando hay artículos */}
      {totalArticulos > 0 && (
        <TouchableOpacity style={styles.barraCarrito} onPress={() => setVerCarrito(true)} activeOpacity={0.9}>
          <Text style={styles.barraTexto}>{totalArticulos} producto(s)</Text>
          <Text style={styles.barraTotal}>Ver carrito · {formatoMXN(totalImporte)}</Text>
        </TouchableOpacity>
      )}

      {/* ---------- Modal del carrito (bottom sheet) ---------- */}
      <Modal visible={verCarrito} animationType="slide" transparent onRequestClose={() => { if (!enviando) setVerCarrito(false); }}>
        <View style={styles.modalFondo}>
          <View style={styles.modalHoja}>
            <View style={styles.modalCabecera}>
              <Text style={styles.modalTitulo}>Tu carrito</Text>
              <TouchableOpacity disabled={enviando} onPress={() => setVerCarrito(false)}>
                <Ionicons name="close" size={26} color={COLORS.texto} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={Object.entries(carrito)}
              keyExtractor={([id]) => id}
              ListEmptyComponent={<Text style={styles.vacioTexto}>Tu carrito está vacío.</Text>}
              renderItem={({ item: [id, kg] }) => {
                const p = productos.find((x) => x.id === id);
                if (!p) return null;
                return (
                  <View style={styles.itemCarrito}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemNombre}>{p.nombre}</Text>
                      <Text style={styles.itemDetalle}>
                        {kg.toFixed(1)} {p.unidad} × {formatoMXN(p.precio)}
                      </Text>
                    </View>
                    <Text style={styles.itemSubtotal}>{formatoMXN(p.precio * kg)}</Text>
                    <TouchableOpacity disabled={enviando} onPress={() => quitarDelCarrito(id)} style={{ marginLeft: SPACING.sm }}>
                      <Ionicons name="trash-outline" size={20} color={COLORS.peligro} />
                    </TouchableOpacity>
                  </View>
                );
              }}
            />

            <View style={styles.totalFila}>
              <Text style={styles.totalEtiqueta}>Total estimado</Text>
              <Text style={styles.totalValor}>{formatoMXN(totalImporte)}</Text>
            </View>
            <Text style={styles.nota}>* El importe final puede variar según el peso exacto del corte.</Text>

            <TouchableOpacity
              style={[styles.botonConfirmar, (totalArticulos === 0 || enviando) && styles.botonDeshabilitado]}
              onPress={confirmarPedido}
              disabled={totalArticulos === 0 || enviando}
            >
              <Text style={styles.botonConfirmarTexto}>{enviando ? 'Registrando pedido…' : 'Confirmar pedido'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={verHistorial} animationType="slide" transparent onRequestClose={() => setVerHistorial(false)}>
        <View style={styles.modalFondo}>
          <View style={styles.modalHoja}>
            <View style={styles.modalCabecera}>
              <Text style={styles.modalTitulo}>Mis tickets</Text>
              <TouchableOpacity onPress={() => setVerHistorial(false)} accessibilityLabel="Cerrar historial">
                <Ionicons name="close" size={26} color={COLORS.texto} />
              </TouchableOpacity>
            </View>
            {cargandoHistorial ? <ActivityIndicator color={COLORS.primario} /> : errorHistorial ? (
              <Text style={styles.vacioTexto}>{errorHistorial}</Text>
            ) : (
              <FlatList data={historial} keyExtractor={(item) => item.id}
                ListEmptyComponent={<Text style={styles.vacioTexto}>Todavía no tienes pedidos.</Text>}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.itemCarrito} onPress={() => { setVerHistorial(false); setTicket(item); }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemNombre}>Folio: {item.folio}</Text>
                      <Text style={styles.itemDetalle}>{fechaTicket(item.creadoEn)} · {item.estado}</Text>
                    </View>
                    <Text style={styles.itemSubtotal}>{formatoMXN(item.total)}</Text>
                    <Ionicons name="chevron-forward" size={20} color={COLORS.primario} />
                  </TouchableOpacity>
                )} />
            )}
          </View>
        </View>
      </Modal>
      <TicketPedido ticket={ticket} onCerrar={() => setTicket(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.fondo },
  lista: { padding: SPACING.md, paddingBottom: 100 },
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
  chips: { paddingVertical: SPACING.md, gap: SPACING.sm },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.superficie,
    borderWidth: 1,
    borderColor: COLORS.borde,
  },
  chipActivo: { backgroundColor: COLORS.primario, borderColor: COLORS.primario },
  chipTexto: { color: COLORS.texto, fontWeight: '600' },
  chipTextoActivo: { color: '#fff' },
  tarjeta: {
    backgroundColor: COLORS.superficie,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.md,
    overflow: 'hidden',
    ...SHADOW,
  },
  imagen: { width: '100%', height: 170 },
  imagenVacia: { backgroundColor: COLORS.borde, alignItems: 'center', justifyContent: 'center' },
  categoriaChip: {
    position: 'absolute',
    top: SPACING.sm,
    left: SPACING.sm,
    backgroundColor: 'rgba(24,21,24,0.75)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  categoriaTexto: { color: COLORS.acento, fontSize: 11, fontWeight: '700' },
  tarjetaCuerpo: { padding: SPACING.md },
  nombre: { fontSize: 18, fontWeight: '800', color: COLORS.texto },
  descripcion: { color: COLORS.textoSecundario, marginTop: 4, lineHeight: 19 },
  filaPrecio: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: SPACING.sm },
  precio: { fontSize: 20, fontWeight: '800', color: COLORS.primario },
  unidad: { fontSize: 14, fontWeight: '500', color: COLORS.textoSecundario },
  enCarrito: { fontSize: 12, color: COLORS.exito, fontWeight: '700' },
  filaAcciones: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: SPACING.md },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borde,
    borderRadius: RADIUS.pill,
  },
  stepperBtn: { padding: 10 },
  stepperValor: { minWidth: 58, textAlign: 'center', fontWeight: '700', color: COLORS.texto },
  botonAgregar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primario,
    paddingVertical: 11,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.pill,
  },
  botonAgregarTexto: { color: '#fff', fontWeight: '700' },
  botonDeshabilitado: { opacity: 0.45 },
  vacio: { alignItems: 'center', marginTop: SPACING.xl, gap: SPACING.sm },
  vacioTexto: { color: COLORS.textoSecundario, textAlign: 'center', marginVertical: SPACING.md },
  badge: {
    position: 'absolute',
    top: -4,
    right: 0,
    backgroundColor: COLORS.acento,
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTexto: { fontSize: 11, fontWeight: '800', color: COLORS.texto },
  barraCarrito: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    bottom: SPACING.lg,
    backgroundColor: COLORS.texto,
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
    paddingHorizontal: SPACING.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    ...SHADOW,
  },
  barraTexto: { color: '#ddd' },
  barraTotal: { color: COLORS.acento, fontWeight: '800' },
  modalFondo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalHoja: {
    backgroundColor: COLORS.superficie,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    padding: SPACING.lg,
    maxHeight: '80%',
  },
  modalCabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  modalTitulo: { fontSize: 22, fontWeight: '800', color: COLORS.texto },
  itemCarrito: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borde,
  },
  itemNombre: { fontWeight: '700', color: COLORS.texto },
  itemDetalle: { color: COLORS.textoSecundario, fontSize: 13 },
  itemSubtotal: { fontWeight: '800', color: COLORS.primario },
  totalFila: { flexDirection: 'row', justifyContent: 'space-between', marginTop: SPACING.md },
  totalEtiqueta: { fontSize: 16, color: COLORS.texto },
  totalValor: { fontSize: 20, fontWeight: '800', color: COLORS.primario },
  nota: { fontSize: 12, color: COLORS.textoSecundario, marginTop: 4 },
  botonConfirmar: {
    backgroundColor: COLORS.primario,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  botonConfirmarTexto: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
