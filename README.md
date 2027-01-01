# Nightshift

**[Open the investigation console](https://iddraizzafiq.github.io/Nightshift/)**

Practice reviewing authentication logs in ten fictional cases. Trace a finding to individual events, bookmark the evidence and decide whether to escalate, verify or close the case. Nightshift runs locally in the browser with no sign-in, tracking or external services.

## First investigation

1. Select **After midnight** from Case files and open **Sign-in after retries**.
2. Inspect event **E08**. Compare its account, source and host with the preceding denials. Bookmark the records that support your conclusion.
3. Return to Findings. Check whether the activity on the second host involves the same source.
4. Open **Case report**, select a decision and explain the next step. Submit for feedback. You can revise your answer or save a copy using JSON or Print / PDF.

Decisions earn 50 points. Evidence earns up to 50 using the F1 score against the case's reference set, so both missing and unrelated records matter. Notes are not automatically graded. A matching pattern is a lead, not proof of malicious activity.

## Controls

- Click a time interval to filter events. Replay advances through recorded events at a selected rate, not wall-clock speed.
- Search with words or combine fields, for example `user:deploy status:accepted`.
- Press **/** for the command console. Try `finding F01`, `event E08`, `user deploy host relay-01`, `ip 192.0.2.14`, `status denied`, `case handoff`, `all` or `help`. Use ↑ and ↓ for history.
- The base rules flag a successful login following at least three denials in five minutes for the same account, IP and host, and denials for three distinct accounts from one IP on one host within two minutes. Scenario policies can also flag retired accounts, unexpected addresses and out-of-scope hosts.

## Data and privacy

Bundled-case progress is saved in this browser's local storage when available. Reset a draft from its report. To reset a submitted case choose Revise first. Use fictional data only. Exported files include analyst notes and selected raw records.

Import a sanitized flat CSV or JSON array of objects with fields `stamp,host,user,ip,status`. Use whole-second UTC timestamps and accepted or denied results. Up to 1,000 events within 24 hours and 500 KB. Use simple fields without embedded delimiters. Imports are held in memory until replaced or reloaded, use only the base rules and have no answer key.

## Run and test

Open index.html directly or serve the repository with `python -m http.server 8080`. No build or third-party packages are needed. For the automated checks run `node --test tests/*.cjs` with Node.js 18 or later. GitHub Pages serves the repository root on main.
