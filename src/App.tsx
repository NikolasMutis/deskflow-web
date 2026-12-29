import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Layers,
  LogOut,
  Plus,
  RefreshCw,
  Ticket as TicketIcon,
  Users as UsersIcon,
} from 'lucide-react';
import { AuthScreen, type ConnectionMode } from './components/AuthScreen';
import { MetricsDashboard } from './components/MetricsDashboard';
import { TicketCreateModal } from './components/TicketCreateModal';
import { TicketDetailPanel } from './components/TicketDetailPanel';
import { UsersPanel } from './components/UsersPanel';
import { createHttpDeskFlowClient } from './services/apiClient';
import { createDemoDeskFlowClient } from './services/demoClient';
import type {
  AuthSession,
  CreateTicketPayload,
  DeskFlowClient,
  MetricsOverview,
  PublicUser,
  Ticket,
  TicketCategory,
  TicketComment,
  TicketPriority,
  TicketStatus,
  UpdateTicketPayload,
  UserRole,
} from './types/deskflow';
import {
  CATEGORY_LABELS,
  formatShortDate,
  PRIORITY_LABELS,
  ROLE_LABELS,
  SLA_LABELS,
  STATUS_LABELS,
} from './utils/labels';

type ActiveSection = 'metrics' | 'tickets' | 'users';

const SESSION_STORAGE_KEY = 'deskflow_session_v1';

interface PersistedSession {
  mode: ConnectionMode;
  session: AuthSession;
}

export interface AppProps {
  initialMode?: ConnectionMode;
  apiBaseUrl?: string;
  demoClient?: DeskFlowClient;
}

function readStoredSession(): PersistedSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PersistedSession) : null;
  } catch {
    return null;
  }
}

export function App({
  initialMode,
  apiBaseUrl = import.meta.env.VITE_API_URL?.trim() || 'http://localhost:3000',
  demoClient: providedDemoClient,
}: AppProps) {
  const defaultMode: ConnectionMode =
    initialMode ?? (import.meta.env.VITE_DEMO_MODE === 'true' ? 'demo' : 'api');

  const stored = useMemo(() => (initialMode ? null : readStoredSession()), [initialMode]);

  const [mode, setMode] = useState<ConnectionMode>(stored?.mode ?? defaultMode);
  const [session, setSession] = useState<AuthSession | null>(stored?.session ?? null);
  const [apiReachable, setApiReachable] = useState<boolean | null>(null);
  const [section, setSection] = useState<ActiveSection>('tickets');

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [metrics, setMetrics] = useState<MetricsOverview | null>(null);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [comments, setComments] = useState<TicketComment[]>([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | ''>('');
  const [categoryFilter, setCategoryFilter] = useState<TicketCategory | ''>('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const httpClient = useMemo(() => createHttpDeskFlowClient(apiBaseUrl), [apiBaseUrl]);
  const demoClient = useMemo(
    () => providedDemoClient ?? createDemoDeskFlowClient(),
    [providedDemoClient],
  );
  const client = mode === 'demo' ? demoClient : httpClient;

  // Check API health when in API mode on the auth screen
  useEffect(() => {
    if (mode !== 'api' || session) return;
    let active = true;
    setApiReachable(null);
    httpClient
      .checkHealth()
      .then(() => {
        if (active) setApiReachable(true);
      })
      .catch(() => {
        if (active) setApiReachable(false);
      });
    return () => {
      active = false;
    };
  }, [mode, session, httpClient]);

  const isStaff = session?.user.role === 'AGENT' || session?.user.role === 'ADMIN';
  const isAdmin = session?.user.role === 'ADMIN';

  const loadWorkspace = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setError(null);
    try {
      const ticketsPromise = client.listTickets(session.token, {
        search: search || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        category: categoryFilter || undefined,
        limit: 50,
      });

      if (isStaff) {
        const [ticketsRes, metricsRes, usersRes] = await Promise.all([
          ticketsPromise,
          client.getMetricsOverview(session.token),
          client.listUsers(session.token),
        ]);
        setTickets(ticketsRes.data);
        setMetrics(metricsRes);
        setUsers(usersRes);
      } else {
        const ticketsRes = await ticketsPromise;
        setTickets(ticketsRes.data);
        setMetrics(null);
        setUsers([session.user]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando datos de DeskFlow');
    } finally {
      setLoading(false);
    }
  }, [session, client, isStaff, search, statusFilter, priorityFilter, categoryFilter]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (!session || !selectedTicketId) {
      setComments([]);
      return;
    }
    let active = true;
    client
      .listComments(session.token, selectedTicketId)
      .then((list) => {
        if (active) setComments(list);
      })
      .catch(() => {
        if (active) setComments([]);
      });
    return () => {
      active = false;
    };
  }, [session, selectedTicketId, client]);

  const userMap = useMemo(() => {
    const map = new Map<string, PublicUser>();
    for (const u of users) {
      map.set(u.id, u);
    }
    if (session) {
      map.set(session.user.id, session.user);
    }
    return map;
  }, [users, session]);

  const staffUsers = useMemo(
    () => users.filter((u) => u.role === 'AGENT' || u.role === 'ADMIN'),
    [users],
  );

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) ?? null,
    [tickets, selectedTicketId],
  );

  function handleAuthenticated(nextSession: AuthSession) {
    setSession(nextSession);
    setSelectedTicketId(null);
    setSection(
      nextSession.user.role === 'AGENT' || nextSession.user.role === 'ADMIN'
        ? 'metrics'
        : 'tickets',
    );
    try {
      window.localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ mode, session: nextSession }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  function handleLogout() {
    setSession(null);
    setSelectedTicketId(null);
    setTickets([]);
    setMetrics(null);
    setUsers([]);
    setComments([]);
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  }

  async function handleCreateTicket(payload: CreateTicketPayload) {
    if (!session) return;
    const created = await client.createTicket(session.token, payload);
    setSelectedTicketId(created.id);
    await loadWorkspace();
  }

  async function handleUpdateTicket(ticketId: string, payload: UpdateTicketPayload) {
    if (!session) return;
    await client.updateTicket(session.token, ticketId, payload);
    await loadWorkspace();
  }

  async function handleDeleteTicket(ticketId: string) {
    if (!session) return;
    await client.deleteTicket(session.token, ticketId);
    setSelectedTicketId(null);
    await loadWorkspace();
  }

  async function handleAddComment(ticketId: string, body: string, isInternal: boolean) {
    if (!session) return;
    const created = await client.createComment(session.token, ticketId, { body, isInternal });
    setComments((prev) => [...prev, created]);
  }

  async function handleUpdateUserRole(userId: string, role: UserRole) {
    if (!session) return;
    await client.updateUserRole(session.token, userId, role);
    await loadWorkspace();
  }

  if (!session) {
    return (
      <AuthScreen
        mode={mode}
        apiBaseUrl={apiBaseUrl}
        apiReachable={apiReachable}
        client={client}
        onModeChange={(nextMode) => setMode(nextMode)}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="brand-mark">
            <span className="brand-icon" aria-hidden="true">
              <Layers size={19} />
            </span>
            <span>DeskFlow</span>
          </div>

          <nav className="sidebar-nav" aria-label="Navegación principal">
            {isStaff ? (
              <button
                type="button"
                className={`nav-item ${section === 'metrics' ? 'active' : ''}`}
                onClick={() => setSection('metrics')}
              >
                <BarChart3 size={18} />
                <span>Métricas SLA</span>
              </button>
            ) : null}

            <button
              type="button"
              className={`nav-item ${section === 'tickets' ? 'active' : ''}`}
              onClick={() => setSection('tickets')}
            >
              <TicketIcon size={18} />
              <span>{isStaff ? 'Tickets' : 'Mis Tickets'}</span>
            </button>

            {isAdmin ? (
              <button
                type="button"
                className={`nav-item ${section === 'users' ? 'active' : ''}`}
                onClick={() => setSection('users')}
              >
                <UsersIcon size={18} />
                <span>Usuarios y Roles</span>
              </button>
            ) : null}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="user-chip">
            <strong>{session.user.fullName}</strong>
            <span>
              {ROLE_LABELS[session.user.role]} · {session.user.email}
            </span>
          </div>
          <button type="button" className="btn btn-secondary" onClick={handleLogout}>
            <LogOut size={15} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <h1>
              {section === 'metrics'
                ? 'Panel de Métricas y SLA'
                : section === 'users'
                  ? 'Usuarios y Permisos'
                  : isStaff
                    ? 'Gestión de Tickets'
                    : 'Mis Tickets'}
            </h1>
            <p className="topbar-subtitle">
              {mode === 'demo'
                ? 'Modo Demo Interactivo — todos los cambios se prueban en memoria'
                : `Conectado a DeskFlow API (${apiBaseUrl})`}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="mode-pill">
              {mode === 'demo' ? 'Demo' : 'API Live'} · {ROLE_LABELS[session.user.role]}
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void loadWorkspace()}
              disabled={loading}
            >
              <RefreshCw size={15} />
              Actualizar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setSection('tickets');
                setShowCreateModal(true);
              }}
            >
              <Plus size={16} />
              Nuevo ticket
            </button>
          </div>
        </header>

        {error ? (
          <div className="alert-error" role="alert">
            {error}
          </div>
        ) : null}

        {section === 'metrics' && isStaff ? (
          <MetricsDashboard metrics={metrics} loading={loading} />
        ) : null}

        {section === 'users' && isAdmin ? (
          <UsersPanel
            users={users}
            currentUserId={session.user.id}
            onUpdateRole={handleUpdateUserRole}
          />
        ) : null}

        {section === 'tickets' ? (
          <>
            <div className="filters-bar">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por código (DF-1001), título o descripción..."
                aria-label="Buscar tickets"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as TicketStatus | '')}
                aria-label="Filtrar por estado"
              >
                <option value="">Todos los estados</option>
                {(Object.keys(STATUS_LABELS) as TicketStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as TicketPriority | '')}
                aria-label="Filtrar por prioridad"
              >
                <option value="">Todas las prioridades</option>
                {(Object.keys(PRIORITY_LABELS) as TicketPriority[]).map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as TicketCategory | '')}
                aria-label="Filtrar por categoría"
              >
                <option value="">Todas las categorías</option>
                {(Object.keys(CATEGORY_LABELS) as TicketCategory[]).map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>

            <div className={`workspace-split ${selectedTicket ? 'with-detail' : ''}`}>
              <div className="ticket-list">
                {tickets.length === 0 ? (
                  <div className="empty-state">
                    {loading
                      ? 'Cargando tickets...'
                      : 'No hay tickets que coincidan con los filtros actuales.'}
                  </div>
                ) : (
                  tickets.map((ticket) => {
                    const assignee = ticket.assigneeId ? userMap.get(ticket.assigneeId) : null;
                    return (
                      <button
                        key={ticket.id}
                        type="button"
                        className={`ticket-card ${selectedTicket?.id === ticket.id ? 'selected' : ''}`}
                        onClick={() => setSelectedTicketId(ticket.id)}
                      >
                        <div className="ticket-card-top">
                          <span className="ticket-code">{ticket.code}</span>
                          <span className={`badge sla-${ticket.slaStatus}`}>
                            SLA: {SLA_LABELS[ticket.slaStatus]}
                          </span>
                        </div>
                        <h3 className="ticket-title">{ticket.title}</h3>
                        <div className="ticket-meta-row">
                          <span className={`badge prio-${ticket.priority}`}>
                            {PRIORITY_LABELS[ticket.priority]}
                          </span>
                          <span className="badge status-pill">{STATUS_LABELS[ticket.status]}</span>
                          <span>{CATEGORY_LABELS[ticket.category]}</span>
                          <span>·</span>
                          <span>{assignee ? assignee.fullName : 'Sin asignar'}</span>
                          <span>·</span>
                          <span>{formatShortDate(ticket.createdAt)}</span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {selectedTicket ? (
                <TicketDetailPanel
                  ticket={selectedTicket}
                  comments={comments}
                  currentUserRole={session.user.role}
                  staffUsers={staffUsers}
                  userMap={userMap}
                  onClose={() => setSelectedTicketId(null)}
                  onUpdate={handleUpdateTicket}
                  onDelete={handleDeleteTicket}
                  onAddComment={handleAddComment}
                />
              ) : null}
            </div>
          </>
        ) : null}
      </main>

      {showCreateModal ? (
        <TicketCreateModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateTicket}
        />
      ) : null}
    </div>
  );
}

export default App;
