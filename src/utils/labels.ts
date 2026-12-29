import type {
  SlaStatus,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '../types/deskflow';

export const STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: 'Abierto',
  IN_PROGRESS: 'En progreso',
  WAITING_USER: 'Esperando usuario',
  RESOLVED: 'Resuelto',
  CLOSED: 'Cerrado',
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta',
  CRITICAL: 'Crítica',
};

export const CATEGORY_LABELS: Record<TicketCategory, string> = {
  HARDWARE: 'Hardware',
  SOFTWARE: 'Software',
  NETWORK: 'Redes',
  ACCESS: 'Accesos',
  OTHER: 'Otro',
};

export const SLA_LABELS: Record<SlaStatus, string> = {
  ON_TRACK: 'En tiempo',
  AT_RISK: 'En riesgo',
  BREACHED: 'Vencido',
  MET: 'Cumplido',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  USER: 'Usuario',
  AGENT: 'Agente',
  ADMIN: 'Administrador',
};

export const ALLOWED_TRANSITIONS: Record<TicketStatus, readonly TicketStatus[]> = {
  OPEN: ['IN_PROGRESS', 'WAITING_USER', 'RESOLVED', 'CLOSED'],
  IN_PROGRESS: ['WAITING_USER', 'RESOLVED', 'CLOSED'],
  WAITING_USER: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  RESOLVED: ['IN_PROGRESS', 'CLOSED'],
  CLOSED: [],
};

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
