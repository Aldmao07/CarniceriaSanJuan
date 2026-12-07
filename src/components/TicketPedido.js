import React from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity, StyleSheet, Platform, Share, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS } from '../theme/colors';
import { formatoMXN } from '../data/productosMock';
import { fechaTicket, textoTicket, htmlTicket } from '../utils/ticket';

export default function TicketPedido({ ticket, onCerrar }) {
  if (!ticket) return null;

  const compartir = async () => {
    try {
      if (Platform.OS === 'web') {
        // Abrir desde el clic para evitar el bloqueo de ventanas emergentes.
        const ventana = window.open('', '_blank');
        if (!ventana) throw new Error('Permite las ventanas emergentes para imprimir el ticket.');
        ventana.opener = null;
        ventana.document.open();
        ventana.document.write(htmlTicket(ticket));
        ventana.document.close();
      } else {
        await Share.share({ message: textoTicket(ticket), title: 'Ticket de Carnicería San Juan' });
      }
    } catch (error) {
      if (Platform.OS === 'web') window.alert(error.message);
      else Alert.alert('No se pudo compartir', error.message);
    }
  };

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onCerrar}>
      <View style={styles.fondo}>
        <View style={styles.panel}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.encabezado}>
              <Ionicons name="receipt-outline" size={34} color={COLORS.primario} />
              <Text style={styles.marca}>Carnicería San Juan</Text>
              <Text style={styles.titulo}>Ticket de pedido</Text>
            </View>
            <Text style={styles.dato}>Folio: {ticket.folio}</Text>
            <Text style={styles.dato}>Fecha: {fechaTicket(ticket.creadoEn)}</Text>
            <Text style={styles.dato}>Cliente: {ticket.cliente}</Text>
            <Text style={styles.dato}>Estado: {ticket.estado}</Text>
            <View style={styles.linea} />
            {ticket.productos.map((p, i) => (
              <View key={`${p.productoId}-${i}`} style={styles.fila}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.nombre}>{p.nombre}</Text>
                  <Text style={styles.detalle}>{p.kg} {p.unidad} × {formatoMXN(p.precio)}</Text>
                </View>
                <Text style={styles.nombre}>{formatoMXN(p.subtotal)}</Text>
              </View>
            ))}
            <View style={styles.linea} />
            <View style={styles.fila}><Text style={styles.total}>TOTAL</Text><Text style={styles.total}>{formatoMXN(ticket.total)} MXN</Text></View>
            <Text style={styles.nota}>Gracias por tu pedido.</Text>
            <Text style={styles.nota}>Comprobante de pedido; no acredita pago ni es factura fiscal.</Text>
          </ScrollView>
          <TouchableOpacity style={styles.boton} onPress={compartir}>
            <Ionicons name={Platform.OS === 'web' ? 'print-outline' : 'share-social-outline'} size={20} color="#fff" />
            <Text style={styles.botonTexto}>{Platform.OS === 'web' ? 'Imprimir / Guardar PDF' : 'Compartir ticket'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cerrar} onPress={onCerrar}>
            <Text style={styles.cerrarTexto}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: SPACING.md },
  panel: { width: '100%', maxWidth: 480, maxHeight: '92%', backgroundColor: COLORS.superficie, padding: SPACING.lg, borderRadius: RADIUS.lg },
  encabezado: { alignItems: 'center', gap: 6, marginBottom: SPACING.lg },
  marca: { color: COLORS.primario, fontWeight: '800', fontSize: 23, textAlign: 'center' },
  titulo: { color: COLORS.textoSecundario, fontWeight: '700', fontSize: 15 },
  dato: { fontSize: 13, color: COLORS.texto, marginBottom: 5 },
  linea: { borderBottomWidth: 1, borderColor: COLORS.borde, borderStyle: 'dashed', marginVertical: SPACING.md },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: SPACING.sm },
  nombre: { fontSize: 15, fontWeight: '700', color: COLORS.texto },
  detalle: { fontSize: 13, color: COLORS.textoSecundario, marginTop: 4 },
  total: { color: COLORS.primario, fontSize: 18, fontWeight: '800' },
  nota: { color: COLORS.textoSecundario, fontSize: 12, textAlign: 'center', marginTop: 8 },
  boton: { backgroundColor: COLORS.primario, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, padding: 14, borderRadius: RADIUS.md, marginTop: SPACING.md },
  botonTexto: { color: '#fff', fontWeight: '700' },
  cerrar: { padding: 12, alignItems: 'center' },
  cerrarTexto: { color: COLORS.primario, fontWeight: '700' },
});
