# Detection Rules and Replay Contract

## Guarantee provided by the prototype

For the supplied deterministic scenario fixtures, AEGIS has 100% scenario detection coverage: every complete malicious fixture fires its expected rule and the benign fixture does not create an incident. This is a regression-test guarantee, not a claim of 100% detection for unknown production attacks.

## ATO_PAYMENT_001

**Purpose:** detect account takeover followed by payment.

All conditions are required in the active window:

- at least three MFA failures;
- successful login from a new device;
- matching malicious infrastructure from threat intelligence;
- newly created beneficiary; and
- payment amount at least 5× customer baseline.

Expected replay result: `INC-2471`, risk 96, with evidence IDs across IAM, threat intelligence, and payments.

False-positive guard: distance or device novelty alone cannot fire. The trusted-travel replay is suppressed when the device remains trusted, passkey confirmation succeeds, and the amount is below 2× baseline.

## INSIDER_EXFIL_001

**Purpose:** detect privileged exfiltration of restricted banking data.

All conditions are required:

- privilege elevation was not approved;
- record access exceeds 10× actor baseline;
- a large archive is staged; and
- egress goes to a newly observed destination.

Expected replay result: `INC-2472`, risk 92, with privilege, endpoint, archive, and network evidence.

## HNDL_QUANTUM_001

**Purpose:** detect behaviour consistent with harvest-now-decrypt-later collection.

All conditions are required:

- the asset is not PQC-ready;
- confidentiality requirement is at least 10 years;
- at least 5 GB is exported; and
- destination trust is below 0.30.

Expected replay result: `INC-Q018`, risk 88, with crypto inventory, endpoint, and network evidence.

The rule distinguishes content encryption from key establishment/wrapping: AES-256-GCM can remain strong while RSA-2048 key wrapping still creates a quantum migration dependency.

## Event contract

Every event contains:

- `id` — immutable source or normalized event ID;
- `kind` — allowlisted event type;
- `at` — ISO-8601 timestamp;
- `source` — source domain;
- `entity` — stable correlation key;
- `description` — analyst-safe summary; and
- `attributes` — typed feature payload.

Production schemas should add tenant, branch, channel, data classification, trace ID, source integrity, schema version, and PII tokenization metadata.
