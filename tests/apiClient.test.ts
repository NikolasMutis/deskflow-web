import { describe, expect, it, vi } from 'vitest';
import { ApiError, createHttpDeskFlowClient } from '../src/services/apiClient';

describe('HTTP DeskFlow API Client', () => {
  it('sends Bearer authorization header and query filters when listing tickets', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: [],
        meta: { total: 0, page: 1, limit: 20, totalPages: 1 },
      }),
    });

    const client = createHttpDeskFlowClient('http://localhost:3000', fetchMock);
    const res = await client.listTickets('jwt-token-123', {
      status: 'OPEN',
      priority: 'CRITICAL',
      search: 'vpn',
      page: 1,
      limit: 10,
    });

    expect(res.meta.total).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('http://localhost:3000/api/v1/tickets?');
    expect(url).toContain('status=OPEN');
    expect(url).toContain('priority=CRITICAL');
    expect(url).toContain('search=vpn');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer jwt-token-123');
  });

  it('throws typed ApiError with backend message on non-2xx responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({
        error: {
          code: 'UNPROCESSABLE_ENTITY',
          message: 'Invalid ticket status transition from CLOSED to OPEN',
        },
      }),
    });

    const client = createHttpDeskFlowClient('http://localhost:3000', fetchMock);

    await expect(
      client.updateTicket('jwt-token-123', 'ticket-1', { status: 'OPEN' }),
    ).rejects.toThrowError(ApiError);
  });
});
