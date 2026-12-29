export type UserRole = 'USER' | 'AGENT' | 'ADMIN';
export type TicketCategory = 'HARDWARE' | 'SOFTWARE' | 'NETWORK' | 'ACCESS' | 'OTHER';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'WAITING_USER' | 'RESOLVED' | 'CLOSED';
export type SlaStatus = 'ON_TRACK' | 'AT_RISK' | 'BREACHED' | 'MET';

export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  token: string;
  user: PublicUser;
}

export interface Ticket {
  id: string;
  code: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  requesterId: string;
  assigneeId: string | null;
  slaDueAt: string;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  slaStatus: SlaStatus;
}

export interface TicketComment {
  id: string;
  ticketId: string;
  authorId: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedTickets {
  data: Ticket[];
  meta: PaginationMeta;
}

export interface MetricsOverview {
  totalTickets: number;
  byStatus: Record<TicketStatus, number>;
  byPriority: Record<TicketPriority, number>;
  slaBreachedCount: number;
  slaComplianceRate: number;
  averageResolutionHours: number | null;
}

export interface HealthResponse {
  status: string;
  service: string;
  storage: string;
  database: string;
  uptimeSeconds: number;
  timestamp: string;
}

export interface TicketFilters {
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  assigneeId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateTicketPayload {
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
}

export interface UpdateTicketPayload {
  title?: string;
  description?: string;
  category?: TicketCategory;
  priority?: TicketPriority;
  status?: TicketStatus;
  assigneeId?: string | null;
}

export interface DeskFlowClient {
  checkHealth(): Promise<HealthResponse>;
  register(payload: { fullName: string; email: string; password: string }): Promise<AuthSession>;
  login(payload: { email: string; password: string }): Promise<AuthSession>;
  getMe(token: string): Promise<PublicUser>;
  listUsers(token: string, role?: UserRole): Promise<PublicUser[]>;
  updateUserRole(token: string, userId: string, role: UserRole): Promise<PublicUser>;
  listTickets(token: string, filters?: TicketFilters): Promise<PaginatedTickets>;
  getTicket(token: string, ticketId: string): Promise<Ticket>;
  createTicket(token: string, payload: CreateTicketPayload): Promise<Ticket>;
  updateTicket(token: string, ticketId: string, payload: UpdateTicketPayload): Promise<Ticket>;
  deleteTicket(token: string, ticketId: string): Promise<void>;
  listComments(token: string, ticketId: string): Promise<TicketComment[]>;
  createComment(
    token: string,
    ticketId: string,
    payload: { body: string; isInternal: boolean },
  ): Promise<TicketComment>;
  getMetricsOverview(token: string): Promise<MetricsOverview>;
}
