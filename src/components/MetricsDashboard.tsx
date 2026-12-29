import type { MetricsOverview, TicketPriority, TicketStatus } from '../types/deskflow';
import { PRIORITY_LABELS, STATUS_LABELS } from '../utils/labels';

interface MetricsDashboardProps {
  metrics: MetricsOverview | null;
  loading: boolean;
}

const STATUS_ORDER: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'WAITING_USER', 'RESOLVED', 'CLOSED'];
const PRIORITY_ORDER: TicketPriority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export function MetricsDashboard({ metrics, loading }: MetricsDashboardProps) {
  if (loading && !metrics) {
    return <div className="empty-state">Cargando métricas operativas...</div>;
  }

  if (!metrics) {
    return <div className="empty-state">No hay métricas disponibles todavía.</div>;
  }

  const maxStatus = Math.max(1, ...STATUS_ORDER.map((s) => metrics.byStatus[s]));
  const maxPriority = Math.max(1, ...PRIORITY_ORDER.map((p) => metrics.byPriority[p]));

  return (
    <div>
      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Total de Tickets</div>
          <div className="kpi-value">{metrics.totalTickets}</div>
          <div className="kpi-hint">Solicitudes registradas</div>
        </div>
        <div className="card">
          <div className="kpi-label">Cumplimiento SLA</div>
          <div className="kpi-value">{metrics.slaComplianceRate}%</div>
          <div className="kpi-hint">Tickets dentro de acuerdo</div>
        </div>
        <div className="card">
          <div className="kpi-label">SLA Vencidos</div>
          <div className="kpi-value" style={{ color: metrics.slaBreachedCount > 0 ? '#be123c' : '#047857' }}>
            {metrics.slaBreachedCount}
          </div>
          <div className="kpi-hint">Requieren atención inmediata</div>
        </div>
        <div className="card">
          <div className="kpi-label">Resolución Promedio</div>
          <div className="kpi-value">
            {metrics.averageResolutionHours !== null ? `${metrics.averageResolutionHours}h` : '—'}
          </div>
          <div className="kpi-hint">Tiempo medio hasta cierre</div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <h2>Distribución por estado</h2>
          <div className="bar-list">
            {STATUS_ORDER.map((status) => {
              const value = metrics.byStatus[status];
              const pct = Math.round((value / maxStatus) * 100);
              return (
                <div key={status} className="bar-row">
                  <div className="bar-row-head">
                    <span>{STATUS_LABELS[status]}</span>
                    <strong>{value}</strong>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <h2>Distribución por prioridad</h2>
          <div className="bar-list">
            {PRIORITY_ORDER.map((priority) => {
              const value = metrics.byPriority[priority];
              const pct = Math.round((value / maxPriority) * 100);
              const color =
                priority === 'CRITICAL'
                  ? '#e11d48'
                  : priority === 'HIGH'
                    ? '#ea580c'
                    : priority === 'MEDIUM'
                      ? '#4f46e5'
                      : '#64748b';
              return (
                <div key={priority} className="bar-row">
                  <div className="bar-row-head">
                    <span>{PRIORITY_LABELS[priority]}</span>
                    <strong>{value}</strong>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${pct}%`, background: color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
