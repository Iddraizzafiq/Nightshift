"use strict";

const NightshiftEngine = (() => {
  const minuteMs = 60_000;

  function parseLog(text) {
    const events = [];
    for (const [index, raw] of text.split(/\r?\n/).entries()) {
      const line = raw.trim();
      if (!line) continue;
      const fields = line.split(/\s+/);
      const [stamp, host, user, ip, status] = fields;
      const time = Date.parse(stamp);
      if (fields.length !== 5 || !["accepted", "denied"].includes(status) ||
          !Number.isFinite(time) || new Date(time).toISOString().replace(".000Z", "Z") !== stamp) {
        throw new Error(`Invalid log record on line ${index + 1}`);
      }
      const id = `E${String(events.length + 1).padStart(2, "0")}`;
      events.push({ id, stamp, time, host, user, ip, status, raw: line });
    }
    return events.sort((a, b) => a.time - b.time);
  }

  // Both ends of each time window are inclusive. A success resets that account's retry history.
  function detectFindings(events) {
    const accountFailures = new Map();
    const sourceFailures = new Map();
    const findings = [];

    function record(kind, title, detail, evidence) {
      const id = `F${String(findings.length + 1).padStart(2, "0")}`;
      findings.push({ id, kind, title, detail, evidence });
    }

    for (const event of events) {
      const { host, user, ip, status, time } = event;
      const source = `${host} ${ip}`;
      const account = `${source} ${user}`;
      const retries = (accountFailures.get(account) || []).filter(e => time - e.time <= 5 * minuteMs);

      if (status === "accepted") {
        if (retries.length >= 3) {
          record("retry", "Sign-in after retries",
            `${user} signed in to ${host} after ${retries.length} denials from ${ip}.`,
            [...retries, event]);
        }
        accountFailures.delete(account);
        continue;
      }

      retries.push(event);
      accountFailures.set(account, retries);

      const recent = (sourceFailures.get(source) || []).filter(e => time - e.time <= 2 * minuteMs);
      const users = new Set(recent.map(e => e.user));
      const wasBelowThreshold = users.size < 3;
      users.add(user);
      recent.push(event);
      sourceFailures.set(source, recent);
      // Emit once when the rolling window reaches three accounts.
      if (wasBelowThreshold && users.size >= 3) {
        record("spread", "One source, several accounts",
          `${ip} tried ${[...users].join(", ")} on ${host} within two minutes.`, recent.slice());
      }
    }
    return findings;
  }

  function minuteBins(events) {
    if (!events.length) return [];
    const first = Math.floor(events[0].time / minuteMs);
    const last = Math.floor(events[events.length - 1].time / minuteMs);
    const bins = Array.from({ length: last - first + 1 }, (_, i) =>
      ({ time: (first + i) * minuteMs, accepted: 0, denied: 0 }));
    for (const event of events) {
      bins[Math.floor(event.time / minuteMs) - first][event.status]++;
    }
    return bins;
  }

  function clock(time, seconds = false) {
    return new Date(time).toISOString().slice(11, seconds ? 19 : 16);
  }

  return { parseLog, detectFindings, minuteBins, clock };
})();

if (typeof module !== "undefined" && module.exports) module.exports = NightshiftEngine;
