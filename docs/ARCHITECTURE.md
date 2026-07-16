# Architecture

## Prototype design

The prototype is optimized for one credible end-to-end loop:

```text
timestamped source events
  → normalized banking event contract
  → deterministic correlation window
  → incident + evidence + score + attack path
  → analyst explanation
  → human-approved response
```

`app/lib/detection.ts` is the executable reference. It is used by both the UI replay and `/api/detect`, which prevents the common prototype failure where the animation and detector disagree.

`services/api/main.py` shows the intended production boundary: streaming consumers and model services run in Python; Next.js remains the analyst experience and frontend-facing gateway.

## Why deterministic rules lead the MVP

Banking response decisions require reproducibility. The prototype therefore uses thresholded, multi-signal rules as the primary decision layer. ML is intended to contribute calibrated anomaly features—not invent evidence or own the final response decision.

The model-ready feature contract includes amount ratio, velocity, device novelty, beneficiary age, MFA failures, location distance, threat-intel confidence, archive volume, data retention, destination trust, crypto algorithm, and PQC readiness.

## Production evolution

```mermaid
flowchart TB
  subgraph Sources
    IAM[IAM / Entra / Keycloak]
    EDR[EDR / NDR / SIEM]
    PAY[Core banking / payments]
    TI[Threat intelligence]
    CRYPTO[CBOM / TLS / key inventory]
  end
  Sources --> RP[Redpanda event bus]
  RP --> PY[FastAPI normalization + feature services]
  PY --> PG[(PostgreSQL)]
  PY --> CH[(ClickHouse)]
  PY --> NEO[(Neo4j)]
  PY --> REDIS[(Redis windows/cache)]
  PG --> RISK[Rule + ML + graph risk engine]
  CH --> RISK
  NEO --> RISK
  REDIS --> RISK
  RISK --> VALIDATE[Evidence validator]
  VALIDATE --> UI[Next.js command center]
  UI --> APPROVE[Human approval]
```

### Data stores by workload

- **PostgreSQL:** customers, accounts, incidents, analyst decisions, responses, model versions, crypto inventory.
- **ClickHouse:** high-volume telemetry and model-score history.
- **Neo4j:** customer-account-device-session-transaction-threat relationships and attack paths.
- **Redis:** recent event windows, live risk cache, locks, and streaming state.
- **Redpanda:** fault-tolerant source event log and consumer decoupling.

### Scaling model

Events are partitioned by stable entity keys such as customer, account, employee, dataset, or session. Rules evaluate bounded windows, while the graph holds slower-changing relationships. Detector workers remain horizontally scalable because response side effects are separated behind an approval queue and idempotency key.

## AI and explainability

The intended production stack adds XGBoost for transaction and identity scoring, Isolation Forest for behavioural novelty, River for online baselines, and SHAP for model-feature attribution. Structured evidence is validated before an LLM may turn it into analyst prose. An LLM never creates event IDs or the primary score.
