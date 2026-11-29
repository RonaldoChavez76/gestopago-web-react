import { type FormEvent, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  MapPin,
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
  sanitizarDecimalPositivo,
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
import { ClienteService } from '../services/clienteService';

export interface RegisterPageProps {
  clienteServiceOverride?: ClienteService;
}

function claseInput(tieneError: boolean): string {
  return `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
    tieneError
      ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
      : 'border-borde focus:border-primario focus:ring-primario/20'
  }`;
}

export function RegisterPage({ clienteServiceOverride }: RegisterPageProps) {
  const navigate = useNavigate();
  const { apiClient, estaAutenticado } = useSession();

  const service = useMemo(
    () => clienteServiceOverride ?? new ClienteService({ apiClient }),
    [clienteServiceOverride, apiClient],
  );

  const [form, setForm] = useState<RegistroClienteForm>(() => crearFormularioRegistroInicial());
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [intentoEnvio, setIntentoEnvio] = useState(false);
  const [errorMensaje, setErrorMensaje] = useState<string | null>(null);
  const [registroExitoso, setRegistroExitoso] = useState<RegistroClienteResultado | null>(null);
  const envioEnCursoRef = useRef(false);

  const erroresEnVivo = useMemo(() => validarCamposRegistro(form), [form]);
  const totalPendientes = Object.keys(erroresEnVivo).length;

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

  const tieneErrorVisual = (clave: string, valor: string): boolean => {
    const err = erroresEnVivo[clave];
    if (!err) return false;
    return valor.trim().length > 0 || intentoEnvio;
  };

  const manejarSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (cargando || envioEnCursoRef.current) {
      return;
    }
    setIntentoEnvio(true);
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

  return (
    <div className="min-h-screen bg-fondo py-8 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al Login</span>
          </Link>
        </div>

        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-primario-suave text-primario flex items-center justify-center mb-3 shadow-xs">
            <UserPlus className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Crear Cuenta en GestoPago</h1>
          <p className="text-sm text-slate-600 mt-1">
            Completa tus datos fiscales, personales y de contacto para abrir tu cuenta con 2FA.
          </p>
        </div>

        <form
          noValidate
          onSubmit={(e) => void manejarSubmit(e)}
          className="bg-white rounded-3xl border border-borde p-6 sm:p-8 shadow-xs space-y-6"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-borde pb-2.5">
              <Shield className="w-4 h-4 text-primario" />
              <h2 className="text-base font-bold text-slate-900">Datos Personales e Identificación</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="reg-primer-nombre" className="block text-xs font-semibold text-slate-700 mb-1">
                  Primer nombre *
                </label>
                <input
                  id="reg-primer-nombre"
                  type="text"
                  minLength={3}
                  maxLength={50}
                  placeholder="Mínimo 3 letras"
                  value={form.primerNombre}
                  onChange={(e) => actualizarCampo('primerNombre', sanitizarSoloLetras(e.target.value, 50))}
                  className={claseInput(tieneErrorVisual('primerNombre', form.primerNombre))}
                />
                <FieldLiveStatus
                  valor={form.primerNombre}
                  error={erroresEnVivo.primerNombre}
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="3 a 50 letras (sin números)"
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
                  placeholder="Opcional (3-50 letras)"
                  value={form.segundoNombre}
                  onChange={(e) => actualizarCampo('segundoNombre', sanitizarSoloLetras(e.target.value, 50))}
                  className={claseInput(tieneErrorVisual('segundoNombre', form.segundoNombre))}
                />
                <FieldLiveStatus
                  valor={form.segundoNombre}
                  error={erroresEnVivo.segundoNombre}
                  requerido={false}
                  ayudaPendiente="3 a 50 letras si deseas capturarlo"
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
                  minLength={3}
                  maxLength={50}
                  placeholder="Mínimo 3 letras"
                  value={form.apellidoPaterno}
                  onChange={(e) => actualizarCampo('apellidoPaterno', sanitizarSoloLetras(e.target.value, 50))}
                  className={claseInput(tieneErrorVisual('apellidoPaterno', form.apellidoPaterno))}
                />
                <FieldLiveStatus
                  valor={form.apellidoPaterno}
                  error={erroresEnVivo.apellidoPaterno}
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="3 a 50 letras (sin números)"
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
                  minLength={3}
                  maxLength={50}
                  placeholder="Mínimo 3 letras"
                  value={form.apellidoMaterno}
                  onChange={(e) => actualizarCampo('apellidoMaterno', sanitizarSoloLetras(e.target.value, 50))}
                  className={claseInput(tieneErrorVisual('apellidoMaterno', form.apellidoMaterno))}
                />
                <FieldLiveStatus
                  valor={form.apellidoMaterno}
                  error={erroresEnVivo.apellidoMaterno}
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="3 a 50 letras (sin números)"
                  ayudaValido="Apellido materno válido"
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
                  mostrarErrorVacio={intentoEnvio}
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
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente={`12 o 13 caracteres SAT (${form.rfc.trim().length}/13)`}
                  ayudaValido="RFC con homoclave válido"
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
                  mostrarErrorVacio={intentoEnvio}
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
                  <option value="OTRO">OTRO</option>
                </select>
                <FieldLiveStatus
                  valor={form.sexo}
                  error={erroresEnVivo.sexo}
                  mostrarErrorVacio={intentoEnvio}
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
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="selecciona estado civil"
                  ayudaValido="Seleccionado"
                />
              </div>

              <div>
                <label htmlFor="reg-nacionalidad" className="block text-xs font-semibold text-slate-700 mb-1">
                  Nacionalidad *
                </label>
                <input
                  id="reg-nacionalidad"
                  type="text"
                  minLength={3}
                  maxLength={40}
                  value={form.nacionalidad}
                  onChange={(e) => actualizarCampo('nacionalidad', sanitizarSoloLetras(e.target.value, 40))}
                  className={claseInput(tieneErrorVisual('nacionalidad', form.nacionalidad))}
                />
                <FieldLiveStatus
                  valor={form.nacionalidad}
                  error={erroresEnVivo.nacionalidad}
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="3 a 40 letras"
                  ayudaValido="Nacionalidad válida"
                />
              </div>

              <div className="sm:col-span-2">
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
                  onChange={(e) => actualizarCampo('correo', sanitizarSinEspacios(e.target.value, 100))}
                  className={claseInput(tieneErrorVisual('correo', form.correo))}
                />
                <FieldLiveStatus
                  valor={form.correo}
                  error={erroresEnVivo.correo}
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="correo válido sin espacios (6 a 100 caracteres)"
                  ayudaValido="Correo válido"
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
                  mostrarErrorVacio={intentoEnvio}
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
                  requerido={false}
                  ayudaPendiente="10 dígitos distintos al móvil principal"
                  ayudaValido="Teléfono alternativo válido"
                />
              </div>

              <div>
                <label htmlFor="reg-ocupacion" className="block text-xs font-semibold text-slate-700 mb-1">
                  Ocupación *
                </label>
                <input
                  id="reg-ocupacion"
                  type="text"
                  minLength={3}
                  maxLength={80}
                  placeholder="Mínimo 3 caracteres"
                  value={form.ocupacion}
                  onChange={(e) => actualizarCampo('ocupacion', sanitizarTextoOcupacion(e.target.value))}
                  className={claseInput(tieneErrorVisual('ocupacion', form.ocupacion))}
                />
                <FieldLiveStatus
                  valor={form.ocupacion}
                  error={erroresEnVivo.ocupacion}
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="3 a 80 letras sin números"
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
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="2 a 100 caracteres"
                  ayudaValido="Empresa válida"
                />
              </div>

              <div>
                <label htmlFor="reg-ingreso" className="block text-xs font-semibold text-slate-700 mb-1">
                  Ingreso mensual (MXN) *
                </label>
                <input
                  id="reg-ingreso"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ej. 20000.00"
                  value={form.ingresoMensual}
                  onChange={(e) =>
                    actualizarCampo('ingresoMensual', sanitizarDecimalPositivo(e.target.value))
                  }
                  className={claseInput(tieneErrorVisual('ingresoMensual', form.ingresoMensual))}
                />
                <FieldLiveStatus
                  valor={form.ingresoMensual}
                  error={erroresEnVivo.ingresoMensual}
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="monto positivo en MXN (máx. 2 decimales)"
                  ayudaValido="Ingreso mensual válido"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-borde pb-2.5">
              <MapPin className="w-4 h-4 text-primario" />
              <h2 className="text-base font-bold text-slate-900">Domicilio</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="3 a 100 caracteres"
                  ayudaValido="Calle válida"
                />
              </div>

              <div>
                <label htmlFor="reg-num-ext" className="block text-xs font-semibold text-slate-700 mb-1">
                  Número exterior *
                </label>
                <input
                  id="reg-num-ext"
                  type="text"
                  minLength={1}
                  maxLength={20}
                  placeholder="Sin espacios (ej. 120-A)"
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
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="1 a 20 caracteres sin espacios"
                  ayudaValido="Número exterior válido"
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
                  placeholder="Opcional sin espacios"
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
                  requerido={false}
                  ayudaPendiente="máx. 20 caracteres sin espacios"
                  ayudaValido="Número interior válido"
                />
              </div>

              <div>
                <label htmlFor="reg-colonia" className="block text-xs font-semibold text-slate-700 mb-1">
                  Colonia *
                </label>
                <input
                  id="reg-colonia"
                  type="text"
                  minLength={3}
                  maxLength={80}
                  placeholder="Mínimo 3 caracteres"
                  value={form.domicilio.colonia}
                  onChange={(e) => actualizarDomicilio('colonia', sanitizarColonia(e.target.value))}
                  className={claseInput(
                    tieneErrorVisual('domicilio.colonia', form.domicilio.colonia),
                  )}
                />
                <FieldLiveStatus
                  valor={form.domicilio.colonia}
                  error={erroresEnVivo['domicilio.colonia']}
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="3 a 80 caracteres"
                  ayudaValido="Colonia válida"
                />
              </div>

              <div>
                <label htmlFor="reg-municipio" className="block text-xs font-semibold text-slate-700 mb-1">
                  Municipio / Alcaldía *
                </label>
                <input
                  id="reg-municipio"
                  type="text"
                  minLength={3}
                  maxLength={80}
                  placeholder="Solo letras (mín. 3)"
                  value={form.domicilio.municipio}
                  onChange={(e) => actualizarDomicilio('municipio', sanitizarLugar(e.target.value, 80))}
                  className={claseInput(
                    tieneErrorVisual('domicilio.municipio', form.domicilio.municipio),
                  )}
                />
                <FieldLiveStatus
                  valor={form.domicilio.municipio}
                  error={erroresEnVivo['domicilio.municipio']}
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="3 a 80 letras"
                  ayudaValido="Municipio válido"
                />
              </div>

              <div>
                <label htmlFor="reg-estado" className="block text-xs font-semibold text-slate-700 mb-1">
                  Estado *
                </label>
                <input
                  id="reg-estado"
                  type="text"
                  minLength={2}
                  maxLength={60}
                  placeholder="Solo letras (mín. 2)"
                  value={form.domicilio.estado}
                  onChange={(e) => actualizarDomicilio('estado', sanitizarLugar(e.target.value, 60))}
                  className={claseInput(
                    tieneErrorVisual('domicilio.estado', form.domicilio.estado),
                  )}
                />
                <FieldLiveStatus
                  valor={form.domicilio.estado}
                  error={erroresEnVivo['domicilio.estado']}
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="2 a 60 letras"
                  ayudaValido="Estado válido"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-cp" className="block text-xs font-semibold text-slate-700 mb-1">
                    C.P. *
                  </label>
                  <input
                    id="reg-cp"
                    type="text"
                    inputMode="numeric"
                    minLength={5}
                    maxLength={5}
                    placeholder="5 dígitos"
                    value={form.domicilio.codigoPostal}
                    onChange={(e) =>
                      actualizarDomicilio('codigoPostal', sanitizarSoloDigitos(e.target.value, 5))
                    }
                    className={claseInput(
                      tieneErrorVisual('domicilio.codigoPostal', form.domicilio.codigoPostal),
                    )}
                  />
                  <FieldLiveStatus
                    valor={form.domicilio.codigoPostal}
                    error={erroresEnVivo['domicilio.codigoPostal']}
                    mostrarErrorVacio={intentoEnvio}
                    ayudaPendiente={`5 dígitos (${form.domicilio.codigoPostal.trim().length}/5)`}
                    ayudaValido="C.P. válido"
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
                    mostrarErrorVacio={intentoEnvio}
                    ayudaPendiente="3 a 50 letras"
                    ayudaValido="País válido"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-borde pb-2.5">
              <Lock className="w-4 h-4 text-primario" />
              <h2 className="text-base font-bold text-slate-900">Contraseña de Acceso</h2>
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
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="8 a 12 caracteres seguros sin espacios"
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
                  mostrarErrorVacio={intentoEnvio}
                  ayudaPendiente="repite exactamente la contraseña"
                  ayudaValido="Confirmación idéntica"
                />
              </div>
            </div>

            <PasswordLiveChecklist
              password={form.password}
              confirmarPassword={form.confirmarPassword}
            />
          </div>

          <FormValidationSummaryBar
            totalPendientes={totalPendientes}
            textoListo="Todos los datos fiscales, de domicilio y contraseña están completos para registrar la cuenta."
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
            <button
              type="submit"
              disabled={cargando}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primario px-6 py-3.5 text-sm font-semibold text-white hover:bg-primario-oscuro disabled:opacity-60 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{cargando ? 'Creando cuenta...' : 'Registrar Cuenta'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
