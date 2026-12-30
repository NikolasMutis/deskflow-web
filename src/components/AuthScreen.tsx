import { useState, type FormEvent } from 'react';
import { CheckCircle2, Layers, ShieldCheck, Timer } from 'lucide-react';
import type { AuthSession, DeskFlowClient } from '../types/deskflow';

export type ConnectionMode = 'api' | 'demo';

interface AuthScreenProps {
  mode: ConnectionMode;
  apiBaseUrl: string;
  apiReachable: boolean | null;
  client: DeskFlowClient;
  onModeChange: (mode: ConnectionMode) => void;
  onAuthenticated: (session: AuthSession) => void;
}

export function AuthScreen({
  mode,
  apiBaseUrl,
  apiReachable,
  client,
  onModeChange,
  onAuthenticated,
}: AuthScreenProps) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const session =
        tab === 'login'
          ? await client.login({ email, password })
          : await client.register({ fullName, email, password });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible iniciar sesión');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoQuickLogin(demoEmail: string) {
    setError(null);
    setSubmitting(true);
    try {
      const session = await client.login({ email: demoEmail, password: 'Password123!' });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error entrando al modo demo');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-hero">
        <div>
          <div className="brand-mark">
            <span className="brand-icon" aria-hidden="true">
              <Layers size={20} />
            </span>
            <span>DeskFlow</span>
          </div>
          <h1>Mesa de Ayuda &amp; Gestión de Tickets con control real de SLA.</h1>
          <p>
            Aplicación Full-Stack en React + TypeScript conectada a <strong>DeskFlow API</strong>{' '}
            (Node.js, Express, PostgreSQL, JWT, RBAC, Docker y GitHub Actions CI).
          </p>
          <ul className="hero-highlights">
            <li>
              <ShieldCheck size={18} />
              <span>Control de acceso por roles (Usuario, Agente, Administrador)</span>
            </li>
            <li>
              <Timer size={18} />
              <span>Motor de SLA automático por prioridad y alertas en tiempo real</span>
            </li>
            <li>
              <CheckCircle2 size={18} />
              <span>Notas internas para soporte, filtros avanzados y panel de métricas</span>
            </li>
          </ul>
        </div>
        <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
          Portafolio de Ingeniería de Sistemas · Nikolas Mutis
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="mode-switch" role="tablist" aria-label="Modo de conexión">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'api'}
              className={mode === 'api' ? 'active' : ''}
              onClick={() => {
                setError(null);
                onModeChange('api');
              }}
            >
              API Real
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'demo'}
              className={mode === 'demo' ? 'active' : ''}
              onClick={() => {
                setError(null);
                onModeChange('demo');
              }}
            >
              Modo Demo
            </button>
          </div>

          <div className="api-status-bar">
            {mode === 'demo' ? (
              <span>
                <span className="status-dot online" />
                Simulación local interactiva activa (sin backend)
              </span>
            ) : (
              <span>
                <span className={`status-dot ${apiReachable ? 'online' : 'offline'}`} />
                {apiReachable === true
                  ? `Conectado a ${apiBaseUrl}`
                  : apiReachable === false
                    ? `API sin respuesta en ${apiBaseUrl}`
                    : `Verificando ${apiBaseUrl}...`}
              </span>
            )}
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={tab === 'login' ? 'active' : ''}
              onClick={() => {
                setTab('login');
                setError(null);
              }}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              className={tab === 'register' ? 'active' : ''}
              onClick={() => {
                setTab('register');
                setError(null);
              }}
            >
              Crear cuenta
            </button>
          </div>

          {error ? (
            <div className="alert-error" role="alert">
              {error}
            </div>
          ) : null}

          <form className="form-grid" onSubmit={handleSubmit}>
            {tab === 'register' ? (
              <div className="field">
                <label htmlFor="auth-name">Nombre completo</label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Nikolas Mutis"
                />
              </div>
            ) : null}

            <div className="field">
              <label htmlFor="auth-email">Correo electrónico</label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@empresa.com"
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Contraseña</label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres, 1 mayúscula y 1 número"
              />
            </div>

            <button className="btn btn-primary" type="submit" disabled={submitting}>
              {submitting
                ? 'Procesando...'
                : tab === 'login'
                  ? 'Ingresar a DeskFlow'
                  : 'Registrarme'}
            </button>
          </form>

          {mode === 'api' && tab === 'login' ? (
            <div className="demo-shortcuts">
              <p>
                Cuentas de prueba en PostgreSQL: <strong>admin@deskflow.dev</strong> /{' '}
                <code>Admin123!</code> (o crea una cuenta nueva).
              </p>
            </div>
          ) : null}

          {mode === 'demo' ? (
            <div className="demo-shortcuts">
              <p>Acceso rápido por rol (Modo Demo):</p>
              <div className="demo-btn-group">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={submitting}
                  onClick={() => void handleDemoQuickLogin('admin@deskflow.dev')}
                >
                  Entrar como Admin (Control total)
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={submitting}
                  onClick={() => void handleDemoQuickLogin('agent@deskflow.dev')}
                >
                  Entrar como Agente (Soporte y SLA)
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={submitting}
                  onClick={() => void handleDemoQuickLogin('user@deskflow.dev')}
                >
                  Entrar como Usuario (Solo mis tickets)
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
