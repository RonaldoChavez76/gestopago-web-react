import { type FormEvent, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  DollarSign,
  KeyRound,
  Lock,
  Phone,
  QrCode,
  Shield,
  ShoppingBag,
} from 'lucide-react';
import {
  FieldLiveStatus,
  FormValidationSummaryBar,
} from '../components/FormValidationFeedback';
import { ProductVisualBadge } from '../components/ProductVisualBadge';
import { PurchaseConfirmModal } from '../components/PurchaseConfirmModal';
import { PurchaseResultReceiptCard } from '../components/PurchaseResultReceiptCard';
import { useSession } from '../context/SessionContext';
import { ApiException } from '../core/network/apiClient';
import {
  REGEX_CUENTA_16,
  REGEX_DIGITOS_REPETIDOS_10,
  REGEX_REFERENCIA_SERVICIO,
  sanitizarDecimalPositivo,
  sanitizarReferenciaServicio,
  sanitizarSoloDigitos,
} from '../models/cliente';
import type { CatalogProduct } from '../models/product';
import type { PurchaseTransactionResult } from '../models/transaction';
import { TransactionService } from '../services/transactionService';

export interface PurchasePageProps {
  productoOverride?: CatalogProduct;
  transactionServiceOverride?: TransactionService;
}

export function PurchasePage({
  productoOverride,
  transactionServiceOverride,
}: PurchasePageProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { apiClient, sesionActual, saldoOculto, actualizarSaldoLocal } = useSession();

  const producto =
    productoOverride ?? (location.state as { producto?: CatalogProduct } | null)?.producto ?? null;

  const service = useMemo(
    () => transactionServiceOverride ?? new TransactionService({ apiClient }),
    [transactionServiceOverride, apiClient],
  );

  const [destino, setDestino] = useState('');
  const [montoTexto, setMontoTexto] = useState(() =>
    producto && producto.precio > 0 ? producto.precio.toFixed(2) : '',
  );
  const [cuenta] = useState(
    () => sesionActual?.numeroCuenta ?? '4229215075268914',
  );
  const [codigo2FA, setCodigo2FA] = useState('');
  const [otpGenerado, setOtpGenerado] = useState<string | null>(null);
  const [correoDestinoOtp, setCorreoDestinoOtp] = useState<string | null>(null);
  const [correoEnviadoOtp, setCorreoEnviadoOtp] = useState(false);
  const [simular, setSimular] = useState(true);
  const [solicitandoOtp, setSolicitandoOtp] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [modalConfirmarAbierto, setModalConfirmarAbierto] = useState(false);
  const [campoActivo, setCampoActivo] = useState<string | null>(null);
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const [resultadoOperacion, setResultadoOperacion] =
    useState<PurchaseTransactionResult | null>(null);
  const operacionEnCursoRef = useRef(false);

  if (!producto) {
    return (
      <div className="bg-white rounded-2xl border border-borde p-8 text-center max-w-lg mx-auto shadow-xs space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-primario-suave text-primario flex items-center justify-center mx-auto">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">
          Selecciona un producto del catálogo para realizar una compra
        </h1>
        <p className="text-sm text-slate-600">
          Explora los productos disponibles de GestoPago para iniciar una recarga telefónica o pago
          de servicio.
        </p>
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-2 rounded-xl bg-primario px-5 py-3 text-sm font-semibold text-white hover:bg-primario-oscuro transition-colors"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Ir al Catálogo de Productos</span>
        </Link>
      </div>
    );
  }

  const saldoActual = sesionActual?.saldoCuenta;
  const precioFijo = producto.precio > 0;

  const destinoLimpio = destino.trim();
  const errorDestinoEnVivo = producto.esRecarga
    ? destinoLimpio.length === 0
      ? 'Requerido'
      : !/^[0-9]{10}$/.test(destinoLimpio)
        ? `Faltan ${10 - destinoLimpio.length} dígitos para completar 10 dígitos.`
        : REGEX_DIGITOS_REPETIDOS_10.test(destinoLimpio)
          ? 'No se permite repetir el mismo dígito 10 veces.'
          : null
    : destinoLimpio.length === 0
      ? 'Requerido'
      : !REGEX_REFERENCIA_SERVICIO.test(destinoLimpio)
        ? 'Debe tener entre 4 y 40 caracteres alfanuméricos o guión sin espacios.'
        : null;

  const montoStr = montoTexto.trim();
  const montoNum = Number.parseFloat(montoStr);
  const montoBasicoInvalido =
    montoStr.length === 0 ||
    !/^[0-9]+(?:\.[0-9]{1,2})?$/.test(montoStr) ||
    Number.isNaN(montoNum) ||
    montoNum <= 0 ||
    (precioFijo && Math.abs(montoNum - producto.precio) > 0.01);
  const saldoInsuficiente =
    saldoActual !== undefined && !Number.isNaN(montoNum) && montoNum > saldoActual;

  const errorMontoEnVivo =
    montoStr.length === 0
      ? 'Requerido'
      : !/^[0-9]+(?:\.[0-9]{1,2})?$/.test(montoStr) || Number.isNaN(montoNum) || montoNum <= 0
        ? 'Debe ser un importe mayor a $0.00 con máximo 2 decimales.'
        : precioFijo && Math.abs(montoNum - producto.precio) > 0.01
          ? `Importe fijo requerido: $${producto.precio.toFixed(2)} MXN.`
          : saldoInsuficiente
            ? `Supera tu saldo disponible ($${saldoActual.toFixed(2)} MXN).`
            : null;

  const cuentaLimpia = cuenta.trim();
  const errorCuentaEnVivo =
    cuentaLimpia.length === 0
      ? 'Requerido'
      : !REGEX_CUENTA_16.test(cuentaLimpia)
        ? `Faltan ${16 - cuentaLimpia.length} dígitos para completar 16 dígitos.`
        : null;

  const codigo2faLimpio = codigo2FA.trim();
  const errorOtpEnVivo =
    codigo2faLimpio.length === 0
      ? 'Requerido'
      : !/^[0-9]{6}$/.test(codigo2faLimpio)
        ? `Faltan ${6 - codigo2faLimpio.length} dígitos del código OTP.`
        : null;

  const pendientesCompra =
    (errorDestinoEnVivo ? 1 : 0) +
    (errorMontoEnVivo ? 1 : 0) +
    (errorCuentaEnVivo ? 1 : 0) +
    (errorOtpEnVivo ? 1 : 0);

  const generarCodigoOtp = async () => {
    if (solicitandoOtp || procesando || operacionEnCursoRef.current) {
      return;
    }
    if (montoBasicoInvalido) {
      setErrorFormulario('Ingresa un importe válido antes de solicitar el código OTP.');
      return;
    }
    if (saldoInsuficiente && saldoActual !== undefined) {
      setErrorFormulario(
        `No cuentas con saldo suficiente ($${saldoActual.toFixed(2)} MXN disponibles) para realizar esta compra.`,
      );
      return;
    }
    if (errorDestinoEnVivo) {
      setErrorFormulario(
        producto.esRecarga
          ? 'Ingresa un número telefónico válido de 10 dígitos antes de solicitar el código OTP.'
          : 'Ingresa la referencia del servicio antes de solicitar el código OTP.',
      );
      return;
    }
    if (cuentaLimpia.length === 0) {
      setErrorFormulario('Ingresa primero el número de cuenta bancaria.');
      return;
    }
    if (!REGEX_CUENTA_16.test(cuentaLimpia)) {
      setErrorFormulario(
        'La cuenta bancaria de cargo debe tener exactamente 16 dígitos numéricos.',
      );
      return;
    }

    operacionEnCursoRef.current = true;
    setSolicitandoOtp(true);
    setErrorFormulario(null);
    try {
      const resultado = await service.solicitarReto2FAParaCompra(cuentaLimpia);
      setCorreoEnviadoOtp(resultado.correoEnviado);
      setCorreoDestinoOtp(resultado.correoDestinoEnmascarado ?? null);
      if (resultado.codigoOtp.trim().length > 0) {
        setOtpGenerado(resultado.codigoOtp);
        setCodigo2FA(resultado.codigoOtp);
      } else {
        setOtpGenerado(null);
      }
    } catch (error) {
      setErrorFormulario(
        error instanceof ApiException
          ? error.message
          : 'No fue posible generar el código OTP en el servidor.',
      );
    } finally {
      setSolicitandoOtp(false);
      operacionEnCursoRef.current = false;
    }
  };

  const validarFormulario = (): string | null => {
    if (destinoLimpio.length === 0) {
      return producto.esRecarga
        ? 'Ingresa el número telefónico de 10 dígitos.'
        : 'Ingresa la referencia del servicio.';
    }
    if (
      producto.esRecarga &&
      (!/^[0-9]{10}$/.test(destinoLimpio) || REGEX_DIGITOS_REPETIDOS_10.test(destinoLimpio))
    ) {
      return 'El teléfono debe tener exactamente 10 dígitos numéricos.';
    }
    if (!producto.esRecarga && !REGEX_REFERENCIA_SERVICIO.test(destinoLimpio)) {
      return 'La referencia debe contener de 4 a 40 caracteres alfanuméricos o guión sin espacios.';
    }

    if (!/^[0-9]+(?:\.[0-9]{1,2})?$/.test(montoStr) || Number.isNaN(montoNum) || montoNum <= 0) {
      return 'Ingresa un monto válido mayor a $0.00.';
    }
    if (precioFijo && Math.abs(montoNum - producto.precio) > 0.01) {
      return `El monto para este paquete es fijo de $${producto.precio.toFixed(2)}.`;
    }
    if (saldoActual !== undefined && montoNum > saldoActual) {
      return `Saldo insuficiente en la cuenta ($${saldoActual.toFixed(2)} disponibles).`;
    }
    if (cuentaLimpia.length === 0) {
      return 'Ingresa el número de cuenta bancaria.';
    }
    if (!REGEX_CUENTA_16.test(cuentaLimpia)) {
      return 'La cuenta bancaria de cargo debe tener exactamente 16 dígitos numéricos.';
    }
    if (codigo2faLimpio.length === 0) {
      return 'Solicita e ingresa el código 2FA de 6 dígitos para autorizar la compra.';
    }
    if (!/^[0-9]{6}$/.test(codigo2faLimpio)) {
      return 'El código 2FA debe contener exactamente 6 dígitos numéricos.';
    }
    return null;
  };

  const manejarContinuar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (procesando || operacionEnCursoRef.current) {
      return;
    }
    const error = validarFormulario();
    if (error) {
      setErrorFormulario(error);
      return;
    }
    setErrorFormulario(null);
    setModalConfirmarAbierto(true);
  };

  const ejecutarCompraConfirmada = async () => {
    if (procesando || operacionEnCursoRef.current) {
      return;
    }
    const error = validarFormulario();
    if (error) {
      setModalConfirmarAbierto(false);
      setErrorFormulario(error);
      return;
    }

    operacionEnCursoRef.current = true;
    const monto = Number.parseFloat(montoStr);
    setModalConfirmarAbierto(false);
    setProcesando(true);
    setErrorFormulario(null);

    try {
      const resultado = await service.procesarCompra({
        producto,
        numeroCuenta: cuentaLimpia,
        monto,
        destino: destinoLimpio,
        codigo2FA: codigo2faLimpio,
        simular,
      });

      if (resultado.exitoso && resultado.nuevoSaldoCuenta !== undefined) {
        actualizarSaldoLocal(resultado.nuevoSaldoCuenta);
      }
      setResultadoOperacion(resultado);
    } catch (error) {
      if (error instanceof ApiException && error.statusCode === 401) {
        return;
      }
      setErrorFormulario('No fue posible completar la transacción. Intenta nuevamente.');
    } finally {
      setProcesando(false);
      operacionEnCursoRef.current = false;
    }
  };

  if (resultadoOperacion) {
    return (
      <div className="max-w-xl mx-auto space-y-4">
        <h1 className="text-2xl font-bold text-slate-900 text-center">
          Resultado de la Operación
        </h1>
        <PurchaseResultReceiptCard
          resultado={resultadoOperacion}
          onVolverCatalogo={() => navigate('/catalogo')}
          onVerHistorial={resultadoOperacion.exitoso ? () => navigate('/historial') : undefined}
          onReintentar={() => setResultadoOperacion(null)}
        />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/catalogo')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al Catálogo</span>
        </button>
        <h1 className="text-lg sm:text-xl font-bold text-slate-900">
          Realizar Compra GestoPago
        </h1>
      </div>

      <div className="bg-white rounded-2xl border border-borde p-6 shadow-xs space-y-5">
        <div className="rounded-xl bg-primario-suave/60 border border-primario/20 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ProductVisualBadge producto={producto} size="md" />
            <div className="min-w-0">
              <p className="text-base font-bold text-slate-900 truncate">{producto.nombre}</p>
              <p className="text-xs text-slate-600 truncate">
                {producto.servicio} • ID #{producto.idProducto}
              </p>
            </div>
          </div>
          {saldoActual !== undefined && (
            <span className="shrink-0 px-3 py-1 rounded-full bg-white border border-borde text-xs font-bold text-primario-oscuro">
              {saldoOculto ? 'Saldo: $ ••••••' : `Saldo: $${saldoActual.toFixed(2)}`}
            </span>
          )}
        </div>

        <form noValidate onSubmit={manejarContinuar} className="space-y-4">
          <div>
            <label htmlFor="destino" className="block text-sm font-semibold text-slate-700 mb-1">
              {producto.esRecarga
                ? 'Número telefónico (10 dígitos)'
                : 'Referencia de pago del servicio'}
            </label>
            <p className="text-xs text-slate-500 mb-1.5">
              {producto.esRecarga
                ? 'Ingresa el número celular de 10 dígitos al que se aplicará la recarga.'
                : `Ingresa el número de contrato, cuenta o referencia impreso en tu recibo${
                    producto.tipoReferencia ? ` (${producto.tipoReferencia})` : ''
                  }.`}
            </p>
            <div className="relative">
              {producto.esRecarga ? (
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              ) : (
                <QrCode className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              )}
              <input
                id="destino"
                type={producto.esRecarga ? 'tel' : 'text'}
                inputMode={producto.esRecarga ? 'numeric' : 'text'}
                minLength={producto.esRecarga ? 10 : 4}
                maxLength={producto.esRecarga ? 10 : 40}
                placeholder={
                  producto.esRecarga ? 'Ej. 5512345678' : 'Ej. número de contrato o recibo'
                }
                value={destino}
                onFocus={() => setCampoActivo('destino')}
                onBlur={() => setCampoActivo((prev) => (prev === 'destino' ? null : prev))}
                onChange={(e) => {
                  setDestino(
                    producto.esRecarga
                      ? sanitizarSoloDigitos(e.target.value, 10)
                      : sanitizarReferenciaServicio(e.target.value),
                  );
                  if (errorFormulario) setErrorFormulario(null);
                }}
                className="w-full rounded-xl border border-borde bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-primario focus:outline-none focus:ring-2 focus:ring-primario/20"
              />
            </div>
            <FieldLiveStatus
              valor={destino}
              error={errorDestinoEnVivo}
              activo={campoActivo === 'destino'}
              ayudaPendiente={
                producto.esRecarga
                  ? '10 dígitos numéricos del celular sin espacios'
                  : '4 a 40 caracteres alfanuméricos de referencia'
              }
              ayudaValido={producto.esRecarga ? 'Número de 10 dígitos válido' : 'Referencia válida'}
            />
          </div>

          <div>
            <label htmlFor="monto" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Importe de la operación (MXN)
            </label>
            <div className="relative">
              <DollarSign className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="monto"
                type="text"
                inputMode="decimal"
                readOnly={precioFijo}
                aria-readonly={precioFijo ? 'true' : undefined}
                placeholder={precioFijo ? undefined : 'Ej. 150.00'}
                value={montoTexto}
                onFocus={() => setCampoActivo('monto')}
                onBlur={() => setCampoActivo((prev) => (prev === 'monto' ? null : prev))}
                onChange={(e) => {
                  if (precioFijo) return;
                  setMontoTexto(sanitizarDecimalPositivo(e.target.value));
                  if (errorFormulario) setErrorFormulario(null);
                }}
                className={
                  precioFijo
                    ? 'w-full rounded-xl border border-borde bg-slate-50 pl-10 pr-10 py-2.5 text-sm font-semibold text-slate-700 focus:outline-none cursor-not-allowed'
                    : 'w-full rounded-xl border border-borde bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-primario focus:outline-none focus:ring-2 focus:ring-primario/20'
                }
              />
              {precioFijo && (
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              )}
            </div>
            <FieldLiveStatus
              valor={montoTexto}
              error={errorMontoEnVivo}
              activo={campoActivo === 'monto'}
              ayudaPendiente="importe positivo en MXN con hasta 2 decimales"
              ayudaValido={precioFijo ? 'Importe fijo del paquete' : 'Importe verificado'}
            />
          </div>

          <div>
            <label htmlFor="cuenta" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Cuenta bancaria de cargo
            </label>
            <div className="relative">
              <CreditCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="cuenta"
                type="text"
                inputMode="numeric"
                minLength={16}
                maxLength={16}
                readOnly
                aria-readonly="true"
                value={cuenta}
                className="w-full rounded-xl border border-borde bg-slate-50 pl-10 pr-10 py-2.5 text-sm font-mono font-semibold text-slate-700 focus:outline-none cursor-not-allowed"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
            <FieldLiveStatus
              valor={cuenta}
              error={errorCuentaEnVivo}
              ayudaPendiente="16 dígitos numéricos de la cuenta de cargo"
              ayudaValido="Cuenta vinculada a tu sesión (solo lectura)"
            />
          </div>

          <div>
            <label
              htmlFor="codigo-2fa-compra"
              className="block text-sm font-semibold text-slate-700 mb-1.5"
            >
              Código 2FA OTP (6 dígitos) *
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Shield className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="codigo-2fa-compra"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Ingresa el código de 6 dígitos"
                  value={codigo2FA}
                  onFocus={() => setCampoActivo('codigo2FA')}
                  onBlur={() => setCampoActivo((prev) => (prev === 'codigo2FA' ? null : prev))}
                  onChange={(e) => {
                    setCodigo2FA(e.target.value.replace(/[^0-9]/g, '').slice(0, 6));
                    if (errorFormulario) setErrorFormulario(null);
                  }}
                  className="w-full rounded-xl border border-borde bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-primario focus:outline-none focus:ring-2 focus:ring-primario/20"
                />
              </div>
              <button
                type="button"
                disabled={solicitandoOtp || procesando}
                onClick={() => void generarCodigoOtp()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primario-suave px-4 py-2.5 text-xs sm:text-sm font-bold text-primario-oscuro hover:bg-primario hover:text-white disabled:opacity-50 transition-colors cursor-pointer shrink-0"
              >
                <KeyRound className="w-4 h-4" />
                <span>{solicitandoOtp ? 'Generando...' : 'Generar OTP'}</span>
              </button>
            </div>
            <FieldLiveStatus
              valor={codigo2FA}
              error={errorOtpEnVivo}
              activo={campoActivo === 'codigo2FA'}
              ayudaPendiente="código OTP de 6 dígitos para autorizar el cargo"
              ayudaValido="Código OTP de 6 dígitos completo"
            />
            {saldoInsuficiente && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-700">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Saldo insuficiente para esta compra; no es posible solicitar el código OTP.
                </span>
              </p>
            )}
            {otpGenerado && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Código OTP generado en el servidor y autocompletado: {otpGenerado}
                </span>
              </p>
            )}
            {correoEnviadoOtp && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-primario-oscuro">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-primario" />
                <span>
                  Código de autorización enviado al correo{' '}
                  <strong>{correoDestinoOtp ?? sesionActual?.correo ?? 'registrado'}</strong>.
                </span>
              </p>
            )}
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-borde bg-fondo/50 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={simular}
              onChange={(e) => setSimular(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-primario rounded"
            />
            <div>
              <p className="text-xs sm:text-sm font-semibold text-slate-800">
                Modo evaluación bancaria (Evitar bloqueo de IP de GestoPago)
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Ejecuta validación real en BD, 2FA, descuento atómico de saldo y registro de
                transacción.
              </p>
            </div>
          </label>

          <FormValidationSummaryBar
            totalPendientes={pendientesCompra}
            textoListo="Datos de operación y código 2FA completos para confirmar compra."
          />

          {errorFormulario && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorFormulario}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={procesando}
            className="w-full rounded-xl bg-primario px-4 py-3.5 text-sm font-semibold text-white hover:bg-primario-oscuro disabled:opacity-60 transition-colors cursor-pointer"
          >
            {procesando ? 'Procesando en GestoPago...' : 'Continuar a Confirmación'}
          </button>
        </form>
      </div>

      <PurchaseConfirmModal
        abierto={modalConfirmarAbierto}
        producto={producto}
        destino={destinoLimpio}
        cuenta={cuentaLimpia}
        monto={Number.parseFloat(montoStr) || 0}
        procesando={procesando}
        onCancel={() => setModalConfirmarAbierto(false)}
        onConfirm={() => void ejecutarCompraConfirmada()}
      />
    </div>
  );
}
