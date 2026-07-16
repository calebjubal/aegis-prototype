# Demo and Recording Guide

The dashboard is designed for a three-minute judge walkthrough and 16:9 screen recording. Use a 1440×900 or larger browser window at 100% zoom.

## 0:00–0:25 — establish the value

Start on **Command center**.

> “Banks already have identity, endpoint, network, transaction, threat-intel and cryptographic data. AEGIS turns those separate signals into one defensible risk decision before money or sensitive data leaves the bank.”

Point out the six correlated sources, 4/4 replay coverage, prioritized incident queue, and evidence-backed explanation.

## 0:25–1:10 — recreate account takeover

Click **ATO → payment**. Events arrive in sequence. When `ATO_PAYMENT_001` fires, show:

- the 96 risk score;
- the event IDs across IAM, threat intelligence, and payments;
- the 8.73× amount feature;
- the five-stage attack path; and
- the recommended hold.

Click **Hold transaction**. Pause on the human-approval dialog, then approve. The incident changes to contained and an audit event is recorded.

## 1:10–1:40 — prove false-positive reduction

Click **Benign variance**.

> “A new city by itself looks suspicious. AEGIS suppresses it because the device is trusted, passkey verification succeeded and the amount remains normal. That is contextual correlation—not alert multiplication.”

## 1:40–2:20 — show the differentiator

Open **Quantum monitor**, then click **Replay HNDL attack**.

Explain that the archive uses AES-256-GCM, but RSA-2048 key wrapping and 15-year retention create a post-quantum exposure. The risk only fires when a large export also reaches a low-trust destination.

## 2:20–3:00 — prove implementation credibility

Open **Entity graph** to show the customer-device-IP-account-beneficiary-transaction path. Open **Detection rules** to show the real ingestion endpoint and guardrails.

Close with:

> “The replay, API, tests and dashboard all use the same detector. Today it is deterministic and auditable; the architecture can add ML, streaming and graph scale without changing the analyst workflow.”

## Screenshot checklist

1. Command center with `INC-2471` selected.
2. HNDL incident in the quantum monitor.
3. Cyber–fraud entity graph.
4. Human approval dialog.
5. Detection rules and ingestion endpoint.

Avoid recording setup terminals or dependency installation. Reset the stream before each take, then let the event sequence finish before changing views.
