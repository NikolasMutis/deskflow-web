import { useState, type FormEvent } from 'react';
import { Lock, Send, Trash2, X } from 'lucide-react';
import type {
  PublicUser,
  Ticket,
  TicketComment,
  TicketPriority,
  TicketStatus,
  UpdateTicketPayload,
  UserRole,
} from '../types/deskflow';
import {
  ALLOWED_TRANSITIONS,
  CATEGORY_LABELS,
  formatShortDate,
  PRIORITY_LABELS,
  SLA_LABELS,
  STATUS_LABELS,
} from '../utils/labels';

interface TicketDetailPanelProps {
  ticket: Ticket;
  comments: TicketComment[];
  currentUserRole: UserRole;
  staffUsers: PublicUser[];
  userMap: Map<string, PublicUser>;
  onClose: () => void;
  onUpdate: (ticketId: string, payload: UpdateTicketPayload) => Promise<void>;
  onDelete: (ticketId: string) => Promise<void>;
  onAddComment: (ticketId: string, body: string, isInternal: boolean) => Promise<void>;
}

export function TicketDetailPanel({
  ticket,
  comments,
  currentUserRole,
  staffUsers,
  userMap,
  onClose,
  onUpdate,
  onDelete,
  onAddComment,
}: TicketDetailPanelProps) {
  const [commentBody, setCommentBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isStaff = currentUserRole === 'AGENT' || currentUserRole === 'ADMIN';
  const nextStatuses: TicketStatus[] = [
    ticket.status,
    ...ALLOWED_TRANSITIONS[ticket.status],
  ];

  async function runUpdate(payload: UpdateTicketPayload) {
    setError(null);
    setBusy(true);
    try {
      await onUpdate(ticket.id, payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el ticket');
    } finally {
      setBusy(false);
    }
  }

  async function handleCommentSubmit(event: FormEvent) {
    event.preventDefault();
    if (!commentBody.trim()) return;
    setError(null);
    setBusy(true);
    try {
      await onAddComment(ticket.id, commentBody.trim(), isStaff ? isInternal : false);
      setCommentBody('');
      setIsInternal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el comentario');
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="detail-panel" aria-label="Detalle del ticket">
      <div className="detail-header">
        <div>
          <span className="ticket-code">{ticket.code}</span>
          <h2 style={{ margin: '4px 0 8px', fontSize: '1.1rem' }}>{ticket.title}</h2>
          <div className="ticket-meta-row">
            <span className={`badge sla-${ticket.slaStatus}`}>SLA: {SLA_LABELS[ticket.slaStatus]}</span>
            <span className={`badge prio-${ticket.priority}`}>{PRIORITY_LABELS[ticket.priority]}</span>
            <span className="badge status-pill">{CATEGORY_LABELS[ticket.category]}</span>
          </div>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Cerrar detalle">
          <X size={18} />
        </button>
      </div>

      <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.55, color: '#334155' }}>
        {ticket.description}
      </p>

      <div className="ticket-meta-row">
        <span>Creado: {formatShortDate(ticket.createdAt)}</span>
        <span>·</span>
        <span>Vence SLA: {formatShortDate(ticket.slaDueAt)}</span>
        {ticket.resolvedAt ? (
          <>
            <span>·</span>
            <span>Resuelto: {formatShortDate(ticket.resolvedAt)}</span>
          </>
        ) : null}
      </div>

      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="detail-controls">
        <div className="field">
          <label htmlFor="detail-status">Estado</label>
          <select
            id="detail-status"
            value={ticket.status}
            disabled={busy || (!isStaff && ticket.status === 'CLOSED')}
            onChange={(e) => void runUpdate({ status: e.target.value as TicketStatus })}
          >
            {nextStatuses
              .filter((st) => isStaff || st === ticket.status || st === 'CLOSED')
              .map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="detail-priority">Prioridad</label>
          <select
            id="detail-priority"
            value={ticket.priority}
            disabled={busy || !isStaff}
            onChange={(e) => void runUpdate({ priority: e.target.value as TicketPriority })}
          >
            {(Object.keys(PRIORITY_LABELS) as TicketPriority[]).map((prio) => (
              <option key={prio} value={prio}>
                {PRIORITY_LABELS[prio]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="detail-assignee">Agente asignado</label>
          <select
            id="detail-assignee"
            value={ticket.assigneeId ?? ''}
            disabled={busy || !isStaff}
            onChange={(e) => void runUpdate({ assigneeId: e.target.value || null })}
          >
            <option value="">Sin asignar</option>
            {staffUsers.map((member) => (
              <option key={member.id} value={member.id}>
                {member.fullName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {currentUserRole === 'ADMIN' ? (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy}
            onClick={() => void onDelete(ticket.id)}
          >
            <Trash2 size={15} />
            Eliminar ticket
          </button>
        </div>
      ) : null}

      <div className="comments-section">
        <h3 style={{ margin: 0, fontSize: '0.94rem' }}>
          Actividad y comentarios ({comments.length})
        </h3>

        {comments.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b' }}>
            Aún no hay comentarios en este ticket.
          </p>
        ) : (
          comments.map((comment) => {
            const author = userMap.get(comment.authorId);
            return (
              <div
                key={comment.id}
                className={`comment-item ${comment.isInternal ? 'internal' : ''}`}
              >
                <div className="comment-head">
                  <strong>
                    {author ? author.fullName : 'Usuario'}
                    {comment.isInternal ? ' · Nota interna' : ''}
                  </strong>
                  <span>{formatShortDate(comment.createdAt)}</span>
                </div>
                <p className="comment-body">{comment.body}</p>
              </div>
            );
          })
        )}

        <form className="form-grid" onSubmit={handleCommentSubmit}>
          <div className="field">
            <textarea
              rows={3}
              required
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder="Escribe una respuesta o nota técnica..."
            />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            {isStaff ? (
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={isInternal}
                  onChange={(e) => setIsInternal(e.target.checked)}
                />
                <Lock size={14} />
                <span>Nota interna (solo visible para soporte)</span>
              </label>
            ) : (
              <span />
            )}

            <button type="submit" className="btn btn-primary" disabled={busy}>
              <Send size={15} />
              Enviar comentario
            </button>
          </div>
        </form>
      </div>
    </aside>
  );
}
