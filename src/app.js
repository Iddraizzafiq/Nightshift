"use strict";

(() => {
  const { parseLog, detectFindings, minuteBins, clock } = NightshiftEngine;
  const byId = id => document.getElementById(id);
  const command = byId("command");
  const dialog = byId("details");
  const caseSelect = byId("case-select");
  const utcDate = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric", timeZone: "UTC"
  });
  let activeCase;
  let events = [];
  let findings = [];
  let filter = null;
  const history = [];
  let historyIndex = 0;
  let draft = "";

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function reply(message = "", error = false) {
    const output = byId("reply");
    output.hidden = !message;
    output.classList.toggle("error", error);
    output.textContent = message;
  }

  function drawChart() {
    const bins = minuteBins(events);
    const peak = Math.max(1, ...bins.map(bin => bin.accepted + bin.denied));
    const buttons = bins.map(bin => {
      const button = element("button", "bin");
      button.type = "button";
      button.dataset.minute = bin.time;
      button.title = `${clock(bin.time)} UTC · ${bin.accepted} accepted, ${bin.denied} denied`;
      button.setAttribute("aria-label", button.title);
      for (const [status, style] of [["denied", "deny"], ["accepted", "accept"]]) {
        const bar = element("span", style);
        bar.style.height = `${100 * bin[status] / peak}%`;
        button.append(bar);
      }
      return button;
    });
    byId("chart").replaceChildren(...buttons);
    byId("y-max").textContent = peak;
    byId("axis-start").textContent = clock(events[0].time);
    byId("axis-end").textContent = clock(events[events.length - 1].time);
    byId("trace-date").textContent = `${utcDate.format(events[0].time)} · UTC`;
    const accepted = events.filter(event => event.status === "accepted").length;
    byId("accepted-count").textContent = accepted;
    byId("denied-count").textContent = events.length - accepted;
  }

  function drawFindings() {
    byId("finding-count").textContent = findings.length;
    const cards = findings.map(finding => {
      const button = element("button", "finding-card");
      button.type = "button";
      button.dataset.finding = finding.id;
      button.append(
        element("span", "finding-code", finding.id),
        element("span", "finding-title", finding.title),
        element("span", "finding-detail", finding.detail),
        element("span", "evidence-link", `View ${finding.evidence.length} events →`)
      );
      return button;
    });
    if (!cards.length) {
      cards.push(element("p", "no-findings",
        "Neither rule matched this case. Inspect the denied events to see how the retries were spaced."));
    }
    byId("findings-list").replaceChildren(...cards);
  }

  function filteredEvents() {
    if (!filter) return events;
    if (filter.kind === "finding") {
      return findings.find(item => item.id === filter.value).evidence;
    }
    if (filter.kind === "minute") {
      return events.filter(event => event.time >= filter.value && event.time < filter.value + 60_000);
    }
    return events.filter(event => event[filter.kind] === filter.value);
  }

  function setFilter(kind = null, value = null) {
    filter = kind ? { kind, value } : null;
    const rows = filteredEvents();
    const body = rows.map(event => {
      const row = element("tr");
      row.dataset.event = event.id;
      const idCell = element("td");
      const link = element("button", "event-link", event.id);
      link.type = "button";
      link.setAttribute("aria-label", `Inspect event ${event.id}`);
      idCell.append(link);
      const result = element("td");
      result.append(element("span", `outcome ${event.status}`, event.status));
      row.append(idCell, element("td", "", clock(event.time, true)), element("td", "", event.user),
        element("td", "", event.ip), element("td", "", event.host), result);
      return row;
    });
    byId("event-body").replaceChildren(...body);
    byId("table-scroll").scrollTop = 0;
    byId("empty-log").hidden = rows.length > 0;
    byId("event-count").textContent = rows.length;
    byId("log-summary").textContent = `${rows.length} of ${events.length} events`;
    byId("active-filter").hidden = !filter || kind === "status";
    let label = "";
    if (kind === "minute") label = `Minute · ${clock(value)} UTC`;
    else if (kind === "finding") label = `${value} · ${findings.find(item => item.id === value).title}`;
    else if (filter) label = `${kind} = ${value}`;
    byId("filter-label").textContent = label;

    for (const button of document.querySelectorAll("[data-status]")) {
      button.setAttribute("aria-pressed", filter ? kind === "status" && value === button.dataset.status : button.dataset.status === "all");
    }
    for (const button of byId("chart").children) {
      button.setAttribute("aria-pressed", kind === "minute" && value === Number(button.dataset.minute));
    }
    for (const button of document.querySelectorAll("[data-finding]")) {
      button.setAttribute("aria-pressed", kind === "finding" && value === button.dataset.finding);
    }
  }

  function openCase(caseFile) {
    activeCase = caseFile;
    events = parseLog(caseFile.log);
    findings = detectFindings(events);
    caseSelect.value = caseFile.key;
    byId("case-code").textContent = caseFile.code;
    byId("case-title").textContent = caseFile.title;
    byId("case-brief").textContent = caseFile.brief;
    drawChart();
    drawFindings();
    setFilter();
    reply();
  }

  function definitionList(items, className) {
    const list = element("dl", className);
    for (const [name, description] of items) {
      const line = element("div");
      line.append(element("dt", "", name), element("dd", "", description));
      list.append(line);
    }
    return list;
  }

  function openDialog(kicker, title, ...contents) {
    byId("dialog-kicker").textContent = kicker;
    byId("dialog-title").textContent = title;
    byId("dialog-body").replaceChildren(...contents);
    dialog.showModal();
  }

  function showEvent(event) {
    openDialog(`${activeCase.code} / ${event.id}`, "Event record",
      definitionList([
        ["Time (UTC)", `${utcDate.format(event.time)} · ${clock(event.time, true)}`],
        ["Account", event.user], ["Source IP", event.ip], ["Host", event.host], ["Result", event.status]
      ], "fields"),
      element("p", "raw-title", "Original log line"), element("pre", "", event.raw)
    );
  }

  function showHelp() {
    openDialog("NIGHTSHIFT / CONSOLE", "Command reference",
      element("p", "dialog-note", "Each filter replaces the current one. Press / to focus the console and ↑ or ↓ to recall a command."),
      definitionList([
        ["all", "Show every event in the active case."],
        ["user <account>", "Filter by account name."],
        ["ip <address>", "Filter by source address."],
        ["host <name>", "Filter by machine name."],
        ["status <result>", "Use accepted or denied."],
        ["finding <id>", "Show the evidence for a finding."],
        ["event <id>", "Inspect an original log line."],
        ["case <key>", `Open a case: ${NightshiftCases.map(item => item.key).join(" or ")}.`],
        ["help", "Open this reference."]
      ], "commands")
    );
  }

  function run(input) {
    const [verb, value, ...extra] = input.trim().toLowerCase().split(/\s+/);
    if (extra.length) return reply("Use one command and one value at a time. Type help for examples.", true);
    if (verb === "help" && !value) {
      reply();
      showHelp();
      return;
    }
    if (verb === "all" && !value) {
      setFilter();
      return reply(`Showing all ${events.length} events.`);
    }
    if (verb === "case") {
      const next = NightshiftCases.find(item => item.key === value);
      if (!next) return reply(`Choose a case: ${NightshiftCases.map(item => item.key).join(", ")}.`, true);
      openCase(next);
      return reply(`Opened ${next.code} · ${next.title}.`);
    }
    if (verb === "event" || verb === "finding") {
      const id = (value || "").toUpperCase();
      const record = (verb === "event" ? events : findings).find(item => item.id === id);
      if (!record) return reply(`Unknown ${verb} ID in this case. Use an ID from the ${verb === "event" ? "event log" : "findings list"}.`, true);
      if (verb === "event") {
        reply();
        showEvent(record);
      } else {
        setFilter("finding", id);
        reply(`${id} · ${record.evidence.length} evidence records.`);
      }
      return;
    }
    if (["user", "ip", "host", "status"].includes(verb)) {
      if (!value) return reply(`Enter a value after ${verb}.`, true);
      if (verb === "status" && !["accepted", "denied"].includes(value)) {
        return reply("Use status accepted or status denied.", true);
      }
      setFilter(verb, value);
      return reply(`${byId("log-summary").textContent} · ${verb} = ${value}`);
    }
    reply("Unknown command. Type help to see the command reference.", true);
  }

  for (const caseFile of NightshiftCases) caseSelect.add(new Option(caseFile.title, caseFile.key));
  caseSelect.addEventListener("change", () => openCase(NightshiftCases.find(item => item.key === caseSelect.value)));
  byId("help-button").addEventListener("click", showHelp);
  byId("close-dialog").addEventListener("click", () => dialog.close());
  byId("reset-filter").addEventListener("click", () => { setFilter(); reply(); });
  document.querySelector(".segments").addEventListener("click", event => {
    const button = event.target.closest("[data-status]");
    if (!button) return;
    if (button.dataset.status === "all") setFilter();
    else setFilter("status", button.dataset.status);
    reply();
  });
  byId("chart").addEventListener("click", event => {
    const button = event.target.closest("[data-minute]");
    if (button) {
      setFilter("minute", Number(button.dataset.minute));
      reply(`${clock(Number(button.dataset.minute))} UTC · ${byId("log-summary").textContent}.`);
    }
  });
  byId("findings-list").addEventListener("click", event => {
    const button = event.target.closest("[data-finding]");
    if (button) {
      setFilter("finding", button.dataset.finding);
      reply(`${button.dataset.finding} · showing ${byId("event-count").textContent} evidence records.`);
    }
  });
  byId("event-body").addEventListener("click", event => {
    const row = event.target.closest("[data-event]");
    if (row) showEvent(events.find(item => item.id === row.dataset.event));
  });
  byId("command-form").addEventListener("submit", event => {
    event.preventDefault();
    const input = command.value.trim();
    if (!input) { command.focus(); return; }
    history.push(input);
    historyIndex = history.length;
    draft = "";
    command.value = "";
    command.focus();
    run(input);
  });
  command.addEventListener("keydown", event => {
    if (!history.length || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    if (historyIndex === history.length) draft = command.value;
    const direction = event.key === "ArrowUp" ? -1 : 1;
    historyIndex = Math.max(0, Math.min(history.length, historyIndex + direction));
    command.value = historyIndex === history.length ? draft : history[historyIndex];
    command.setSelectionRange(command.value.length, command.value.length);
  });
  document.addEventListener("keydown", event => {
    if (dialog.open || event.ctrlKey || event.altKey || event.metaKey ||
        event.target.closest("input, textarea, select, [contenteditable='true']")) return;
    if (event.key === "/") { event.preventDefault(); command.focus(); }
    if (event.key === "?") { event.preventDefault(); showHelp(); }
  });

  openCase(NightshiftCases[0]);
})();
