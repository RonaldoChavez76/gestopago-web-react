export type EstadoCompraResultado =
  | 'exitosa'
  | 'rechazada'
  | 'pendiente'
  | 'errorComunicacion';

export interface PurchaseTransactionResult {
  upc: string;
  tipoOperacion: string;
  idProducto?: number;
  idServicio?: number;
  nombreProducto?: string;
  exitoso: boolean;
  estadoRaw: string;
  estadoVisual: EstadoCompraResultado;
  codigo?: string;
  mensaje: string;
  motivoRechazo?: string;
  idTx?: string;
  numAutorizacion?: string;
  monto: number;
  comision?: string;
  fecha?: string;
  telefono?: string;
  referencia?: string;
  pin?: string;
  legend?: string;
  numeroCuenta?: string;
  nuevoSaldoCuenta?: number;
  fechaRegistro?: string;
  ticketEnviadoPorCorreo?: boolean;
  fechaMostrar: string;
  destinoMostrar: string;
}

export interface TransactionFallbacks {
  nombreProductoFallback?: string;
  idProductoFallback?: number;
  idServicioFallback?: number;
}

function toIntOrUndefined(value: unknown): number | undefined {
  if (typeof value === 'number' && !Number.isNaN(value)) return Math.trunc(value);
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? undefined : parsed;
  }
  return undefined;
}

function toNumberOrUndefined(value: unknown): number | undefined {
  if (typeof value === 'number' && !Number.isNaN(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number.parseFloat(value);
    return Number.isNaN(parsed) ? undefined : parsed;
  }
  return undefined;
}

function toStringOrUndefined(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined;
  const text = String(value);
  return text.length > 0 ? text : undefined;
}

export function esTextoRechazoAmbiguo(texto?: string): boolean {
  if (!texto || texto.trim().length === 0) return true;
  const norm = texto.trim().toLowerCase();
  return (
    norm === 'origen valido' ||
    norm === 'origen válido' ||
    norm === 'servicio no asignado' ||
    norm === 'operación procesada' ||
    norm === 'operacion procesada' ||
    norm === 'error' ||
    norm === 'rechazada' ||
    norm.includes('validationcompleted=false') ||
    norm.includes('isvalid=false') ||
    norm.includes('validips=') ||
    norm === 'rechazo de gestopago (código 55): origen valido' ||
    norm === 'rechazo de gestopago (código 55): origen válido' ||
    norm === 'rechazo de gestopago (código 44): servicio no asignado'
  );
}

export function traducirMotivoRechazoGestoPago(params: {
  codigo?: string;
  mensajeRaw?: string;
  motivoRaw?: string;
  numAutorizacion?: string;
  idProducto?: number;
  idServicio?: number;
}): string {
  const { codigo, mensajeRaw, motivoRaw, numAutorizacion, idProducto, idServicio } = params;
  if (motivoRaw && !esTextoRechazoAmbiguo(motivoRaw)) {
    return motivoRaw.trim();
  }

  const cod = (codigo ?? '').trim();
  const msg = (mensajeRaw ?? '').trim();
  const auth = (numAutorizacion ?? '').trim() || '-1';
  const msgAmbiguo = esTextoRechazoAmbiguo(msg);
  const servicioIgualProducto =
    idProducto !== undefined &&
    idServicio !== undefined &&
    idProducto > 0 &&
    idProducto === idServicio;

  if (cod === '55') {
    let detalle =
      !msgAmbiguo && msg.toLowerCase().includes('ip origen')
        ? `Rechazo de GestoPago (código 55 - IP de origen no autorizada): ${msg}. La dirección IP pública del servidor debe registrarse en la lista blanca del distribuidor GestoPago. No se realizó ningún cargo a tu cuenta.`
        : `Rechazo de GestoPago (código 55 - IP de origen no autorizada): Aunque el portal devolvió 'Origen Valido', el código 55 con autorización ${auth} indica que la dirección IP pública actual del servidor no está autorizada en la lista blanca del distribuidor GestoPago. No se realizó ningún cargo a tu cuenta.`;
    if (servicioIgualProducto) {
      detalle += ` Adicionalmente, el identificador de servicio coincidía con el ID de producto (${idProducto}).`;
    }
    return detalle;
  }

  if ((cod === '05' || cod === '5') && msgAmbiguo) {
    return 'Rechazo de GestoPago (código 05 - Dispositivo o IP no autorizados): La dirección IP pública desde donde se envió la operación no está dada de alta para el dispositivo del distribuidor en GestoPago. No se realizó ningún cargo a tu cuenta.';
  }

  if (cod === '44') {
    const sufijo = idServicio && idServicio > 0 ? ` (ID servicio ${idServicio})` : '';
    return `Rechazo de GestoPago (código 44 - Servicio no asignado al distribuidor): El servicio solicitado${sufijo} no está habilitado en el contrato del distribuidor GestoPago o el identificador de servicio no corresponde a un proveedor activo. No se realizó ningún cargo a tu cuenta.`;
  }

  if (cod === '02' && msgAmbiguo) {
    return 'Rechazo de GestoPago (código 02 - Saldo insuficiente en bolsa del distribuidor): La cuenta maestra del comercio en GestoPago no dispone de saldo prepago suficiente para completar la venta. Tu cuenta bancaria no sufrió ningún cargo.';
  }

  if (cod === '06' && msgAmbiguo) {
    return 'Operación duplicada en GestoPago (código 06): Esta recarga o pago de servicio ya fue procesado recientemente. Espera 15 minutos antes de reintentar.';
  }

  if (cod === '70') {
    return 'Operación no aplicada en GestoPago (código 70): El proveedor confirmó que la transacción no fue registrada; no se efectuó ningún cargo.';
  }

  if (cod === '82' && msgAmbiguo) {
    return 'Tiempo de espera agotado con el operador (código 82): El proveedor externo superó los 62 segundos sin confirmar la operación.';
  }

  if (!msgAmbiguo) {
    return msg;
  }

  if (cod.length > 0) {
    return `Rechazo de GestoPago (código ${cod}): El proveedor externo rechazó la operación (autorización ${auth}) sin aplicar ningún cargo a tu cuenta.`;
  }

  return 'La operación fue rechazada sin aplicar ningún cargo a tu cuenta.';
}

export function parsePurchaseTransactionResult(
  json: Record<string, unknown>,
  fallbacks?: TransactionFallbacks,
): PurchaseTransactionResult {
  const estadoStr = String(json.estado ?? '').toUpperCase();
  const exitosoFlag =
    typeof json.exitoso === 'boolean' ? json.exitoso : estadoStr === 'EXITOSA';
  const monto = toNumberOrUndefined(json.monto) ?? 0;

  let estadoVisual: EstadoCompraResultado;
  if (exitosoFlag || estadoStr === 'EXITOSA') {
    estadoVisual = 'exitosa';
  } else if (estadoStr === 'TIMEOUT' || estadoStr === 'PENDIENTE') {
    estadoVisual = 'pendiente';
  } else if (estadoStr === 'RECHAZADA' || estadoStr === 'DUPLICADA') {
    estadoVisual = 'rechazada';
  } else {
    estadoVisual = 'errorComunicacion';
  }

  const fecha = toStringOrUndefined(json.fecha);
  const fechaRegistro = toStringOrUndefined(json.fechaRegistro);
  const telefono = toStringOrUndefined(json.telefono);
  const referencia = toStringOrUndefined(json.referencia);

  let fechaMostrar: string;
  if (fecha && fecha.trim().length > 0) {
    fechaMostrar = fecha;
  } else if (fechaRegistro && fechaRegistro.trim().length > 0) {
    fechaMostrar = fechaRegistro.replace('T', ' ').split('.')[0];
  } else {
    fechaMostrar = new Date().toISOString().replace('T', ' ').split('.')[0];
  }

  const destinoMostrar =
    referencia && referencia.trim().length > 0 ? referencia : (telefono ?? '-');

  const idProducto = toIntOrUndefined(json.idProducto) ?? fallbacks?.idProductoFallback;
  const idServicio = toIntOrUndefined(json.idServicio) ?? fallbacks?.idServicioFallback;
  const codigo = toStringOrUndefined(json.codigo);
  const numAutorizacion = toStringOrUndefined(json.numAutorizacion);
  const mensajeRaw = toStringOrUndefined(json.mensaje);
  const motivoRaw = toStringOrUndefined(json.motivoRechazo);
  const esExitosa = estadoVisual === 'exitosa';

  const motivoEnriquecido = esExitosa
    ? undefined
    : traducirMotivoRechazoGestoPago({
        codigo,
        mensajeRaw,
        motivoRaw,
        numAutorizacion,
        idProducto,
        idServicio,
      });

  const mensajeFinal = esExitosa
    ? (mensajeRaw ?? 'Operación procesada')
    : !esTextoRechazoAmbiguo(mensajeRaw)
      ? mensajeRaw!
      : (motivoEnriquecido ?? mensajeRaw ?? 'Operación rechazada');

  return {
    upc: String(json.upc ?? 'SIN-UPC'),
    tipoOperacion: String(json.tipoOperacion ?? 'RECARGA'),
    idProducto,
    idServicio,
    nombreProducto:
      toStringOrUndefined(json.nombreProducto) ?? fallbacks?.nombreProductoFallback,
    exitoso: esExitosa,
    estadoRaw: estadoStr === '' ? 'DESCONOCIDO' : estadoStr,
    estadoVisual,
    codigo,
    mensaje: mensajeFinal,
    motivoRechazo: motivoEnriquecido,
    idTx: toStringOrUndefined(json.idTx),
    numAutorizacion,
    monto,
    comision: toStringOrUndefined(json.comisionFormateada ?? json.comision),
    fecha,
    telefono,
    referencia,
    pin: toStringOrUndefined(json.pin),
    legend: toStringOrUndefined(json.legend),
    numeroCuenta: toStringOrUndefined(json.numeroCuenta),
    nuevoSaldoCuenta: toNumberOrUndefined(json.nuevoSaldoCuenta ?? json.saldoCliente),
    fechaRegistro,
    ticketEnviadoPorCorreo: json.ticketEnviadoPorCorreo === true,
    fechaMostrar,
    destinoMostrar,
  };
}
