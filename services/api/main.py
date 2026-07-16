"""AEGIS FastAPI reference intelligence service.

The hosted prototype uses the TypeScript detector in app/lib/detection.ts. This
service demonstrates the production split described in the architecture: the
same normalized events can be routed to a Python correlation/ML service.
"""

from typing import Any, Literal

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

EventKind = Literal[
    "login.failed", "login.succeeded", "beneficiary.created", "transaction.requested",
    "threat_intel.matched", "privilege.elevated", "dataset.accessed", "archive.exported",
    "network.egress", "crypto.asset_observed", "user.verified",
]


class Event(BaseModel):
    id: str = Field(min_length=3, max_length=80)
    kind: EventKind
    at: str
    source: str
    entity: str
    description: str
    attributes: dict[str, Any]


class DetectionWindow(BaseModel):
    events: list[Event] = Field(max_length=500)


app = FastAPI(title="AEGIS Intelligence API", version="0.1.0")


def _events(events: list[Event], kind: str) -> list[Event]:
    return [event for event in events if event.kind == kind]


def _num(event: Event | None, key: str) -> float:
    return float(event.attributes.get(key, 0)) if event else 0


def _flag(event: Event | None, key: str) -> bool:
    return bool(event.attributes.get(key, False)) if event else False


def correlate(events: list[Event]) -> dict[str, Any]:
    findings: list[dict[str, Any]] = []
    suppressed: list[dict[str, Any]] = []

    failures = _events(events, "login.failed")
    login = (_events(events, "login.succeeded") or [None])[-1]
    intel = (_events(events, "threat_intel.matched") or [None])[-1]
    beneficiary = (_events(events, "beneficiary.created") or [None])[-1]
    payment = (_events(events, "transaction.requested") or [None])[-1]
    if len(failures) >= 3 and _flag(login, "new_device") and intel and beneficiary and _num(payment, "ratio") >= 5:
        evidence = [failures[-1], intel, login, beneficiary, payment]
        findings.append({
            "id": "INC-2471", "rule_id": "ATO_PAYMENT_001", "score": 96,
            "finding": "Probable account takeover followed by a high-value transfer",
            "evidence_event_ids": [item.id for item in evidence],
            "recommended_action": "HOLD_TRANSACTION",
        })

    elevation = (_events(events, "privilege.elevated") or [None])[-1]
    dataset = (_events(events, "dataset.accessed") or [None])[-1]
    archives = [item for item in _events(events, "archive.exported") if str(item.attributes.get("actor", "")).startswith("EMP-")]
    egresses = [item for item in _events(events, "network.egress") if elevation and item.entity == elevation.entity]
    archive, egress = (archives or [None])[-1], (egresses or [None])[-1]
    if elevation and not _flag(elevation, "approved") and dataset and _num(dataset, "records") > _num(dataset, "baseline_records") * 10 and archive and egress and _flag(egress, "new_destination"):
        findings.append({
            "id": "INC-2472", "rule_id": "INSIDER_EXFIL_001", "score": 92,
            "finding": "Probable unauthorized export of restricted KYC data",
            "evidence_event_ids": [elevation.id, dataset.id, archive.id, egress.id],
            "recommended_action": "CONTAIN_ENDPOINT",
        })

    crypto = (_events(events, "crypto.asset_observed") or [None])[-1]
    q_archives = [item for item in _events(events, "archive.exported") if crypto and item.entity == crypto.entity]
    q_egresses = [item for item in _events(events, "network.egress") if crypto and item.entity == crypto.entity]
    q_archive, q_egress = (q_archives or [None])[-1], (q_egresses or [None])[-1]
    if crypto and not _flag(crypto, "pqc_ready") and _num(crypto, "retention_years") >= 10 and q_archive and _num(q_archive, "size_gb") >= 5 and q_egress and _num(q_egress, "destination_trust") < .3:
        findings.append({
            "id": "INC-Q018", "rule_id": "HNDL_QUANTUM_001", "score": 88,
            "finding": "Long-lived encrypted data may have been collected for future decryption",
            "evidence_event_ids": [crypto.id, q_archive.id, q_egress.id],
            "recommended_action": "BLOCK_AND_PQC_MIGRATE",
        })

    verified = (_events(events, "user.verified") or [None])[-1]
    if login and payment and verified and not _flag(login, "new_device") and _num(payment, "ratio") < 2:
        suppressed.append({"reason": "trusted device + passkey verification + normal amount", "evidence_event_ids": [login.id, verified.id, payment.id]})

    return {"incidents": findings, "suppressed": suppressed, "evaluated_rules": ["ATO_PAYMENT_001", "INSIDER_EXFIL_001", "HNDL_QUANTUM_001"]}


@app.get("/health")
def health() -> dict[str, Any]:
    return {"status": "healthy", "rules_online": 3}


@app.post("/v1/detect")
def detect(window: DetectionWindow) -> dict[str, Any]:
    if not window.events:
        raise HTTPException(status_code=400, detail="at least one event is required")
    return {"window_size": len(window.events), **correlate(window.events)}
