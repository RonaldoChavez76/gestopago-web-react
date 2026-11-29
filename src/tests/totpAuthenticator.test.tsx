import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { SessionProvider } from '../context/SessionContext';
import { ApiClient } from '../core/network/apiClient';
import { SessionStorageService } from '../core/storage/sessionStorageService';
import { parseUserSession } from '../models/auth';
import { AccountProfilePage } from '../pages/AccountProfilePage';

function crearPerfilClientePayload() {
  return {
    id: 7,
    primerNombre: 'Ana',
    segundoNombre: 'María',
    apellidoPaterno: 'López',
    apellidoMaterno: 'García',
    fechaNacimiento: '1996-05-12',
    curp: 'LOGA960512MDFRRL09',
    rfc: 'LOGA960512AB1',
    sexo: 'FEMENINO',
    nacionalidad: 'Mexicana',
    estadoCivil: 'Soltera',
    correo: 'ana.lopez@correo.com',
    telefonoMovil: '5512345678',
    telefonoAlternativo: '',
    ocupacion: 'Ingeniera',
    empresa: 'Tech MX',
    ingresoMensual: '25000.00',
    activo: true,
    domicilio: {
      calle: 'Av. Insurgentes Sur',
      numeroExterior: '450',
      numeroInterior: '2B',
      colonia: 'Del Valle',
      municipio: 'Benito Juárez',
      estado: 'Ciudad de México',
      codigoPostal: '03100',
      pais: 'México',
    },
  };
}

describe('Google Authenticator (TOTP) y doble método 2FA en Web React', () => {
  it('permite configurar con QR, activar con codigo 6 digitos y desactivar Google Authenticator en AccountProfilePage', async () => {
    const user = userEvent.setup();
    const storage = new SessionStorageService();
    storage.guardarSesion(
      parseUserSession({
        accessToken: 'jwt-web-totp',
        tokenType: 'Bearer',
        expiresIn: 900,
        plataforma: 'WEB',
        rol: 'CLIENTE',
        usuarioId: 15,
        clienteId: 7,
        nombreCliente: 'Ana María López García',
        correo: 'ana.lopez@correo.com',
        numeroCuenta: '4229215075268914',
        saldoCuenta: 2480.0,
      }),
    );

    let habilitado = false;
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith('/auth/sesion')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              usuarioId: 15,
              clienteId: 7,
              nombreCliente: 'Ana María López García',
              correo: 'ana.lopez@correo.com',
              numeroCuenta: '4229215075268914',
              saldoCuenta: 2480.0,
              rol: 'CLIENTE',
              cuentaActiva: true,
            },
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/clientes/consulta')) {
        return new Response(
          JSON.stringify({ success: true, data: crearPerfilClientePayload() }),
          { status: 200 },
        );
      }
      if (url.endsWith('/auth/totp/estado')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: { habilitado, correo: 'ana.lopez@correo.com' },
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/auth/totp/configurar')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              secretoManual: 'JBSWY3DPEHPK3PXP',
              otpauthUri: 'otpauth://totp/GestoPago%20Digital:ana.lopez@correo.com?secret=JBSWY3DPEHPK3PXP',
              qrDataUri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
              emisor: 'GestoPago Digital',
              cuenta: 'ana.lopez@correo.com',
            },
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/auth/totp/activar')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        expect(body.codigo).toBe('654321');
        habilitado = true;
        return new Response(
          JSON.stringify({
            success: true,
            data: { habilitado: true, correo: 'ana.lopez@correo.com' },
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/auth/totp/desactivar')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        expect(body.password).toBe('Segura2026!');
        habilitado = false;
        return new Response(
          JSON.stringify({
            success: true,
            data: { habilitado: false, correo: 'ana.lopez@correo.com' },
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ success: false }), { status: 404 });
    });

    const apiClient = new ApiClient({ sessionStorage: storage, fetchFn: fetchMock });

    render(
      <MemoryRouter initialEntries={['/perfil']}>
        <SessionProvider storageOverride={storage} apiClientOverride={apiClient} enableAutoSync={false}>
          <Routes>
            <Route path="/perfil" element={<AccountProfilePage />} />
          </Routes>
        </SessionProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Google Authenticator (2FA)')).toBeInTheDocument();
    expect(screen.getByText('No vinculado')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Configurar Google Authenticator/i }));

    expect(await screen.findByAltText('Código QR de Google Authenticator')).toBeInTheDocument();
    expect(screen.getByText('JBSWY3DPEHPK3PXP')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Código de 6 dígitos \*/i), '654321');
    await user.click(screen.getByRole('button', { name: /Confirmar y activar/i }));

    expect(
      await screen.findByText(/Google Authenticator activado correctamente/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Contraseña actual para desvincular \*/i), 'Segura2026!');
    await user.click(screen.getByRole('button', { name: /Desactivar Google Authenticator/i }));

    expect(
      await screen.findByText(/Google Authenticator desactivado/i),
    ).toBeInTheDocument();
    expect(screen.getByText('No vinculado')).toBeInTheDocument();
  });

  it('muestra selector Authenticator y Correo en TwoFactorPage y permite elegir el metodo', async () => {
    const user = userEvent.setup();
    const storage = new SessionStorageService();
    storage.limpiarSesion();
    const payloadsSolicitar: Array<Record<string, unknown>> = [];
    const payloadsVerificar: Array<Record<string, unknown>> = [];

    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith('/auth/login/2fa/solicitar')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        payloadsSolicitar.push(body);
        if (body.metodoPreferido === 'EMAIL') {
          return new Response(
            JSON.stringify({
              success: true,
              data: {
                requiere2FA: true,
                correo: 'ana.lopez@correo.com',
                numeroCuenta: '4229215075268914',
                plataforma: 'WEB',
                expiraEnSegundos: 300,
                correoEnviado: true,
                correoDestinoEnmascarado: 'an***z@correo.com',
                metodosDisponibles: ['TOTP', 'EMAIL'],
                metodoRecomendado: 'EMAIL',
                totpHabilitado: true,
              },
            }),
            { status: 200 },
          );
        }
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              requiere2FA: true,
              correo: 'ana.lopez@correo.com',
              numeroCuenta: '4229215075268914',
              plataforma: 'WEB',
              expiraEnSegundos: 300,
              correoEnviado: false,
              metodosDisponibles: ['TOTP', 'EMAIL'],
              metodoRecomendado: 'TOTP',
              totpHabilitado: true,
            },
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/auth/login/2fa/verificar')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        payloadsVerificar.push(body);
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              accessToken: 'jwt-doble-metodo',
              tokenType: 'Bearer',
              expiresIn: 900,
              sessionId: 'sess-totp-1',
              plataforma: 'WEB',
              rol: 'CLIENTE',
              cuentaActiva: true,
              usuarioId: 15,
              clienteId: 7,
              nombreCliente: 'Ana María López García',
              correo: 'ana.lopez@correo.com',
              numeroCuenta: '4229215075268914',
              saldoCuenta: 2480.0,
            },
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ success: false }), { status: 404 });
    });

    const apiClient = new ApiClient({ sessionStorage: storage, fetchFn: fetchMock });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <SessionProvider storageOverride={storage} apiClientOverride={apiClient} enableAutoSync={false}>
          <AppRoutes />
        </SessionProvider>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/Correo electrónico/i), 'ana.lopez@correo.com');
    await user.type(screen.getByLabelText(/^Contraseña$/i), 'Segura2026!');
    await user.click(screen.getByRole('button', { name: /Iniciar Sesión con 2FA/i }));

    expect(await screen.findByText('Google Authenticator (TOTP)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Google Authenticator/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Código por correo/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Código por correo/i }));
    await user.click(await screen.findByRole('button', { name: /Enviar código al correo/i }));

    await waitFor(() => {
      expect(payloadsSolicitar.some((p) => p.metodoPreferido === 'EMAIL')).toBe(true);
    });
    expect(
      await screen.findByText(/Nuevo código OTP enviado a an\*\*\*z@correo\.com/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Google Authenticator/i }));
    await user.type(screen.getByLabelText(/Código de 6 dígitos/i), '778899');
    await user.click(screen.getByRole('button', { name: /Confirmar y Acceder/i }));

    await waitFor(() => {
      expect(payloadsVerificar).toHaveLength(1);
    });
    expect(payloadsVerificar[0].metodo2FA).toBe('TOTP');
    expect(payloadsVerificar[0].codigo2FA).toBe('778899');
  });
});
