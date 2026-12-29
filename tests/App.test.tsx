import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { createDemoDeskFlowClient } from '../src/services/demoClient';

describe('DeskFlow Web Workspace', () => {
  it('allows signing into demo mode, creating a ticket, posting comments, and enforcing RBAC', async () => {
    const user = userEvent.setup();
    const demoClient = createDemoDeskFlowClient();

    render(<App initialMode="demo" demoClient={demoClient} />);

    // Starts on Auth view with quick demo login buttons
    expect(
      screen.getByRole('heading', { name: /Mesa de Ayuda & Gestión de Tickets/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Entrar como Admin/i }));

    // Dashboard & SLA metrics load for Admin
    await waitFor(() => {
      expect(screen.getByText(/Cumplimiento SLA/i)).toBeInTheDocument();
    });

    // Navigate to Tickets view and create a new ticket
    await user.click(screen.getByRole('button', { name: /^Tickets/i }));
    await user.click(screen.getByRole('button', { name: /Nuevo ticket/i }));

    const dialog = screen.getByRole('dialog');
    await user.type(
      within(dialog).getByLabelText(/Título/i),
      'Fallo en despliegue de contenedor Docker en staging',
    );
    await user.type(
      within(dialog).getByLabelText(/Descripción/i),
      'El healthcheck devuelve 503 tras la migración de base de datos.',
    );
    await user.selectOptions(within(dialog).getByLabelText(/Categoría/i), 'SOFTWARE');
    await user.selectOptions(within(dialog).getByLabelText(/Prioridad/i), 'CRITICAL');
    await user.click(within(dialog).getByRole('button', { name: /Crear ticket/i }));

    // Newly created ticket opens automatically in detail panel and appears in list
    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          name: /Fallo en despliegue de contenedor Docker en staging/i,
          level: 2,
        }),
      ).toBeInTheDocument();
    });

    // Add an internal note (Admin allowed)
    const detailPanel = screen.getByLabelText(/Detalle del ticket/i);
    await user.click(within(detailPanel).getByLabelText(/Nota interna/i));
    await user.type(
      within(detailPanel).getByPlaceholderText(/Escribe una respuesta o nota técnica/i),
      'Revisando variables DATABASE_URL en docker-compose.',
    );
    await user.click(within(detailPanel).getByRole('button', { name: /Enviar comentario/i }));

    await waitFor(() => {
      expect(
        within(detailPanel).getByText(/Revisando variables DATABASE_URL en docker-compose/i),
      ).toBeInTheDocument();
    });

    // Sign out and sign in as regular USER -> Metrics and Users nav items must NOT be visible
    await user.click(screen.getByRole('button', { name: /Cerrar sesión/i }));
    await user.click(screen.getByRole('button', { name: /Entrar como Usuario/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Mis Tickets/i })).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /^Métricas/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Usuarios/i })).not.toBeInTheDocument();
  });
});
