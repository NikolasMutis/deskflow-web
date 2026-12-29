import { useState } from 'react';
import type { PublicUser, UserRole } from '../types/deskflow';
import { formatShortDate, ROLE_LABELS } from '../utils/labels';

interface UsersPanelProps {
  users: PublicUser[];
  currentUserId: string;
  onUpdateRole: (userId: string, role: UserRole) => Promise<void>;
}

const ROLES: UserRole[] = ['USER', 'AGENT', 'ADMIN'];

export function UsersPanel({ users, currentUserId, onUpdateRole }: UsersPanelProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRoleChange(userId: string, role: UserRole) {
    setError(null);
    setUpdatingId(userId);
    try {
      await onUpdateRole(userId, role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el rol');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="card">
      <h2>Gestión de usuarios y roles (RBAC)</h2>
      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <table className="data-table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Correo</th>
            <th>Rol</th>
            <th>Registrado</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td>
                <strong>{user.fullName}</strong>
                {user.id === currentUserId ? ' (Tú)' : ''}
              </td>
              <td>{user.email}</td>
              <td>
                <select
                  aria-label={`Rol de ${user.fullName}`}
                  value={user.role}
                  disabled={updatingId === user.id || user.id === currentUserId}
                  onChange={(e) => void handleRoleChange(user.id, e.target.value as UserRole)}
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </td>
              <td>{formatShortDate(user.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
