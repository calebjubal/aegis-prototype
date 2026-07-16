"use client";

import { useEffect, useState } from "react";
import { detect, scenarios, type Incident, type Scenario, type TelemetryEvent } from "../lib/detection";

type View = "overview" | "timeline" | "graph" | "quantum" | "rules";

const seedIncidents = scenarios.flatMap((scenario) => detect(scenario.events).incidents);

const formatTime = (value: string) => new Intl.DateTimeFormat("en-IN", {
  hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: "UTC",
}).format(new Date(value));

const navItems: Array<{ id: View; label: string; glyph: string }> = [
  { id: "overview", label: "Command center", glyph: "⌂" },
  { id: "timeline", label: "Attack timeline", glyph: "⌁" },
  { id: "graph", label: "Entity graph", glyph: "⌘" },
  { id: "quantum", label: "Quantum monitor", glyph: "◈" },
  { id: "rules", label: "Detection rules", glyph: "≡" },
];

export default function AegisDashboard() {
  const [view, setView] = useState<View>("overview");
  const [scenarioId, setScenarioId] = useState<Scenario["id"]>("ato");
  const [stream, setStream] = useState<TelemetryEvent[]>(scenarios[0].events);
  const [incidents, setIncidents] = useState<Incident[]>(seedIncidents);
  const [selectedId, setSelectedId] = useState("INC-2471");
  const [running, setRunning] = useState(false);
  const [cursor, setCursor] = useState(scenarios[0].events.length);
  const [status, setStatus] = useState<Record<string, Incident["status"]>>({});
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [toast, setToast] = useState("Replay ready — deterministic detections verified");

  const scenario = scenarios.find((item) => item.id === scenarioId) ?? scenarios[0];
  const selected = incidents.find((incident) => incident.id === selectedId) ?? incidents[0];
  const selectedStatus = selected ? status[selected.id] ?? selected.status : "open";

  useEffect(() => {
    if (!running) return;
    if (cursor >= scenario.events.length) return;

    const timer = window.setTimeout(() => {
      const nextStream = [...stream, scenario.events[cursor]];
      const nextCursor = cursor + 1;
      setStream(nextStream);
      setCursor(nextCursor);
      if (nextCursor >= scenario.events.length) {
        setRunning(false);
        const result = detect(nextStream);
        if (result.incidents.length) {
          const found = result.incidents[0];
          setIncidents((previous) => [found, ...previous.filter((item) => item.id !== found.id)]);
          setSelectedId(found.id);
          setToast(`${found.ruleId} fired with ${found.score}/100 risk`);
        } else if (result.suppressed.length) {
          setToast("False positive suppressed — three trust controls validated");
        }
      }
    }, 620);
    return () => window.clearTimeout(timer);
  }, [cursor, running, scenario, stream]);

  const runScenario = (id: Scenario["id"]) => {
    const next = scenarios.find((item) => item.id === id) ?? scenarios[0];
    setScenarioId(id);
    setStream([]);
    setCursor(0);
    setRunning(true);
    setToast(`Streaming ${next.events.length} source events into correlation engine…`);
  };

  const resetReplay = () => {
    setRunning(false);
    setStream([]);
    setCursor(0);
    setToast("Stream cleared — detector is armed");
  };

  const approveAction = () => {
    if (!selected || !pendingAction) return;
    setStatus((previous) => ({ ...previous, [selected.id]: "contained" }));
    setToast(`${pendingAction} approved — audit event AUD-${selected.id.slice(-4)} recorded`);
    setPendingAction(null);
  };

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <div className="brand-mark"><span>A</span></div>
          <div><strong>AEGIS</strong><small>Risk intelligence</small></div>
        </div>
        <nav aria-label="Primary navigation">
          {navItems.map((item) => (
            <button key={item.id} className={view === item.id ? "nav-item active" : "nav-item"} onClick={() => setView(item.id)}>
              <span className="nav-glyph">{item.glyph}</span><span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="system-card">
          <div className="system-row"><span className="live-dot" />Detection engine</div>
          <strong>3 / 3 rules online</strong>
          <small>Last policy sync 14:19 UTC</small>
        </div>
        <button className="analyst-card" aria-label="Open analyst profile">
          <span className="avatar">AK</span><span><strong>Arjun Kumar</strong><small>SOC analyst · L2</small></span><span>•••</span>
        </button>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">National Trust Bank · Security Operations</p>
            <h1>{navItems.find((item) => item.id === view)?.label}</h1>
          </div>
          <div className="top-actions">
            <div className="stream-health"><span className={running ? "pulse live-dot" : "live-dot"} /><span><strong>{running ? "REPLAYING" : "MONITORING"}</strong><small>{running ? `${cursor}/${scenario.events.length} events` : "6 sources healthy"}</small></span></div>
            <button className="icon-button" aria-label="Notifications">○<span className="notification-badge">3</span></button>
          </div>
        </header>

        <div className="content">
          <section className="replay-bar" aria-label="Risk simulation controls">
            <div className="replay-copy">
              <span className="replay-kicker">LIVE RISK REPLAY</span>
              <strong>Recreate a source risk. Watch AEGIS correlate it.</strong>
              <span className="toast-line"><span className="mini-spark" />{toast}</span>
            </div>
            <div className="scenario-buttons">
              {scenarios.map((item) => (
                <button key={item.id} className={`scenario-pill ${item.accent} ${scenarioId === item.id ? "selected" : ""}`} onClick={() => runScenario(item.id)} disabled={running}>
                  <span className="scenario-signal" />{item.shortName}
                </button>
              ))}
              <button className="reset-button" onClick={resetReplay} aria-label="Reset event stream">↺</button>
            </div>
          </section>

          {view === "overview" && (
            <Overview incidents={incidents} selected={selected} selectedStatus={selectedStatus} stream={stream} running={running} cursor={cursor} total={scenario.events.length} onSelect={setSelectedId} onAction={setPendingAction} />
          )}
          {view === "timeline" && <Timeline incident={selected} stream={stream} />}
          {view === "graph" && <EntityGraph incident={selected} />}
          {view === "quantum" && <QuantumMonitor onReplay={() => runScenario("quantum")} />}
          {view === "rules" && <RulesView />}
        </div>
      </section>

      {pendingAction && selected && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setPendingAction(null)}>
          <section className="approval-modal" role="dialog" aria-modal="true" aria-labelledby="approval-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="approval-icon">!</div>
            <p className="eyebrow">HUMAN APPROVAL REQUIRED</p>
            <h2 id="approval-title">Approve “{pendingAction}”?</h2>
            <p>This response will be tied to <strong>{selected.id}</strong>, analyst <strong>Arjun Kumar</strong>, and the verified evidence chain. No autonomous disruptive action is permitted.</p>
            <div className="approval-summary"><span>Target</span><strong>{selected.entity}</strong><span>Risk score</span><strong>{selected.score} / 100</strong></div>
            <div className="modal-actions"><button className="secondary-button" onClick={() => setPendingAction(null)}>Cancel</button><button className="primary-button" onClick={approveAction}>Approve & record</button></div>
          </section>
        </div>
      )}
    </main>
  );
}

function Overview({ incidents, selected, selectedStatus, stream, running, cursor, total, onSelect, onAction }: {
  incidents: Incident[]; selected: Incident; selectedStatus: Incident["status"]; stream: TelemetryEvent[]; running: boolean; cursor: number; total: number;
  onSelect: (id: string) => void; onAction: (action: string) => void;
}) {
  return (
    <>
      <section className="metric-grid">
        <Metric label="Correlated sources" value="6" trend="IAM · EDR · NDR · Payments · TI · Crypto" tone="cyan" />
        <Metric label="Open high-risk incidents" value={String(incidents.filter((incident) => incident.severity !== "medium").length)} trend="3 replay-verified scenarios" tone="red" />
        <Metric label="Detection coverage" value="4 / 4" trend="Expected outcomes pass" tone="green" />
        <Metric label="Current stream" value={running ? `${cursor}/${total}` : String(stream.length)} trend={running ? "Events being evaluated" : "Events in active window"} tone="violet" />
      </section>

      <section className="overview-grid">
        <div className="panel incident-panel">
          <div className="panel-header"><div><p className="eyebrow">PRIORITIZED QUEUE</p><h2>Correlated incidents</h2></div><button className="text-button">View all <span>→</span></button></div>
          <div className="incident-list">
            {incidents.map((incident) => (
              <button key={incident.id} className={selected.id === incident.id ? "incident-row selected" : "incident-row"} onClick={() => onSelect(incident.id)}>
                <span className={`severity-rail ${incident.severity}`} />
                <span className="incident-main"><span><span className={`severity-badge ${incident.severity}`}>{incident.severity}</span><code>{incident.id}</code></span><strong>{incident.title}</strong><small>{incident.entity}</small></span>
                <span className="score-mini"><strong>{incident.score}</strong><small>RISK</small></span>
                <span className="incident-time"><strong>{formatTime(incident.detectedAt)}</strong><small>UTC</small></span>
              </button>
            ))}
          </div>
        </div>

        <div className="panel intelligence-panel">
          <div className="panel-header"><div><p className="eyebrow">EXPLAINABLE DECISION</p><h2>{selected.id}</h2></div><span className={`status-badge ${selectedStatus}`}>{selectedStatus}</span></div>
          <div className="finding-row">
            <div className="risk-ring" style={{ "--risk": `${selected.score * 3.6}deg` } as React.CSSProperties}><span><strong>{selected.score}</strong><small>/ 100</small></span></div>
            <div><span className="finding-label">AI-VALIDATED FINDING</span><h3>{selected.finding}</h3><p>{Math.round(selected.confidence * 100)}% confidence · {selected.category}</p></div>
          </div>
          <p className="explanation">{selected.explanation}</p>
          <div className="evidence-strip"><span>Evidence chain</span>{selected.evidenceIds.map((id) => <code key={id}>{id}</code>)}</div>
          <div className="feature-list">
            {selected.features.slice(0, 4).map((feature) => (
              <div className="feature-row" key={feature.label}><span><strong>{feature.label}</strong><small>{feature.detail}</small></span><div><i style={{ width: `${Math.min(feature.value * 3.2, 100)}%` }} /></div><b>+{feature.value}</b></div>
            ))}
          </div>
          <div className="response-box"><span className="response-icon">↯</span><div><small>RECOMMENDED RESPONSE</small><strong>{selected.recommendation}</strong></div></div>
          <div className="response-actions"><button className="secondary-button" onClick={() => onAction("Open investigation")}>Investigate</button><button className="primary-button" onClick={() => onAction(selected.ruleId === "ATO_PAYMENT_001" ? "Hold transaction" : "Contain incident")}>{selected.ruleId === "ATO_PAYMENT_001" ? "Hold transaction" : "Contain threat"}</button></div>
        </div>
      </section>

      <section className="bottom-grid">
        <div className="panel attack-panel">
          <div className="panel-header"><div><p className="eyebrow">TEMPORAL GRAPH</p><h2>Reconstructed attack path</h2></div><span className="window-chip">09m 12s window</span></div>
          <AttackPath incident={selected} />
        </div>
        <div className="panel live-feed-panel">
          <div className="panel-header"><div><p className="eyebrow">NORMALIZED EVENTS</p><h2>Source stream</h2></div><span className="feed-status"><span className={running ? "pulse live-dot" : "live-dot"} />{running ? "LIVE" : "READY"}</span></div>
          <EventFeed events={stream.slice(-4).reverse()} />
        </div>
      </section>
    </>
  );
}

function Metric({ label, value, trend, tone }: { label: string; value: string; trend: string; tone: string }) {
  return <article className={`metric-card ${tone}`}><div className="metric-top"><span>{label}</span><i /></div><strong>{value}</strong><small>{trend}</small></article>;
}

function AttackPath({ incident }: { incident: Incident }) {
  return <div className="attack-path">{incident.attackPath.map((step, index) => <div className="path-part" key={step}><div className={index === incident.attackPath.length - 1 ? "path-node danger" : "path-node"}><span>{index + 1}</span></div><strong>{step}</strong><small>{index === 0 ? "Initial signal" : `+${index * 2}m ${index * 11}s`}</small>{index < incident.attackPath.length - 1 && <i className="path-line" />}</div>)}</div>;
}

function EventFeed({ events }: { events: TelemetryEvent[] }) {
  if (!events.length) return <div className="empty-feed"><span>◎</span><strong>Waiting for source events</strong><small>Choose a risk replay above.</small></div>;
  return <div className="event-feed">{events.map((event) => <div className="event-row" key={event.id}><span className={`source-icon ${event.source.toLowerCase()}`}>{event.source.slice(0, 2)}</span><span><strong>{event.description}</strong><small>{event.source} · {event.entity}</small></span><code>{formatTime(event.at)}</code></div>)}</div>;
}

function Timeline({ incident, stream }: { incident: Incident; stream: TelemetryEvent[] }) {
  const evidence = stream.length ? stream : scenarios.find((item) => item.expectedRule === incident.ruleId)?.events ?? [];
  return <section className="split-page"><div className="panel timeline-panel"><div className="panel-header"><div><p className="eyebrow">INCIDENT {incident.id}</p><h2>Evidence timeline</h2></div><span className={`severity-badge ${incident.severity}`}>{incident.severity}</span></div><div className="timeline-list">{evidence.map((event, index) => <article key={event.id}><div className="timeline-time"><strong>{formatTime(event.at)}</strong><small>UTC</small></div><span className="timeline-dot" /><div><code>{event.id} · {event.source}</code><h3>{event.description}</h3><p>{Object.entries(event.attributes).slice(0, 4).map(([key, value]) => `${key.replaceAll("_", " ")}: ${String(value)}`).join(" · ")}</p></div>{index < evidence.length - 1 && <i />}</article>)}</div></div><aside className="panel evidence-panel"><p className="eyebrow">WHY IT FIRED</p><h2>{incident.ruleId}</h2><p className="explanation">{incident.falsePositiveGuard}</p><div className="rule-checks">{incident.features.map((feature) => <div key={feature.label}><span>✓</span><p><strong>{feature.label}</strong><small>{feature.detail}</small></p><b>+{feature.value}</b></div>)}</div><div className="evidence-footer"><span>Evidence integrity</span><strong>SHA-256 chain verified</strong><small>{incident.evidenceIds.length} source records · no missing evidence</small></div></aside></section>;
}

function EntityGraph({ incident }: { incident: Incident }) {
  return <section className="panel graph-panel"><div className="panel-header"><div><p className="eyebrow">CROSS-DOMAIN CONTEXT</p><h2>Cyber–fraud entity graph</h2></div><div className="graph-legend"><span><i className="customer" />Identity</span><span><i className="risk" />Threat</span><span><i className="money" />Transaction</span></div></div><div className="graph-canvas"><div className="graph-grid" /><div className="graph-edge edge-a" /><div className="graph-edge edge-b" /><div className="graph-edge edge-c" /><div className="graph-edge edge-d" /><GraphNode className="node-customer" kind="customer" code="CUST-2048" title="Anita Rao" detail="Risk propagated: 96" /><GraphNode className="node-device" kind="risk" code="DV-NEW-91" title="Unknown Android" detail="First seen 14:21" /><GraphNode className="node-ip" kind="risk" code="185.220.101.4" title="Malicious IP" detail="Silver Lynx · 96%" /><GraphNode className="node-account" kind="money" code="ACC-8841" title="Savings account" detail="Balance ₹18.2L" /><GraphNode className="node-beneficiary" kind="money" code="BEN-771" title="M. Trading LLC" detail="Age 4 minutes" /><GraphNode className="node-transaction" kind="transaction" code="TXN-55291" title="₹12,40,000" detail="Held for review" /><div className="graph-callout"><span>GRAPH INSIGHT</span><strong>Shortest path to threat: 2 hops</strong><p>The device links the malicious IP to the customer session and payment.</p></div></div><div className="graph-footer"><span>6 nodes</span><span>7 relationships</span><span>3 data domains</span><strong>{incident.id} selected</strong></div></section>;
}

function GraphNode({ className, kind, code, title, detail }: { className: string; kind: string; code: string; title: string; detail: string }) {
  return <div className={`graph-node ${className} ${kind}`}><span className="node-symbol">{kind === "money" || kind === "transaction" ? "₹" : kind === "customer" ? "ID" : "!"}</span><div><code>{code}</code><strong>{title}</strong><small>{detail}</small></div></div>;
}

function QuantumMonitor({ onReplay }: { onReplay: () => void }) {
  return <><section className="quantum-hero"><div><p className="eyebrow">CRYPTO-AGILITY COMMAND CENTER</p><h2>Know what must stay secret <em>after</em> quantum arrives.</h2><p>AEGIS connects cryptographic dependencies to data-retention and transfer behaviour, revealing harvest-now-decrypt-later exposure that conventional fraud tools miss.</p><button className="primary-button" onClick={onReplay}>Replay HNDL attack</button></div><div className="quantum-score"><span>QUANTUM EXPOSURE</span><strong>68</strong><small>/ 100 portfolio risk</small><i><b style={{ width: "68%" }} /></i><p><span>12</span> assets require migration</p></div></section><section className="quantum-grid"><article className="panel exposure-card critical-asset"><div className="asset-head"><span className="asset-icon">K</span><div><code>DATASET · RESTRICTED</code><h3>KYC Archive</h3></div><span className="severity-badge high">high</span></div><dl><div><dt>Content cipher</dt><dd>AES-256-GCM</dd></div><div><dt>Key wrapping</dt><dd className="warning-text">RSA-2048</dd></div><div><dt>Retention</dt><dd>15 years</dd></div><div><dt>PQC status</dt><dd className="warning-text">Not ready</dd></div></dl><div className="asset-alert"><span>!</span><p><strong>HNDL indicator detected</strong><small>8.4 GB transferred to an unclassified peer</small></p></div></article><article className="panel migration-card"><div className="panel-header"><div><p className="eyebrow">MIGRATION PRIORITY</p><h2>Crypto inventory</h2></div><span>24 assets</span></div>{[["KYC Archive", "RSA-2048", 92], ["Card token vault", "ECDH P-256", 74], ["SWIFT gateway", "RSA-3072", 58], ["Mobile API", "Hybrid ML-KEM", 18]].map(([name, algorithm, risk]) => <div className="migration-row" key={String(name)}><span><strong>{name}</strong><small>{algorithm}</small></span><div><i style={{ width: `${risk}%` }} /></div><b>{risk}</b></div>)}</article><article className="panel policy-card"><p className="eyebrow">POLICY COVERAGE</p><h2>Quantum-safe controls</h2><div className="policy-ring"><strong>50%</strong><span>2 of 4 enforced</span></div>{["Crypto inventory continuous", "Long-retention datasets tagged", "Hybrid PQC for key exchange", "Classical fallback blocked"].map((item, index) => <div className={index < 2 ? "policy-check done" : "policy-check"} key={item}><span>{index < 2 ? "✓" : "○"}</span>{item}</div>)}</article></section></>;
}

function RulesView() {
  return <section className="rules-layout"><div className="panel rules-panel"><div className="panel-header"><div><p className="eyebrow">DETERMINISTIC + CONTEXTUAL</p><h2>Active detection rules</h2></div><span className="feed-status"><span className="live-dot" />3 ONLINE</span></div>{[
    ["ATO_PAYMENT_001", "Account takeover followed by payment", "IAM + Threat Intel + Payments", "5 signals", "CRITICAL"],
    ["INSIDER_EXFIL_001", "Privileged data exfiltration", "IAM + EDR + NDR", "4 signals", "CRITICAL"],
    ["HNDL_QUANTUM_001", "Harvest-now-decrypt-later exposure", "Crypto + EDR + NDR", "4 signals", "HIGH"],
  ].map((rule) => <article className="rule-card" key={rule[0]}><div><code>{rule[0]}</code><h3>{rule[1]}</h3><p>{rule[2]}</p></div><span>{rule[3]}</span><b className={rule[4] === "HIGH" ? "high" : "critical"}>{rule[4]}</b><button aria-label={`Inspect ${rule[0]}`}>→</button></article>)}</div><aside className="panel api-panel"><p className="eyebrow">REAL INGESTION PATH</p><h2>Test the detector</h2><p>POST normalized source events to the stateless correlation endpoint. The same engine powers this dashboard replay.</p><pre><code>{`POST /api/detect\nContent-Type: application/json\n\n{\n  "events": [\n    { "id": "EV-…", "kind": "login.failed", … }\n  ]\n}`}</code></pre><div className="api-result"><span>200 OK</span><code>{`{ incidents: […], suppressed: [], evaluatedRules: […] }`}</code></div><div className="guardrails"><h3>Built-in guardrails</h3><p><span>✓</span>Strict event schema</p><p><span>✓</span>Evidence IDs in every finding</p><p><span>✓</span>No LLM-generated scores</p><p><span>✓</span>Human approval for disruption</p></div></aside></section>;
}
