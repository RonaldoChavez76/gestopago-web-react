import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import {
  ProductVisualBadge,
  limpiarCacheLogosFallidos,
} from '../components/ProductVisualBadge';
import { PurchaseResultReceiptCard } from '../components/PurchaseResultReceiptCard';
import { SessionProvider } from '../context/SessionContext';
import { ApiClient } from '../core/network/apiClient';
import { SessionStorageService } from '../core/storage/sessionStorageService';
import type { UserSession } from '../models/auth';
import { parseCatalogProduct } from '../models/product';
import { parsePurchaseTransactionResult } from '../models/transaction';
import { LoginPage } from '../pages/LoginPage';
import { PurchasePage } from '../pages/PurchasePage';
import { RegisterPage } from '../pages/RegisterPage';

function crearRespuestaJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function crearSesionActiva(rol: 'CLIENTE' | 'EJECUTIVO' = 'CLIENTE'): UserSession {
  return {
    accessToken: 'jwt-validaciones-web',
    tokenType: 'Bearer',
    expiresIn: 900,
    expiresAt: new Date(Date.now() + 900_000).toISOString(),
    sessionId: 'sid-val-1',
    plataforma: 'WEB',
    rol,
    usuarioId: 15,
    clienteId: 7,
    nombreCliente: 'Ana María López García',
    correo: 'ana.lopez@correo.com',
    numeroCuenta: '9941467045485002',
    saldoCuenta: 2480,
  };
}

const CLIENTE_PERFIL_MOCK = {
  id: 7,
  primerNombre: 'Ana',
  segundoNombre: 'María',
  apellidoPaterno: 'López',
  apellidoMaterno: 'García',
  fechaNacimiento: '1996-05-12',
  curp: 'LOGA960512MDFRRL09',
  rfc: 'LOGA960512ABC',
  sexo: 'FEMENINO',
  nacionalidad: 'Mexicana',
  estadoCivil: 'Soltera',
  correo: 'ana.lopez@correo.com',
  telefonoMovil: '5511223344',
  telefonoAlternativo: '',
  ocupacion: 'Ingeniera',
  empresa: 'Tech MX',
  ingresoMensual: 25000,
  activo: true,
  domicilio: {
    calle: 'Av. Reforma',
    numeroExterior: '100',
    numeroInterior: '4B',
    colonia: 'Centro',
    municipio: 'Cuauhtémoc',
    estado: 'Ciudad de México',
    codigoPostal: '06000',
    pais: 'México',
  },
};

describe('Validaciones siempre visibles, prevención de peticiones innecesarias, rechazos y logos', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    limpiarCacheLogosFallidos();
  });

  it('enriquece marcas del catálogo, evita URLs 404 falsas y cachea logos fallidos con insignia de marca', () => {
    const recargaAtt = parseCatalogProduct({
      idProducto: 577,
      name: 'Recarga $10',
      price: 10,
      active: true,
    });
    expect(recargaAtt.servicio).toBe('AT&T');
    expect(recargaAtt.idServicio).toBe(108);
    expect(recargaAtt.logoUrl).toBe(
      'https://gestopago.portalventas.net/sistema/images/gestopago/servicios/108.png',
    );

    const tarjetaAppStore = parseCatalogProduct({
      idProducto: 12727,
      idServicio: 12727,
      name: 'Tarjeta Regalo $1000',
      price: 1000,
      active: true,
    });
    expect(tarjetaAppStore.servicio).toBe('App Store');
    expect(tarjetaAppStore.logoUrl).toBeUndefined();

    const { unmount } = render(<ProductVisualBadge producto={tarjetaAppStore} />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('APP')).toBeInTheDocument();
    expect(screen.getByText('STORE')).toBeInTheDocument();
    unmount();

    const { unmount: unmountAtt } = render(<ProductVisualBadge producto={recargaAtt} />);
    const img = screen.getByRole('img', { name: 'Logo de AT&T' });
    fireEvent.error(img);
    expect(screen.queryByRole('img', { name: 'Logo de AT&T' })).not.toBeInTheDocument();
    expect(screen.getByText('AT&T')).toBeInTheDocument();
    unmountAtt();

    render(<ProductVisualBadge producto={recargaAtt} />);
    expect(screen.queryByRole('img', { name: 'Logo de AT&T' })).not.toBeInTheDocument();
    expect(screen.getByText('AT&T')).toBeInTheDocument();
  });

  it('traduce códigos ambiguos de rechazo GestoPago (55 Origen Valido y 44 Servicio no asignado) a causas específicas', () => {
    const rechazo55 = parsePurchaseTransactionResult({
      upc: 'TX1A20AD7B7784E',
      tipoOperacion: 'RECARGA',
      idProducto: 577,
      idServicio: 577,
      nombreProducto: 'Recarga $10',
      exitoso: false,
      estado: 'RECHAZADA',
      codigo: '55',
      mensaje: 'Origen Valido',
      numAutorizacion: '-1',
      monto: 10,
      telefono: '5512345678',
      numeroCuenta: '9941467045485002',
      nuevoSaldoCuenta: 2480,
      fechaRegistro: '2026-11-23T17:57:20',
    });

    expect(rechazo55.motivoRechazo).toBeDefined();
    expect(rechazo55.motivoRechazo).toContain('lista blanca');
    expect(rechazo55.motivoRechazo).toContain('No se realizó ningún cargo');
    expect(rechazo55.mensaje).not.toBe('Origen Valido');

    render(<PurchaseResultReceiptCard resultado={rechazo55} />);
    expect(screen.getByText('Compra Rechazada')).toBeInTheDocument();
    expect(screen.getByText('Motivo específico del rechazo')).toBeInTheDocument();
    expect(screen.getByText(/lista blanca del distribuidor GestoPago/i)).toBeInTheDocument();

    const rechazo44 = parsePurchaseTransactionResult({
      upc: 'TX1A2063B1A748B',
      tipoOperacion: 'SERVICIO',
      idProducto: 12727,
      idServicio: 12727,
      nombreProducto: 'Tarjeta Regalo $1000',
      exitoso: false,
      estado: 'RECHAZADA',
      codigo: '44',
      mensaje: 'Servicio no asignado',
      monto: 1000,
    });
    expect(rechazo44.motivoRechazo).toContain('Servicio no asignado al distribuidor');
  });

  it('muestra validaciones en vivo solo en el campo activo, conserva errores al salir del campo y bloquea envíos inválidos', async () => {
    const user = userEvent.setup();
    const storage = new SessionStorageService();
    const fetchMock = vi.fn<typeof fetch>();
    const apiClient = new ApiClient({ sessionStorage: storage, fetchFn: fetchMock });

    const { unmount: unmountLogin } = render(
      <MemoryRouter initialEntries={['/login']}>
        <SessionProvider storageOverride={storage} apiClientOverride={apiClient} enableAutoSync={false}>
          <LoginPage />
        </SessionProvider>
      </MemoryRouter>,
    );

    expect(
      screen.queryByText(/Falta: ingresa tu correo electrónico sin espacios/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Falta: ingresa tu contraseña de acceso/i),
    ).not.toBeInTheDocument();

    const correoLogin = screen.getByLabelText(/Correo electrónico/i);
    await user.click(correoLogin);
    expect(
      screen.getByText(/Falta: ingresa tu correo electrónico sin espacios/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Falta: ingresa tu contraseña de acceso/i),
    ).not.toBeInTheDocument();

    await user.type(correoLogin, 'mal');
    await user.tab();
    expect(screen.getByText(/Formato de correo inválido/i)).toBeInTheDocument();

    await user.clear(correoLogin);
    await user.click(screen.getByRole('button', { name: /Iniciar Sesión con 2FA/i }));
    expect(fetchMock).not.toHaveBeenCalled();
    unmountLogin();

    const { unmount: unmountRegistro } = render(
      <MemoryRouter initialEntries={['/registro']}>
        <SessionProvider storageOverride={storage} apiClientOverride={apiClient} enableAutoSync={false}>
          <RegisterPage />
        </SessionProvider>
      </MemoryRouter>,
    );

    expect(screen.queryByText(/Falta:/i)).not.toBeInTheDocument();
    const primerNombre = screen.getByLabelText(/Primer nombre/i);
    await user.click(primerNombre);
    expect(screen.getByText(/Falta: 2 a 50 letras \(sin números\)/i)).toBeInTheDocument();

    await user.type(primerNombre, 'A');
    await user.tab();
    expect(screen.getByText(/entre 2 y 50 caracteres/i)).toBeInTheDocument();

    await user.clear(primerNombre);
    fetchMock.mockClear();
    await user.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getAllByText(/obligatorio|Falta|Formato|CURP|RFC/i).length).toBeGreaterThan(2);
    expect(fetchMock).not.toHaveBeenCalled();
    unmountRegistro();

    storage.guardarSesion(crearSesionActiva('CLIENTE'));
    const productoMock = parseCatalogProduct({
      idProducto: 582,
      idServicio: 133,
      producto: 'Recarga Telcel $50',
      servicio: 'Telcel',
      precio: 50,
      tipoFront: '1',
      active: true,
    });

    render(
      <MemoryRouter initialEntries={['/comprar']}>
        <SessionProvider storageOverride={storage} apiClientOverride={apiClient} enableAutoSync={false}>
          <Routes>
            <Route path="/comprar" element={<PurchasePage productoOverride={productoMock} />} />
          </Routes>
        </SessionProvider>
      </MemoryRouter>,
    );

    const cuentaInput = screen.getByLabelText(/Cuenta bancaria de cargo/i);
    expect(cuentaInput).toHaveAttribute('readonly');
    expect(cuentaInput).toHaveValue('9941467045485002');
    await user.type(cuentaInput, '1234');
    expect(cuentaInput).toHaveValue('9941467045485002');

    const montoInput = screen.getByLabelText(/Importe de la operación \(MXN\)/i);
    expect(montoInput).toHaveAttribute('readonly');
    expect(montoInput).toHaveValue('50.00');
    await user.type(montoInput, '5000');
    expect(montoInput).toHaveValue('50.00');

    await user.click(screen.getByRole('button', { name: /Generar OTP/i }));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('bloquea scripts maliciosos silenciosamente al pegar o escribir en los formularios dejando la casilla en blanco', async () => {
    const user = userEvent.setup();
    const storage = new SessionStorageService();
    const fetchMock = vi.fn<typeof fetch>();
    const apiClient = new ApiClient({ sessionStorage: storage, fetchFn: fetchMock });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/login']}>
        <SessionProvider storageOverride={storage} apiClientOverride={apiClient} enableAutoSync={false}>
          <AppRoutes />
        </SessionProvider>
      </MemoryRouter>,
    );

    const correoInput = screen.getByLabelText(/Correo electrónico/i);
    const passwordInput = screen.getByLabelText(/^Contraseña$/i);

    await user.click(correoInput);
    await user.paste('<script>alert(1)</script>');
    expect(correoInput).toHaveValue('');

    fireEvent.change(correoInput, { target: { value: '<img src=x onerror=alert(1)>' } });
    expect(correoInput).toHaveValue('');

    await user.click(passwordInput);
    await user.paste("'; DROP TABLE usuarios; --");
    expect(passwordInput).toHaveValue('');

    await user.type(correoInput, 'ana.lopez@correo.com');
    await user.type(passwordInput, 'Segura2026!');
    expect(correoInput).toHaveValue('ana.lopez@correo.com');
    expect(passwordInput).toHaveValue('Segura2026!');
    unmount();

    render(
      <MemoryRouter initialEntries={['/registro']}>
        <SessionProvider storageOverride={storage} apiClientOverride={apiClient} enableAutoSync={false}>
          <AppRoutes />
        </SessionProvider>
      </MemoryRouter>,
    );

    const primerNombreInput = screen.getByLabelText(/Primer nombre \*/i);
    await user.click(primerNombreInput);
    await user.paste('javascript:alert(document.cookie)');
    expect(primerNombreInput).toHaveValue('');

    await user.type(primerNombreInput, 'Ana María');
    expect(primerNombreInput).toHaveValue('Ana María');
  });

  it('evita peticiones innecesarias al guardar perfil sin cambios y al repetir consultas ejecutivas', async () => {
    const user = userEvent.setup();
    const storage = new SessionStorageService();
    storage.guardarSesion(crearSesionActiva('EJECUTIVO'));

    let putActualizarCount = 0;
    let postUsuarioConsultaCount = 0;
    let postUpcDetalleCount = 0;

    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/clientes/consulta')) {
        return crearRespuestaJson({ success: true, data: CLIENTE_PERFIL_MOCK });
      }
      if (url.endsWith('/clientes/actualizar')) {
        putActualizarCount += 1;
        return crearRespuestaJson({ success: true, data: CLIENTE_PERFIL_MOCK });
      }
      if (url.endsWith('/clientes/busqueda')) {
        return crearRespuestaJson({
          success: true,
          data: {
            content: [CLIENTE_PERFIL_MOCK],
            page: 0,
            size: 10,
            totalElements: 1,
            totalPages: 1,
            first: true,
            last: true,
          },
        });
      }
      if (url.endsWith('/usuarios/consulta')) {
        postUsuarioConsultaCount += 1;
        return crearRespuestaJson({
          success: true,
          data: {
            id: 22,
            clienteId: 7,
            correo: 'ana.lopez@correo.com',
            activo: true,
          },
        });
      }
      if (url.includes('/transacciones/detalle')) {
        postUpcDetalleCount += 1;
        return crearRespuestaJson({ success: true, data: {} });
      }
      return crearRespuestaJson({}, 404);
    });

    const apiClient = new ApiClient({ sessionStorage: storage, fetchFn: fetchMock });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/perfil']}>
        <SessionProvider storageOverride={storage} apiClientOverride={apiClient} enableAutoSync={false}>
          <AppRoutes />
        </SessionProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Mi Perfil y Administración de Cuenta')).toBeInTheDocument();
    const sexoSelect = screen.getByLabelText(/Sexo \*/i) as HTMLSelectElement;
    expect(sexoSelect.tagName).toBe('SELECT');
    expect(Array.from(sexoSelect.options).map((o) => o.value)).toEqual(['MASCULINO', 'FEMENINO']);

    await user.click(screen.getByRole('button', { name: /Guardar Cambios de Perfil/i }));

    expect(
      await screen.findByText('No realizaste ningún cambio en tus datos actuales.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/petición innecesaria/i)).not.toBeInTheDocument();
    expect(putActualizarCount).toBe(0);
    unmount();

    render(
      <MemoryRouter initialEntries={['/ejecutivo']}>
        <SessionProvider storageOverride={storage} apiClientOverride={apiClient} enableAutoSync={false}>
          <AppRoutes />
        </SessionProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Panel Operativo Ejecutivo/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Usuarios y Auditoría/i }));

    await user.click(screen.getByRole('button', { name: /Consultar detalle UPC/i }));
    expect(postUpcDetalleCount).toBe(0);

    await user.type(screen.getByLabelText(/ID de usuario \*/i), '22');
    await user.click(screen.getByRole('button', { name: /Consultar usuario/i }));
    await waitFor(() => expect(postUsuarioConsultaCount).toBe(1));
    expect(await screen.findByText(/Usuario #22/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Consultar usuario/i }));
    expect(postUsuarioConsultaCount).toBe(1);
    expect(
      await screen.findByText(/El expediente del usuario #22 ya está cargado en pantalla/i),
    ).toBeInTheDocument();
  }, 15000);

  it('sincroniza ocultar saldo entre tarjeta y panel lateral y bloquea Generar OTP con saldo insuficiente', async () => {
    const user = userEvent.setup();
    const storage = new SessionStorageService();
    storage.guardarSesion({ ...crearSesionActiva('CLIENTE'), saldoCuenta: 0 });
    const fetchMock = vi.fn<typeof fetch>();
    const apiClient = new ApiClient({ sessionStorage: storage, fetchFn: fetchMock });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <SessionProvider storageOverride={storage} apiClientOverride={apiClient} enableAutoSync={false}>
          <AppRoutes />
        </SessionProvider>
      </MemoryRouter>,
    );

    expect(screen.getAllByText('$0.00 MXN')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Ocultar saldo' }));
    expect(screen.getAllByText('$ •••••• MXN')).toHaveLength(2);
    expect(screen.queryByText('$0.00 MXN')).not.toBeInTheDocument();
    unmount();

    const prodAtt = parseCatalogProduct({
      idProducto: 577,
      name: 'Recarga $10',
      price: 10,
      active: true,
    });

    render(
      <MemoryRouter initialEntries={['/comprar']}>
        <SessionProvider storageOverride={storage} apiClientOverride={apiClient} enableAutoSync={false}>
          <Routes>
            <Route path="/comprar" element={<PurchasePage productoOverride={prodAtt} />} />
          </Routes>
        </SessionProvider>
      </MemoryRouter>,
    );

    expect(
      screen.getByText(/Saldo insuficiente para esta compra; no es posible solicitar el código OTP/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Generar OTP/i }));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/No cuentas con saldo suficiente \(\$0\.00 MXN disponibles\)/i),
    ).toBeInTheDocument();
  });
});
