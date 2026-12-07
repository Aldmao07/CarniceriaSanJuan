import { formatoMXN } from '../data/productosMock';

export function fechaTicket(fecha) {
  return new Date(fecha).toLocaleString('es-MX', {
    timeZone: 'America/Mexico_City', dateStyle: 'medium', timeStyle: 'short',
  });
}

export function textoTicket(ticket) {
  return [
    'CARNICERÍA SAN JUAN', 'TICKET DE PEDIDO',
    `Folio: ${ticket.folio}`, `Fecha: ${fechaTicket(ticket.creadoEn)}`,
    `Cliente: ${ticket.cliente}`, `Estado: ${ticket.estado}`,
    '--------------------------------',
    ...ticket.productos.flatMap((p) => [p.nombre, `${p.kg} ${p.unidad} × ${formatoMXN(p.precio)} = ${formatoMXN(p.subtotal)}`]),
    '--------------------------------', `TOTAL: ${formatoMXN(ticket.total)} MXN`,
    'Gracias por tu pedido.', 'Comprobante de pedido; no acredita pago ni es factura fiscal.',
  ].join('\n');
}

// Escapar los datos del cliente y productos antes de insertarlos en HTML.
const escapar = (valor) => String(valor).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function htmlTicket(ticket) {
  const filas = ticket.productos.map((p) => `<tr><td>${escapar(p.nombre)}<small>${escapar(p.kg)} ${escapar(p.unidad)} × ${escapar(formatoMXN(p.precio))}</small></td><td>${escapar(formatoMXN(p.subtotal))}</td></tr>`).join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Ticket ${escapar(ticket.folio)}</title><style>
  *{box-sizing:border-box}body{margin:0;padding:18px;font:14px Arial,sans-serif;color:#181518;background:#f8f4ec}main{background:#fff;max-width:380px;margin:auto;padding:24px;border:1px solid #eae4da}h1{font-size:21px;margin:0;color:#6b1e21;text-align:center}h2{font-size:14px;text-align:center;margin:8px 0 22px;letter-spacing:1px}p{margin:8px 0;overflow-wrap:anywhere}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{text-align:left;padding:10px 0;border-bottom:1px dashed #aaa;vertical-align:top}td:last-child,th:last-child{text-align:right;white-space:nowrap;padding-left:12px}small{display:block;color:#555;margin-top:5px}.total{font-size:18px;font-weight:bold;display:flex;justify-content:space-between}footer{text-align:center;margin-top:22px;font-size:12px}button{display:block;margin:18px auto;padding:12px 20px;background:#6b1e21;color:white;border:0;border-radius:8px;cursor:pointer}@media print{body{padding:0;background:#fff}main{border:0;margin:0 auto;padding:8px;width:100%;max-width:80mm}button{display:none}tr{break-inside:avoid}}@page{margin:8mm}
  </style></head><body><main><h1>Carnicería San Juan</h1><h2>TICKET DE PEDIDO</h2><p><b>Folio:</b> ${escapar(ticket.folio)}</p><p><b>Fecha:</b> ${escapar(fechaTicket(ticket.creadoEn))}</p><p><b>Cliente:</b> ${escapar(ticket.cliente)}</p><p><b>Estado:</b> ${escapar(ticket.estado)}</p><table><thead><tr><th>Producto</th><th>Importe</th></tr></thead><tbody>${filas}</tbody></table><p class="total"><span>TOTAL</span><span>${escapar(formatoMXN(ticket.total))} MXN</span></p><footer>Gracias por tu pedido.<br>Comprobante de pedido; no acredita pago ni es factura fiscal.</footer></main><button onclick="window.print()">Imprimir / Guardar PDF</button></body></html>`;
}
