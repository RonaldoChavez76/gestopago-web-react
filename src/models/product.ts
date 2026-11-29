export const GESTOPAGO_LOGO_BASE_URL =
  'https://gestopago.portalventas.net/sistema/images/gestopago/servicios';

export type ProductCategory =
  | 'Recargas Telefónicas'
  | 'Pago de Servicios'
  | 'Entretenimiento y Pines';

export interface CatalogProduct {
  idProducto: number;
  idServicio: number;
  nombre: string;
  servicio: string;
  categoria: ProductCategory;
  tipoFront: string;
  precio: number;
  disponible: boolean;
  descripcion: string;
  tipoReferencia?: string;
  esRecarga: boolean;
  logoUrl?: string;
}

const IDS_SERVICIO_LOGO_VERIFICADOS = new Set<number>([
  56, 71, 76, 79, 107, 108, 116, 128, 133, 166, 178, 187,
]);

const PRODUCTOS_ATT = new Set<number>([
  577, 298, 299, 300, 301, 302, 495, 496, 578, 398, 272,
]);

const PRODUCTOS_TELCEL = new Set<number>([
  582, 403, 404, 405, 406, 407, 408, 409, 410, 7222,
  20246, 20247, 20302, 20303, 20304, 20305, 20319, 20320,
  20321, 20322, 20323, 20324, 20325, 20326, 20327, 20328,
  20329, 20330, 20331, 20332, 20333, 20334, 20335, 20336,
  20337, 20338, 20339, 20340, 20341, 20342, 20349, 18723,
  18467, 19598, 19599, 19600, 19602, 19603, 18841, 18842,
  638, 639, 640, 641, 642, 643, 644, 5760, 7219,
  543, 544, 545, 546, 547, 548, 552, 7033,
  19721, 19722, 19723, 5880, 6671, 5878, 6668,
]);

const PRODUCTOS_UNEFON = new Set<number>([
  579, 306, 307, 308, 309, 310, 499, 500, 580,
]);

const PRODUCTOS_MOVISTAR = new Set<number>([
  373, 374, 375, 376, 377, 378, 379, 380,
  381, 382, 383, 384, 385, 386, 387, 388,
  5874, 217,
]);

const PRODUCTOS_APP_STORE = new Set<number>([12718, 12721, 12724, 12727, 12730]);
const PRODUCTOS_AMAZON = new Set<number>([200, 7513, 7516, 7519, 7522, 530, 9978, 9981]);
const PRODUCTOS_NETFLIX = new Set<number>([7030, 10364, 10331, 7459, 10334, 533]);
const PRODUCTOS_CFE = new Set<number>([597, 7357]);
const PRODUCTOS_TELMEX = new Set<number>([271, 7270]);
const PRODUCTOS_IZZI = new Set<number>([205, 520]);
const PRODUCTOS_PILLOFON = new Set<number>([19137, 9840, 9843, 9846, 9849, 9852, 9855, 18126]);
const PRODUCTOS_CINEPOLIS = new Set<number>([
  5896, 5907, 6433, 6436, 5898, 487, 469, 486, 488, 19387,
  5950, 18867, 5949, 5900, 6251, 6248, 18866, 6722, 6245,
  6242, 5912, 5913, 5914, 5915, 17242,
]);
const PRODUCTOS_CINEMEX = new Set<number>([
  5276, 5269, 5270, 19639, 19640, 19641, 19642, 19643,
  12658, 12751, 12661, 12754, 12664, 12667, 12121, 12223, 12226,
]);
const PRODUCTOS_XBOX = new Set<number>([
  6046, 6047, 6048, 6049, 6050, 6051, 6052, 19821, 19822, 6680, 6683, 6403, 6406,
]);
const PRODUCTOS_KRISPY = new Set<number>([460, 7210, 7213, 7216, 18035, 19386]);

export function construirLogoUrlGestoPago(idServicio: number): string | undefined {
  if (!Number.isFinite(idServicio) || idServicio <= 0) {
    return undefined;
  }
  return `${GESTOPAGO_LOGO_BASE_URL}/${idServicio}.png`;
}

function inferirMarcaServicio(nombre: string, idProducto: number): string {
  const upper = nombre.toUpperCase();
  if (PRODUCTOS_ATT.has(idProducto) || upper.includes('AT&T') || upper.includes('AT-T')) return 'AT&T';
  if (PRODUCTOS_TELCEL.has(idProducto) || upper.includes('TELCEL') || upper.includes('AMIGO')) return 'Telcel';
  if (PRODUCTOS_UNEFON.has(idProducto) || upper.includes('UNEFON')) return 'Unefon';
  if (PRODUCTOS_MOVISTAR.has(idProducto) || upper.includes('MOVISTAR')) return 'Movistar';
  if (PRODUCTOS_APP_STORE.has(idProducto) || upper.includes('APP STORE') || upper.includes('ITUNES')) return 'App Store';
  if (PRODUCTOS_AMAZON.has(idProducto) || upper.includes('AMAZON')) return 'Amazon';
  if (PRODUCTOS_NETFLIX.has(idProducto) || upper.includes('NETFLIX')) return 'Netflix';
  if (PRODUCTOS_CFE.has(idProducto) || upper.includes('CFE') || upper.includes('LUZ')) return 'CFE';
  if (PRODUCTOS_TELMEX.has(idProducto) || upper.includes('TELMEX') || upper.includes('INFINITUM')) return 'Telmex';
  if (PRODUCTOS_IZZI.has(idProducto) || upper.includes('IZZI')) return 'izzi';
  if (idProducto === 185 || upper.includes('AGUAKAN') || upper.includes('AGUA CANCUN')) return 'Aguakan';
  if (idProducto === 656 || upper.includes('AGUAS DE SALTILLO')) return 'Aguas de Saltillo';
  if (idProducto === 209 || upper.includes('AVON')) return 'Avon';
  if (idProducto === 5265 || upper.includes('ZETA GAS')) return 'Zeta Gas';
  if (upper.includes('BAIT')) return 'Bait';
  if (upper.includes('VIRGIN')) return 'Virgin Mobile';
  if (PRODUCTOS_PILLOFON.has(idProducto) || upper.includes('PILLOFON')) return 'Pillofon';
  if (upper.includes('WIMO')) return 'Wimo';
  if (upper.includes('ULTRACEL')) return 'Ultracel';
  if (upper.includes('VALOR ')) return 'Valor Telecom';
  if (upper.includes('MIMOVIL')) return 'Mimovil';
  if (upper.includes('BIG ') || upper.includes('SUPER BIG')) return 'Bigcel';
  if (upper.includes('PLAN LIKE')) return 'Likephone';
  if (upper.includes('BIENESTAR')) return 'Internet Bienestar';
  if (upper.includes('TELMOVIL')) return 'Telmovil';
  if (upper.includes('CHIPMACROPAY')) return 'Macropay';
  if (PRODUCTOS_CINEPOLIS.has(idProducto) || upper.includes('CINEPOLIS')) return 'Cinépolis';
  if (PRODUCTOS_CINEMEX.has(idProducto) || upper.includes('CINEMEX') || upper.includes('SALA PLATINO')) return 'Cinemex';
  if (upper.includes('CINEDOT')) return 'CineDot';
  if (PRODUCTOS_XBOX.has(idProducto) || upper.includes('XBOX') || upper.includes('GAME PASS') || upper.includes('MINECOINS')) return 'Xbox';
  if (upper.includes('PLAYSTATION')) return 'PlayStation';
  if (upper.includes('NINTENDO')) return 'Nintendo';
  if (upper.includes('SPOTIFY')) return 'Spotify';
  if (upper.includes('GOOGLE')) return 'Google Play';
  if (upper.includes('YOUTUBE')) return 'YouTube';
  if (upper.includes('VIX')) return 'ViX';
  if (upper.includes('BLIZZARD')) return 'Blizzard';
  if (upper.includes('FORTNITE')) return 'Fortnite';
  if (upper.includes('FREE FIRE')) return 'Free Fire';
  if (upper.includes('ROBLOX')) return 'Roblox';
  if (upper.includes('RAZER')) return 'Razer Gold';
  if (upper.includes('TINDER')) return 'Tinder';
  if (upper.includes('STARBUCKS')) return 'Starbucks';
  if (PRODUCTOS_KRISPY.has(idProducto) || upper.includes('KRISPY') || upper.includes('GLASEADA')) return 'Krispy Kreme';
  if (upper.includes('GANDHI')) return 'Librerías Gandhi';
  if (upper.includes('ENVIAFLORES')) return 'EnvíaFlores';
  if (upper.includes('UBER')) return 'Uber';
  if (upper.includes('COPPEL')) return 'Coppel';
  if (upper.includes('ELEKTRA')) return 'Elektra';
  if (upper.includes('TOTALPLAY')) return 'Totalplay';
  if (upper.includes('MEGACABLE')) return 'Megacable';
  if (upper.includes('SKY') || upper.includes('VETV')) return 'Sky';
  if (upper.includes('DISH') || idProducto === 625) return 'Dish';
  if (upper.includes('STARTV')) return 'StarTV';
  if (upper.includes('TELEVIA')) return 'Televía';
  if (upper.includes('EASYTRIP')) return 'Easytrip';
  if (upper.includes('NATURGY') || idProducto === 7276) return 'Naturgy';
  if (upper.includes('MAXIGAS') || upper.includes('ENGIE')) return 'Engie MaxiGas';
  if (upper.includes('INFONAVIT') || idProducto === 12541) return 'Infonavit';
  if (upper.includes('AFORE') || upper.includes('APORTACION')) return 'AFORE';
  if (upper.includes('KASPERSKY')) return 'Kaspersky';
  if (upper.includes('BITDEFENDER')) return 'Bitdefender';
  if (upper.includes('NORTON')) return 'Norton';
  if (upper.includes('MCAFEE')) return 'McAfee';
  if (upper.includes('365 ')) return 'Microsoft 365';
  if (upper.includes('FACTURAFIEL')) return 'FacturaFiel';
  if (upper.includes('ABIB')) return 'ABIB';
  if (
    upper.includes('AGUA') ||
    upper.includes('CAPA') ||
    upper.includes('CESP') ||
    upper.includes('SIAPA') ||
    upper.includes('JMAS') ||
    upper.includes('JAPAY') ||
    upper.includes('CMAS')
  ) {
    return 'Agua y Drenaje';
  }
  if (
    upper.includes('GOBIERNO') ||
    upper.includes('TESORERIA') ||
    upper.includes('SECRETARIA') ||
    upper.includes('MUNICIPIO') ||
    upper.includes('PREDIAL')
  ) {
    return 'Gobierno y Tesorería';
  }
  if (upper.includes('STEAM') || upper.includes('TARJETA REGALO')) {
    return 'Pines Digitales';
  }
  return 'GestoPago';
}

function inferirIdServicioVerificado(
  nombre: string,
  servicio: string,
  idProducto: number,
): number | undefined {
  if (idProducto === 185) return 56;
  if (idProducto === 656) return 187;
  if (idProducto === 209) return 79;
  if (idProducto === 5265) return 128;
  if (PRODUCTOS_ATT.has(idProducto)) return 108;
  if (PRODUCTOS_TELCEL.has(idProducto)) return 133;
  if (PRODUCTOS_UNEFON.has(idProducto)) return 116;
  if (PRODUCTOS_AMAZON.has(idProducto)) return 71;
  if (PRODUCTOS_NETFLIX.has(idProducto)) return 178;
  if (PRODUCTOS_CFE.has(idProducto)) return 166;
  if (PRODUCTOS_TELMEX.has(idProducto)) return 107;
  if (PRODUCTOS_IZZI.has(idProducto)) return 76;

  const upper = `${nombre} ${servicio}`.toUpperCase();
  if (upper.includes('TELCEL') || upper.includes('AMIGO')) return 133;
  if (upper.includes('AT&T') || upper.includes('AT-T')) return 108;
  if (upper.includes('UNEFON')) return 116;
  if (upper.includes('CFE')) return 166;
  if (upper.includes('TELMEX')) return 107;
  if (upper.includes('IZZI')) return 76;
  if (upper.includes('AMAZON')) return 71;
  if (upper.includes('NETFLIX')) return 178;
  if (upper.includes('AGUAKAN')) return 56;
  if (upper.includes('AGUAS DE SALTILLO')) return 187;
  if (upper.includes('AVON')) return 79;
  if (upper.includes('ZETA GAS')) return 128;
  return undefined;
}

function inferirIdServicioOperacion(
  nombre: string,
  servicio: string,
  idProducto: number,
): number {
  const verificado = inferirIdServicioVerificado(nombre, servicio, idProducto);
  if (verificado !== undefined) {
    return verificado;
  }
  const upper = `${nombre} ${servicio}`.toUpperCase();
  if (upper.includes('MOVISTAR') || PRODUCTOS_MOVISTAR.has(idProducto)) return 134;
  return idProducto > 0 ? idProducto : 133;
}

function clasificarCategoria(
  nombre: string,
  servicio: string,
  tipoFront?: string,
): ProductCategory {
  const upper = `${nombre} ${servicio}`.toUpperCase();
  if (
    upper.includes('NETFLIX') ||
    upper.includes('SPOTIFY') ||
    upper.includes('XBOX') ||
    upper.includes('GAME PASS') ||
    upper.includes('MINECOINS') ||
    upper.includes('PLAYSTATION') ||
    upper.includes('STEAM') ||
    upper.includes('PIN') ||
    upper.includes('CINEPOLIS') ||
    upper.includes('CINÉPOLIS') ||
    upper.includes('CINEMEX') ||
    upper.includes('CINEDOT') ||
    upper.includes('AMAZON') ||
    upper.includes('GOOGLE') ||
    upper.includes('APP STORE') ||
    upper.includes('NINTENDO') ||
    upper.includes('YOUTUBE') ||
    upper.includes('VIX') ||
    upper.includes('STARBUCKS') ||
    upper.includes('KRISPY') ||
    upper.includes('ROBLOX') ||
    upper.includes('FREE FIRE') ||
    upper.includes('FORTNITE') ||
    upper.includes('BLIZZARD') ||
    upper.includes('TARJETA REGALO')
  ) {
    return 'Entretenimiento y Pines';
  }
  if (
    tipoFront === '1' ||
    upper.includes('RECARGA') ||
    upper.includes('TIEMPO AIRE') ||
    upper.includes('PAQUETE') ||
    upper.includes('AMIGO') ||
    upper.includes('TELCEL') ||
    upper.includes('MOVISTAR') ||
    upper.includes('AT&T') ||
    upper.includes('UNEFON') ||
    upper.includes('BAIT') ||
    upper.includes('VIRGIN') ||
    upper.includes('PILLOFON') ||
    upper.includes('WIMO') ||
    upper.includes('ULTRACEL') ||
    upper.includes('MIMOVIL') ||
    upper.includes('BIGCEL')
  ) {
    return 'Recargas Telefónicas';
  }
  return 'Pago de Servicios';
}

function construirDescripcion(
  nombre: string,
  servicio: string,
  categoria: ProductCategory,
  precio: number,
): string {
  const montoStr =
    precio > 0 ? ` por $${precio.toFixed(2)} MXN` : ' con monto abierto o de recibo';
  if (categoria === 'Recargas Telefónicas') {
    return `Acreditación inmediata de tiempo aire / datos móviles para ${servicio} (${nombre})${montoStr} a número celular de 10 dígitos.`;
  }
  if (categoria === 'Entretenimiento y Pines') {
    return `Adquisición de código o PIN electrónico para ${nombre} (${servicio})${montoStr} con entrega inmediata en tu comprobante.`;
  }
  return `Pago electrónico de recibo o referencia para el servicio ${servicio} (${nombre})${montoStr} procesado en línea vía GestoPago.`;
}

function resolverLogoUrlSeguro(
  rawLogoUrl: unknown,
  parsedIdServExplicito: number,
  idServVerificado: number | undefined,
  idProducto: number,
): string | undefined {
  if (typeof rawLogoUrl === 'string' && rawLogoUrl.trim().length > 0) {
    const limpio = rawLogoUrl.trim();
    const sufijoIdProducto = `/${idProducto}.png`;
    if (
      idProducto > 0 &&
      limpio.startsWith(GESTOPAGO_LOGO_BASE_URL) &&
      limpio.endsWith(sufijoIdProducto) &&
      !IDS_SERVICIO_LOGO_VERIFICADOS.has(idProducto)
    ) {
      return idServVerificado ? construirLogoUrlGestoPago(idServVerificado) : undefined;
    }
    return limpio;
  }

  if (!Number.isNaN(parsedIdServExplicito) && parsedIdServExplicito > 0) {
    if (
      parsedIdServExplicito === idProducto &&
      !IDS_SERVICIO_LOGO_VERIFICADOS.has(parsedIdServExplicito)
    ) {
      return idServVerificado ? construirLogoUrlGestoPago(idServVerificado) : undefined;
    }
    return construirLogoUrlGestoPago(parsedIdServExplicito);
  }

  if (idServVerificado !== undefined) {
    return construirLogoUrlGestoPago(idServVerificado);
  }

  return undefined;
}

export function parseCatalogProduct(json: Record<string, unknown>): CatalogProduct {
  const rawIdProd = json.idProducto ?? json.productId ?? json.id ?? '0';
  const idProducto = Number.parseInt(String(rawIdProd), 10) || 0;

  const nombre = String(json.producto ?? json.name ?? `Producto #${idProducto}`).trim();
  const servicioRaw =
    typeof json.servicio === 'string' && json.servicio.trim().length > 0
      ? json.servicio.trim()
      : inferirMarcaServicio(nombre, idProducto);

  const rawIdServ = json.idServicio;
  const parsedIdServ =
    rawIdServ !== undefined && rawIdServ !== null && String(rawIdServ).trim() !== ''
      ? Number.parseInt(String(rawIdServ), 10)
      : Number.NaN;

  const idServVerificado = inferirIdServicioVerificado(nombre, servicioRaw, idProducto);
  const idServicio = Number.isNaN(parsedIdServ)
    ? inferirIdServicioOperacion(nombre, servicioRaw, idProducto)
    : parsedIdServ;

  const precioRaw = json.precio ?? json.price ?? 0;
  const precio =
    typeof precioRaw === 'number'
      ? precioRaw
      : Number.parseFloat(String(precioRaw)) || 0;

  const tipoFrontRaw =
    json.tipoFront !== undefined && json.tipoFront !== null && String(json.tipoFront).trim() !== ''
      ? String(json.tipoFront).trim()
      : undefined;
  const categoria = clasificarCategoria(nombre, servicioRaw, tipoFrontRaw);
  const tipoFront = tipoFrontRaw ?? (categoria === 'Recargas Telefónicas' ? '1' : '2');

  const disponible =
    typeof json.disponible === 'boolean'
      ? json.disponible
      : typeof json.active === 'boolean'
        ? json.active
        : true;

  const legendRaw = json.legend ?? json.leyenda;
  const legend = legendRaw !== undefined && legendRaw !== null ? String(legendRaw).trim() : '';
  const descripcion =
    legend.length > 0 ? legend : construirDescripcion(nombre, servicioRaw, categoria, precio);

  const esRecarga = tipoFront === '1' || categoria === 'Recargas Telefónicas';
  const logoUrl = resolverLogoUrlSeguro(json.logoUrl, parsedIdServ, idServVerificado, idProducto);

  return {
    idProducto,
    idServicio,
    nombre,
    servicio: servicioRaw,
    categoria,
    tipoFront,
    precio,
    disponible,
    descripcion,
    tipoReferencia:
      json.tipoReferencia !== undefined && json.tipoReferencia !== null
        ? String(json.tipoReferencia)
        : undefined,
    esRecarga,
    logoUrl,
  };
}
