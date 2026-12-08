"use strict";

const NightshiftCases = [
  {
    key: "midnight",
    code: "NS-01",
    title: "After midnight",
    brief: "A deployment account signed in shortly after midnight. Trace its retries on relay-01, then inspect the activity on atlas-02.",
    log: `2026-05-18T00:40:05Z relay-01 mira 192.0.2.14 accepted
2026-05-18T00:41:08Z atlas-02 backup 192.0.2.90 accepted
2026-05-18T00:42:07Z relay-01 lin 192.0.2.27 accepted
2026-05-18T00:43:02Z relay-01 deploy 203.0.113.42 denied
2026-05-18T00:43:26Z relay-01 deploy 203.0.113.42 denied
2026-05-18T00:44:06Z relay-01 deploy 203.0.113.42 denied
2026-05-18T00:44:18Z atlas-02 backup 192.0.2.90 accepted
2026-05-18T00:44:51Z relay-01 deploy 203.0.113.42 accepted
2026-05-18T00:45:12Z relay-01 mira 192.0.2.14 accepted
2026-05-18T00:46:43Z atlas-02 noa 192.0.2.31 denied
2026-05-18T00:47:09Z atlas-02 noa 192.0.2.31 accepted
2026-05-18T00:48:22Z relay-01 lin 192.0.2.27 accepted
2026-05-18T00:49:10Z atlas-02 guest 198.51.100.72 denied
2026-05-18T00:49:48Z atlas-02 ops 198.51.100.72 denied
2026-05-18T00:50:26Z atlas-02 archive 198.51.100.72 denied
2026-05-18T00:51:17Z atlas-02 backup 192.0.2.90 accepted
2026-05-18T00:52:41Z relay-01 mira 192.0.2.14 accepted
2026-05-18T00:54:12Z atlas-02 noa 192.0.2.31 accepted
2026-05-18T00:55:30Z relay-01 lin 192.0.2.27 accepted
2026-05-18T00:57:11Z atlas-02 backup 192.0.2.90 accepted`
  },
  {
    key: "handoff",
    code: "NS-02",
    title: "Morning handoff",
    brief: "The morning crew is signing in. Compare the account, source and host on each retry to see how an ordinary shift looks.",
    log: `2026-05-18T06:50:04Z kiln-01 kit 192.0.2.15 accepted
2026-05-18T06:51:12Z kiln-01 robin 198.51.100.8 denied
2026-05-18T06:51:38Z kiln-01 robin 198.51.100.8 accepted
2026-05-18T06:52:26Z spool-02 sync 192.0.2.60 accepted
2026-05-18T06:53:03Z spool-02 pat 203.0.113.11 denied
2026-05-18T06:53:52Z kiln-01 pat 203.0.113.11 denied
2026-05-18T06:54:10Z kiln-01 pat 203.0.113.11 accepted
2026-05-18T06:56:40Z spool-02 pat 203.0.113.11 accepted
2026-05-18T06:57:32Z spool-02 kit 192.0.2.15 accepted
2026-05-18T07:00:14Z kiln-01 robin 198.51.100.8 accepted
2026-05-18T07:01:23Z spool-02 sync 192.0.2.60 accepted
2026-05-18T07:03:10Z kiln-01 kit 192.0.2.15 accepted`
  }
];

if (typeof module !== "undefined" && module.exports) module.exports = NightshiftCases;
