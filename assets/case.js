/* Read a case JSON the visitor already copied from their own signed-in USCIS account.
   The file stays in the browser. This page does not request the case. */
(function () {
  const CODES = {
    IAF: ["Case accepted", "received"],
    IAA: ["Case accepted", "received"],
    FTA0: ["Fingerprint fee received", "received"],
    FTA1: ["Biometrics appointment", "biometrics"],
    FT0: ["Officer review started", "processing"],
    TA: ["In review", "processing"],
    FS: ["Adjudication hold", "hold"],
    KA: ["Supervisory hold", "hold"],
    IKA: ["Request for evidence ordered", "rfe"],
    FBA: ["Request for evidence ordered", "rfe"],
    FBB: ["Additional evidence requested", "rfe"],
    IK: ["Request for evidence sent", "rfe"],
    HA: ["Evidence response received", "rfe"],
    FE: ["Notice of intent to deny ordered", "adverse"],
    II: ["Notice of intent to deny sent", "adverse"],
    EA: ["Denial notice ordered", "adverse"],
    IFA: ["Denial notice sent", "adverse"],
    DA: ["Approval notice ordered", "approved"],
    DH: ["Approved on a service motion", "approved"],
    H008: ["Case approved", "approved"],
    IEA: ["Approval notice sent", "approved"],
    IEE: ["Approval letter emailed", "approved"],
    IEC: ["Welcome notice sent", "approved"],
    LAA: ["Card sent to production", "card"],
    LDA: ["Card produced", "card"],
    LEA: ["Card mailed", "card"],
    EX: ["Case closed in the system", "closed"]
  };

  function text(node, value) {
    if (node) node.textContent = value;
  }

  function pickDate(value) {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function showDate(value) {
    const date = pickDate(value);
    if (!date) return "—";
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  }

  function daysBetween(start, end) {
    const a = pickDate(start);
    const b = end instanceof Date ? end : pickDate(end);
    if (!a || !b) return null;
    return Math.max(0, Math.round((b - a) / 86400000));
  }

  function eventTime(ev) {
    return ev.createdAtTimestamp || ev.eventTimestamp || ev.timestamp || ev.date || ev.updatedAt || "";
  }

  function eventLabel(ev) {
    const code = String(ev.eventCode || ev.code || "").trim();
    const fromFile = ev.eventDescription || ev.description || ev.eventText || "";
    const known = CODES[code];
    return {
      code: code || "Event",
      name: fromFile || (known ? known[0] : "Event recorded by USCIS"),
      kind: known ? known[1] : "event"
    };
  }

  function analyze(raw) {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    const data = parsed && parsed.data && typeof parsed.data === "object" ? parsed.data : parsed;
    if (!data || typeof data !== "object") throw new Error("That text is not a case object.");
    if (!data.receiptNumber && !data.formType && !data.events) {
      throw new Error("This does not look like a USCIS case file. It needs a receipt number, a form type, or an events list.");
    }
    const events = Array.isArray(data.events) ? data.events.slice() : [];
    events.sort(function (a, b) {
      return (pickDate(eventTime(a)) || 0) - (pickDate(eventTime(b)) || 0);
    });
    const labels = events.map(eventLabel);
    const kinds = labels.map(function (item) { return item.kind; });
    const submitted = data.submissionTimestamp || data.submissionDate || data.submittedDate || "";
    const updated = data.updatedAtTimestamp || data.updatedAt || data.modifiedDate || "";
    const statusText = data.currentCaseStatusTextEn || data.current_case_status_text_en || data.currentStatus || data.status || "";
    const flags = [];
    if (kinds.indexOf("approved") !== -1) flags.push("The file includes an approval event.");
    if (kinds.indexOf("card") !== -1) flags.push("The file includes a card-production event.");
    if (kinds.indexOf("rfe") !== -1) flags.push("The file includes a request for evidence.");
    if (kinds.indexOf("adverse") !== -1) flags.push("The file includes a denial or intent-to-deny event.");
    if (kinds.indexOf("hold") !== -1) flags.push("The file includes a hold.");
    const interview = events.some(function (ev) {
      return /interview/i.test(JSON.stringify(ev));
    });
    if (!interview) flags.push("No event in this file is labeled as an interview.");
    const notices = Array.isArray(data.notices) ? data.notices : [];
    return { data: data, events: events, labels: labels, submitted: submitted, updated: updated, statusText: statusText, flags: flags, notices: notices };
  }

  function render(result) {
    const data = result.data;
    const output = document.getElementById("case-output");
    const empty = document.getElementById("case-empty");
    output.hidden = false;
    empty.hidden = true;
    text(document.getElementById("case-receipt"), data.receiptNumber || "Receipt not in the file");
    text(document.getElementById("case-form"), [data.formType, data.formName].filter(Boolean).join(" · ") || "Form not in the file");
    text(document.getElementById("case-status"), result.statusText || (result.labels.length ? result.labels[result.labels.length - 1].name : "No status text in the file"));
    const filed = daysBetween(result.submitted, result.updated || new Date());
    text(document.getElementById("case-days"), filed == null ? "—" : String(filed));
    text(document.getElementById("case-filed"), showDate(result.submitted));
    text(document.getElementById("case-updated"), showDate(result.updated));
    const list = document.getElementById("case-timeline");
    list.replaceChildren();
    if (!result.events.length) {
      const li = document.createElement("li");
      li.textContent = "This file has no events list.";
      list.appendChild(li);
    }
    result.events.forEach(function (ev, i) {
      const info = result.labels[i];
      const li = document.createElement("li");
      const name = document.createElement("b");
      name.textContent = info.name;
      const meta = document.createElement("span");
      meta.textContent = info.code + " · " + showDate(eventTime(ev));
      li.append(name, meta);
      list.appendChild(li);
    });
    const notes = document.getElementById("case-flags");
    notes.replaceChildren();
    result.flags.forEach(function (line) {
      const li = document.createElement("li");
      li.textContent = line;
      notes.appendChild(li);
    });
    const noticeBox = document.getElementById("case-notices");
    noticeBox.replaceChildren();
    if (!result.notices.length) {
      noticeBox.textContent = "No notices array in this file.";
    } else {
      result.notices.forEach(function (notice) {
        const p = document.createElement("p");
        p.textContent = notice.noticeDescription || notice.description || notice.noticeType || JSON.stringify(notice);
        noticeBox.appendChild(p);
      });
    }
  }

  function showError(message) {
    const bar = document.getElementById("case-error");
    bar.hidden = !message;
    bar.textContent = message || "";
  }

  if (typeof document !== "undefined") {
    const start = function () {
    const chosen = document.getElementById("using-choice");
    if (chosen) {
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem("opendates-priority") || "{}") || {}; } catch (err) { saved = {}; }
      const q = new URLSearchParams(location.search);
      if (q.get("category")) saved.category = q.get("category");
      if (q.get("country")) saved.country = q.get("country");
      if (q.get("pd")) saved.pd = q.get("pd");
      try {
        const names = { eb1: "EB-1", eb2: "EB-2", eb3: "EB-3", ew: "Other Workers" };
        const places = { row: "Other Countries and Regions", china: "China-mainland born", india: "India", mexico: "Mexico", philippines: "Philippines" };
        if (saved && (saved.pd || names[saved.category] || places[saved.country])) {
          const bits = [];
          if (names[saved.category]) bits.push(names[saved.category]);
          if (/^\d{4}-\d{2}-\d{2}$/.test(saved.pd || "")) {
            const shown = new Date(saved.pd + "T00:00:00");
            bits.push("priority date " + (Number.isNaN(shown.getTime()) ? saved.pd : shown.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })));
          }
          if (places[saved.country]) bits.push(places[saved.country]);
          if (bits.length) chosen.textContent = "From the first page: " + bits.join(" · ");
        }
      } catch (err) { /* no saved choice */ }
    }
    const input = document.getElementById("case-json");
    const receipt = document.getElementById("receipt");
    if (!input) return;
    document.getElementById("analyze").addEventListener("click", function () {
      showError("");
      try {
        render(analyze(input.value.trim()));
      } catch (err) {
        showError(err && err.message ? err.message : "That file could not be read.");
      }
    });
    document.getElementById("open-api").addEventListener("click", function () {
      const number = receipt.value.trim().toUpperCase();
      if (!/^[A-Z]{3}\d{10}$/.test(number)) {
        showError("A receipt number is three letters and ten digits, such as IOE0912345678.");
        return;
      }
      showError("");
      window.open("https://my.uscis.gov/account/case-service/api/cases/" + number, "_blank", "noopener");
    });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }

  if (typeof module === "object" && module.exports) module.exports = { analyze: analyze };
})();
