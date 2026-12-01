import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Copy,
  KeyRound,
  MapPin,
  QrCode,
  RefreshCw,
  Save,
  ShieldAlert,
  Smartphone,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { BbvaClientCard } from '../components/BbvaClientCard';
import {
  FieldLiveStatus,
  FormValidationSummaryBar,
  PasswordLiveChecklist,
} from '../components/FormValidationFeedback';
import { useSession } from '../context/SessionContext';
import { ApiException } from '../core/network/apiClient';
import { type TotpConfiguracion, esUsuarioEjecutivo } from '../models/auth';
import {
  type ClientePerfil,
  REGEX_PASSWORD_SEGURA,
  construirNombreCompleto,
  sanitizarCalle,
  sanitizarColonia,
  sanitizarDecimalPositivo,
  sanitizarLugar,
  sanitizarNumeroDomicilio,
  sanitizarSinEspacios,
  sanitizarSoloDigitos,
  sanitizarSoloLetras,
  sanitizarTextoEmpresa,
  sanitizarTextoOcupacion,
  tieneCambiosClienteBase,
  validarCamposClienteBase,
} from '../models/cliente';
import { ClienteService } from '../services/clienteService';
import { filtrarEntradaSinScript } from '../utils/antiScriptGuard';

export interface AccountProfilePageProps {
  clienteServiceOverride?: ClienteService;
}

function claseInput(tieneError: boolean): string {
  return `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
    tieneError
      ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
      : 'border-borde focus:border-primario focus:ring-primario/20'
  }`;
}

export function AccountProfilePage({ clienteServiceOverride }: AccountProfilePageProps) {
  const navigate = useNavigate();
  const {
    apiClient,
    authService,
    sesionActual,
    verificarVigenciaSesion,
    actualizarPerfilLocal,
    cerrarSesionTrasBaja,
  } = useSession();

  const service = useMemo(
    () => clienteServiceOverride ?? new ClienteService({ apiClient }),
    [clienteServiceOverride, apiClient],
  );

  const [perfil, setPerfil] = useState<ClientePerfil | null>(null);
  const [perfilOriginal, setPerfilOriginal] = useState<ClientePerfil | null>(null);
  const [cargandoPerfil, setCargandoPerfil] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [guardandoPerfil, setGuardandoPerfil] = useState(false);
  const [intentoGuardarPerfil, setIntentoGuardarPerfil] = useState(false);
  const [errorPerfil, setErrorPerfil] = useState<string | null>(null);
  const [exitoPerfil, setExitoPerfil] = useState<string | null>(null);
  const guardandoPerfilRef = useRef(false);

  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [guardandoPassword, setGuardandoPassword] = useState(false);
  const [campoActivo, setCampoActivo] = useState<string | null>(null);
  const [errorPassword, setErrorPassword] = useState<string | null>(null);
  const [exitoPassword, setExitoPassword] = useState<string | null>(null);
  const guardandoPasswordRef = useRef(false);

  const [modalBajaAbierto, setModalBajaAbierto] = useState(false);
  const [confirmacionBajaTexto, setConfirmacionBajaTexto] = useState('');
  const [procesandoBaja, setProcesandoBaja] = useState(false);
  const [errorBaja, setErrorBaja] = useState<string | null>(null);

  const [totpHabilitado, setTotpHabilitado] = useState(false);
  const [cargandoTotp, setCargandoTotp] = useState(false);
  const [configTotp, setConfigTotp] = useState<TotpConfiguracion | null>(null);
  const [codigoActivarTotp, setCodigoActivarTotp] = useState('');
  const [passwordDesactivarTotp, setPasswordDesactivarTotp] = useState('');
  const [claveTotpCopiada, setClaveTotpCopiada] = useState(false);
  const [errorTotp, setErrorTotp] = useState<string | null>(null);
  const [exitoTotp, setExitoTotp] = useState<string | null>(null);

  const erroresEnVivo = useMemo(
    () => (perfil ? validarCamposClienteBase(perfil) : {}),
    [perfil],
  );
  const totalPendientesPerfil = Object.keys(erroresEnVivo).length;
  const hayCambiosPerfil = useMemo(
    () => (perfil && perfilOriginal ? tieneCambiosClienteBase(perfil, perfilOriginal) : false),
    [perfil, perfilOriginal],
  );

  const cargarPerfil = useCallback(async () => {
    setCargandoPerfil(true);
    setErrorCarga(null);
    try {
      let clienteId = sesionActual?.clienteId;
      if (!clienteId) {
        await verificarVigenciaSesion();
        clienteId = apiClient.sessionStorage.currentSession?.clienteId;
      }
      if (!clienteId) {
        setErrorCarga(
          'No se identificó tu identificador de cliente. Cierra sesión e inicia nuevamente para sincronizar tu cuenta.',
        );
        return;
      }
      const datos = await service.consultarPerfil(clienteId);
      const sexoUpper = datos.sexo.trim().toUpperCase();
      const datosNormalizados: ClientePerfil = {
        ...datos,
        sexo: sexoUpper === 'FEMENINO' ? 'FEMENINO' : 'MASCULINO',
      };
      setPerfil(datosNormalizados);
      setPerfilOriginal(datosNormalizados);
      setIntentoGuardarPerfil(false);
    } catch (error) {
      if (error instanceof ApiException && error.statusCode === 401) {
        return;
      }
      setErrorCarga(
        error instanceof ApiException
          ? error.message
          : 'No fue posible consultar los datos de tu cuenta.',
      );
    } finally {
      setCargandoPerfil(false);
    }
  }, [apiClient, sesionActual?.clienteId, service, verificarVigenciaSesion]);

  useEffect(() => {
    void cargarPerfil();
  }, [cargarPerfil]);

  useEffect(() => {
    let cancelado = false;
    const consultarEstado = async () => {
      try {
        const estado = await authService.consultarEstadoTotp();
        if (!cancelado) {
          setTotpHabilitado(estado.habilitado);
        }
      } catch {
      }
    };
    void consultarEstado();
    return () => {
      cancelado = true;
    };
  }, [authService]);

  const actualizarCampo = <K extends keyof ClientePerfil>(campo: K, valor: ClientePerfil[K]) => {
    setPerfil((prev) => (prev ? { ...prev, [campo]: valor } : prev));
    if (errorPerfil) setErrorPerfil(null);
    if (exitoPerfil) setExitoPerfil(null);
  };

  const actualizarDomicilio = (
    campo: keyof ClientePerfil['domicilio'],
    valor: string,
  ) => {
    setPerfil((prev) =>
      prev ? { ...prev, domicilio: { ...prev.domicilio, [campo]: valor } } : prev,
    );
    if (errorPerfil) setErrorPerfil(null);
    if (exitoPerfil) setExitoPerfil(null);
  };

  const tieneErrorVisual = (clave: string, valor: string): boolean => {
    const err = erroresEnVivo[clave];
    if (!err) return false;
    return valor.trim().length > 0 || intentoGuardarPerfil;
  };

  const manejarGuardarPerfil = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!perfil || guardandoPerfil || guardandoPerfilRef.current) return;

    setIntentoGuardarPerfil(true);
    setErrorPerfil(null);
    setExitoPerfil(null);

    const errores = validarCamposClienteBase(perfil);
    const listaErrores = Object.values(errores);
    if (listaErrores.length > 0) {
      setErrorPerfil(
        `Corrige los ${listaErrores.length} campos con observaciones antes de actualizar tu perfil.`,
      );
      return;
    }

    if (perfilOriginal && !tieneCambiosClienteBase(perfil, perfilOriginal)) {
      setErrorPerfil('No realizaste ningún cambio en tus datos actuales.');
      return;
    }

    guardandoPerfilRef.current = true;
    setGuardandoPerfil(true);
    try {
      const actualizado = await service.actualizarPerfil(perfil.id, perfil);
      setPerfil(actualizado);
      setPerfilOriginal(actualizado);
      setIntentoGuardarPerfil(false);
      actualizarPerfilLocal({
        nombreCliente: construirNombreCompleto(actualizado),
        correo: actualizado.correo,
      });
      setExitoPerfil('Los datos de tu cuenta y domicilio fueron actualizados correctamente.');
    } catch (error) {
      if (error instanceof ApiException && error.statusCode === 401) {
        return;
      }
      setErrorPerfil(
        error instanceof ApiException
          ? error.message
          : 'No fue posible actualizar los datos del cliente.',
      );
    } finally {
      setGuardandoPerfil(false);
      guardandoPerfilRef.current = false;
    }
  };

  const errorPassActualEnVivo =
    passwordActual.length === 0
      ? 'Requerido'
      : passwordActual.trim().length === 0 || /\s/.test(passwordActual)
        ? 'No puede contener espacios en blanco.'
        : null;

  const errorPassNuevaEnVivo =
    passwordNueva.length === 0
      ? 'Requerido'
      : !REGEX_PASSWORD_SEGURA.test(passwordNueva)
        ? 'Completa los requisitos de seguridad de 8 a 12 caracteres.'
        : passwordActual.trim().length > 0 && passwordNueva === passwordActual
          ? 'Debe ser distinta a tu contraseña actual.'
          : null;

  const errorConfirmarPassEnVivo =
    confirmarPassword.length === 0
      ? 'Requerido'
      : passwordNueva !== confirmarPassword
        ? 'Aún no coincide con la nueva contraseña.'
        : null;

  const pendientesPassword =
    (errorPassActualEnVivo ? 1 : 0) +
    (errorPassNuevaEnVivo ? 1 : 0) +
    (errorConfirmarPassEnVivo ? 1 : 0);

  const manejarCambiarPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (guardandoPassword || guardandoPasswordRef.current) return;

    setErrorPassword(null);
    setExitoPassword(null);

    if (passwordActual.trim().length === 0) {
      setErrorPassword('Ingresa tu contraseña actual.');
      return;
    }
    if (/\s/.test(passwordActual)) {
      setErrorPassword('La contraseña actual no debe contener espacios en blanco.');
      return;
    }
    if (!REGEX_PASSWORD_SEGURA.test(passwordNueva)) {
      setErrorPassword(
        'La nueva contraseña debe tener entre 8 y 12 caracteres sin espacios, con mayúscula, minúscula, número y símbolo.',
      );
      return;
    }
    if (passwordNueva === passwordActual) {
      setErrorPassword('La nueva contraseña debe ser diferente a tu contraseña actual.');
      return;
    }
    if (passwordNueva !== confirmarPassword) {
      setErrorPassword('La confirmación no coincide con la nueva contraseña.');
      return;
    }

    guardandoPasswordRef.current = true;
    setGuardandoPassword(true);
    try {
      let usuarioId = sesionActual?.usuarioId;
      if (!usuarioId) {
        await verificarVigenciaSesion();
        usuarioId = apiClient.sessionStorage.currentSession?.usuarioId;
      }
      if (!usuarioId) {
        setErrorPassword(
          'No se pudo obtener tu identificador de usuario. Cierra sesión e inicia nuevamente.',
        );
        return;
      }

      const mensaje = await service.cambiarPassword({
        usuarioId,
        passwordActual: passwordActual.trim(),
        passwordNueva,
      });
      setPasswordActual('');
      setPasswordNueva('');
      setConfirmarPassword('');
      setExitoPassword(mensaje);
    } catch (error) {
      if (error instanceof ApiException && error.statusCode === 401) {
        return;
      }
      setErrorPassword(
        error instanceof ApiException
          ? error.message
          : 'No fue posible actualizar la contraseña.',
      );
    } finally {
      setGuardandoPassword(false);
      guardandoPasswordRef.current = false;
    }
  };

  const manejarConfirmarBaja = async () => {
    const clienteId = perfil?.id ?? sesionActual?.clienteId;
    if (!clienteId) return;

    setProcesandoBaja(true);
    setErrorBaja(null);
    try {
      await service.darDeBaja(clienteId);
      setModalBajaAbierto(false);
      cerrarSesionTrasBaja();
      navigate('/login', { replace: true });
    } catch (error) {
      if (error instanceof ApiException && error.statusCode === 401) {
        return;
      }
      setErrorBaja(
        error instanceof ApiException
          ? error.message
          : 'No fue posible procesar la baja lógica de tu cuenta.',
      );
    } finally {
      setProcesandoBaja(false);
    }
  };

  const manejarConfigurarTotp = async () => {
    if (cargandoTotp) return;
    setCargandoTotp(true);
    setErrorTotp(null);
    setExitoTotp(null);
    setClaveTotpCopiada(false);
    try {
      const configuracion = await authService.configurarTotp();
      setConfigTotp(configuracion);
      setCodigoActivarTotp('');
    } catch (error) {
      setErrorTotp(
        error instanceof ApiException
          ? error.message
          : 'No se pudo generar el código QR de Google Authenticator.',
      );
    } finally {
      setCargandoTotp(false);
    }
  };

  const manejarCopiarClaveTotp = async () => {
    if (!configTotp?.secretoManual) return;
    try {
      await navigator.clipboard?.writeText(configTotp.secretoManual);
      setClaveTotpCopiada(true);
    } catch {
      setClaveTotpCopiada(false);
    }
  };

  const manejarActivarTotp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (cargandoTotp) return;
    const codigoLimpio = codigoActivarTotp.trim();
    if (!/^[0-9]{6}$/.test(codigoLimpio)) {
      setErrorTotp('Ingresa el código de 6 dígitos mostrado en Google Authenticator.');
      return;
    }
    setCargandoTotp(true);
    setErrorTotp(null);
    setExitoTotp(null);
    try {
      const estado = await authService.activarTotp(codigoLimpio);
      setTotpHabilitado(estado.habilitado);
      setConfigTotp(null);
      setCodigoActivarTotp('');
      setExitoTotp(
        'Google Authenticator activado correctamente. Ya puedes elegirlo al iniciar sesión.',
      );
    } catch (error) {
      setErrorTotp(
        error instanceof ApiException
          ? error.message
          : 'El código ingresado no coincide con Google Authenticator.',
      );
    } finally {
      setCargandoTotp(false);
    }
  };

  const manejarDesactivarTotp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (cargandoTotp) return;
    if (passwordDesactivarTotp.trim().length === 0) {
      setErrorTotp('Ingresa tu contraseña actual para desactivar Google Authenticator.');
      return;
    }
    setCargandoTotp(true);
    setErrorTotp(null);
    setExitoTotp(null);
    try {
      const estado = await authService.desactivarTotp(passwordDesactivarTotp);
      setTotpHabilitado(estado.habilitado);
      setPasswordDesactivarTotp('');
      setConfigTotp(null);
      setExitoTotp('Google Authenticator desactivado. Seguirá disponible el código OTP por correo.');
    } catch (error) {
      setErrorTotp(
        error instanceof ApiException
          ? error.message
          : 'No se pudo desactivar Google Authenticator.',
      );
    } finally {
      setCargandoTotp(false);
    }
  };

  if (cargandoPerfil) {
    return (
      <div className="space-y-4">
        <div className="h-52 rounded-3xl bg-white border border-borde animate-pulse" />
        <div className="h-80 rounded-2xl bg-white border border-borde animate-pulse" />
      </div>
    );
  }

  if (errorCarga || !perfil) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 space-y-4">
        <div className="flex items-start gap-2.5 text-red-800">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <p className="text-sm font-medium">{errorCarga ?? 'No se cargó el perfil.'}</p>
        </div>
        <button
          type="button"
          onClick={() => void cargarPerfil()}
          className="inline-flex items-center gap-2 rounded-xl bg-primario px-4 py-2.5 text-sm font-semibold text-white hover:bg-primario-oscuro cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Reintentar consulta</span>
        </button>
      </div>
    );
  }

  const esEjecutivo = sesionActual ? esUsuarioEjecutivo(sesionActual) : false;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-borde p-5 sm:p-6 shadow-xs flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-primario-suave text-primario flex items-center justify-center shrink-0">
          <User className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Mi Perfil y Administración de Cuenta
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Visualiza tu tarjeta digital, actualiza datos de contacto, contraseña o solicita baja lógica.
          </p>
        </div>
      </div>

      <BbvaClientCard
        nombreTitular={construirNombreCompleto(perfil)}
        correo={perfil.correo}
        numeroCuenta={sesionActual?.numeroCuenta}
        saldoCuenta={sesionActual?.saldoCuenta}
        plataforma={sesionActual?.plataforma ?? 'WEB'}
        esEjecutivo={esEjecutivo}
        cuentaActiva={perfil.activo}
        curp={perfil.curp}
        rfc={perfil.rfc}
        clienteId={perfil.id}
      />

      <form
        noValidate
        onSubmit={(e) => void manejarGuardarPerfil(e)}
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
        className="bg-white rounded-2xl border border-borde p-6 shadow-xs space-y-6"
      >
        <div className="flex items-center gap-2 border-b border-borde pb-3">
          <User className="w-5 h-5 text-primario" />
          <h2 className="text-lg font-bold text-slate-900">Datos Personales</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="perfil-primer-nombre" className="block text-xs font-semibold text-slate-700 mb-1">
              Primer nombre *
            </label>
            <input
              id="perfil-primer-nombre"
              type="text"
              minLength={2}
              maxLength={50}
              value={perfil.primerNombre}
              onChange={(e) => actualizarCampo('primerNombre', sanitizarSoloLetras(e.target.value, 50))}
              className={claseInput(tieneErrorVisual('primerNombre', perfil.primerNombre))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'perfil-primer-nombre'}
              valor={perfil.primerNombre}
              error={erroresEnVivo.primerNombre}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="2 a 50 letras"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="perfil-segundo-nombre" className="block text-xs font-semibold text-slate-700 mb-1">
              Segundo nombre
            </label>
            <input
              id="perfil-segundo-nombre"
              type="text"
              maxLength={50}
              value={perfil.segundoNombre}
              onChange={(e) => actualizarCampo('segundoNombre', sanitizarSoloLetras(e.target.value, 50))}
              className={claseInput(tieneErrorVisual('segundoNombre', perfil.segundoNombre))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'perfil-segundo-nombre'}
              valor={perfil.segundoNombre}
              error={erroresEnVivo.segundoNombre}
              requerido={false}
              ayudaPendiente="2 a 50 letras si aplica"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="perfil-apellido-paterno" className="block text-xs font-semibold text-slate-700 mb-1">
              Apellido paterno *
            </label>
            <input
              id="perfil-apellido-paterno"
              type="text"
              minLength={2}
              maxLength={50}
              value={perfil.apellidoPaterno}
              onChange={(e) => actualizarCampo('apellidoPaterno', sanitizarSoloLetras(e.target.value, 50))}
              className={claseInput(tieneErrorVisual('apellidoPaterno', perfil.apellidoPaterno))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'perfil-apellido-paterno'}
              valor={perfil.apellidoPaterno}
              error={erroresEnVivo.apellidoPaterno}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="2 a 50 letras"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="perfil-apellido-materno" className="block text-xs font-semibold text-slate-700 mb-1">
              Apellido materno *
            </label>
            <input
              id="perfil-apellido-materno"
              type="text"
              minLength={2}
              maxLength={50}
              value={perfil.apellidoMaterno}
              onChange={(e) => actualizarCampo('apellidoMaterno', sanitizarSoloLetras(e.target.value, 50))}
              className={claseInput(tieneErrorVisual('apellidoMaterno', perfil.apellidoMaterno))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'perfil-apellido-materno'}
              valor={perfil.apellidoMaterno}
              error={erroresEnVivo.apellidoMaterno}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="2 a 50 letras"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="perfil-correo" className="block text-xs font-semibold text-slate-700 mb-1">
              Correo electrónico *
            </label>
            <input
              id="perfil-correo"
              type="email"
              minLength={6}
              maxLength={100}
              value={perfil.correo}
              onChange={(e) => actualizarCampo('correo', sanitizarSinEspacios(e.target.value, 100))}
              className={claseInput(tieneErrorVisual('correo', perfil.correo))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'perfil-correo'}
              valor={perfil.correo}
              error={erroresEnVivo.correo}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="correo válido sin espacios"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="perfil-telefono-movil" className="block text-xs font-semibold text-slate-700 mb-1">
              Teléfono móvil (10 dígitos) *
            </label>
            <input
              id="perfil-telefono-movil"
              type="tel"
              inputMode="numeric"
              minLength={10}
              maxLength={10}
              value={perfil.telefonoMovil}
              onChange={(e) => actualizarCampo('telefonoMovil', sanitizarSoloDigitos(e.target.value, 10))}
              className={claseInput(tieneErrorVisual('telefonoMovil', perfil.telefonoMovil))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'perfil-telefono-movil'}
              valor={perfil.telefonoMovil}
              error={erroresEnVivo.telefonoMovil}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="10 dígitos numéricos"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="perfil-telefono-alt" className="block text-xs font-semibold text-slate-700 mb-1">
              Teléfono alternativo
            </label>
            <input
              id="perfil-telefono-alt"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={perfil.telefonoAlternativo}
              onChange={(e) =>
                actualizarCampo('telefonoAlternativo', sanitizarSoloDigitos(e.target.value, 10))
              }
              className={claseInput(tieneErrorVisual('telefonoAlternativo', perfil.telefonoAlternativo))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'perfil-telefono-alt'}
              valor={perfil.telefonoAlternativo}
              error={erroresEnVivo.telefonoAlternativo}
              requerido={false}
              ayudaPendiente="10 dígitos distintos al móvil"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="perfil-fecha-nacimiento" className="block text-xs font-semibold text-slate-700 mb-1">
              Fecha de nacimiento *
            </label>
            <input
              id="perfil-fecha-nacimiento"
              type="date"
              value={perfil.fechaNacimiento}
              onChange={(e) => actualizarCampo('fechaNacimiento', e.target.value)}
              className={claseInput(tieneErrorVisual('fechaNacimiento', perfil.fechaNacimiento))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'perfil-fecha-nacimiento'}
              valor={perfil.fechaNacimiento}
              error={erroresEnVivo.fechaNacimiento}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="edad de 18 a 120 años"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="perfil-sexo" className="block text-xs font-semibold text-slate-700 mb-1">
              Sexo *
            </label>
            <select
              id="perfil-sexo"
              value={perfil.sexo === 'FEMENINO' ? 'FEMENINO' : 'MASCULINO'}
              onChange={(e) => actualizarCampo('sexo', e.target.value)}
              className={claseInput(tieneErrorVisual('sexo', perfil.sexo))}
            >
              <option value="MASCULINO">MASCULINO</option>
              <option value="FEMENINO">FEMENINO</option>
            </select>
            <FieldLiveStatus
              activo={campoActivo === 'perfil-sexo'}
              valor={perfil.sexo}
              error={erroresEnVivo.sexo}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="selecciona sexo"
              ayudaValido="Seleccionado"
            />
          </div>

          <div>
            <label htmlFor="perfil-estado-civil" className="block text-xs font-semibold text-slate-700 mb-1">
              Estado civil *
            </label>
            <input
              id="perfil-estado-civil"
              type="text"
              minLength={3}
              maxLength={30}
              value={perfil.estadoCivil}
              onChange={(e) => actualizarCampo('estadoCivil', sanitizarSoloLetras(e.target.value, 30))}
              className={claseInput(tieneErrorVisual('estadoCivil', perfil.estadoCivil))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'perfil-estado-civil'}
              valor={perfil.estadoCivil}
              error={erroresEnVivo.estadoCivil}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="3 a 30 letras"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="perfil-nacionalidad" className="block text-xs font-semibold text-slate-700 mb-1">
              Nacionalidad *
            </label>
            <input
              id="perfil-nacionalidad"
              type="text"
              minLength={3}
              maxLength={40}
              value={perfil.nacionalidad}
              onChange={(e) => actualizarCampo('nacionalidad', sanitizarSoloLetras(e.target.value, 40))}
              className={claseInput(tieneErrorVisual('nacionalidad', perfil.nacionalidad))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'perfil-nacionalidad'}
              valor={perfil.nacionalidad}
              error={erroresEnVivo.nacionalidad}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="3 a 40 letras"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="perfil-ingreso" className="block text-xs font-semibold text-slate-700 mb-1">
              Ingreso mensual (MXN) *
            </label>
            <input
              id="perfil-ingreso"
              type="text"
              inputMode="decimal"
              value={perfil.ingresoMensual}
              onChange={(e) => actualizarCampo('ingresoMensual', sanitizarDecimalPositivo(e.target.value))}
              className={claseInput(tieneErrorVisual('ingresoMensual', perfil.ingresoMensual))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'perfil-ingreso'}
              valor={perfil.ingresoMensual}
              error={erroresEnVivo.ingresoMensual}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="monto positivo hasta 2 decimales"
              ayudaValido="Válido"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="perfil-ocupacion" className="block text-xs font-semibold text-slate-700 mb-1">
              Ocupación *
            </label>
            <input
              id="perfil-ocupacion"
              type="text"
              minLength={3}
              maxLength={80}
              value={perfil.ocupacion}
              onChange={(e) => actualizarCampo('ocupacion', sanitizarTextoOcupacion(e.target.value))}
              className={claseInput(tieneErrorVisual('ocupacion', perfil.ocupacion))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'perfil-ocupacion'}
              valor={perfil.ocupacion}
              error={erroresEnVivo.ocupacion}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="3 a 80 letras sin números"
              ayudaValido="Válido"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="perfil-empresa" className="block text-xs font-semibold text-slate-700 mb-1">
              Empresa *
            </label>
            <input
              id="perfil-empresa"
              type="text"
              minLength={2}
              maxLength={100}
              value={perfil.empresa}
              onChange={(e) => actualizarCampo('empresa', sanitizarTextoEmpresa(e.target.value))}
              className={claseInput(tieneErrorVisual('empresa', perfil.empresa))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'perfil-empresa'}
              valor={perfil.empresa}
              error={erroresEnVivo.empresa}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="2 a 100 caracteres"
              ayudaValido="Válido"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 border-b border-borde pb-3 pt-2">
          <MapPin className="w-5 h-5 text-primario" />
          <h2 className="text-lg font-bold text-slate-900">Domicilio Registrado</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="dom-calle" className="block text-xs font-semibold text-slate-700 mb-1">
              Calle *
            </label>
            <input
              id="dom-calle"
              type="text"
              minLength={3}
              maxLength={100}
              value={perfil.domicilio.calle}
              onChange={(e) => actualizarDomicilio('calle', sanitizarCalle(e.target.value))}
              className={claseInput(tieneErrorVisual('domicilio.calle', perfil.domicilio.calle))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'dom-calle'}
              valor={perfil.domicilio.calle}
              error={erroresEnVivo['domicilio.calle']}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="3 a 100 caracteres"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="dom-ext" className="block text-xs font-semibold text-slate-700 mb-1">
              Número exterior *
            </label>
            <input
              id="dom-ext"
              type="text"
              minLength={1}
              maxLength={20}
              value={perfil.domicilio.numeroExterior}
              onChange={(e) =>
                actualizarDomicilio('numeroExterior', sanitizarNumeroDomicilio(e.target.value))
              }
              className={claseInput(
                tieneErrorVisual('domicilio.numeroExterior', perfil.domicilio.numeroExterior),
              )}
            />
            <FieldLiveStatus
              activo={campoActivo === 'dom-ext'}
              valor={perfil.domicilio.numeroExterior}
              error={erroresEnVivo['domicilio.numeroExterior']}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="1 a 20 caracteres sin espacios"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="dom-int" className="block text-xs font-semibold text-slate-700 mb-1">
              Número interior
            </label>
            <input
              id="dom-int"
              type="text"
              maxLength={20}
              value={perfil.domicilio.numeroInterior}
              onChange={(e) =>
                actualizarDomicilio('numeroInterior', sanitizarNumeroDomicilio(e.target.value))
              }
              className={claseInput(
                tieneErrorVisual('domicilio.numeroInterior', perfil.domicilio.numeroInterior),
              )}
            />
            <FieldLiveStatus
              activo={campoActivo === 'dom-int'}
              valor={perfil.domicilio.numeroInterior}
              error={erroresEnVivo['domicilio.numeroInterior']}
              requerido={false}
              ayudaPendiente="máx. 20 sin espacios"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="dom-colonia" className="block text-xs font-semibold text-slate-700 mb-1">
              Colonia *
            </label>
            <input
              id="dom-colonia"
              type="text"
              minLength={3}
              maxLength={80}
              value={perfil.domicilio.colonia}
              onChange={(e) => actualizarDomicilio('colonia', sanitizarColonia(e.target.value))}
              className={claseInput(tieneErrorVisual('domicilio.colonia', perfil.domicilio.colonia))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'dom-colonia'}
              valor={perfil.domicilio.colonia}
              error={erroresEnVivo['domicilio.colonia']}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="3 a 80 caracteres"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="dom-municipio" className="block text-xs font-semibold text-slate-700 mb-1">
              Municipio / Alcaldía *
            </label>
            <input
              id="dom-municipio"
              type="text"
              minLength={3}
              maxLength={80}
              value={perfil.domicilio.municipio}
              onChange={(e) => actualizarDomicilio('municipio', sanitizarLugar(e.target.value, 80))}
              className={claseInput(
                tieneErrorVisual('domicilio.municipio', perfil.domicilio.municipio),
              )}
            />
            <FieldLiveStatus
              activo={campoActivo === 'dom-municipio'}
              valor={perfil.domicilio.municipio}
              error={erroresEnVivo['domicilio.municipio']}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="3 a 80 letras"
              ayudaValido="Válido"
            />
          </div>

          <div>
            <label htmlFor="dom-estado" className="block text-xs font-semibold text-slate-700 mb-1">
              Estado *
            </label>
            <input
              id="dom-estado"
              type="text"
              minLength={2}
              maxLength={60}
              value={perfil.domicilio.estado}
              onChange={(e) => actualizarDomicilio('estado', sanitizarLugar(e.target.value, 60))}
              className={claseInput(tieneErrorVisual('domicilio.estado', perfil.domicilio.estado))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'dom-estado'}
              valor={perfil.domicilio.estado}
              error={erroresEnVivo['domicilio.estado']}
              mostrarErrorVacio={intentoGuardarPerfil}
              ayudaPendiente="2 a 60 letras"
              ayudaValido="Válido"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="dom-cp" className="block text-xs font-semibold text-slate-700 mb-1">
                C.P. *
              </label>
              <input
                id="dom-cp"
                type="text"
                inputMode="numeric"
                minLength={5}
                maxLength={5}
                value={perfil.domicilio.codigoPostal}
                onChange={(e) =>
                  actualizarDomicilio('codigoPostal', sanitizarSoloDigitos(e.target.value, 5))
                }
                className={claseInput(
                  tieneErrorVisual('domicilio.codigoPostal', perfil.domicilio.codigoPostal),
                )}
              />
              <FieldLiveStatus
                activo={campoActivo === 'dom-cp'}
                valor={perfil.domicilio.codigoPostal}
                error={erroresEnVivo['domicilio.codigoPostal']}
                mostrarErrorVacio={intentoGuardarPerfil}
                ayudaPendiente="5 dígitos"
                ayudaValido="Válido"
              />
            </div>

            <div>
              <label htmlFor="dom-pais" className="block text-xs font-semibold text-slate-700 mb-1">
                País *
              </label>
              <input
                id="dom-pais"
                type="text"
                minLength={3}
                maxLength={50}
                value={perfil.domicilio.pais}
                onChange={(e) => actualizarDomicilio('pais', sanitizarSoloLetras(e.target.value, 50))}
                className={claseInput(tieneErrorVisual('domicilio.pais', perfil.domicilio.pais))}
              />
              <FieldLiveStatus
                activo={campoActivo === 'dom-pais'}
                valor={perfil.domicilio.pais}
                error={erroresEnVivo['domicilio.pais']}
                mostrarErrorVacio={intentoGuardarPerfil}
                ayudaPendiente="3 a 50 letras"
                ayudaValido="Válido"
              />
            </div>
          </div>
        </div>

        <FormValidationSummaryBar
          totalPendientes={totalPendientesPerfil}
          sinCambios={!hayCambiosPerfil}
          textoListo="Cambios válidos y listos para guardarse en tu perfil."
        />

        {errorPerfil && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2 text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{errorPerfil}</span>
          </div>
        )}

        {exitoPerfil && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 flex items-start gap-2 text-sm text-emerald-800"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{exitoPerfil}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={guardandoPerfil}
            className="inline-flex items-center gap-2 rounded-xl bg-primario px-5 py-3 text-sm font-semibold text-white hover:bg-primario-oscuro disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{guardandoPerfil ? 'Guardando cambios...' : 'Guardar Cambios de Perfil'}</span>
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          noValidate
          onSubmit={(e) => void manejarCambiarPassword(e)}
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
          className="bg-white rounded-2xl border border-borde p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-borde pb-3">
            <KeyRound className="w-5 h-5 text-primario" />
            <h2 className="text-lg font-bold text-slate-900">Cambiar Contraseña</h2>
          </div>

          <div>
            <label htmlFor="pass-actual" className="block text-xs font-semibold text-slate-700 mb-1">
              Contraseña actual *
            </label>
            <input
              id="pass-actual"
              type="password"
              maxLength={72}
              value={passwordActual}
              onChange={(e) => {
                setPasswordActual(sanitizarSinEspacios(e.target.value, 72));
                if (errorPassword) setErrorPassword(null);
              }}
              className={claseInput(passwordActual.length > 0 && Boolean(errorPassActualEnVivo))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'pass-actual'}
              valor={passwordActual}
              error={errorPassActualEnVivo}
              ayudaPendiente="ingresa tu contraseña vigente"
              ayudaValido="Contraseña actual capturada"
            />
          </div>

          <div>
            <label htmlFor="pass-nueva" className="block text-xs font-semibold text-slate-700 mb-1">
              Nueva contraseña *
            </label>
            <input
              id="pass-nueva"
              type="password"
              minLength={8}
              maxLength={12}
              value={passwordNueva}
              onChange={(e) => {
                setPasswordNueva(sanitizarSinEspacios(e.target.value, 12));
                if (errorPassword) setErrorPassword(null);
              }}
              className={claseInput(passwordNueva.length > 0 && Boolean(errorPassNuevaEnVivo))}
            />
            <FieldLiveStatus
              activo={campoActivo === 'pass-nueva'}
              valor={passwordNueva}
              error={errorPassNuevaEnVivo}
              ayudaPendiente="8 a 12 caracteres seguros"
              ayudaValido="Nueva contraseña segura válida"
            />
          </div>

          <div>
            <label htmlFor="pass-confirmar" className="block text-xs font-semibold text-slate-700 mb-1">
              Confirmar nueva contraseña *
            </label>
            <input
              id="pass-confirmar"
              type="password"
              minLength={8}
              maxLength={12}
              value={confirmarPassword}
              onChange={(e) => {
                setConfirmarPassword(sanitizarSinEspacios(e.target.value, 12));
                if (errorPassword) setErrorPassword(null);
              }}
              className={claseInput(
                confirmarPassword.length > 0 && Boolean(errorConfirmarPassEnVivo),
              )}
            />
            <FieldLiveStatus
              activo={campoActivo === 'pass-confirmar'}
              valor={confirmarPassword}
              error={errorConfirmarPassEnVivo}
              ayudaPendiente="repite la nueva contraseña"
              ayudaValido="Confirmación idéntica"
            />
          </div>

          <PasswordLiveChecklist
            password={passwordNueva}
            confirmarPassword={confirmarPassword}
            passwordActualParaComparar={passwordActual}
            visible={
              campoActivo === 'pass-nueva' ||
              campoActivo === 'pass-confirmar' ||
              passwordNueva.length > 0 ||
              confirmarPassword.length > 0
            }
          />

          <FormValidationSummaryBar
            totalPendientes={pendientesPassword}
            textoListo="Contraseña nueva validada y lista para actualizarse."
          />

          {errorPassword && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2 text-xs sm:text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorPassword}</span>
            </div>
          )}

          {exitoPassword && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 flex items-start gap-2 text-xs sm:text-sm text-emerald-800"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{exitoPassword}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={guardandoPassword}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primario-suave px-4 py-3 text-sm font-bold text-primario-oscuro hover:bg-primario hover:text-white disabled:opacity-60 transition-colors cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>{guardandoPassword ? 'Actualizando...' : 'Actualizar Contraseña'}</span>
          </button>
        </form>

        <section className="bg-white rounded-2xl border border-red-200 p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-red-700 border-b border-red-100 pb-3">
              <ShieldAlert className="w-5 h-5" />
              <h2 className="text-lg font-bold">Dar de Baja Cuenta</h2>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Esta operación realiza la baja lógica de tu perfil en GestoPago Digital. Tu registro
              fiscal permanece respaldado en auditoría, pero tu acceso de usuario, tus cuentas
              activas y todas tus sesiones abiertas en Web y Móvil quedarán inhabilitados de inmediato.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmacionBajaTexto('');
              setErrorBaja(null);
              setModalBajaAbierto(true);
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Dar de baja mi cuenta</span>
          </button>
        </section>
      </div>

      <section className="bg-white rounded-2xl border border-borde p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borde pb-3">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-primario" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">Google Authenticator (2FA)</h2>
              <p className="text-xs text-slate-500">
                Usa códigos temporales de 6 dígitos desde tu teléfono además del OTP por correo.
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              totpHabilitado
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-slate-100 text-slate-600 border border-borde'
            }`}
          >
            {totpHabilitado ? 'Activo' : 'No vinculado'}
          </span>
        </div>

        {errorTotp && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2 text-xs sm:text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{errorTotp}</span>
          </div>
        )}

        {exitoTotp && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 flex items-start gap-2 text-xs sm:text-sm text-emerald-800"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{exitoTotp}</span>
          </div>
        )}

        {totpHabilitado ? (
          <form noValidate onSubmit={(e) => void manejarDesactivarTotp(e)} className="space-y-4">
            <p className="text-sm text-slate-600">
              Tu cuenta ya solicita Google Authenticator al iniciar sesión y mantiene el código OTP
              por correo como respaldo.
            </p>
            <div className="max-w-md space-y-2">
              <label
                htmlFor="totp-password-desactivar"
                className="block text-xs font-semibold text-slate-700"
              >
                Contraseña actual para desvincular *
              </label>
              <input
                id="totp-password-desactivar"
                type="password"
                maxLength={72}
                placeholder="Ingresa tu contraseña actual"
                value={passwordDesactivarTotp}
                onChange={(e) => {
                  setPasswordDesactivarTotp(sanitizarSinEspacios(e.target.value, 72));
                  if (errorTotp) setErrorTotp(null);
                }}
                className={claseInput(false)}
              />
            </div>
            <button
              type="submit"
              disabled={cargandoTotp}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-600 hover:text-white disabled:opacity-60 transition-colors cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>
                {cargandoTotp ? 'Desactivando...' : 'Desactivar Google Authenticator'}
              </span>
            </button>
          </form>
        ) : !configTotp ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-slate-600">
              Vincula la aplicación Google Authenticator escaneando un código QR o ingresando la
              clave manual en tu dispositivo.
            </p>
            <button
              type="button"
              disabled={cargandoTotp}
              onClick={() => void manejarConfigurarTotp()}
              className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-primario px-4 py-2.5 text-sm font-semibold text-white hover:bg-primario-oscuro disabled:opacity-60 transition-colors cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              <span>
                {cargandoTotp ? 'Generando QR...' : 'Configurar Google Authenticator'}
              </span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            <div className="flex flex-col items-center rounded-xl border border-borde bg-slate-50 p-4 space-y-3 text-center">
              <img
                src={configTotp.qrDataUri}
                alt="Código QR de Google Authenticator"
                className="w-44 h-44 rounded-lg border border-borde bg-white p-2"
              />
              <div className="w-full space-y-1.5">
                <p className="text-xs font-semibold text-slate-600">Clave manual (Base32):</p>
                <div className="flex items-center justify-center gap-2">
                  <code className="rounded-lg border border-borde bg-white px-2.5 py-1 text-xs font-mono font-bold text-slate-900 break-all">
                    {configTotp.secretoManual}
                  </code>
                  <button
                    type="button"
                    onClick={() => void manejarCopiarClaveTotp()}
                    className="inline-flex items-center gap-1 rounded-lg border border-borde bg-white px-2.5 py-1 text-xs font-semibold text-primario hover:bg-slate-50 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{claveTotpCopiada ? 'Copiada' : 'Copiar clave'}</span>
                  </button>
                </div>
              </div>
            </div>

            <form noValidate onSubmit={(e) => void manejarActivarTotp(e)} className="space-y-4">
              <p className="text-sm text-slate-600">
                1. Escanea el QR con Google Authenticator.
                <br />
                2. Escribe el código de 6 dígitos que aparece en la app para confirmar la
                vinculación.
              </p>
              <div>
                <label
                  htmlFor="totp-codigo-activar"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Código de 6 dígitos *
                </label>
                <input
                  id="totp-codigo-activar"
                  type="text"
                  inputMode="numeric"
                  minLength={6}
                  maxLength={6}
                  placeholder="Ej. 123456"
                  value={codigoActivarTotp}
                  onFocus={() => setCampoActivo('totp-codigo-activar')}
                  onBlur={() =>
                    setCampoActivo((prev) => (prev === 'totp-codigo-activar' ? null : prev))
                  }
                  onChange={(e) => {
                    setCodigoActivarTotp(sanitizarSoloDigitos(e.target.value, 6));
                    if (errorTotp) setErrorTotp(null);
                  }}
                  className={claseInput(
                    codigoActivarTotp.length > 0 && !/^[0-9]{6}$/.test(codigoActivarTotp),
                  )}
                />
                <FieldLiveStatus
                  activo={campoActivo === 'totp-codigo-activar'}
                  valor={codigoActivarTotp}
                  error={
                    codigoActivarTotp.length === 0
                      ? 'Pendiente de capturar 6 dígitos'
                      : !/^[0-9]{6}$/.test(codigoActivarTotp)
                        ? `Faltan ${6 - codigoActivarTotp.length} dígitos`
                        : null
                  }
                  ayudaPendiente="6 dígitos generados por Google Authenticator"
                  ayudaValido="Código completo para activar"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={cargandoTotp}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primario px-4 py-2.5 text-sm font-semibold text-white hover:bg-primario-oscuro disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{cargandoTotp ? 'Verificando...' : 'Confirmar y activar'}</span>
                </button>
                <button
                  type="button"
                  disabled={cargandoTotp}
                  onClick={() => {
                    setConfigTotp(null);
                    setCodigoActivarTotp('');
                  }}
                  className="inline-flex items-center justify-center rounded-xl border border-borde px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}
      </section>

      {modalBajaAbierto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-baja-cuenta"
        >
          <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-red-700">
                <AlertTriangle className="w-6 h-6 shrink-0" />
                <h3 id="titulo-baja-cuenta" className="text-lg font-bold text-slate-900">
                  Confirmar Baja Lógica de Cuenta
                </h3>
              </div>
              <button
                type="button"
                disabled={procesandoBaja}
                onClick={() => setModalBajaAbierto(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Al confirmar, tu usuario y cuentas bancarias pasarán a estado{' '}
              <strong className="text-slate-900">inactivo</strong> y se cerrarán todas tus sesiones
              activas. Para continuar, escribe <strong>BAJA</strong> en el campo inferior.
            </p>

            <div>
              <label htmlFor="confirmar-baja-input" className="block text-xs font-semibold text-slate-700 mb-1">
                Escribe BAJA para confirmar
              </label>
              <input
                id="confirmar-baja-input"
                type="text"
                placeholder="BAJA"
                value={confirmacionBajaTexto}
                onChange={(e) => {
                  const valor = e.target.value;
                  setConfirmacionBajaTexto((prev) =>
                    filtrarEntradaSinScript(valor, prev),
                  );
                }}
                className="w-full rounded-xl border border-borde bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
              />
            </div>

            {errorBaja && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2 text-xs sm:text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorBaja}</span>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={procesandoBaja}
                onClick={() => setModalBajaAbierto(false)}
                className="rounded-xl border border-borde px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={procesandoBaja || confirmacionBajaTexto.trim().toUpperCase() !== 'BAJA'}
                onClick={() => void manejarConfirmarBaja()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{procesandoBaja ? 'Procesando baja...' : 'Confirmar baja definitiva'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
