import type {
  AuthSession,
  DeskFlowClient,
  MetricsOverview,
  PublicUser,
  SlaStatus,
  Ticket,
  TicketComment,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '../types/deskflow';
import { ApiError } from './apiClient';
import { ALLOWED_TRANSITIONS } from '../utils/labels';

const SLA_HOURS: Record<TicketPriority, number> = {
  CRITICAL: 4,
  HIGH: 8,
  MEDIUM: 24,
  LOW: 72,
};

function computeSlaDueAt(priority: TicketPriority, from: Date): string {
  return new Date(from.getTime() + SLA_HOURS[priority] * 60 * 60 * 1000).toISOString();
}

function evaluateSla(ticket: Omit<Ticket, 'slaStatus'>, now = new Date()): SlaStatus {
  const createdMs = new Date(ticket.createdAt).getTime();
  const dueMs = new Date(ticket.slaDueAt).getTime();
  if (ticket.status === 'RESOLVED' || ticket.status === 'CLOSED') {
    const completedMs = ticket.resolvedAt ? new Date(ticket.resolvedAt).getTime() : now.getTime();
    return completedMs <= dueMs ? 'MET' : 'BREACHED';
  }
  if (now.getTime() > dueMs) return 'BREACHED';
  const total = dueMs - createdMs;
  const remaining = dueMs - now.getTime();
  if (total > 0 && remaining <= total * 0.25) return 'AT_RISK';
  return 'ON_TRACK';
}

interface StoredDemoUser extends PublicUser {
  password: string;
}

export function createDemoDeskFlowClient(): DeskFlowClient {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString();
  const hoursFromNow = (h: number) => new Date(now + h * 60 * 60 * 1000).toISOString();

  const users: StoredDemoUser[] = [
    {
      id: '10000000-0000-4000-8000-000000000001',
      fullName: 'Nikolas Mutis (Admin)',
      email: 'admin@deskflow.dev',
      password: 'Password123!',
      role: 'ADMIN',
      createdAt: hoursAgo(120),
      updatedAt: hoursAgo(120),
    },
    {
      id: '10000000-0000-4000-8000-000000000002',
      fullName: 'Laura Gómez (Agente)',
      email: 'agent@deskflow.dev',
      password: 'Password123!',
      role: 'AGENT',
      createdAt: hoursAgo(100),
      updatedAt: hoursAgo(100),
    },
    {
      id: '10000000-0000-4000-8000-000000000003',
      fullName: 'Carlos Pérez (Usuario)',
      email: 'user@deskflow.dev',
      password: 'Password123!',
      role: 'USER',
      createdAt: hoursAgo(80),
      updatedAt: hoursAgo(80),
    },
  ];

  let nextCode = 1005;

  const tickets: Array<Omit<Ticket, 'slaStatus'>> = [
    {
      id: '20000000-0000-4000-8000-000000000001',
      code: 'DF-1001',
      title: 'Error 502 en API de facturación tras despliegue',
      description:
        'El balanceador devuelve 502 Bad Gateway al emitir facturas electrónicas desde las 08:30 AM.',
      category: 'SOFTWARE',
      priority: 'CRITICAL',
      status: 'IN_PROGRESS',
      requesterId: users[2]!.id,
      assigneeId: users[1]!.id,
      slaDueAt: hoursFromNow(0.7), // AT_RISK
      resolvedAt: null,
      createdAt: hoursAgo(3.3),
      updatedAt: hoursAgo(0.5),
    },
    {
      id: '20000000-0000-4000-8000-000000000002',
      code: 'DF-1002',
      title: 'Solicitud de acceso VPN para ambiente de staging',
      description:
        'Requiero credenciales VPN para validar migraciones SQL en el servidor de pruebas.',
      category: 'ACCESS',
      priority: 'HIGH',
      status: 'OPEN',
      requesterId: users[2]!.id,
      assigneeId: null,
      slaDueAt: hoursFromNow(6),
      resolvedAt: null,
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2),
    },
    {
      id: '20000000-0000-4000-8000-000000000003',
      code: 'DF-1003',
      title: 'Caída intermitente de Wi-Fi en piso 2',
      description:
        'Los equipos pierden conexión cada 15 minutos en el bloque de desarrollo.',
      category: 'NETWORK',
      priority: 'HIGH',
      status: 'WAITING_USER',
      requesterId: users[2]!.id,
      assigneeId: users[1]!.id,
      slaDueAt: hoursAgo(1.5), // BREACHED
      resolvedAt: null,
      createdAt: hoursAgo(9.5),
      updatedAt: hoursAgo(1),
    },
    {
      id: '20000000-0000-4000-8000-000000000004',
      code: 'DF-1004',
      title: 'Configuración de correo corporativo en equipo nuevo',
      description:
        'Instalar cliente de correo y autenticación en dos pasos para nueva practicante.',
      category: 'HARDWARE',
      priority: 'MEDIUM',
      status: 'RESOLVED',
      requesterId: users[2]!.id,
      assigneeId: users[0]!.id,
      slaDueAt: hoursFromNow(12),
      resolvedAt: hoursAgo(6),
      createdAt: hoursAgo(12),
      updatedAt: hoursAgo(6),
    },
  ];

  const comments: TicketComment[] = [
    {
      id: '30000000-0000-4000-8000-000000000001',
      ticketId: tickets[0]!.id,
      authorId: users[1]!.id,
      body: 'Revisando pool de conexiones PostgreSQL y logs del contenedor API en producción.',
      isInternal: true,
      createdAt: hoursAgo(1.5),
    },
    {
      id: '30000000-0000-4000-8000-000000000002',
      ticketId: tickets[0]!.id,
      authorId: users[1]!.id,
      body: 'Estamos atendiendo el incidente con prioridad crítica; te avisamos en breve.',
      isInternal: false,
      createdAt: hoursAgo(1.2),
    },
  ];

  const toPublic = (u: StoredDemoUser): PublicUser => ({
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  });

  const toView = (t: Omit<Ticket, 'slaStatus'>): Ticket => ({
    ...t,
    slaStatus: evaluateSla(t),
  });

  const requireUser = (token: string): StoredDemoUser => {
    const id = token.replace(/^demo-token:/, '');
    const found = users.find((u) => u.id === id);
    if (!found) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Sesión demo inválida');
    }
    return found;
  };

  return {
    async checkHealth() {
      return {
        status: 'ok',
        service: 'deskflow-api (demo)',
        storage: 'demo-local',
        database: 'simulated',
        uptimeSeconds: 120,
        timestamp: new Date().toISOString(),
      };
    },

    async register(payload): Promise<AuthSession> {
      const normalized = payload.email.trim().toLowerCase();
      if (users.some((u) => u.email === normalized)) {
        throw new ApiError(409, 'CONFLICT', 'Ya existe una cuenta registrada con ese correo');
      }
      const createdAt = new Date().toISOString();
      const newUser: StoredDemoUser = {
        id: crypto.randomUUID(),
        fullName: payload.fullName.trim(),
        email: normalized,
        password: payload.password,
        role: 'USER',
        createdAt,
        updatedAt: createdAt,
      };
      users.push(newUser);
      return {
        token: `demo-token:${newUser.id}`,
        user: toPublic(newUser),
      };
    },

    async login(payload): Promise<AuthSession> {
      const normalized = payload.email.trim().toLowerCase();
      const found = users.find((u) => u.email === normalized);
      if (!found || found.password !== payload.password) {
        throw new ApiError(401, 'UNAUTHORIZED', 'Correo o contraseña incorrectos');
      }
      return {
        token: `demo-token:${found.id}`,
        user: toPublic(found),
      };
    },

    async getMe(token) {
      return toPublic(requireUser(token));
    },

    async listUsers(token, role?: UserRole) {
      const actor = requireUser(token);
      if (actor.role === 'USER') {
        throw new ApiError(403, 'FORBIDDEN', 'Solo agentes o administradores pueden ver usuarios');
      }
      return users.filter((u) => (!role ? true : u.role === role)).map(toPublic);
    },

    async updateUserRole(token, userId, role) {
      const actor = requireUser(token);
      if (actor.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Solo administradores pueden cambiar roles');
      }
      const target = users.find((u) => u.id === userId);
      if (!target) throw new ApiError(404, 'NOT_FOUND', 'Usuario no encontrado');
      target.role = role;
      target.updatedAt = new Date().toISOString();
      return toPublic(target);
    },

    async listTickets(token, filters = {}) {
      const actor = requireUser(token);
      const isStaff = actor.role === 'AGENT' || actor.role === 'ADMIN';
      const search = filters.search?.trim().toLowerCase();

      const filtered = tickets
        .filter((t) => {
          if (!isStaff && t.requesterId !== actor.id) return false;
          if (filters.status && t.status !== filters.status) return false;
          if (filters.priority && t.priority !== filters.priority) return false;
          if (filters.category && t.category !== filters.category) return false;
          if (filters.assigneeId && t.assigneeId !== filters.assigneeId) return false;
          if (search) {
            const hay = `${t.code} ${t.title} ${t.description}`.toLowerCase();
            if (!hay.includes(search)) return false;
          }
          return true;
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const page = filters.page ?? 1;
      const limit = filters.limit ?? 20;
      const start = (page - 1) * limit;
      return {
        data: filtered.slice(start, start + limit).map(toView),
        meta: {
          total: filtered.length,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
        },
      };
    },

    async getTicket(token, ticketId) {
      const actor = requireUser(token);
      const found = tickets.find((t) => t.id === ticketId);
      if (!found) throw new ApiError(404, 'NOT_FOUND', 'Ticket no encontrado');
      if (actor.role === 'USER' && found.requesterId !== actor.id) {
        throw new ApiError(403, 'FORBIDDEN', 'No tienes permiso para ver este ticket');
      }
      return toView(found);
    },

    async createTicket(token, payload) {
      const actor = requireUser(token);
      const createdAt = new Date();
      const ticket: Omit<Ticket, 'slaStatus'> = {
        id: crypto.randomUUID(),
        code: `DF-${nextCode++}`,
        title: payload.title.trim(),
        description: payload.description.trim(),
        category: payload.category,
        priority: payload.priority,
        status: 'OPEN',
        requesterId: actor.id,
        assigneeId: null,
        slaDueAt: computeSlaDueAt(payload.priority, createdAt),
        resolvedAt: null,
        createdAt: createdAt.toISOString(),
        updatedAt: createdAt.toISOString(),
      };
      tickets.unshift(ticket);
      return toView(ticket);
    },

    async updateTicket(token, ticketId, payload) {
      const actor = requireUser(token);
      const found = tickets.find((t) => t.id === ticketId);
      if (!found) throw new ApiError(404, 'NOT_FOUND', 'Ticket no encontrado');

      const isStaff = actor.role === 'AGENT' || actor.role === 'ADMIN';
      if (!isStaff) {
        if (found.requesterId !== actor.id) {
          throw new ApiError(403, 'FORBIDDEN', 'Solo puedes editar tus propios tickets');
        }
        if (payload.assigneeId !== undefined || payload.priority !== undefined) {
          throw new ApiError(403, 'FORBIDDEN', 'Solo el equipo de soporte puede asignar o priorizar');
        }
        if (payload.status && payload.status !== 'CLOSED') {
          throw new ApiError(403, 'FORBIDDEN', 'Como usuario solo puedes cerrar tu ticket');
        }
      }

      if (
        payload.status &&
        payload.status !== found.status &&
        !ALLOWED_TRANSITIONS[found.status].includes(payload.status)
      ) {
        throw new ApiError(
          422,
          'UNPROCESSABLE_ENTITY',
          `Transición inválida de ${found.status} a ${payload.status}`,
        );
      }

      if (payload.priority && payload.priority !== found.priority) {
        found.priority = payload.priority;
        found.slaDueAt = computeSlaDueAt(payload.priority, new Date(found.createdAt));
      }
      if (payload.title !== undefined) found.title = payload.title.trim();
      if (payload.description !== undefined) found.description = payload.description.trim();
      if (payload.category !== undefined) found.category = payload.category;
      if (payload.assigneeId !== undefined) found.assigneeId = payload.assigneeId;
      if (payload.status !== undefined) {
        if (payload.status === 'RESOLVED' && !found.resolvedAt) {
          found.resolvedAt = new Date().toISOString();
        } else if (payload.status === 'IN_PROGRESS' && found.status === 'RESOLVED') {
          found.resolvedAt = null;
        }
        found.status = payload.status;
      }
      found.updatedAt = new Date().toISOString();
      return toView(found);
    },

    async deleteTicket(token, ticketId) {
      const actor = requireUser(token);
      if (actor.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Solo administradores pueden eliminar tickets');
      }
      const idx = tickets.findIndex((t) => t.id === ticketId);
      if (idx === -1) throw new ApiError(404, 'NOT_FOUND', 'Ticket no encontrado');
      tickets.splice(idx, 1);
    },

    async listComments(token, ticketId) {
      const actor = requireUser(token);
      const found = tickets.find((t) => t.id === ticketId);
      if (!found) throw new ApiError(404, 'NOT_FOUND', 'Ticket no encontrado');
      const isStaff = actor.role === 'AGENT' || actor.role === 'ADMIN';
      if (!isStaff && found.requesterId !== actor.id) {
        throw new ApiError(403, 'FORBIDDEN', 'Acceso denegado');
      }
      return comments
        .filter((c) => c.ticketId === ticketId && (isStaff || !c.isInternal))
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    },

    async createComment(token, ticketId, payload) {
      const actor = requireUser(token);
      const found = tickets.find((t) => t.id === ticketId);
      if (!found) throw new ApiError(404, 'NOT_FOUND', 'Ticket no encontrado');
      const isStaff = actor.role === 'AGENT' || actor.role === 'ADMIN';
      if (!isStaff && payload.isInternal) {
        throw new ApiError(403, 'FORBIDDEN', 'Solo agentes o administradores crean notas internas');
      }
      const comment: TicketComment = {
        id: crypto.randomUUID(),
        ticketId,
        authorId: actor.id,
        body: payload.body.trim(),
        isInternal: payload.isInternal,
        createdAt: new Date().toISOString(),
      };
      comments.push(comment);
      return comment;
    },

    async getMetricsOverview(token): Promise<MetricsOverview> {
      const actor = requireUser(token);
      if (actor.role === 'USER') {
        throw new ApiError(403, 'FORBIDDEN', 'Solo agentes o administradores ven métricas');
      }

      const byStatus: Record<TicketStatus, number> = {
        OPEN: 0,
        IN_PROGRESS: 0,
        WAITING_USER: 0,
        RESOLVED: 0,
        CLOSED: 0,
      };
      const byPriority: Record<TicketPriority, number> = {
        LOW: 0,
        MEDIUM: 0,
        HIGH: 0,
        CRITICAL: 0,
      };

      let breached = 0;
      let resolvedSumMs = 0;
      let resolvedCount = 0;

      for (const t of tickets) {
        byStatus[t.status] += 1;
        byPriority[t.priority] += 1;
        if (evaluateSla(t) === 'BREACHED') breached += 1;
        if (t.resolvedAt) {
          resolvedSumMs += Math.max(
            0,
            new Date(t.resolvedAt).getTime() - new Date(t.createdAt).getTime(),
          );
          resolvedCount += 1;
        }
      }

      const total = tickets.length;
      return {
        totalTickets: total,
        byStatus,
        byPriority,
        slaBreachedCount: breached,
        slaComplianceRate: total === 0 ? 100 : Number((((total - breached) / total) * 100).toFixed(2)),
        averageResolutionHours:
          resolvedCount === 0
            ? null
            : Number((resolvedSumMs / resolvedCount / (1000 * 60 * 60)).toFixed(2)),
      };
    },
  };
}
