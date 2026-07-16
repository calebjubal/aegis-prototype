# AEGIS — AI-Driven Banking Risk Intelligence

AEGIS is a working prototype that correlates cybersecurity telemetry, identity activity, transaction behaviour, threat intelligence, and cryptographic exposure into evidence-backed incidents.

The core demo is deliberately not a collection of static dashboard cards. Every replay streams timestamped source events through the same deterministic correlation engine exposed at `POST /api/detect`. A rule fires only when its complete cross-domain evidence pattern is present.

![AEGIS command center](docs/assets/command-center.png)

## What the prototype proves

| Expected outcome | Working proof in AEGIS |
|---|---|
| Correlates cyber telemetry with transactions | `ATO_PAYMENT_001` joins MFA failures, threat-intel IP, new-device login, new beneficiary, and a payment anomaly. |
| Detects cyber threats proactively | Insider exfiltration is detected across privilege, endpoint, data-access, and network events. |
| Identifies fraud patterns | The ATO replay detects a transfer 8.73× above customer baseline after a newly created beneficiary. |
| Detects quantum-related indicators | `HNDL_QUANTUM_001` combines RSA-2048 wrapping, 15-year retention, archive volume, and low-trust egress. |
| Reduces false positives | The benign travel replay is suppressed by trusted-device, passkey, and amount-baseline controls. |
| Provides explainable intelligence | Every incident includes evidence IDs, feature contributions, attack path, confidence, guardrail, and recommended response. |

## Judging-criteria alignment

- **Business potential (40%)** — one analyst view connects security and payment decisions before funds or sensitive data leave the bank. The same event contract can serve branches, channels, and customer segments.
- **Security considerations (30%)** — strict input validation, bounded detection windows, evidence-linked findings, deterministic primary scoring, no direct database access for an LLM, and human approval for disruptive actions.
- **Uniqueness (15%)** — conventional fraud correlation is extended with crypto-inventory context and harvest-now-decrypt-later behaviour.
- **User experience (5%)** — one-click source-risk replays, a prioritized queue, evidence timeline, entity graph, quantum monitor, and clear response approval.
- **Scalability (5%)** — the event contract and stateless detector are deployment-neutral; the documented production path adds Redpanda, Redis, Neo4j, PostgreSQL, and ClickHouse incrementally.
- **Maintainability (5%)** — typed events, isolated rules, automated scenario regression tests, a Python service boundary, container definitions, and CI.

## Run locally

Requirements: Node.js 22.13+ and npm.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`.

For the optional Python service:

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r services/api/requirements.txt
uvicorn services.api.main:app --reload --port 8000
```

Or run both surfaces with `docker compose up --build`.

## Verify the risk detections

```bash
npm test
npm run build
```

The test suite asserts:

1. all three malicious replays fire their exact expected rule;
2. incomplete ATO evidence cannot fire;
3. classical crypto weakness without suspicious egress cannot fire HNDL; and
4. trusted travel variance is suppressed with no incident.

## Ingestion API

The hosted dashboard exposes a stateless endpoint that uses the same engine as the replay controls:

```http
POST /api/detect
Content-Type: application/json

{
  "events": [
    {
      "id": "EV-102",
      "kind": "login.failed",
      "at": "2026-07-16T14:20:02.000Z",
      "source": "IAM",
      "entity": "CUST-2048",
      "description": "MFA challenge failed from 185.220.101.4",
      "attributes": { "device": "DV-NEW-91", "mfa_failures": 1 }
    }
  ]
}
```

Responses contain `incidents`, `suppressed`, and `evaluatedRules`. Requests are schema-checked and limited to 500 events per correlation window.

## Architecture

```mermaid
flowchart LR
  A[Bank source adapters] --> B[Normalized event contract]
  B --> C[Deterministic rules]
  B --> D[Behavioural features]
  B --> E[Temporal entity graph]
  C --> F[Risk decision]
  D --> F
  E --> F
  F --> G[Evidence validator]
  G --> H[AEGIS command center]
  H --> I[Human-approved response]
```

The current prototype keeps correlation stateless and reproducible. The repository also includes a FastAPI service that mirrors the production separation between the TypeScript presentation layer and Python intelligence services.

See [Architecture](docs/ARCHITECTURE.md), [Detection Rules](docs/DETECTION_RULES.md), [Demo Guide](docs/DEMO.md), and [Security](docs/SECURITY.md).

## Repository map

```text
app/
  api/detect/            Hosted event-ingestion endpoint
  components/            Interactive SOC command center
  lib/detection.ts       Typed scenarios and correlation engine
services/api/            FastAPI intelligence-service reference
tests/                   Detection regression tests
docs/                    Architecture, demo, rules, and security
.github/workflows/       CI checks
```

## Prototype boundary

AEGIS uses realistic, deterministic synthetic records—never real customer PII. This makes detections replayable and safe for judging. Production adapters, durable event storage, trained model artifacts, identity federation, and response-system credentials are intentionally outside this public prototype; the architecture documents exactly where they connect.

## License

MIT — see [LICENSE](LICENSE).
