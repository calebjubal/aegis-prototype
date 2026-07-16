import { NextResponse } from "next/server";
import { detect, type TelemetryEvent } from "../../lib/detection";

const allowedKinds = new Set([
  "login.failed", "login.succeeded", "beneficiary.created", "transaction.requested",
  "threat_intel.matched", "privilege.elevated", "dataset.accessed", "archive.exported",
  "network.egress", "crypto.asset_observed", "user.verified",
]);

function isEvent(value: unknown): value is TelemetryEvent {
  if (!value || typeof value !== "object") return false;
  const event = value as Partial<TelemetryEvent>;
  return typeof event.id === "string" && typeof event.kind === "string" && allowedKinds.has(event.kind)
    && typeof event.at === "string" && typeof event.source === "string" && typeof event.entity === "string"
    && typeof event.description === "string" && Boolean(event.attributes) && typeof event.attributes === "object";
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { events?: unknown };
    if (!Array.isArray(body.events) || !body.events.every(isEvent)) {
      return NextResponse.json({ error: "events must be an array of normalized AEGIS telemetry events" }, { status: 400 });
    }
    if (body.events.length > 500) {
      return NextResponse.json({ error: "a detection window accepts at most 500 events" }, { status: 413 });
    }
    return NextResponse.json({ windowSize: body.events.length, ...detect(body.events) });
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
}

export async function GET() {
  return NextResponse.json({ service: "aegis-correlation", status: "healthy", rulesOnline: 3, mode: "deterministic-prototype" });
}
