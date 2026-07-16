# Security Model

## Prototype controls

- Only allowlisted event types enter the hosted detector.
- Correlation windows are limited to 500 events.
- Findings retain immutable evidence IDs.
- Primary scores are deterministic and reproducible.
- The explanation layer cannot create facts or evidence.
- Disruptive responses require explicit analyst approval.
- Synthetic records contain no real customer PII.
- Detection tests include both positive and negative controls.

## Production requirements

### Identity and authorization

Use enterprise SSO, MFA, least-privilege RBAC, short sessions, and separate roles for viewer, investigator, approver, policy author, and administrator. Service-to-service identities should use mTLS and workload identity.

### Event trust

Sign or authenticate source events, validate schema versions, reject replayed IDs, preserve source timestamps, and write normalization decisions to an immutable audit log. Apply PII tokenization before model or LLM access.

### Response safety

Response tools must be allowlisted, idempotent, scoped, rate-limited, and approval-gated. Transaction holds, account locks, device isolation, and key rotation require dual control according to bank policy.

### Model and agent safety

Version data, features, models, prompts, and policies. Monitor drift and subgroup performance. Agent tools should be read-only by default; prompt content is untrusted input. An LLM must never query production databases directly or generate the primary risk score.

### Secrets and operations

Store secrets in Vault or a cloud secret manager, encrypt at rest and in transit, export OpenTelemetry traces, alert through Prometheus/Grafana, and integrate dependency/SAST/container scanning in CI.

## Threat-model highlights

| Threat | Control |
|---|---|
| Alert/evidence spoofing | Source authentication, schema validation, immutable IDs |
| Prompt injection in telemetry | Treat all event text as data; no tool instructions from event content |
| Analyst account takeover | SSO, phishing-resistant MFA, device posture, approval separation |
| Automated response abuse | Human approval, idempotency, rate limits, immutable audit |
| Model evasion or drift | Rule floor, shadow evaluation, drift monitors, replay tests |
| Sensitive-data leakage | Tokenization, field-level policy, redaction, least-privilege queries |
