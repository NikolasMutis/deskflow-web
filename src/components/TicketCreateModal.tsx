import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { CreateTicketPayload, TicketCategory, TicketPriority } from '../types/deskflow';
import { CATEGORY_LABELS, PRIORITY_LABELS } from '../utils/labels';

interface TicketCreateModalProps {
  onClose: () => void;
  onCreate: (payload: CreateTicketPayload) => Promise<void>;
}

const SLA_HINT: Record<TicketPriority, string> = {
  CRITICAL: 'SLA objetivo: 4 horas',
  HIGH: 'SLA objetivo: 8 horas',
  MEDIUM: 'SLA objetivo: 24 horas',
  LOW: 'SLA objetivo: 72 horas',
};

export function TicketCreateModal({ onClose, onCreate }: TicketCreateModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TicketCategory>('SOFTWARE');
  const [priority, setPriority] = useState<TicketPriority>('MEDIUM');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onCreate({ title, description, category, priority });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el ticket');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="new-ticket-title">
      <div className="modal-card">
        <div className="modal-head">
          <h2 id="new-ticket-title">Nuevo ticket de soporte</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        {error ? (
          <div className="alert-error" role="alert">
            {error}
          </div>
        ) : null}

        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="ticket-title">Título</label>
            <input
              id="ticket-title"
              type="text"
              required
              minLength={5}
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Error 502 en servicio de autenticación"
            />
          </div>

          <div className="field">
            <label htmlFor="ticket-description">Descripción</label>
            <textarea
              id="ticket-description"
              rows={4}
              required
              minLength={10}
              maxLength={4000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe el problema, pasos para reproducir e impacto..."
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field">
              <label htmlFor="ticket-category">Categoría</label>
              <select
                id="ticket-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TicketCategory)}
              >
                {(Object.keys(CATEGORY_LABELS) as TicketCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="ticket-priority">Prioridad</label>
              <select
                id="ticket-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
              >
                {(Object.keys(PRIORITY_LABELS) as TicketPriority[]).map((prio) => (
                  <option key={prio} value={prio}>
                    {PRIORITY_LABELS[prio]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ fontSize: '0.82rem', color: '#4f46e5', fontWeight: 500 }}>
            {SLA_HINT[priority]}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Creando...' : 'Crear ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
