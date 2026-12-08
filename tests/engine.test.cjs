const test = require("node:test");
const assert = require("node:assert/strict");
const cases = require("../src/cases.js");
const { parseLog, detectFindings, minuteBins, clock } = require("../src/engine.js");

function line(seconds, status = "denied", user = "mira", ip = "192.0.2.1", host = "relay-01") {
  const stamp = new Date(Date.UTC(2026, 4, 18) + seconds * 1000).toISOString().replace(".000Z", "Z");
  return [stamp, host, user, ip, status].join(" ");
}

const findingsFor = lines => detectFindings(parseLog(lines.join("\n")));
const evidenceIds = finding => finding.evidence.map(event => event.id);

test("the midnight case links both findings to the original evidence", () => {
  const events = parseLog(cases[0].log);
  assert.equal(events.length, 20);
  assert.equal(events.filter(e => e.status === "denied").length, 7);
  const findings = detectFindings(events);
  assert.deepEqual(findings.map(f => [f.id, f.kind, evidenceIds(f)]), [
    ["F01", "retry", ["E04", "E05", "E06", "E08"]],
    ["F02", "spread", ["E13", "E14", "E15"]]
  ]);
  assert.equal(findings[0].evidence[3].raw, cases[0].log.split("\n")[7]);
});

test("the morning case includes denied sign-ins without matching either rule", () => {
  const events = parseLog(cases[1].log);
  assert.equal(events.length, 12);
  assert.equal(events.filter(e => e.status === "denied").length, 3);
  assert.deepEqual(detectFindings(events), []);
});

test("records sort chronologically and keep their original IDs, including timestamp ties", () => {
  const records = [line(30), line(0), line(30, "accepted")];
  const events = parseLog(records.join("\r\n\r\n"));
  assert.deepEqual(events.map(e => e.id), ["E02", "E01", "E03"]);
  assert.equal(events[0].raw, records[1]);
  assert.deepEqual(parseLog("   "), []);
});

test("invalid dates, statuses and field counts identify the source line", () => {
  for (const bad of [line(1, "maybe"), line(1).replace("05-18", "02-31"), line(1) + " extra", "wrong"]) {
    assert.throws(() => parseLog(line(0) + "\n" + bad), /line 2/);
  }
});

test("a success includes the five-minute boundary and clears earlier retries", () => {
  const first = [line(0), line(1), line(2)];
  assert.equal(findingsFor([...first, line(300, "accepted")]).length, 1);
  assert.equal(findingsFor([...first, line(301, "accepted")]).length, 0);
  const withReset = [...first, line(3, "accepted"), line(4), line(5), line(6, "accepted")];
  assert.deepEqual(findingsFor(withReset).map(evidenceIds), [["E01", "E02", "E03", "E04"]]);
});

test("retries remain separate by account, source address and host", () => {
  const first = [line(0), line(1), line(2)];
  for (const success of [
    line(3, "accepted", "lin"),
    line(3, "accepted", "mira", "192.0.2.9"),
    line(3, "accepted", "mira", "192.0.2.1", "atlas-02")
  ]) assert.deepEqual(findingsFor([...first, success]), []);
});

test("the account-spread rule uses distinct accounts and an inclusive two-minute window", () => {
  const first = [line(0, "denied", "a"), line(10, "denied", "b")];
  assert.equal(findingsFor([...first, line(120, "denied", "c")]).length, 1);
  assert.deepEqual(findingsFor([...first, line(121, "denied", "c")]), []);
  assert.deepEqual(findingsFor([...first, line(11, "denied", "a")]), []);
  assert.deepEqual(findingsFor([...first, line(11, "denied", "c", "192.0.2.2")]), []);
  assert.deepEqual(findingsFor([...first, line(11, "denied", "c", "192.0.2.1", "atlas-02")]), []);
});

test("a continuous account spread alerts once and can re-arm for a later burst", () => {
  const lines = [[0, "a"], [10, "b"], [20, "c"], [21, "d"], [200, "d"], [201, "e"], [202, "f"]]
    .map(([second, user]) => line(second, "denied", user));
  assert.deepEqual(findingsFor(lines).map(evidenceIds), [
    ["E01", "E02", "E03"], ["E05", "E06", "E07"]
  ]);
});

test("minute bins count both outcomes and retain empty minutes across midnight", () => {
  const events = parseLog([line(86399), line(86520), line(86521, "accepted")].join("\n"));
  assert.deepEqual(minuteBins(events).map(b => [clock(b.time), b.accepted, b.denied]), [
    ["23:59", 0, 1], ["00:00", 0, 0], ["00:01", 0, 0], ["00:02", 1, 1]
  ]);
  assert.deepEqual(minuteBins([]), []);
});
