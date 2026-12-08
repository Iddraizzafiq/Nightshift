# Nightshift

A small offline terminal for investigating fictional login logs. Pick a case, follow a finding, and inspect the original records that triggered it.

![Case excerpt for finding F01. The deploy account had three denials on relay-01, then signed in at 00:44:51 UTC.](docs/case-preview.png)

## Open the console

Download the repository with **Code → Download ZIP**, extract the folder, and open **index.html** in a modern browser. Everything runs locally. The project uses plain HTML, CSS and JavaScript and has no installation step.

## Try a case

Open **After midnight** and type `finding F01`. Four records appear. Three denied attempts and a successful sign-in share an account, source address and host. Type `event E08` to inspect the accepted sign-in and its original log line.

| Command | What it shows |
| --- | --- |
| `user deploy` | All attempts for the deploy account |
| `ip 198.51.100.72` | Attempts from one source address |
| `host atlas-02` | Activity on one machine |
| `status denied` | Denied attempts in the current case |
| `finding F02` | The records behind the second finding in After midnight |
| `case handoff` | A morning shift where neither rule matches |
| `all` | The full log for the active case |
| `help` | The command reference |

Click a minute in the chart to filter the log, or select an event ID to see the raw record. Press **/** to focus the command line and **↑** or **↓** to recall a command. Each filter replaces the previous one.

## How the findings work

| Finding | Rule |
| --- | --- |
| Sign-in after retries | A successful sign-in follows at least three denials for the same account, source IP and host in the preceding five minutes. A success resets that group's retry history. |
| One source, several accounts | Denials for at least three distinct accounts share a source IP and host within two minutes. The finding captures the first qualifying window and can trigger again after the window drops below three accounts. |

Both rules include events exactly on the time boundary. A finding identifies a pattern for review. The two case files are fictional, and the console works entirely with the bundled records.

## Check the rules

With Node.js 18 or later, run this from the project folder.

```sh
node --test tests/engine.test.cjs
```

The case records are in [src/cases.js](src/cases.js). The parser, time buckets and finding rules are in [src/engine.js](src/engine.js).
