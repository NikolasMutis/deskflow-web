import type {
  AuthSession,
  CreateTicketPayload,
  DeskFlowClient,
  HealthResponse,
  MetricsOverview,
  PaginatedTickets,
  PublicUser,
  Ticket,
  TicketComment,
  TicketFilters,
  UpdateTicketPayload,
  UserRole,
} from '../types/deskflow';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

export function createHttpDeskFlowClient(
  baseUrl: string,
  fetchFn: FetchLike = (input, init) => fetch(input, init),
): DeskFlowClient {
  const normalizedBase = baseUrl.replace(/\/+$/, '');

  async function request<T>(
    path: string,
    options: {
      method?: string;
      token?: string;
      body?: unknown;
    } = {},
  ): Promise<T> {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (options.token) {
      headers.Authorization = `Bearer ${options.token}`;
    }

    const res = await fetchFn(`${normalizedBase}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    if (res.status === 204) {
      return undefined as T;
    }

    const json = (await res.json()) as {
      data?: T;
      error?: { code?: string; message?: string };
    };

    if (!res.ok) {
      throw new ApiError(
        res.status,
        json.error?.code ?? 'REQUEST_FAILED',
        json.error?.message ?? `Request failed with status ${res.status}`,
      );
    }

    return json as unknown as T;
  }

  return {
    async checkHealth(): Promise<HealthResponse> {
      return request<HealthResponse>('/health');
    },

    async register(payload) {
      const res = await request<{ data: AuthSession }>('/api/v1/auth/register', {
        method: 'POST',
        body: payload,
      });
      return res.data;
    },

    async login(payload) {
      const res = await request<{ data: AuthSession }>('/api/v1/auth/login', {
        method: 'POST',
        body: payload,
      });
      return res.data;
    },

    async getMe(token) {
      const res = await request<{ data: PublicUser }>('/api/v1/auth/me', { token });
      return res.data;
    },

    async listUsers(token, role?: UserRole) {
      const qs = role ? `?role=${encodeURIComponent(role)}` : '';
      const res = await request<{ data: PublicUser[] }>(`/api/v1/users${qs}`, { token });
      return res.data;
    },

    async updateUserRole(token, userId, role) {
      const res = await request<{ data: PublicUser }>(
        `/api/v1/users/${encodeURIComponent(userId)}/role`,
        {
          method: 'PATCH',
          token,
          body: { role },
        },
      );
      return res.data;
    },

    async listTickets(token, filters: TicketFilters = {}) {
      const params = new URLSearchParams();
      if (filters.status) params.set('status', filters.status);
      if (filters.priority) params.set('priority', filters.priority);
      if (filters.category) params.set('category', filters.category);
      if (filters.assigneeId) params.set('assigneeId', filters.assigneeId);
      if (filters.search?.trim()) params.set('search', filters.search.trim());
      if (filters.page) params.set('page', String(filters.page));
      if (filters.limit) params.set('limit', String(filters.limit));

      const query = params.toString();
      const suffix = query ? `?${query}` : '';
      return request<PaginatedTickets>(`/api/v1/tickets${suffix}`, { token });
    },

    async getTicket(token, ticketId) {
      const res = await request<{ data: Ticket }>(
        `/api/v1/tickets/${encodeURIComponent(ticketId)}`,
        { token },
      );
      return res.data;
    },

    async createTicket(token, payload: CreateTicketPayload) {
      const res = await request<{ data: Ticket }>('/api/v1/tickets', {
        method: 'POST',
        token,
        body: payload,
      });
      return res.data;
    },

    async updateTicket(token, ticketId, payload: UpdateTicketPayload) {
      const res = await request<{ data: Ticket }>(
        `/api/v1/tickets/${encodeURIComponent(ticketId)}`,
        {
          method: 'PATCH',
          token,
          body: payload,
        },
      );
      return res.data;
    },

    async deleteTicket(token, ticketId) {
      await request<void>(`/api/v1/tickets/${encodeURIComponent(ticketId)}`, {
        method: 'DELETE',
        token,
      });
    },

    async listComments(token, ticketId) {
      const res = await request<{ data: TicketComment[] }>(
        `/api/v1/tickets/${encodeURIComponent(ticketId)}/comments`,
        { token },
      );
      return res.data;
    },

    async createComment(token, ticketId, payload) {
      const res = await request<{ data: TicketComment }>(
        `/api/v1/tickets/${encodeURIComponent(ticketId)}/comments`,
        {
          method: 'POST',
          token,
          body: payload,
        },
      );
      return res.data;
    },

    async getMetricsOverview(token) {
      const res = await request<{ data: MetricsOverview }>('/api/v1/metrics/overview', { token });
      return res.data;
    },
  };
}
