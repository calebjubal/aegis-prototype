import assert from "node:assert/strict";
import test from "node:test";
import { detect, scenarios } from "../app/lib/detection.ts";

for (const scenario of scenarios.filter((item) => item.expectedRule)) {
  test(`${scenario.id} replay fires ${scenario.expectedRule}`, () => {
    const result = detect(scenario.events);
    assert.equal(result.incidents.length, 1);
    assert.equal(result.incidents[0].ruleId, scenario.expectedRule);
    assert.ok(result.incidents[0].evidenceIds.length >= 3);
    assert.ok(result.incidents[0].score >= 80);
  });
}

test("benign variance is suppressed without an incident", () => {
  const scenario = scenarios.find((item) => item.id === "benign");
  const result = detect(scenario.events);
  assert.equal(result.incidents.length, 0);
  assert.equal(result.suppressed.length, 1);
});

test("partial account-takeover sequence cannot trigger", () => {
  const scenario = scenarios.find((item) => item.id === "ato");
  const result = detect(scenario.events.filter((event) => event.kind !== "threat_intel.matched"));
  assert.equal(result.incidents.length, 0);
});

test("quantum weakness without suspicious transfer cannot trigger HNDL", () => {
  const scenario = scenarios.find((item) => item.id === "quantum");
  const result = detect(scenario.events.filter((event) => event.kind !== "network.egress"));
  assert.equal(result.incidents.length, 0);
});
