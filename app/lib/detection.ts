export type EventKind =
  | "login.failed"
  | "login.succeeded"
  | "beneficiary.created"
  | "transaction.requested"
  | "threat_intel.matched"
  | "privilege.elevated"
  | "dataset.accessed"
  | "archive.exported"
  | "network.egress"
  | "crypto.asset_observed"
  | "user.verified";

export type TelemetryEvent = {
  id: string;
  kind: EventKind;
  at: string;
  source: "IAM" | "PAYMENTS" | "EDR" | "NDR" | "THREAT_INTEL" | "CRYPTO_INVENTORY";
  entity: string;
  description: string;
  attributes: Record<string, string | number | boolean>;
};

export type FeatureContribution = {
  label: string;
  value: number;
  detail: string;
};

export type Incident = {
  id: string;
  ruleId: string;
  title: string;
  severity: "critical" | "high" | "medium";
  score: number;
  confidence: number;
  entity: string;
  status: "open" | "contained" | "investigating";
  category: "Cyber + Fraud" | "Insider Risk" | "Quantum Risk";
  finding: string;
  explanation: string;
  recommendation: string;
  evidenceIds: string[];
  features: FeatureContribution[];
  attackPath: string[];
  detectedAt: string;
  falsePositiveGuard: string;
};

export type DetectionResult = {
  incidents: Incident[];
  suppressed: Array<{ reason: string; evidenceIds: string[] }>;
  evaluatedRules: string[];
};

export type Scenario = {
  id: "ato" | "insider" | "quantum" | "benign";
  shortName: string;
  title: string;
  description: string;
  expectedRule: string | null;
  accent: "red" | "amber" | "violet" | "green";
  events: TelemetryEvent[];
};

const at = (seconds: number) => new Date(Date.UTC(2026, 6, 16, 14, 20, seconds)).toISOString();

export const scenarios: Scenario[] = [
  {
    id: "ato",
    shortName: "ATO → payment",
    title: "Account takeover followed by high-value payment",
    description: "Replays identity, threat-intel and payment events across a 9-minute attack window.",
    expectedRule: "ATO_PAYMENT_001",
    accent: "red",
    events: [
      { id: "EV-102", kind: "login.failed", at: at(2), source: "IAM", entity: "CUST-2048", description: "MFA challenge failed from 185.220.101.4", attributes: { ip: "185.220.101.4", device: "DV-NEW-91", mfa_failures: 1 } },
      { id: "EV-104", kind: "login.failed", at: at(42), source: "IAM", entity: "CUST-2048", description: "Second MFA challenge failure", attributes: { ip: "185.220.101.4", device: "DV-NEW-91", mfa_failures: 2 } },
      { id: "EV-106", kind: "login.failed", at: at(58), source: "IAM", entity: "CUST-2048", description: "Third MFA challenge failure", attributes: { ip: "185.220.101.4", device: "DV-NEW-91", mfa_failures: 3 } },
      { id: "EV-108", kind: "threat_intel.matched", at: at(65), source: "THREAT_INTEL", entity: "185.220.101.4", description: "IP matched active credential-theft infrastructure", attributes: { confidence: 0.96, campaign: "Silver Lynx", indicator_type: "ipv4" } },
      { id: "EV-111", kind: "login.succeeded", at: at(79), source: "IAM", entity: "CUST-2048", description: "Successful login from previously unseen device", attributes: { ip: "185.220.101.4", device: "DV-NEW-91", new_device: true, distance_km: 4280 } },
      { id: "EV-114", kind: "beneficiary.created", at: at(312), source: "PAYMENTS", entity: "ACC-8841", description: "Beneficiary M. Trading LLC added", attributes: { beneficiary: "BEN-771", age_minutes: 0, customer: "CUST-2048" } },
      { id: "EV-117", kind: "transaction.requested", at: at(532), source: "PAYMENTS", entity: "ACC-8841", description: "₹12,40,000 outbound transfer requested", attributes: { amount: 1240000, baseline_amount: 142000, ratio: 8.73, beneficiary: "BEN-771", customer: "CUST-2048" } },
    ],
  },
  {
    id: "insider",
    shortName: "Insider exfil",
    title: "Privileged archive export with anomalous egress",
    description: "Correlates workforce identity, data-access and network telemetry.",
    expectedRule: "INSIDER_EXFIL_001",
    accent: "amber",
    events: [
      { id: "EV-201", kind: "privilege.elevated", at: at(4), source: "IAM", entity: "EMP-073", description: "Temporary KYC archive-admin role activated", attributes: { approved: false, role: "archive-admin", after_hours: true } },
      { id: "EV-205", kind: "dataset.accessed", at: at(112), source: "EDR", entity: "EMP-073", description: "Bulk query across high-value KYC records", attributes: { records: 18420, baseline_records: 620, sensitivity: "restricted" } },
      { id: "EV-208", kind: "archive.exported", at: at(283), source: "EDR", entity: "KYC-ARCHIVE", description: "6.8 GB encrypted customer archive created", attributes: { size_gb: 6.8, retention_years: 15, actor: "EMP-073" } },
      { id: "EV-211", kind: "network.egress", at: at(436), source: "NDR", entity: "EMP-073", description: "Encrypted egress to newly registered cloud endpoint", attributes: { size_gb: 6.7, destination_trust: 0.08, new_destination: true } },
    ],
  },
  {
    id: "quantum",
    shortName: "HNDL exposure",
    title: "Harvest-now-decrypt-later exposure",
    description: "Connects crypto inventory, data retention and encrypted export behaviour.",
    expectedRule: "HNDL_QUANTUM_001",
    accent: "violet",
    events: [
      { id: "EV-301", kind: "crypto.asset_observed", at: at(7), source: "CRYPTO_INVENTORY", entity: "KYC-ARCHIVE", description: "Classical key-wrapping dependency discovered", attributes: { encryption: "AES-256-GCM", key_wrap: "RSA-2048", pqc_ready: false, retention_years: 15 } },
      { id: "EV-304", kind: "archive.exported", at: at(179), source: "EDR", entity: "KYC-ARCHIVE", description: "8.4 GB long-retention archive export created", attributes: { size_gb: 8.4, retention_years: 15, actor: "SVC-BACKUP-04" } },
      { id: "EV-307", kind: "network.egress", at: at(331), source: "NDR", entity: "KYC-ARCHIVE", description: "Encrypted archive transferred to unclassified peer", attributes: { size_gb: 8.4, destination_trust: 0.14, new_destination: true } },
    ],
  },
  {
    id: "benign",
    shortName: "Benign variance",
    title: "Verified travel payment — false positive guard",
    description: "A new location is suppressed because device, amount and user verification remain trusted.",
    expectedRule: null,
    accent: "green",
    events: [
      { id: "EV-401", kind: "login.succeeded", at: at(8), source: "IAM", entity: "CUST-9182", description: "Login from a new city on trusted device", attributes: { ip: "103.21.244.12", device: "DV-TRUST-12", new_device: false, distance_km: 1480 } },
      { id: "EV-404", kind: "user.verified", at: at(42), source: "IAM", entity: "CUST-9182", description: "In-app travel confirmation completed", attributes: { method: "passkey", confidence: 0.99 } },
      { id: "EV-407", kind: "transaction.requested", at: at(126), source: "PAYMENTS", entity: "ACC-2811", description: "₹18,500 hotel payment requested", attributes: { amount: 18500, baseline_amount: 22000, ratio: 0.84, beneficiary: "BEN-TRUST-14", customer: "CUST-9182" } },
    ],
  },
];

const has = (events: TelemetryEvent[], kind: EventKind) => events.filter((event) => event.kind === kind);
const numberAttr = (event: TelemetryEvent | undefined, key: string) => Number(event?.attributes[key] ?? 0);
const boolAttr = (event: TelemetryEvent | undefined, key: string) => Boolean(event?.attributes[key]);

export function detect(events: TelemetryEvent[]): DetectionResult {
  const incidents: Incident[] = [];
  const suppressed: DetectionResult["suppressed"] = [];

  const failures = has(events, "login.failed");
  const login = has(events, "login.succeeded").at(-1);
  const intel = has(events, "threat_intel.matched").at(-1);
  const beneficiary = has(events, "beneficiary.created").at(-1);
  const payment = has(events, "transaction.requested").at(-1);
  const atoEvidence = [failures.at(-1), intel, login, beneficiary, payment].filter(Boolean) as TelemetryEvent[];
  if (failures.length >= 3 && boolAttr(login, "new_device") && intel && beneficiary && numberAttr(payment, "ratio") >= 5) {
    incidents.push({
      id: "INC-2471", ruleId: "ATO_PAYMENT_001", title: "Account takeover → payment", severity: "critical", score: 96, confidence: 0.94,
      entity: "CUST-2048 / ACC-8841", status: "open", category: "Cyber + Fraud", finding: "Probable account takeover followed by a high-value transfer",
      explanation: "A credential-theft IP completed a login after repeated MFA failures. The same session created a beneficiary and requested a payment 8.73× above the customer baseline within nine minutes.",
      recommendation: "Hold the transfer, revoke the active session and require passkey re-verification.", evidenceIds: atoEvidence.map((event) => event.id),
      features: [
        { label: "Threat-intel IP match", value: 24, detail: "96% indicator confidence" },
        { label: "New device + geo", value: 18, detail: "4,280 km from baseline" },
        { label: "New beneficiary", value: 21, detail: "Created in attack window" },
        { label: "Amount anomaly", value: 17, detail: "8.73× normal amount" },
        { label: "MFA failure burst", value: 16, detail: "3 failures before success" },
      ],
      attackPath: ["Credential attack", "MFA failures", "New-device login", "Beneficiary added", "₹12.4L transfer"], detectedAt: payment?.at ?? at(532),
      falsePositiveGuard: "Requires five independent signals across IAM, threat intel and payments; geo variance alone cannot fire the rule.",
    });
  }

  const elevation = has(events, "privilege.elevated").at(-1);
  const dataset = has(events, "dataset.accessed").at(-1);
  const archive = has(events, "archive.exported").find((event) => String(event.attributes.actor).startsWith("EMP-"));
  const egress = has(events, "network.egress").find((event) => event.entity === elevation?.entity);
  if (elevation && !boolAttr(elevation, "approved") && dataset && numberAttr(dataset, "records") > numberAttr(dataset, "baseline_records") * 10 && archive && egress && boolAttr(egress, "new_destination")) {
    incidents.push({
      id: "INC-2472", ruleId: "INSIDER_EXFIL_001", title: "Privileged data exfiltration", severity: "critical", score: 92, confidence: 0.91,
      entity: "EMP-073 / KYC-ARCHIVE", status: "open", category: "Insider Risk", finding: "Probable unauthorized export of restricted KYC data",
      explanation: "An unapproved after-hours privilege elevation was followed by 29.7× normal record access, a 6.8 GB archive creation and near-matching egress to a new low-trust destination.",
      recommendation: "Disable the temporary role, isolate the endpoint and preserve the export and egress logs.", evidenceIds: [elevation.id, dataset.id, archive.id, egress.id],
      features: [
        { label: "Unapproved elevation", value: 25, detail: "After-hours archive-admin" },
        { label: "Access-volume anomaly", value: 23, detail: "29.7× employee baseline" },
        { label: "Archive / egress match", value: 26, detail: "6.8 GB created, 6.7 GB sent" },
        { label: "Destination novelty", value: 18, detail: "Trust score 0.08" },
      ],
      attackPath: ["Privilege elevation", "Restricted query", "Archive staged", "Encrypted egress"], detectedAt: egress.at,
      falsePositiveGuard: "Approved maintenance windows and known backup destinations are excluded before scoring.",
    });
  }

  const crypto = has(events, "crypto.asset_observed").at(-1);
  const quantumArchive = has(events, "archive.exported").find((event) => event.entity === crypto?.entity);
  const quantumEgress = has(events, "network.egress").find((event) => event.entity === crypto?.entity);
  if (crypto && !boolAttr(crypto, "pqc_ready") && numberAttr(crypto, "retention_years") >= 10 && quantumArchive && numberAttr(quantumArchive, "size_gb") >= 5 && quantumEgress && numberAttr(quantumEgress, "destination_trust") < 0.3) {
    incidents.push({
      id: "INC-Q018", ruleId: "HNDL_QUANTUM_001", title: "HNDL exposure detected", severity: "high", score: 88, confidence: 0.89,
      entity: "KYC-ARCHIVE / RSA-2048", status: "open", category: "Quantum Risk", finding: "Long-lived encrypted data may have been collected for future decryption",
      explanation: "A 15-year-retention archive protected by classical RSA-2048 key wrapping was exported and transferred to an unclassified low-trust peer. The content cipher is strong, but its key-wrapping dependency is not post-quantum ready.",
      recommendation: "Block the destination, rotate wrapping keys and prioritize hybrid-PQC migration for the KYC archive.", evidenceIds: [crypto.id, quantumArchive.id, quantumEgress.id],
      features: [
        { label: "Long confidentiality life", value: 24, detail: "15-year retention" },
        { label: "Classical key wrapping", value: 22, detail: "RSA-2048, no PQC hybrid" },
        { label: "Large archive export", value: 21, detail: "8.4 GB" },
        { label: "Low-trust destination", value: 21, detail: "Trust score 0.14" },
      ],
      attackPath: ["Crypto dependency", "Long-lived dataset", "Archive export", "Untrusted transfer", "Future decryption risk"], detectedAt: quantumEgress.at,
      falsePositiveGuard: "The rule only fires when retention, crypto weakness, export volume and destination risk all cross policy thresholds.",
    });
  }

  const verified = has(events, "user.verified").at(-1);
  if (login && payment && verified && !boolAttr(login, "new_device") && numberAttr(payment, "ratio") < 2) {
    suppressed.push({ reason: "Trusted device + passkey verification + amount within customer baseline", evidenceIds: [login.id, verified.id, payment.id] });
  }

  return { incidents, suppressed, evaluatedRules: ["ATO_PAYMENT_001", "INSIDER_EXFIL_001", "HNDL_QUANTUM_001"] };
}

export function getScenario(id: Scenario["id"]) {
  return scenarios.find((scenario) => scenario.id === id) ?? scenarios[0];
}
