import { AlertCircle, CheckCircle2, Clock, Info } from 'lucide-react';

export interface FieldLiveStatusProps {
  valor: string;
  error?: string | null;
  requerido?: boolean;
  ayudaPendiente: string;
  ayudaValido?: string;
  mostrarErrorVacio?: boolean;
  activo?: boolean;
}

export function FieldLiveStatus({
  valor,
  error,
  requerido = true,
  ayudaPendiente,
  ayudaValido = 'Dato válido',
  mostrarErrorVacio = false,
  activo = false,
}: FieldLiveStatusProps) {
  const limpio = valor.trim();
  const estaVacio = limpio.length === 0;

  if (!activo) {
    if (estaVacio) {
      if (requerido && mostrarErrorVacio && error) {
        return (
          <p className="mt-1 flex items-start gap-1 text-[11px] font-medium text-red-600">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </p>
        );
      }
      return null;
    }

    if (error) {
      return (
        <p className="mt-1 flex items-start gap-1 text-[11px] font-medium text-red-600">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </p>
      );
    }

    return null;
  }

  if (estaVacio) {
    if (requerido && mostrarErrorVacio && error) {
      return (
        <p className="mt-1 flex items-start gap-1 text-[11px] font-medium text-red-600">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </p>
      );
    }
    return (
      <p
        className={`mt-1 flex items-start gap-1 text-[11px] font-medium ${
          requerido ? 'text-amber-700' : 'text-slate-500'
        }`}
      >
        <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>{requerido ? `Falta: ${ayudaPendiente}` : `Opcional: ${ayudaPendiente}`}</span>
      </p>
    );
  }

  if (error) {
    return (
      <p className="mt-1 flex items-start gap-1 text-[11px] font-medium text-red-600">
        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>{error}</span>
      </p>
    );
  }

  return (
    <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      <span>{ayudaValido}</span>
    </p>
  );
}

export interface PasswordLiveChecklistProps {
  password: string;
  confirmarPassword?: string;
  passwordActualParaComparar?: string;
  visible?: boolean;
}

export function PasswordLiveChecklist({
  password,
  confirmarPassword,
  passwordActualParaComparar,
  visible = true,
}: PasswordLiveChecklistProps) {
  if (!visible) {
    return null;
  }
  const reglas = [
    {
      etiqueta: 'Entre 8 y 12 caracteres',
      cumple: password.length >= 8 && password.length <= 12,
    },
    {
      etiqueta: 'Al menos una letra mayúscula (A-Z)',
      cumple: /[A-Z]/.test(password),
    },
    {
      etiqueta: 'Al menos una letra minúscula (a-z)',
      cumple: /[a-z]/.test(password),
    },
    {
      etiqueta: 'Al menos un número (0-9)',
      cumple: /[0-9]/.test(password),
    },
    {
      etiqueta: 'Al menos un símbolo (!@#$%...)',
      cumple: /[^A-Za-z0-9\s]/.test(password),
    },
  ];

  if (confirmarPassword !== undefined) {
    reglas.push({
      etiqueta: 'La confirmación coincide exactamente',
      cumple: password.length > 0 && password === confirmarPassword,
    });
  }

  if (passwordActualParaComparar !== undefined) {
    reglas.push({
      etiqueta: 'Diferente a la contraseña actual',
      cumple:
        password.length > 0 &&
        passwordActualParaComparar.trim().length > 0 &&
        password !== passwordActualParaComparar,
    });
  }

  return (
    <div className="rounded-xl border border-borde bg-fondo/60 p-3 space-y-1.5">
      <p className="text-[11px] font-bold text-slate-700">
        Requisitos de contraseña en tiempo real:
      </p>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {reglas.map((regla) => (
          <li
            key={regla.etiqueta}
            className={`flex items-center gap-1.5 text-[11px] font-medium ${
              regla.cumple ? 'text-emerald-700' : 'text-slate-600'
            }`}
          >
            {regla.cumple ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            )}
            <span>{regla.etiqueta}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface FormValidationSummaryBarProps {
  totalPendientes: number;
  detallePrincipal?: string | null;
  sinCambios?: boolean;
  textoListo?: string;
}

export function FormValidationSummaryBar({
  totalPendientes,
  detallePrincipal,
  sinCambios = false,
  textoListo = 'Todos los campos cumplen las validaciones.',
}: FormValidationSummaryBarProps) {
  if (totalPendientes > 0) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-900">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">
            Estado del formulario ({totalPendientes}{' '}
            {totalPendientes === 1 ? 'validación pendiente' : 'validaciones pendientes'}):{' '}
          </span>
          <span>
            {detallePrincipal ??
              'Completa o corrige los campos indicados para continuar.'}
          </span>
        </div>
      </div>
    );
  }

  if (sinCambios) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-slate-700">
        <Info className="w-4 h-4 text-slate-500 shrink-0" />
        <span>
          Tus datos están completos. Modifica algún campo si deseas guardar cambios.
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-800">
      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
      <span>{textoListo}</span>
    </div>
  );
}
