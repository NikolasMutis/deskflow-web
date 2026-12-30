# DeskFlow Web — Frontend Full-Stack de Mesa de Ayuda & SLA

[![CI Pipeline](https://github.com/NikolasMutis/deskflow-web/actions/workflows/ci.yml/badge.svg)](https://github.com/NikolasMutis/deskflow-web/actions/workflows/ci.yml)

**DeskFlow Web** es la interfaz **Frontend** construida con **React 19 + TypeScript + Vite** para la plataforma de mesa de ayuda **[DeskFlow API](https://github.com/NikolasMutis/deskflow-api)** (Node.js, Express, PostgreSQL, JWT, RBAC y Docker).

- **App en vivo (Vercel):** https://deskflow-web-silk.vercel.app *(incluye **Modo Demo** inmediato y pestaña **API Real** conectada a PostgreSQL en la nube).*
- **Backend en vivo (Render + PostgreSQL):** https://deskflow-api-z1x8.onrender.com/docs

---

## Funcionalidades principales

- **Conexión dual (API Real + Modo Demo Interactivo):**
  - **API Real:** se conecta por HTTP/JWT a [`deskflow-api`](https://github.com/NikolasMutis/deskflow-api) (`VITE_API_URL`) con indicador automático de conectividad (`/health`).
  - **Modo Demo:** permite explorar todos los roles (`Admin`, `Agente`, `Usuario`) en un clic sin necesidad de levantar PostgreSQL o el backend localmente.
- **Control de acceso por roles (RBAC) en la interfaz:**
  - `USER`: crea tickets, consulta únicamente sus propios tickets y participa en comentarios públicos.
  - `AGENT`: gestiona todos los tickets con búsqueda y filtros, asigna responsables, cambia prioridades/estados respetando las transiciones válidas, publica **notas internas** y visualiza el **Panel de Métricas SLA**.
  - `ADMIN`: todo lo anterior más gestión de roles de usuarios y eliminación de tickets.
- **Panel de Métricas SLA:** KPIs en vivo (*Total de tickets*, *Cumplimiento SLA %*, *SLA vencidos*, *Resolución promedio*) y gráficos de distribución por estado y prioridad.
- **DevOps incluido:**
  - [`Dockerfile`](./Dockerfile) multi-stage con **Nginx no privilegiado (`nginx-unprivileged:1.27-alpine`)**, compresión gzip, fallback SPA y endpoint `/healthz`.
  - [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) ejecutando `typecheck`, `eslint`, pruebas con **Vitest + React Testing Library**, `vite build` y verificación de imagen Docker en cada `push`/`PR`.

---

## Stack tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend** | React 19, TypeScript (strict), Vite 6, Lucide React, CSS moderno responsivo |
| **Backend conectado** | [DeskFlow API](https://github.com/NikolasMutis/deskflow-api) (Node.js, TypeScript, Express, PostgreSQL, JWT) |
| **Pruebas & Calidad** | Vitest, React Testing Library, jsdom, ESLint 9 |
| **DevOps** | Docker (Nginx unprivileged multi-stage), GitHub Actions CI |

---

## Ejecución local

### 1. Clonar e instalar dependencias

```bash
git clone https://github.com/NikolasMutis/deskflow-web.git
cd deskflow-web
npm install
```

### 2. Iniciar en modo desarrollo

```bash
cp .env.example .env
npm run dev
```

Abre `http://localhost:5173`.
- Si tienes corriendo [`deskflow-api`](https://github.com/NikolasMutis/deskflow-api) en `http://localhost:3000`, el indicador mostrará **Conectado** en verde y podrás registrarte/iniciar sesión contra la API real.
- Si no tienes el backend encendido, selecciona la pestaña **Modo Demo** para probar la aplicación completa al instante.

### 3. Comandos de verificación

```bash
npm run typecheck   # Verificación estricta de TypeScript
npm run lint        # Análisis estático con ESLint
npm test            # Pruebas unitarias y de componentes (Vitest + RTL)
npm run build       # Compilación de producción en dist/
```

---

## Autor

Desarrollado por **Nikolas Mutis** ([@NikolasMutis](https://github.com/NikolasMutis)) — Estudiante de Ingeniería de Sistemas.

## Licencia

MIT — ver [`LICENSE`](./LICENSE).
