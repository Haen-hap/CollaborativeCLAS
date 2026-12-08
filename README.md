# CCLAS · Collaborative Literacy Assessment System

CCLAS is an offline-first literacy assessment platform designed for field deployments. Its installable PWA guides participants through Nina's assessment and queues submissions locally when connectivity is unavailable. A React dashboard provides operational and analytical views, backed by a FastAPI service and PostgreSQL 15; Nginx serves as the single entry point on port 80.

## Repository

```text
CCLAS/
├── backend/
├── docs/
├── frontend/
├── nginx/
├── scripts/
├── docker-compose.yml
└── DATABASE_DICTIONARY.md
```

## Quick Start (Docker Compose)

From the repository root, create the environment file, set strong values for the required secrets, then build and start the services:

```bash
cp .env.example .env
docker compose up -d --build
```

Open the application at `http://localhost`. The main routes are:

| Route | Purpose |
| --- | --- |
| `/` | Nina's participant assessment PWA |
| `/qr` | QR entry with automatic LAN/Hotspot address detection |
| `/datos` | LIVE/DEMO analytics dashboard with native `.xlsx` export |
| `/mapa` | Offline vector map covering 36 corregimientos |
| `/form` | Participant form entry; in this V1 build, the assessment form is part of the `/` flow and `/form` redirects to `/` |
| `/login` | Administrator sign-in |
| `/admin` | Administration, including one-click Zero-Trust network management, SHA-256-verified backups, and audit logs |

## Architecture & Operations

Docker Compose runs six containers: `nginx`, `backend`, `frontend`, `db`, `db-backup`, and `lan-watcher`. Nginx exposes port 80 and routes traffic to the React/Vite frontend and FastAPI backend. The LAN watcher publishes the active network address for QR entry, while the PWA keeps the participant flow usable without internet access and syncs queued assessments when connectivity returns.

Assessment data is designed to be anonymous and minimize personal information in support of Panama's Law 81 data-protection requirements. Administrative access combines a CIDR network gate with authentication; JWT `token_version` checks support immediate token revocation. Network updates are rejected if they would lock out the administrator making the change. Administrative operations are recorded in audit logs.

The `db-backup` service creates verified PostgreSQL backups with SHA-256 checksums and retention. For disaster recovery, `scripts/backup_db.sh` creates backups and `scripts/restore_db.sh` verifies and restores them; restore defaults to a non-destructive drill, with full recovery requiring explicit confirmation.

## Testing

Run the backend and frontend test suites from their respective directories:

```bash
cd backend
pytest
```

```bash
cd frontend
npm test
```

## Team

**Engineering & Architecture** — Docker orchestration, FastAPI and PostgreSQL architecture, internationalization, state recovery, and backend operations.

**Frontend & Design** — Offline-first PWA, React dashboards and forms, visual identity, and user experience.
