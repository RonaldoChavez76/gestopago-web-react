import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe2,
  Lock,
  Search,
  Shield,
  UserPlus,
} from 'lucide-react';
import {
  FieldLiveStatus,
  FormValidationSummaryBar,
  PasswordLiveChecklist,
} from '../components/FormValidationFeedback';
import { useSession } from '../context/SessionContext';
import { ApiException } from '../core/network/apiClient';
import {
  type RegistroClienteForm,
  type RegistroClienteResultado,
  crearFormularioRegistroInicial,
  sanitizarCalle,
  sanitizarColonia,
  sanitizarCurp,
  sanitizarLugar,
  sanitizarNumeroDomicilio,
  sanitizarRfc,
  sanitizarSinEspacios,
  sanitizarSoloDigitos,
  sanitizarSoloLetras,
  sanitizarTextoEmpresa,
  sanitizarTextoOcupacion,
  validarCamposRegistro,
} from '../models/cliente';
import {
  CatalogoRegistroService,
  ESTADOS_MEXICO_FALLBACK,
  INGRESOS_MENSUALES_FALLBACK,
  NACIONALIDADES_FALLBACK,
  OCUPACIONES_FALLBACK,
  type EstadoMunicipiosItem,
  type IngresoMensualItem,
  type NacionalidadItem,
} from '../services/catalogoRegistroService';
import { ClienteService } from '../services/clienteService';

export interface RegisterPageProps {
  clienteServiceOverride?: ClienteService;
  catalogoServiceOverride?: CatalogoRegistroService;
}

const VALOR_OTRA_NACIONALIDAD = '__OTRA__';
const VALOR_OTRA_OCUPACION = '__OTRA__';

const PASOS_REGISTRO = [
  { numero: 1, titulo: 'Datos Personales', subtitulo: 'Nombre, fecha e identificación' },
  { numero: 2, titulo: 'Nacionalidad y Domicilio', subtitulo: 'País, CP, estado y dirección' },
  { numero: 3, titulo: 'Contacto y Empleo', subtitulo: 'Correo, teléfonos y ocupación' },
  { numero: 4, titulo: 'Seguridad', subtitulo: 'Contraseña y confirmación' },
] as const;

const CLAVES_POR_PASO: Record<number, string[]> = {
  1: [
    'primerNombre',
    'segundoNombre',
    'apellidoPaterno',
    'apellidoMaterno',
    'fechaNacimiento',
    'sexo',
    'estadoCivil',
    'curp',
    'rfc',
  ],
  2: [
    'nacionalidad',
    'domicilio.pais',
    'domicilio.codigoPostal',
    'domicilio.estado',
    'domicilio.municipio',
    'domicilio.colonia',
    'domicilio.calle',
    'domicilio.numeroExterior',
    'domicilio.numeroInterior',
  ],
  3: [
    'correo',
    'telefonoMovil',
    'telefonoAlternativo',
    'ocupacion',
    'empresa',
    'ingresoMensual',
  ],
  4: ['password', 'confirmarPassword'],
};

function claseInput(tieneError: boolean): string {
  return `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
    tieneError
      ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
      : 'border-borde focus:border-primario focus:ring-primario/20'
  }`;
}

export function RegisterPage({
  clienteServiceOverride,
  catalogoServiceOverride,
}: RegisterPageProps) {
  const navigate = useNavigate();
  const { apiClient, estaAutenticado } = useSession();

  const service = useMemo(
    () => clienteServiceOverride ?? new ClienteService({ apiClient }),
    [clienteServiceOverride, apiClient],
  );
  const catalogoService = useMemo(
    () => catalogoServiceOverride ?? new CatalogoRegistroService(apiClient),
    [catalogoServiceOverride, apiClient],
  );

  const [form, setForm] = useState<RegistroClienteForm>(() => crearFormularioRegistroInicial());
  const [pasoActual, setPasoActual] = useState(1);
  const [intentoPorPaso, setIntentoPorPaso] = useState<Record<number, boolean>>({});
  const [campoActivo, setCampoActivo] = useState<string | null>(null);
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [errorMensaje, setErrorMensaje] = useState<string | null>(null);
  const [registroExitoso, setRegistroExitoso] = useState<RegistroClienteResultado | null>(null);

  const [estadosCatalogo, setEstadosCatalogo] = useState<EstadoMunicipiosItem[]>(ESTADOS_MEXICO_FALLBACK);
  const [nacionalidadesCatalogo, setNacionalidadesCatalogo] = useState<NacionalidadItem[]>(NACIONALIDADES_FALLBACK);
  const [ocupacionesCatalogo, setOcupacionesCatalogo] = useState<string[]>(OCUPACIONES_FALLBACK);
  const [ingresosCatalogo, setIngresosCatalogo] = useState<IngresoMensualItem[]>(INGRESOS_MENSUALES_FALLBACK);

  const [usandoOtraNacionalidad, setUsandoOtraNacionalidad] = useState(false);
  const [usandoOtraOcupacion, setUsandoOtraOcupacion] = useState(false);

  const [consultandoCp, setConsultandoCp] = useState(false);
  const [avisoCp, setAvisoCp] = useState<string | null>(null);
  const [coloniasCp, setColoniasCp] = useState<string[]>([]);
  const ultimoCpConsultadoRef = useRef<string>('');
  const [verificandoCorreo, setVerificandoCorreo] = useState(false);
  const [errorCorreoDuplicado, setErrorCorreoDuplicado] = useState<string | null>(null);
  const ultimoCorreoVerificadoRef = useRef<string>('');
  const correoReqSeqRef = useRef(0);
  const envioEnCursoRef = useRef(false);

  useEffect(() => {
    let cancelado = false;
    void Promise.all([
      catalogoService.obtenerEstados(),
      catalogoService.obtenerNacionalidades(),
      catalogoService.obtenerOcupaciones(),
      catalogoService.obtenerIngresosMensuales(),
    ]).then(([estados, nacionalidades, ocupaciones, ingresos]) => {
      if (cancelado) return;
      if (estados.length > 0) setEstadosCatalogo(estados);
      if (nacionalidades.length > 0) setNacionalidadesCatalogo(nacionalidades);
      if (ocupaciones.length > 0) setOcupacionesCatalogo(ocupaciones);
      if (ingresos.length > 0) setIngresosCatalogo(ingresos);
    });
    return () => {
      cancelado = true;
    };
  }, [catalogoService]);

  const erroresEnVivo = useMemo(() => validarCamposRegistro(form), [form]);
  const errorCorreoCombinado = erroresEnVivo.correo ?? errorCorreoDuplicado ?? undefined;
  const erroresPasoActual = useMemo(() => {
    const claves = CLAVES_POR_PASO[pasoActual] ?? [];
    const filtrados: Record<string, string> = {};
    for (const clave of claves) {
      const err = clave === 'correo' ? errorCorreoCombinado : erroresEnVivo[clave];
      if (err) {
        filtrados[clave] = err;
      }
    }
    return filtrados;
  }, [erroresEnVivo, errorCorreoCombinado, pasoActual]);
  const totalPendientesPaso = Object.keys(erroresPasoActual).length;

  useEffect(() => {
    const correoLimpio = form.correo.trim();
    if (pasoActual !== 3 || erroresEnVivo.correo || correoLimpio.length === 0) {
      setErrorCorreoDuplicado(null);
      setVerificandoCorreo(false);
      return;
    }
    if (ultimoCorreoVerificadoRef.current === correoLimpio.toLowerCase()) {
      return;
    }

    const seq = ++correoReqSeqRef.current;
    setVerificandoCorreo(true);
    const timer = window.setTimeout(() => {
      void catalogoService.verificarCorreoDisponible(correoLimpio).then((res) => {
        if (correoReqSeqRef.current !== seq) return;
        setVerificandoCorreo(false);
        ultimoCorreoVerificadoRef.current = correoLimpio.toLowerCase();
        setErrorCorreoDuplicado(
          res.disponible
            ? null
            : res.mensaje || 'Este correo electrónico ya está registrado en GestoPago.',
        );
      });
    }, 350);

    return () => {
      window.clearTimeout(timer);
    };
  }, [form.correo, pasoActual, erroresEnVivo.correo, catalogoService]);

  const municipiosEstadoActual = useMemo(() => {
    const estadoBuscado = form.domicilio.estado.trim().toLowerCase();
    if (!estadoBuscado) return [];
    const encontrado = estadosCatalogo.find(
      (item) => item.estado.trim().toLowerCase() === estadoBuscado,
    );
    return encontrado?.municipios ?? [];
  }, [estadosCatalogo, form.domicilio.estado]);

  if (estaAutenticado) {
    return <Navigate to="/" replace />;
  }

  const actualizarCampo = <K extends keyof RegistroClienteForm>(
    campo: K,
    valor: RegistroClienteForm[K],
  ) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    if (errorMensaje) setErrorMensaje(null);
  };

  const actualizarDomicilio = (
    campo: keyof RegistroClienteForm['domicilio'],
    valor: string,
  ) => {
    setForm((prev) => ({
      ...prev,
      domicilio: { ...prev.domicilio, [campo]: valor },
    }));
    if (errorMensaje) setErrorMensaje(null);
  };

  const consultarCodigoPostal = async (cpInput: string) => {
    const cp = cpInput.trim();
    if (!/^[0-9]{5}$/.test(cp)) {
      return;
    }
    ultimoCpConsultadoRef.current = cp;
    setConsultandoCp(true);
    setAvisoCp(null);
    try {
      const resultado = await catalogoService.consultarCodigoPostal(cp);
      if (ultimoCpConsultadoRef.current !== cp) return;
      if (resultado.encontrado) {
        setColoniasCp(resultado.colonias);
        setForm((prev) => ({
          ...prev,
          domicilio: {
            ...prev.domicilio,
            pais: resultado.pais || prev.domicilio.pais,
            estado: resultado.estado || prev.domicilio.estado,
            municipio: resultado.municipioSugerido || prev.domicilio.municipio,
            colonia:
              prev.domicilio.colonia.trim().length === 0 && resultado.colonias.length > 0
                ? resultado.colonias[0]
                : prev.domicilio.colonia,
          },
        }));
        const partes = [resultado.municipioSugerido, resultado.estado].filter(Boolean);
        setAvisoCp(
          partes.length > 0
            ? `CP ${cp} encontrado: ${partes.join(', ')}.`
            : `CP ${cp} consultado correctamente.`,
        );
      } else {
        setColoniasCp([]);
        setAvisoCp(
          'No se encontraron sugerencias automáticas para ese CP; puedes seleccionar o capturar tus datos manualmente.',
        );
      }
    } finally {
      setConsultandoCp(false);
    }
  };

  const manejarCambioCodigoPostal = (valorCrudo: string) => {
    const cp = sanitizarSoloDigitos(valorCrudo, 5);
    actualizarDomicilio('codigoPostal', cp);
    if (cp.length === 5 && cp !== ultimoCpConsultadoRef.current) {
      void consultarCodigoPostal(cp);
    } else if (cp.length < 5) {
      setColoniasCp([]);
      setAvisoCp(null);
    }
  };

  const manejarSeleccionNacionalidad = (valor: string) => {
    if (errorMensaje) setErrorMensaje(null);
    if (valor === VALOR_OTRA_NACIONALIDAD) {
      setUsandoOtraNacionalidad(true);
      actualizarCampo('nacionalidad', '');
      return;
    }
    setUsandoOtraNacionalidad(false);
    const encontrada = nacionalidadesCatalogo.find((item) => item.nacionalidad === valor);
    setForm((prev) => ({
      ...prev,
      nacionalidad: valor,
      domicilio: {
        ...prev.domicilio,
        pais: encontrada?.pais ?? prev.domicilio.pais,
      },
    }));
  };

  const manejarSeleccionOcupacion = (valor: string) => {
    if (errorMensaje) setErrorMensaje(null);
    if (valor === VALOR_OTRA_OCUPACION) {
      setUsandoOtraOcupacion(true);
      actualizarCampo('ocupacion', '');
      return;
    }
    setUsandoOtraOcupacion(false);
    actualizarCampo('ocupacion', valor);
  };

  const intentoPasoActual = Boolean(intentoPorPaso[pasoActual]);

  const tieneErrorVisual = (clave: string, valor: string): boolean => {
    const err = clave === 'correo' ? errorCorreoCombinado : erroresEnVivo[clave];
    if (!err) return false;
    return valor.trim().length > 0 || intentoPasoActual;
  };

  const avanzarPaso = async () => {
    setErrorMensaje(null);
    if (totalPendientesPaso > 0) {
      setIntentoPorPaso((prev) => ({ ...prev, [pasoActual]: true }));
      setErrorMensaje(
        `Completa o corrige ${totalPendientesPaso} ${
          totalPendientesPaso === 1 ? 'campo pendiente' : 'campos pendientes'
        } del Paso ${pasoActual} antes de continuar.`,
      );
      return;
    }
    if (pasoActual === 3) {
      const correoLimpio = form.correo.trim();
      if (ultimoCorreoVerificadoRef.current !== correoLimpio.toLowerCase()) {
        setVerificandoCorreo(true);
        const res = await catalogoService.verificarCorreoDisponible(correoLimpio);
        setVerificandoCorreo(false);
        ultimoCorreoVerificadoRef.current = correoLimpio.toLowerCase();
        if (!res.disponible) {
          const msg = res.mensaje || 'Este correo electrónico ya está registrado en GestoPago.';
          setErrorCorreoDuplicado(msg);
          setIntentoPorPaso((prev) => ({ ...prev, 3: true }));
          setErrorMensaje(msg);
          return;
        }
        setErrorCorreoDuplicado(null);
      }
    }
    setCampoActivo(null);
    setPasoActual((prev) => Math.min(4, prev + 1));
  };

  const retrocederPaso = () => {
    setErrorMensaje(null);
    setCampoActivo(null);
    setPasoActual((prev) => Math.max(1, prev - 1));
  };

  const manejarSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pasoActual < 4) {
      await avanzarPaso();
      return;
    }
    if (cargando || envioEnCursoRef.current) {
      return;
    }
    setIntentoPorPaso({ 1: true, 2: true, 3: true, 4: true });
    setErrorMensaje(null);

    const errores = validarCamposRegistro(form);
    const listaErrores = Object.values(errores);
    if (listaErrores.length > 0) {
      setErrorMensaje(
        `No se envió la solicitud porque faltan o tienen formato inválido ${listaErrores.length} campos requeridos.`,
      );
      return;
    }

    envioEnCursoRef.current = true;
    setCargando(true);
    try {
      const resultado = await service.registrarCliente(form);
      setRegistroExitoso(resultado);
    } catch (error) {
      setErrorMensaje(
        error instanceof ApiException
          ? error.message
          : 'No fue posible completar el registro del cliente.',
      );
    } finally {
      setCargando(false);
      envioEnCursoRef.current = false;
    }
  };

  if (registroExitoso) {
    return (
      <div className="min-h-screen bg-fondo flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md bg-white rounded-2xl border border-borde p-7 shadow-xs text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900">¡Cuenta Registrada!</h1>
            <p className="text-sm text-slate-600 mt-1.5">
              Tu perfil y cuenta bancaria digital fueron dados de alta correctamente en GestoPago.
            </p>
          </div>

          <div className="rounded-xl bg-fondo border border-borde p-4 text-left space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Correo registrado:</span>
              <span className="font-semibold text-slate-900">{registroExitoso.correo}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Número de cuenta:</span>
              <span className="font-bold text-primario-oscuro">{registroExitoso.numeroCuenta}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate('/login', {
                replace: true,
                state: {
                  correoRegistrado: registroExitoso.correo,
                  cuentaRegistrada: registroExitoso.numeroCuenta,
                },
              })
            }
            className="w-full rounded-xl bg-primario px-4 py-3.5 text-sm font-semibold text-white hover:bg-primario-oscuro transition-colors cursor-pointer"
          >
            Ir a Iniciar Sesión
          </button>
        </div>
      </div>
    );
  }

  const valorSelectNacionalidad = usandoOtraNacionalidad
    ? VALOR_OTRA_NACIONALIDAD
    : nacionalidadesCatalogo.some((item) => item.nacionalidad === form.nacionalidad)
      ? form.nacionalidad
      : VALOR_OTRA_NACIONALIDAD;

  const valorSelectOcupacion = usandoOtraOcupacion
    ? VALOR_OTRA_OCUPACION
    : form.ocupacion === ''
      ? ''
      : ocupacionesCatalogo.includes(form.ocupacion)
        ? form.ocupacion
        : VALOR_OTRA_OCUPACION;

  const mostrarChecklistPassword =
    campoActivo === 'reg-password' ||
    campoActivo === 'reg-confirmar-password' ||
    form.password.length > 0 ||
    form.confirmarPassword.length > 0 ||
    Boolean(intentoPorPaso[4]);

  return (
    <div className="min-h-screen bg-fondo py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al Login</span>
          </Link>
          <span className="rounded-full bg-primario-suave px-3 py-1 text-xs font-bold text-primario-oscuro">
            Paso {pasoActual} de 4
          </span>
        </div>

        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-primario-suave text-primario flex items-center justify-center mb-3 shadow-xs">
            <UserPlus className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Crear Cuenta en GestoPago</h1>
          <p className="text-sm text-slate-600 mt-1">
            Completa tu registro paso a paso para abrir tu cuenta bancaria digital con 2FA.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {PASOS_REGISTRO.map((paso) => {
            const completado = paso.numero < pasoActual;
            const enCurso = paso.numero === pasoActual;
            return (
              <button
                key={paso.numero}
                type="button"
                disabled={paso.numero > pasoActual}
                onClick={() => {
                  if (paso.numero < pasoActual) {
                    setErrorMensaje(null);
                    setCampoActivo(null);
                    setPasoActual(paso.numero);
                  }
                }}
                className={`rounded-2xl border p-3 text-left transition-colors ${
                  enCurso
                    ? 'border-primario bg-white shadow-xs'
                    : completado
                      ? 'border-emerald-300 bg-emerald-50/70 hover:bg-emerald-50 cursor-pointer'
                      : 'border-borde bg-white/60 text-slate-400 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wide ${
                      enCurso
                        ? 'text-primario'
                        : completado
                          ? 'text-emerald-700'
                          : 'text-slate-400'
                    }`}
                  >
                    Paso {paso.numero}
                  </span>
                  {completado && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                </div>
                <p className="mt-1 text-xs font-bold text-slate-900">{paso.titulo}</p>
                <p className="text-[11px] text-slate-500">{paso.subtitulo}</p>
              </button>
            );
          })}
        </div>

        <form
          noValidate
          onSubmit={(e) => void manejarSubmit(e)}
          onFocusCapture={(e) => {
            if (e.target instanceof HTMLElement && e.target.id) {
              setCampoActivo(e.target.id);
            }
          }}
          onBlurCapture={(e) => {
            if (e.target instanceof HTMLElement && e.target.id) {
              const id = e.target.id;
              setCampoActivo((prev) => (prev === id ? null : prev));
            }
          }}
          className="bg-white rounded-3xl border border-borde p-6 sm:p-8 shadow-xs space-y-6"
        >
          {pasoActual === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-borde pb-2.5">
                <Shield className="w-4 h-4 text-primario" />
                <h2 className="text-base font-bold text-slate-900">
                  Paso 1: Datos Personales e Identificación
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="reg-primer-nombre" className="block text-xs font-semibold text-slate-700 mb-1">
                    Primer nombre *
                  </label>
                  <input
                    id="reg-primer-nombre"
                    type="text"
                    minLength={2}
                    maxLength={50}
                    placeholder="Mínimo 2 letras"
                    value={form.primerNombre}
                    onChange={(e) => actualizarCampo('primerNombre', sanitizarSoloLetras(e.target.value, 50))}
                    className={claseInput(tieneErrorVisual('primerNombre', form.primerNombre))}
                  />
                  <FieldLiveStatus
                    valor={form.primerNombre}
                    error={erroresEnVivo.primerNombre}
                    activo={campoActivo === 'reg-primer-nombre'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="2 a 50 letras (sin números)"
                    ayudaValido="Nombre válido"
                  />
                </div>

                <div>
                  <label htmlFor="reg-segundo-nombre" className="block text-xs font-semibold text-slate-700 mb-1">
                    Segundo nombre
                  </label>
                  <input
                    id="reg-segundo-nombre"
                    type="text"
                    maxLength={50}
                    placeholder="Opcional (2-50 letras)"
                    value={form.segundoNombre}
                    onChange={(e) => actualizarCampo('segundoNombre', sanitizarSoloLetras(e.target.value, 50))}
                    className={claseInput(tieneErrorVisual('segundoNombre', form.segundoNombre))}
                  />
                  <FieldLiveStatus
                    valor={form.segundoNombre}
                    error={erroresEnVivo.segundoNombre}
                    activo={campoActivo === 'reg-segundo-nombre'}
                    requerido={false}
                    ayudaPendiente="2 a 50 letras si deseas capturarlo"
                    ayudaValido="Segundo nombre válido"
                  />
                </div>

                <div>
                  <label htmlFor="reg-apellido-paterno" className="block text-xs font-semibold text-slate-700 mb-1">
                    Apellido paterno *
                  </label>
                  <input
                    id="reg-apellido-paterno"
                    type="text"
                    minLength={2}
                    maxLength={50}
                    placeholder="Mínimo 2 letras"
                    value={form.apellidoPaterno}
                    onChange={(e) => actualizarCampo('apellidoPaterno', sanitizarSoloLetras(e.target.value, 50))}
                    className={claseInput(tieneErrorVisual('apellidoPaterno', form.apellidoPaterno))}
                  />
                  <FieldLiveStatus
                    valor={form.apellidoPaterno}
                    error={erroresEnVivo.apellidoPaterno}
                    activo={campoActivo === 'reg-apellido-paterno'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="2 a 50 letras (sin números)"
                    ayudaValido="Apellido paterno válido"
                  />
                </div>

                <div>
                  <label htmlFor="reg-apellido-materno" className="block text-xs font-semibold text-slate-700 mb-1">
                    Apellido materno *
                  </label>
                  <input
                    id="reg-apellido-materno"
                    type="text"
                    minLength={2}
                    maxLength={50}
                    placeholder="Mínimo 2 letras"
                    value={form.apellidoMaterno}
                    onChange={(e) => actualizarCampo('apellidoMaterno', sanitizarSoloLetras(e.target.value, 50))}
                    className={claseInput(tieneErrorVisual('apellidoMaterno', form.apellidoMaterno))}
                  />
                  <FieldLiveStatus
                    valor={form.apellidoMaterno}
                    error={erroresEnVivo.apellidoMaterno}
                    activo={campoActivo === 'reg-apellido-materno'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="2 a 50 letras (sin números)"
                    ayudaValido="Apellido materno válido"
                  />
                </div>

                <div>
                  <label htmlFor="reg-fecha-nac" className="block text-xs font-semibold text-slate-700 mb-1">
                    Fecha nacimiento *
                  </label>
                  <input
                    id="reg-fecha-nac"
                    type="date"
                    value={form.fechaNacimiento}
                    onChange={(e) => actualizarCampo('fechaNacimiento', e.target.value)}
                    className={claseInput(tieneErrorVisual('fechaNacimiento', form.fechaNacimiento))}
                  />
                  <FieldLiveStatus
                    valor={form.fechaNacimiento}
                    error={erroresEnVivo.fechaNacimiento}
                    activo={campoActivo === 'reg-fecha-nac'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="fecha válida (edad 18 a 120 años)"
                    ayudaValido="Mayoría de edad verificada"
                  />
                </div>

                <div>
                  <label htmlFor="reg-sexo" className="block text-xs font-semibold text-slate-700 mb-1">
                    Sexo *
                  </label>
                  <select
                    id="reg-sexo"
                    value={form.sexo}
                    onChange={(e) => actualizarCampo('sexo', e.target.value)}
                    className={claseInput(tieneErrorVisual('sexo', form.sexo))}
                  >
                    <option value="MASCULINO">MASCULINO</option>
                    <option value="FEMENINO">FEMENINO</option>
                  </select>
                  <FieldLiveStatus
                    valor={form.sexo}
                    error={erroresEnVivo.sexo}
                    activo={campoActivo === 'reg-sexo'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="selecciona sexo"
                    ayudaValido="Seleccionado"
                  />
                </div>

                <div>
                  <label htmlFor="reg-estado-civil" className="block text-xs font-semibold text-slate-700 mb-1">
                    Estado civil *
                  </label>
                  <select
                    id="reg-estado-civil"
                    value={form.estadoCivil}
                    onChange={(e) => actualizarCampo('estadoCivil', e.target.value)}
                    className={claseInput(tieneErrorVisual('estadoCivil', form.estadoCivil))}
                  >
                    <option value="Soltero">Soltero</option>
                    <option value="Soltera">Soltera</option>
                    <option value="Casado">Casado</option>
                    <option value="Casada">Casada</option>
                    <option value="Divorciado">Divorciado</option>
                    <option value="Viudo">Viudo</option>
                    <option value="Union libre">Unión libre</option>
                  </select>
                  <FieldLiveStatus
                    valor={form.estadoCivil}
                    error={erroresEnVivo.estadoCivil}
                    activo={campoActivo === 'reg-estado-civil'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="selecciona estado civil"
                    ayudaValido="Seleccionado"
                  />
                </div>

                <div>
                  <label htmlFor="reg-curp" className="block text-xs font-semibold text-slate-700 mb-1">
                    CURP (18 caracteres) *
                  </label>
                  <input
                    id="reg-curp"
                    type="text"
                    minLength={18}
                    maxLength={18}
                    placeholder="18 caracteres sin espacios"
                    value={form.curp}
                    onChange={(e) => actualizarCampo('curp', sanitizarCurp(e.target.value))}
                    className={`${claseInput(tieneErrorVisual('curp', form.curp))} uppercase`}
                  />
                  <FieldLiveStatus
                    valor={form.curp}
                    error={erroresEnVivo.curp}
                    activo={campoActivo === 'reg-curp'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente={`18 caracteres RENAPO (${form.curp.trim().length}/18)`}
                    ayudaValido="CURP con formato oficial válido"
                  />
                </div>

                <div>
                  <label htmlFor="reg-rfc" className="block text-xs font-semibold text-slate-700 mb-1">
                    RFC (12-13 caracteres) *
                  </label>
                  <input
                    id="reg-rfc"
                    type="text"
                    minLength={12}
                    maxLength={13}
                    placeholder="12-13 caracteres con homoclave"
                    value={form.rfc}
                    onChange={(e) => actualizarCampo('rfc', sanitizarRfc(e.target.value))}
                    className={`${claseInput(tieneErrorVisual('rfc', form.rfc))} uppercase`}
                  />
                  <FieldLiveStatus
                    valor={form.rfc}
                    error={erroresEnVivo.rfc}
                    activo={campoActivo === 'reg-rfc'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente={`12 o 13 caracteres SAT (${form.rfc.trim().length}/13)`}
                    ayudaValido="RFC con homoclave válido"
                  />
                </div>
              </div>
            </div>
          )}

          {pasoActual === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-borde pb-2.5">
                <Globe2 className="w-4 h-4 text-primario" />
                <h2 className="text-base font-bold text-slate-900">
                  Paso 2: Nacionalidad y Domicilio
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="reg-nacionalidad" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nacionalidad *
                  </label>
                  <select
                    id="reg-nacionalidad"
                    value={valorSelectNacionalidad}
                    onChange={(e) => manejarSeleccionNacionalidad(e.target.value)}
                    className={claseInput(tieneErrorVisual('nacionalidad', form.nacionalidad))}
                  >
                    {nacionalidadesCatalogo.map((item) => (
                      <option key={item.nacionalidad} value={item.nacionalidad}>
                        {item.nacionalidad}
                      </option>
                    ))}
                    <option value={VALOR_OTRA_NACIONALIDAD}>Otra nacionalidad</option>
                  </select>
                  {valorSelectNacionalidad === VALOR_OTRA_NACIONALIDAD && (
                    <input
                      id="reg-nacionalidad-otra"
                      type="text"
                      minLength={3}
                      maxLength={40}
                      placeholder="Escribe tu nacionalidad"
                      value={form.nacionalidad}
                      onChange={(e) => actualizarCampo('nacionalidad', sanitizarSoloLetras(e.target.value, 40))}
                      className={`${claseInput(tieneErrorVisual('nacionalidad', form.nacionalidad))} mt-2`}
                    />
                  )}
                  <FieldLiveStatus
                    valor={form.nacionalidad}
                    error={erroresEnVivo.nacionalidad}
                    activo={
                      campoActivo === 'reg-nacionalidad' ||
                      campoActivo === 'reg-nacionalidad-otra'
                    }
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="selecciona o escribe tu nacionalidad"
                    ayudaValido="Nacionalidad válida"
                  />
                </div>

                <div>
                  <label htmlFor="reg-pais" className="block text-xs font-semibold text-slate-700 mb-1">
                    País *
                  </label>
                  <input
                    id="reg-pais"
                    type="text"
                    minLength={3}
                    maxLength={50}
                    value={form.domicilio.pais}
                    onChange={(e) => actualizarDomicilio('pais', sanitizarSoloLetras(e.target.value, 50))}
                    className={claseInput(tieneErrorVisual('domicilio.pais', form.domicilio.pais))}
                  />
                  <FieldLiveStatus
                    valor={form.domicilio.pais}
                    error={erroresEnVivo['domicilio.pais']}
                    activo={campoActivo === 'reg-pais'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="3 a 50 letras"
                    ayudaValido="País válido"
                  />
                </div>

                <div>
                  <label htmlFor="reg-cp" className="block text-xs font-semibold text-slate-700 mb-1">
                    C.P. *
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="reg-cp"
                      type="text"
                      inputMode="numeric"
                      minLength={5}
                      maxLength={5}
                      placeholder="5 dígitos (ej. 37600)"
                      value={form.domicilio.codigoPostal}
                      onChange={(e) => manejarCambioCodigoPostal(e.target.value)}
                      className={claseInput(
                        tieneErrorVisual('domicilio.codigoPostal', form.domicilio.codigoPostal),
                      )}
                    />
                    <button
                      type="button"
                      disabled={consultandoCp || form.domicilio.codigoPostal.trim().length !== 5}
                      onClick={() => void consultarCodigoPostal(form.domicilio.codigoPostal)}
                      className="inline-flex items-center gap-1 rounded-xl border border-borde bg-fondo px-3 py-2 text-xs font-semibold text-primario-oscuro hover:bg-primario-suave disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>{consultandoCp ? 'Buscando...' : 'Buscar CP'}</span>
                    </button>
                  </div>
                  <FieldLiveStatus
                    valor={form.domicilio.codigoPostal}
                    error={erroresEnVivo['domicilio.codigoPostal']}
                    activo={campoActivo === 'reg-cp'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente={`5 dígitos (${form.domicilio.codigoPostal.trim().length}/5)`}
                    ayudaValido="C.P. válido"
                  />
                  {avisoCp && (
                    <p className="mt-1 text-[11px] font-medium text-primario-oscuro">{avisoCp}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-estado" className="block text-xs font-semibold text-slate-700 mb-1">
                    Estado *
                  </label>
                  <select
                    id="reg-estado"
                    value={form.domicilio.estado}
                    onChange={(e) => actualizarDomicilio('estado', e.target.value)}
                    className={claseInput(
                      tieneErrorVisual('domicilio.estado', form.domicilio.estado),
                    )}
                  >
                    <option value="">Selecciona un estado...</option>
                    {form.domicilio.estado &&
                      !estadosCatalogo.some((item) => item.estado === form.domicilio.estado) && (
                        <option value={form.domicilio.estado}>{form.domicilio.estado}</option>
                      )}
                    {estadosCatalogo.map((item) => (
                      <option key={item.estado} value={item.estado}>
                        {item.estado}
                      </option>
                    ))}
                  </select>
                  <FieldLiveStatus
                    valor={form.domicilio.estado}
                    error={erroresEnVivo['domicilio.estado']}
                    activo={campoActivo === 'reg-estado'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="selecciona una entidad federativa"
                    ayudaValido="Estado válido"
                  />
                </div>

                <div>
                  <label htmlFor="reg-municipio" className="block text-xs font-semibold text-slate-700 mb-1">
                    Municipio / Alcaldía *
                  </label>
                  <input
                    id="reg-municipio"
                    type="text"
                    list="lista-municipios-estado"
                    minLength={3}
                    maxLength={80}
                    placeholder="Ej. San Felipe"
                    value={form.domicilio.municipio}
                    onChange={(e) => actualizarDomicilio('municipio', sanitizarLugar(e.target.value, 80))}
                    className={claseInput(
                      tieneErrorVisual('domicilio.municipio', form.domicilio.municipio),
                    )}
                  />
                  <datalist id="lista-municipios-estado">
                    {municipiosEstadoActual.map((mun) => (
                      <option key={mun} value={mun} />
                    ))}
                  </datalist>
                  {municipiosEstadoActual.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {municipiosEstadoActual.slice(0, 6).map((mun) => (
                        <button
                          key={mun}
                          type="button"
                          onClick={() => actualizarDomicilio('municipio', mun)}
                          className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                            form.domicilio.municipio === mun
                              ? 'border-primario bg-primario-suave text-primario-oscuro'
                              : 'border-borde bg-fondo text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {mun}
                        </button>
                      ))}
                    </div>
                  )}
                  <FieldLiveStatus
                    valor={form.domicilio.municipio}
                    error={erroresEnVivo['domicilio.municipio']}
                    activo={campoActivo === 'reg-municipio'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="3 a 80 letras"
                    ayudaValido="Municipio válido"
                  />
                </div>

                <div>
                  <label htmlFor="reg-colonia" className="block text-xs font-semibold text-slate-700 mb-1">
                    Colonia *
                  </label>
                  <input
                    id="reg-colonia"
                    type="text"
                    list="lista-colonias-cp"
                    minLength={3}
                    maxLength={80}
                    placeholder="Mínimo 3 caracteres"
                    value={form.domicilio.colonia}
                    onChange={(e) => actualizarDomicilio('colonia', sanitizarColonia(e.target.value))}
                    className={claseInput(
                      tieneErrorVisual('domicilio.colonia', form.domicilio.colonia),
                    )}
                  />
                  <datalist id="lista-colonias-cp">
                    {coloniasCp.map((col) => (
                      <option key={col} value={col} />
                    ))}
                  </datalist>
                  {coloniasCp.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {coloniasCp.slice(0, 6).map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => actualizarDomicilio('colonia', col)}
                          className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                            form.domicilio.colonia === col
                              ? 'border-primario bg-primario-suave text-primario-oscuro'
                              : 'border-borde bg-fondo text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {col}
                        </button>
                      ))}
                    </div>
                  )}
                  <FieldLiveStatus
                    valor={form.domicilio.colonia}
                    error={erroresEnVivo['domicilio.colonia']}
                    activo={campoActivo === 'reg-colonia'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="3 a 80 caracteres"
                    ayudaValido="Colonia válida"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="reg-calle" className="block text-xs font-semibold text-slate-700 mb-1">
                    Calle *
                  </label>
                  <input
                    id="reg-calle"
                    type="text"
                    minLength={3}
                    maxLength={100}
                    placeholder="Mínimo 3 caracteres"
                    value={form.domicilio.calle}
                    onChange={(e) => actualizarDomicilio('calle', sanitizarCalle(e.target.value))}
                    className={claseInput(tieneErrorVisual('domicilio.calle', form.domicilio.calle))}
                  />
                  <FieldLiveStatus
                    valor={form.domicilio.calle}
                    error={erroresEnVivo['domicilio.calle']}
                    activo={campoActivo === 'reg-calle'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="3 a 100 caracteres"
                    ayudaValido="Calle válida"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-num-ext" className="block text-xs font-semibold text-slate-700 mb-1">
                      Número exterior *
                    </label>
                    <input
                      id="reg-num-ext"
                      type="text"
                      minLength={1}
                      maxLength={20}
                      placeholder="Ej. 120-A"
                      value={form.domicilio.numeroExterior}
                      onChange={(e) =>
                        actualizarDomicilio('numeroExterior', sanitizarNumeroDomicilio(e.target.value))
                      }
                      className={claseInput(
                        tieneErrorVisual('domicilio.numeroExterior', form.domicilio.numeroExterior),
                      )}
                    />
                    <FieldLiveStatus
                      valor={form.domicilio.numeroExterior}
                      error={erroresEnVivo['domicilio.numeroExterior']}
                      activo={campoActivo === 'reg-num-ext'}
                      mostrarErrorVacio={intentoPasoActual}
                      ayudaPendiente="1 a 20 caracteres"
                      ayudaValido="Válido"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-num-int" className="block text-xs font-semibold text-slate-700 mb-1">
                      Número interior
                    </label>
                    <input
                      id="reg-num-int"
                      type="text"
                      maxLength={20}
                      placeholder="Opcional"
                      value={form.domicilio.numeroInterior}
                      onChange={(e) =>
                        actualizarDomicilio('numeroInterior', sanitizarNumeroDomicilio(e.target.value))
                      }
                      className={claseInput(
                        tieneErrorVisual('domicilio.numeroInterior', form.domicilio.numeroInterior),
                      )}
                    />
                    <FieldLiveStatus
                      valor={form.domicilio.numeroInterior}
                      error={erroresEnVivo['domicilio.numeroInterior']}
                      activo={campoActivo === 'reg-num-int'}
                      requerido={false}
                      ayudaPendiente="máx. 20 caracteres"
                      ayudaValido="Válido"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {pasoActual === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-borde pb-2.5">
                <Briefcase className="w-4 h-4 text-primario" />
                <h2 className="text-base font-bold text-slate-900">
                  Paso 3: Contacto y Empleo
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2 lg:col-span-1">
                  <label htmlFor="reg-correo" className="block text-xs font-semibold text-slate-700 mb-1">
                    Correo electrónico *
                  </label>
                  <input
                    id="reg-correo"
                    type="email"
                    minLength={6}
                    maxLength={100}
                    placeholder="correo@ejemplo.com"
                    value={form.correo}
                    onChange={(e) => {
                      ultimoCorreoVerificadoRef.current = '';
                      setErrorCorreoDuplicado(null);
                      actualizarCampo('correo', sanitizarSinEspacios(e.target.value, 100));
                    }}
                    className={claseInput(tieneErrorVisual('correo', form.correo))}
                  />
                  {verificandoCorreo && (
                    <p className="mt-1 text-[11px] font-medium text-primario-oscuro">
                      Verificando disponibilidad del correo...
                    </p>
                  )}
                  <FieldLiveStatus
                    valor={form.correo}
                    error={errorCorreoCombinado}
                    activo={campoActivo === 'reg-correo'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="correo válido sin espacios (6 a 100 caracteres)"
                    ayudaValido="Correo disponible"
                  />
                </div>

                <div>
                  <label htmlFor="reg-tel-movil" className="block text-xs font-semibold text-slate-700 mb-1">
                    Teléfono móvil (10 dígitos) *
                  </label>
                  <input
                    id="reg-tel-movil"
                    type="tel"
                    inputMode="numeric"
                    minLength={10}
                    maxLength={10}
                    placeholder="10 dígitos numéricos"
                    value={form.telefonoMovil}
                    onChange={(e) => actualizarCampo('telefonoMovil', sanitizarSoloDigitos(e.target.value, 10))}
                    className={claseInput(tieneErrorVisual('telefonoMovil', form.telefonoMovil))}
                  />
                  <FieldLiveStatus
                    valor={form.telefonoMovil}
                    error={erroresEnVivo.telefonoMovil}
                    activo={campoActivo === 'reg-tel-movil'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente={`10 dígitos numéricos (${form.telefonoMovil.trim().length}/10)`}
                    ayudaValido="Teléfono móvil válido"
                  />
                </div>

                <div>
                  <label htmlFor="reg-tel-alt" className="block text-xs font-semibold text-slate-700 mb-1">
                    Teléfono alternativo
                  </label>
                  <input
                    id="reg-tel-alt"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Opcional (10 dígitos)"
                    value={form.telefonoAlternativo}
                    onChange={(e) =>
                      actualizarCampo('telefonoAlternativo', sanitizarSoloDigitos(e.target.value, 10))
                    }
                    className={claseInput(tieneErrorVisual('telefonoAlternativo', form.telefonoAlternativo))}
                  />
                  <FieldLiveStatus
                    valor={form.telefonoAlternativo}
                    error={erroresEnVivo.telefonoAlternativo}
                    activo={campoActivo === 'reg-tel-alt'}
                    requerido={false}
                    ayudaPendiente="10 dígitos distintos al móvil principal"
                    ayudaValido="Teléfono alternativo válido"
                  />
                </div>

                <div>
                  <label htmlFor="reg-ocupacion" className="block text-xs font-semibold text-slate-700 mb-1">
                    Ocupación *
                  </label>
                  <select
                    id="reg-ocupacion"
                    value={valorSelectOcupacion}
                    onChange={(e) => manejarSeleccionOcupacion(e.target.value)}
                    className={claseInput(tieneErrorVisual('ocupacion', form.ocupacion))}
                  >
                    <option value="">Selecciona una ocupación...</option>
                    {ocupacionesCatalogo.map((ocupacion) => (
                      <option key={ocupacion} value={ocupacion}>
                        {ocupacion}
                      </option>
                    ))}
                    <option value={VALOR_OTRA_OCUPACION}>Otra ocupación</option>
                  </select>
                  {valorSelectOcupacion === VALOR_OTRA_OCUPACION && (
                    <input
                      id="reg-ocupacion-otra"
                      type="text"
                      minLength={3}
                      maxLength={80}
                      placeholder="Especifica tu ocupación"
                      value={form.ocupacion}
                      onChange={(e) => actualizarCampo('ocupacion', sanitizarTextoOcupacion(e.target.value))}
                      className={`${claseInput(tieneErrorVisual('ocupacion', form.ocupacion))} mt-2`}
                    />
                  )}
                  <FieldLiveStatus
                    valor={form.ocupacion}
                    error={erroresEnVivo.ocupacion}
                    activo={
                      campoActivo === 'reg-ocupacion' || campoActivo === 'reg-ocupacion-otra'
                    }
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="selecciona o escribe tu ocupación"
                    ayudaValido="Ocupación válida"
                  />
                </div>

                <div>
                  <label htmlFor="reg-empresa" className="block text-xs font-semibold text-slate-700 mb-1">
                    Empresa *
                  </label>
                  <input
                    id="reg-empresa"
                    type="text"
                    minLength={2}
                    maxLength={100}
                    placeholder="Mínimo 2 caracteres"
                    value={form.empresa}
                    onChange={(e) => actualizarCampo('empresa', sanitizarTextoEmpresa(e.target.value))}
                    className={claseInput(tieneErrorVisual('empresa', form.empresa))}
                  />
                  <FieldLiveStatus
                    valor={form.empresa}
                    error={erroresEnVivo.empresa}
                    activo={campoActivo === 'reg-empresa'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="2 a 100 caracteres"
                    ayudaValido="Empresa válida"
                  />
                </div>

                <div>
                  <label htmlFor="reg-ingreso" className="block text-xs font-semibold text-slate-700 mb-1">
                    Ingreso mensual (MXN) *
                  </label>
                  <select
                    id="reg-ingreso"
                    value={form.ingresoMensual}
                    onChange={(e) => actualizarCampo('ingresoMensual', e.target.value)}
                    className={claseInput(tieneErrorVisual('ingresoMensual', form.ingresoMensual))}
                  >
                    <option value="">Selecciona tu ingreso mensual...</option>
                    {ingresosCatalogo.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.etiqueta}
                      </option>
                    ))}
                  </select>
                  <FieldLiveStatus
                    valor={form.ingresoMensual}
                    error={erroresEnVivo.ingresoMensual}
                    activo={campoActivo === 'reg-ingreso'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="selecciona tu rango de ingreso mensual"
                    ayudaValido="Ingreso mensual válido"
                  />
                </div>
              </div>
            </div>
          )}

          {pasoActual === 4 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-borde pb-2.5">
                <Lock className="w-4 h-4 text-primario" />
                <h2 className="text-base font-bold text-slate-900">
                  Paso 4: Contraseña de Acceso y Confirmación
                </h2>
              </div>

              <div className="rounded-2xl border border-borde bg-fondo/70 p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <span className="text-slate-500">Titular: </span>
                  <span className="font-semibold text-slate-900">
                    {[form.primerNombre, form.segundoNombre, form.apellidoPaterno, form.apellidoMaterno]
                      .filter((v) => v.trim().length > 0)
                      .join(' ')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Nacionalidad: </span>
                  <span className="font-semibold text-slate-900">{form.nacionalidad}</span>
                </div>
                <div>
                  <span className="text-slate-500">Domicilio: </span>
                  <span className="font-semibold text-slate-900">
                    {form.domicilio.municipio}, {form.domicilio.estado} (CP {form.domicilio.codigoPostal})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Empleo / Correo: </span>
                  <span className="font-semibold text-slate-900">
                    {form.ocupacion} — {form.correo}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700 mb-1">
                    Contraseña *
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={mostrarPassword ? 'text' : 'password'}
                      minLength={8}
                      maxLength={12}
                      value={form.password}
                      onChange={(e) => actualizarCampo('password', sanitizarSinEspacios(e.target.value, 12))}
                      className={`${claseInput(tieneErrorVisual('password', form.password))} pr-10`}
                    />
                    <button
                      type="button"
                      aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      onClick={() => setMostrarPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {mostrarPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <FieldLiveStatus
                    valor={form.password}
                    error={erroresEnVivo.password}
                    activo={campoActivo === 'reg-password'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="8 a 12 caracteres seguros"
                    ayudaValido="Contraseña cumple las reglas de seguridad"
                  />
                </div>

                <div>
                  <label htmlFor="reg-confirmar-password" className="block text-xs font-semibold text-slate-700 mb-1">
                    Confirmar contraseña *
                  </label>
                  <input
                    id="reg-confirmar-password"
                    type={mostrarPassword ? 'text' : 'password'}
                    minLength={8}
                    maxLength={12}
                    value={form.confirmarPassword}
                    onChange={(e) =>
                      actualizarCampo('confirmarPassword', sanitizarSinEspacios(e.target.value, 12))
                    }
                    className={claseInput(tieneErrorVisual('confirmarPassword', form.confirmarPassword))}
                  />
                  <FieldLiveStatus
                    valor={form.confirmarPassword}
                    error={erroresEnVivo.confirmarPassword}
                    activo={campoActivo === 'reg-confirmar-password'}
                    mostrarErrorVacio={intentoPasoActual}
                    ayudaPendiente="repite exactamente la contraseña"
                    ayudaValido="Confirmación idéntica"
                  />
                </div>
              </div>

              <PasswordLiveChecklist
                password={form.password}
                confirmarPassword={form.confirmarPassword}
                visible={mostrarChecklistPassword}
              />
            </div>
          )}

          <FormValidationSummaryBar
            totalPendientes={totalPendientesPaso}
            textoListo={
              pasoActual < 4
                ? `Paso ${pasoActual} completo. Pulsa Siguiente para continuar.`
                : 'Todos los datos fiscales, de domicilio y contraseña están completos para registrar la cuenta.'
            }
          />

          {errorMensaje && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2.5 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMensaje}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
            <Link
              to="/login"
              className="text-sm font-semibold text-primario hover:text-primario-oscuro text-center"
            >
              ¿Ya tienes cuenta? Inicia sesión
            </Link>

            <div className="flex items-center justify-end gap-2.5">
              {pasoActual > 1 && (
                <button
                  type="button"
                  disabled={cargando}
                  onClick={retrocederPaso}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-borde bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Anterior</span>
                </button>
              )}

              {pasoActual < 4 ? (
                <button
                  type="button"
                  disabled={verificandoCorreo}
                  onClick={() => void avanzarPaso()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primario px-6 py-3 text-sm font-semibold text-white hover:bg-primario-oscuro disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <span>Siguiente</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={cargando}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primario px-6 py-3.5 text-sm font-semibold text-white hover:bg-primario-oscuro disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{cargando ? 'Creando cuenta...' : 'Registrar Cuenta'}</span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
