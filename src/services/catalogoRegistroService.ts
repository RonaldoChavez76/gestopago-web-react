import { type ApiClient } from '../core/network/apiClient';

export interface EstadoMunicipiosItem {
  estado: string;
  municipios: string[];
}

export interface NacionalidadItem {
  nacionalidad: string;
  pais: string;
}

export interface CodigoPostalResultado {
  codigoPostal: string;
  encontrado: boolean;
  pais: string;
  estado: string;
  municipioSugerido: string;
  municipiosEstado: string[];
  colonias: string[];
}

export const ESTADOS_MEXICO_FALLBACK: EstadoMunicipiosItem[] = [
  { estado: 'Aguascalientes', municipios: ['Aguascalientes', 'Jesús María', 'Calvillo', 'Rincón de Romos', 'Pabellón de Arteaga'] },
  { estado: 'Baja California', municipios: ['Tijuana', 'Mexicali', 'Ensenada', 'Playas de Rosarito', 'Tecate'] },
  { estado: 'Baja California Sur', municipios: ['La Paz', 'Los Cabos', 'Comondú', 'Mulegé', 'Loreto'] },
  { estado: 'Campeche', municipios: ['Campeche', 'Carmen', 'Champotón', 'Escárcega', 'Calkiní'] },
  { estado: 'Chiapas', municipios: ['Tuxtla Gutiérrez', 'Tapachula', 'San Cristóbal de las Casas', 'Comitán de Domínguez', 'Palenque'] },
  { estado: 'Chihuahua', municipios: ['Chihuahua', 'Juárez', 'Cuauhtémoc', 'Delicias', 'Hidalgo del Parral'] },
  { estado: 'Ciudad de México', municipios: ['Álvaro Obregón', 'Azcapotzalco', 'Benito Juárez', 'Coyoacán', 'Cuajimalpa de Morelos', 'Cuauhtémoc', 'Gustavo A. Madero', 'Iztacalco', 'Iztapalapa', 'Magdalena Contreras', 'Miguel Hidalgo', 'Milpa Alta', 'Tláhuac', 'Tlalpan', 'Venustiano Carranza', 'Xochimilco'] },
  { estado: 'Coahuila', municipios: ['Saltillo', 'Torreón', 'Monclova', 'Piedras Negras', 'Acuña', 'Ramos Arizpe'] },
  { estado: 'Colima', municipios: ['Colima', 'Manzanillo', 'Tecomán', 'Villa de Álvarez', 'Armería'] },
  { estado: 'Durango', municipios: ['Durango', 'Gómez Palacio', 'Lerdo', 'Pueblo Nuevo', 'Santiago Papasquiaro'] },
  { estado: 'Estado de México', municipios: ['Toluca', 'Ecatepec de Morelos', 'Naucalpan de Juárez', 'Nezahualcóyotl', 'Tlalnepantla de Baz', 'Atizapán de Zaragoza', 'Metepec', 'Cuautitlán Izcalli', 'Texcoco'] },
  { estado: 'Guanajuato', municipios: ['San Felipe', 'León', 'Guanajuato', 'Irapuato', 'Celaya', 'Salamanca', 'Dolores Hidalgo', 'San Miguel de Allende', 'Silao', 'Pénjamo', 'Valle de Santiago', 'Acámbaro'] },
  { estado: 'Guerrero', municipios: ['Acapulco de Juárez', 'Chilpancingo de los Bravo', 'Iguala de la Independencia', 'Zihuatanejo de Azueta', 'Taxco de Alarcón'] },
  { estado: 'Hidalgo', municipios: ['Pachuca de Soto', 'Tulancingo de Bravo', 'Tula de Allende', 'Mineral de la Reforma', 'Huejutla de Reyes'] },
  { estado: 'Jalisco', municipios: ['Guadalajara', 'Zapopan', 'San Pedro Tlaquepaque', 'Tlajomulco de Zúñiga', 'Tonalá', 'Puerto Vallarta', 'Lagos de Moreno'] },
  { estado: 'Michoacán', municipios: ['Morelia', 'Uruapan', 'Zamora', 'Lázaro Cárdenas', 'Zitácuaro', 'Pátzcuaro'] },
  { estado: 'Morelos', municipios: ['Cuernavaca', 'Jiutepec', 'Cuautla', 'Temixco', 'Yautepec'] },
  { estado: 'Nayarit', municipios: ['Tepic', 'Bahía de Banderas', 'Santiago Ixcuintla', 'Compostela', 'Xalisco'] },
  { estado: 'Nuevo León', municipios: ['Monterrey', 'Guadalupe', 'Apodaca', 'San Nicolás de los Garza', 'San Pedro Garza García', 'Santa Catarina', 'General Escobedo'] },
  { estado: 'Oaxaca', municipios: ['Oaxaca de Juárez', 'San Juan Bautista Tuxtepec', 'Salina Cruz', 'Juchitán de Zaragoza', 'Santa Cruz Xoxocotlán'] },
  { estado: 'Puebla', municipios: ['Puebla', 'Tehuacán', 'San Andrés Cholula', 'San Pedro Cholula', 'Atlixco', 'San Martín Texmelucan'] },
  { estado: 'Querétaro', municipios: ['Querétaro', 'San Juan del Río', 'Corregidora', 'El Marqués', 'Tequisquiapan'] },
  { estado: 'Quintana Roo', municipios: ['Benito Juárez', 'Solidaridad', 'Othón P. Blanco', 'Cozumel', 'Tulum', 'Cancún'] },
  { estado: 'San Luis Potosí', municipios: ['San Luis Potosí', 'Soledad de Graciano Sánchez', 'Ciudad Valles', 'Matehuala', 'Rioverde'] },
  { estado: 'Sinaloa', municipios: ['Culiacán', 'Mazatlán', 'Ahome', 'Guasave', 'Navolato'] },
  { estado: 'Sonora', municipios: ['Hermosillo', 'Cajeme', 'Nogales', 'San Luis Río Colorado', 'Guaymas'] },
  { estado: 'Tabasco', municipios: ['Centro', 'Cárdenas', 'Comalcalco', 'Huimanguillo', 'Macuspana'] },
  { estado: 'Tamaulipas', municipios: ['Reynosa', 'Matamoros', 'Nuevo Laredo', 'Tampico', 'Victoria', 'Ciudad Madero'] },
  { estado: 'Tlaxcala', municipios: ['Tlaxcala', 'Apizaco', 'Huamantla', 'Chiautempan', 'Zacatelco'] },
  { estado: 'Veracruz', municipios: ['Veracruz', 'Xalapa', 'Coatzacoalcos', 'Córdoba', 'Orizaba', 'Poza Rica de Hidalgo', 'Boca del Río'] },
  { estado: 'Yucatán', municipios: ['Mérida', 'Kanasín', 'Valladolid', 'Progreso', 'Tizimín'] },
  { estado: 'Zacatecas', municipios: ['Zacatecas', 'Guadalupe', 'Fresnillo', 'Jerez', 'Río Grande'] },
];

export const NACIONALIDADES_FALLBACK: NacionalidadItem[] = [
  { nacionalidad: 'Mexicana', pais: 'México' },
  { nacionalidad: 'Estadounidense', pais: 'Estados Unidos' },
  { nacionalidad: 'Canadiense', pais: 'Canadá' },
  { nacionalidad: 'Colombiana', pais: 'Colombia' },
  { nacionalidad: 'Argentina', pais: 'Argentina' },
  { nacionalidad: 'Española', pais: 'España' },
  { nacionalidad: 'Chilena', pais: 'Chile' },
  { nacionalidad: 'Peruana', pais: 'Perú' },
  { nacionalidad: 'Brasileña', pais: 'Brasil' },
  { nacionalidad: 'Ecuatoriana', pais: 'Ecuador' },
  { nacionalidad: 'Venezolana', pais: 'Venezuela' },
  { nacionalidad: 'Guatemalteca', pais: 'Guatemala' },
  { nacionalidad: 'Hondureña', pais: 'Honduras' },
  { nacionalidad: 'Salvadoreña', pais: 'El Salvador' },
  { nacionalidad: 'Costarricense', pais: 'Costa Rica' },
  { nacionalidad: 'Panameña', pais: 'Panamá' },
  { nacionalidad: 'Cubana', pais: 'Cuba' },
  { nacionalidad: 'Dominicana', pais: 'República Dominicana' },
  { nacionalidad: 'Uruguaya', pais: 'Uruguay' },
  { nacionalidad: 'Paraguaya', pais: 'Paraguay' },
  { nacionalidad: 'Boliviana', pais: 'Bolivia' },
  { nacionalidad: 'Alemana', pais: 'Alemania' },
  { nacionalidad: 'Francesa', pais: 'Francia' },
  { nacionalidad: 'Italiana', pais: 'Italia' },
  { nacionalidad: 'Británica', pais: 'Reino Unido' },
  { nacionalidad: 'Portuguesa', pais: 'Portugal' },
  { nacionalidad: 'Japonesa', pais: 'Japón' },
  { nacionalidad: 'Coreana', pais: 'Corea del Sur' },
  { nacionalidad: 'China', pais: 'China' },
];

export const OCUPACIONES_FALLBACK: string[] = [
  'Estudiante',
  'Empleado de sector privado',
  'Servidor público',
  'Comerciante',
  'Empresario / Independiente',
  'Ingeniero en sistemas / Tecnología',
  'Docente / Académico',
  'Profesional de la salud',
  'Contador / Finanzas',
  'Abogado / Jurídico',
  'Arquitecto / Diseño',
  'Técnico / Oficio',
  'Agricultor / Ganadero',
  'Transportista / Logística',
  'Ventas / Atención a clientes',
  'Administración / Recursos Humanos',
  'Mercadotecnia / Comunicación',
  'Trabajo del hogar',
  'Jubilado / Pensionado',
];

export class CatalogoRegistroService {
  private readonly apiClient: ApiClient;

  constructor(apiClient: ApiClient) {
    this.apiClient = apiClient;
  }

  async obtenerEstados(): Promise<EstadoMunicipiosItem[]> {
    try {
      const response = await this.apiClient.getJson<Record<string, unknown>[]>(
        '/catalogos/estados',
        { requiereAuth: false },
      );
      if (Array.isArray(response.data) && response.data.length > 0) {
        return response.data
          .map((item) => ({
            estado: String(item.estado ?? '').trim(),
            municipios: Array.isArray(item.municipios)
              ? item.municipios.map((m) => String(m).trim()).filter(Boolean)
              : [],
          }))
          .filter((item) => item.estado.length > 0);
      }
    } catch {
      return ESTADOS_MEXICO_FALLBACK;
    }
    return ESTADOS_MEXICO_FALLBACK;
  }

  async obtenerNacionalidades(): Promise<NacionalidadItem[]> {
    try {
      const response = await this.apiClient.getJson<Record<string, unknown>[]>(
        '/catalogos/nacionalidades',
        { requiereAuth: false },
      );
      if (Array.isArray(response.data) && response.data.length > 0) {
        return response.data
          .map((item) => ({
            nacionalidad: String(item.nacionalidad ?? '').trim(),
            pais: String(item.pais ?? '').trim(),
          }))
          .filter((item) => item.nacionalidad.length > 0);
      }
    } catch {
      return NACIONALIDADES_FALLBACK;
    }
    return NACIONALIDADES_FALLBACK;
  }

  async obtenerOcupaciones(): Promise<string[]> {
    try {
      const response = await this.apiClient.getJson<string[]>(
        '/catalogos/ocupaciones',
        { requiereAuth: false },
      );
      if (Array.isArray(response.data) && response.data.length > 0) {
        const lista = response.data.map((o) => String(o).trim()).filter(Boolean);
        if (lista.length > 0) return lista;
      }
    } catch {
      return OCUPACIONES_FALLBACK;
    }
    return OCUPACIONES_FALLBACK;
  }

  async consultarCodigoPostal(codigoPostal: string): Promise<CodigoPostalResultado> {
    const limpio = codigoPostal.trim();
    if (!/^[0-9]{5}$/.test(limpio)) {
      return {
        codigoPostal: limpio,
        encontrado: false,
        pais: 'México',
        estado: '',
        municipioSugerido: '',
        municipiosEstado: [],
        colonias: [],
      };
    }

    try {
      const response = await this.apiClient.getJson<Record<string, unknown>>(
        `/catalogos/codigo-postal/${limpio}`,
        { requiereAuth: false },
      );
      const raw = response.data ?? {};
      return {
        codigoPostal: String(raw.codigoPostal ?? limpio),
        encontrado: Boolean(raw.encontrado),
        pais: String(raw.pais ?? 'México'),
        estado: String(raw.estado ?? ''),
        municipioSugerido: String(raw.municipioSugerido ?? ''),
        municipiosEstado: Array.isArray(raw.municipiosEstado)
          ? raw.municipiosEstado.map((m) => String(m).trim()).filter(Boolean)
          : [],
        colonias: Array.isArray(raw.colonias)
          ? raw.colonias.map((c) => String(c).trim()).filter(Boolean)
          : [],
      };
    } catch {
      return {
        codigoPostal: limpio,
        encontrado: false,
        pais: 'México',
        estado: '',
        municipioSugerido: '',
        municipiosEstado: [],
        colonias: [],
      };
    }
  }

  async verificarCorreoDisponible(
    correo: string,
  ): Promise<{ disponible: boolean; mensaje: string }> {
    const limpio = correo.trim();
    if (limpio.length === 0) {
      return { disponible: true, mensaje: '' };
    }
    try {
      const response = await this.apiClient.getJson<Record<string, unknown>>(
        '/catalogos/correo-disponible',
        {
          queryParameters: { correo: limpio },
          requiereAuth: false,
        },
      );
      const raw = response.data ?? {};
      const disponible = raw.disponible !== false;
      const mensaje = String(raw.mensaje ?? '').trim();
      return { disponible, mensaje };
    } catch {
      return { disponible: true, mensaje: '' };
    }
  }
}
