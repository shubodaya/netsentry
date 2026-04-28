# NetSentry - AI-Powered Network Incident Triage Platform

[![CI](https://github.com/shubodaya/netsentry/actions/workflows/ci.yml/badge.svg)](https://github.com/shubodaya/netsentry/actions/workflows/ci.yml)
[![Deploy GitHub Pages](https://github.com/shubodaya/netsentry/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/shubodaya/netsentry/actions/workflows/deploy-pages.yml)

NetSentry is a full-stack, offline-first incident triage platform for network support and cybersecurity engineers. It analyses firewall, VPN, DNS, DHCP, routing, WAN, IDS/IPS, and connectivity logs, extracts operational indicators, classifies incidents, explains likely root cause, recommends commands and remediation, and exports a Markdown incident report.

The local product runs as a FastAPI backend, SQLite database, and React TypeScript dashboard through Docker Compose. The GitHub Pages deployment hosts a frontend-only portfolio demo with static sample-log analysis because GitHub Pages cannot run FastAPI or SQLite.

## Screenshots

Add screenshots after running the app:

- Incident input page with sample log library
- Full-width analysis result page
- Incident history search and filters
- Markdown incident report download

## Why This Project Matters

Network incidents often start with unstructured logs from multiple vendors. NetSentry helps an engineer quickly answer:

- What type of incident is this?
- What evidence supports the diagnosis?
- What commands should I run next?
- What remediation is most likely to work?
- What should be documented for the ticket or incident report?

The core analysis is deterministic and works without paid API keys. An optional OpenAI enhancement hook is included but disabled by default.

## Architecture

```mermaid
flowchart LR
    Engineer[Network Engineer] --> UI[React TypeScript UI]
    UI --> API[FastAPI Backend]
    API --> Parser[Log Parser]
    Parser --> Classifier[Rule-Based Classifier]
    Classifier --> RCA[RCA Engine]
    RCA --> Remediation[Remediation Engine]
    API --> DB[(SQLite)]
    API --> Report[Markdown Report]
    RCA -. optional .-> AI[OpenAI Enhancement]
    Pages[GitHub Pages Demo] --> Demo[Frontend Demo Analyzer]
```

## Features

- Clean routed UI:
  - `/` for incident input
  - `/analysis/:id` for full-width analysis results
  - `/history` for searchable incident history
- Paste logs, load a local text file, or choose built-in sample logs.
- Sample log library for VPN Phase 1, VPN Phase 2, SSL VPN auth failure, DNS failure, DHCP exhaustion, OSPF neighbour down, WAN failover, IDS/IPS alert, and firewall policy deny.
- Signal extraction for IPs, ports, protocols, timestamps, VPN terms, DNS errors, DHCP failures, routing neighbour events, firewall denies, authentication failures, WAN failover, packet loss, and IDS/IPS keywords.
- Timeline parsing for Fortinet key-value timestamps, ISO timestamps, syslog timestamps, and common firewall date formats.
- Rule-based classification for:
  - IPsec VPN Phase 1 failure
  - IPsec VPN Phase 2 failure
  - SSL VPN authentication failure
  - DNS resolution failure
  - DHCP pool exhaustion
  - OSPF neighbour down
  - Firewall policy deny/drop
  - WAN failover or link down
  - Suspicious IDS/IPS alert
  - Generic connectivity issue
- Full analysis output with severity, confidence, evidence, root cause, timeline, commands, remediation, prevention, and report download.
- Copy buttons for troubleshooting commands.
- Incident history with search, category filter, and severity filter.
- SQLite-backed local incident persistence.
- GitHub Actions CI for backend tests, frontend tests, and frontend build.
- GitHub Pages deployment workflow for the static frontend demo.

## Tech Stack

- Backend: Python, FastAPI, SQLAlchemy, SQLite, pytest
- Frontend: React, TypeScript, React Router, Vite, Tailwind CSS, lucide-react, Vitest
- Deployment: Docker, Docker Compose, GitHub Actions, GitHub Pages
- Reports: Markdown download endpoint

## Local Docker Setup

From the repository root:

```bash
docker compose up --build
```

Open:

- Frontend: http://localhost:5173
- Backend: http://localhost:8000
- API docs: http://localhost:8000/docs
- Health check: http://localhost:8000/health

Stop the stack:

```bash
docker compose down
```

## Local Development

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

On macOS/Linux:

```bash
source .venv/bin/activate
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Set `VITE_API_URL=http://localhost:8000` if the backend runs somewhere else.

## GitHub Pages Demo

GitHub Pages hosts only the static React frontend. It cannot run the FastAPI backend or SQLite database.

The Pages workflow builds the frontend with:

- `GITHUB_PAGES=true`, which sets the Vite base path to `/netsentry/`
- `VITE_DEMO_MODE=true`, which enables browser-based demo analysis for built-in sample logs

Local Docker and local development continue to use the real FastAPI backend. The Pages demo is intended for portfolio browsing and clearly indicates that full backend analysis requires Docker.

Pages deployment workflow:

```text
.github/workflows/deploy-pages.yml
```

If the workflow runs but the site is not visible, enable GitHub Pages for the repository and choose GitHub Actions as the Pages source.

## Environment

Copy `.env.example` to `.env` if you want to customize local settings.

Important variables:

- `DATABASE_URL`: SQLite database URL. Docker uses `sqlite:////app/data/netsentry.db`.
- `CORS_ORIGINS`: Allowed frontend origins.
- `VITE_API_URL`: Backend URL used by the React app.
- `VITE_DEMO_MODE`: Set to `true` only for static frontend demo builds.
- `OPENAI_API_KEY`: Optional future AI enhancement key.
- `NETSENTRY_AI_MODE`: Defaults to `offline`. Set to `live` only if you intentionally want OpenAI RCA wording enhancement.
- `OPENAI_MODEL`: Model used by the optional live enhancement path.

The base project does not require any external API key.

## Sample Logs

Backend samples live in `backend/app/sample_logs/`:

- `vpn_phase1_failure.log`
- `vpn_phase2_failure.log`
- `ssl_vpn_auth_failure.log`
- `dns_failure.log`
- `dhcp_exhaustion.log`
- `ospf_neighbor_down.log`
- `wan_failover.log`
- `ids_ips_alert.log`
- `firewall_denied_traffic.log`

The same incident examples are available in the frontend sample selector.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Service health check |
| `POST` | `/api/incidents/analyse` | Analyse raw pasted log text or multipart uploaded log file |
| `GET` | `/api/incidents` | List recent analysed incidents |
| `GET` | `/api/incidents/{incident_id}` | Get a saved incident analysis |
| `GET` | `/api/incidents/{incident_id}/report` | Download Markdown incident report |

Example:

```bash
curl -X POST http://localhost:8000/api/incidents/analyse \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Branch VPN outage",
    "source_type": "sonicwall",
    "raw_log": "04/28/2026 09:14:27 msg=\"IKE Initiator: Phase 1 negotiation failed\" error=\"No proposal chosen\" peer=203.0.113.10 proto=udp/500"
  }'
```

## Testing

Backend:

```bash
cd backend
pytest
```

Frontend:

```bash
cd frontend
npm install
npm test
npm run build
```

Docker:

```bash
docker compose config
docker compose build
docker compose up
```

## CI/CD

`.github/workflows/ci.yml` runs on pushes and pull requests to `main`:

- Install backend Python dependencies
- Run `pytest`
- Install frontend npm dependencies
- Run `npm test`
- Run `npm run build`

`.github/workflows/deploy-pages.yml` runs on pushes to `main` and manual dispatch:

- Build the React frontend for `/netsentry/`
- Enable frontend demo mode
- Upload `frontend/dist`
- Deploy through GitHub Pages

## Project Structure

```text
NetSentry/
|-- backend/
|   |-- app/
|   |   |-- main.py
|   |   |-- models.py
|   |   |-- database.py
|   |   |-- schemas.py
|   |   |-- services/
|   |   |-- routers/
|   |   `-- sample_logs/
|   |-- tests/
|   |-- requirements.txt
|   `-- Dockerfile
|-- frontend/
|   |-- src/
|   |-- package.json
|   |-- Dockerfile
|   `-- index.html
|-- .github/workflows/
|-- docker-compose.yml
|-- .env.example
|-- README.md
`-- LICENSE
```

## Security And Quality Notes

- No secrets are committed.
- CORS is explicitly configured.
- The base workflow is offline and deterministic.
- Inputs are validated and capped at 1 MB.
- Classifier, parser, RCA, remediation, and report generation are modular services.
- SQLite persistence is isolated to a Docker volume in Compose.
- The report endpoint returns Markdown to avoid heavyweight PDF dependencies.
- Demo mode stores sample analyses only in browser localStorage.

## Future Improvements

- Add PDF export using WeasyPrint or a server-side HTML-to-PDF renderer.
- Add vendor-specific parsers for SonicWall, Fortinet, Cisco ASA/IOS-XE, Palo Alto, Windows DNS/DHCP, and Linux syslog formats.
- Add MITRE ATT&CK mapping for IDS/IPS detections.
- Add background jobs for bulk log ingestion.
- Add role-based authentication for multi-user deployment.
- Add live packet-capture upload and enrichment.
- Add OpenAI RCA summarization behind explicit operator approval.

## Resume Bullet Points

- Built NetSentry, an AI-ready network incident triage platform that analyses firewall, VPN, DNS, DHCP, routing, and connectivity logs to identify root cause and recommend remediation.
- Implemented rule-based classification for VPN, DNS, DHCP, OSPF, firewall deny, WAN failover, and IDS/IPS incidents with confidence scoring and evidence extraction.
- Developed a FastAPI backend and React TypeScript dashboard with Docker Compose deployment, sample logs, incident history, and automated report generation.

## Interview Talking Points

- Explain why deterministic rule-based triage is useful before adding AI.
- Walk through the parser-classifier-RCA-remediation pipeline.
- Discuss confidence scoring and evidence extraction tradeoffs.
- Explain how Fortinet, ISO, syslog, and firewall timestamp formats become a chronological incident timeline.
- Describe the difference between the local Docker product and GitHub Pages demo mode.
- Discuss how Docker Compose and GitHub Actions make the project reproducible.
