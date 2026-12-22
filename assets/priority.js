/* Priority-date checker.
   Table B and the chart USCIS designated come from the USCIS filing-charts pages.
   Table A is the Visa Bulletin final action date. The December 2026 USCIS page
   reprints Dates for Filing only, so Refresh updates Table A only when that page
   actually includes a Final Action employment table. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.OpenDates = api;
  if (typeof document !== "undefined") {
    const start = function () {
      if (document.getElementById("case")) api.mount();
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const CHARTS = "https://www.uscis.gov/green-card/green-card-processes-and-procedures/visa-availability-priority-dates/adjustment-of-status-filing-charts-from-the-visa-bulletin";
  const READER = "https://r.jina.ai/";
  const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MON3 = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
  const COL = { row: 0, china: 1, india: 2, mexico: 3, philippines: 4 };
  const CAT = {
    eb1: "EB-1",
    eb2: "EB-2 advanced degree professionals",
    eb3: "EB-3",
    ew: "Other Workers"
  };
  const COUNTRY = {
    row: "Other Countries and Regions",
    china: "China-mainland born",
    india: "India",
    mexico: "Mexico",
    philippines: "Philippines"
  };
  const RELEASED = { "December 2026": "2026-11-27", "January 2027": "2026-12-22" };
  const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const DEC_A = {
    eb1: ["C", "2023-08-01", "2023-02-01", "C", "C"],
    eb2: ["2025-04-01", "2021-10-01", "2013-11-01", "2025-04-01", "2025-04-01"],
    eb3: ["2024-06-15", "2022-01-22", "2014-01-22", "2024-06-15", "2023-08-15"],
    ew: ["2022-06-01", "2019-10-01", "2014-01-22", "2022-06-01", "2022-01-01"]
  };
  const DEC_B = {
    eb1: ["C", "2024-07-01", "2024-07-01", "C", "C"],
    eb2: ["2026-03-15", "2023-01-01", "2015-01-15", "2026-03-15", "2026-03-15"],
    eb3: ["2024-08-01", "2024-04-01", "2015-01-15", "2024-08-01", "2024-01-01"],
    ew: ["2022-07-01", "2020-10-01", "2015-01-15", "2022-07-01", "2022-06-01"]
  };
  const JAN_A = {
    eb1: ["C", "2023-10-01", "2023-06-01", "C", "C"],
    eb2: ["2026-01-01", "2022-04-01", "2014-03-01", "2026-01-01", "2026-01-01"],
    eb3: ["2024-08-15", "2023-06-22", "2014-05-22", "2024-08-15", "2023-11-15"],
    ew: ["2022-06-01", "2019-10-01", "2014-05-22", "2022-06-01", "2022-01-01"]
  };
  const JAN_B = {
    eb1: ["C", "2024-07-01", "2024-07-01", "C", "C"],
    eb2: ["2026-08-15", "2023-01-01", "2015-01-15", "2026-08-15", "2026-08-15"],
    eb3: ["2024-11-01", "2024-04-01", "2015-01-15", "2024-11-01", "2024-01-01"],
    ew: ["2022-09-01", "2020-10-01", "2015-01-15", "2022-09-01", "2022-06-01"]
  };

  function clone(rows) {
    return {
      eb1: rows.eb1.slice(),
      eb2: rows.eb2.slice(),
      eb3: rows.eb3.slice(),
      ew: rows.ew.slice()
    };
  }

  function seed() {
    return {
      month: "January 2027",
      released: "2026-12-22",
      chart: "B",
      uscisMonth: "December 2026",
      uscisChart: "B",
      page: CHARTS,
      charts: CHARTS,
      bulletin: "https://travel.state.gov/content/travel/en/legal/visa-law0/visa-bulletin/2027/visa-bulletin-for-january-2027.html",
      live: true,
      A: { rows: clone(JAN_A), previous: clone(DEC_A), live: true },
      B: { rows: clone(JAN_B), previous: clone(DEC_B), live: true }
    };
  }

  function parseCell(raw) {
    const s = String(raw || "").trim().toUpperCase().replace(/\s+/g, "");
    if (s === "C") return "C";
    if (s === "U") return "U";
    const m = s.match(/^(\d{2})([A-Z]{3})(\d{2})$/);
    if (!m || !MON3[m[2]]) return null;
    const year = 2000 + Number(m[3]);
    return year + "-" + String(MON3[m[2]]).padStart(2, "0") + "-" + m[1];
  }

  function parseEmploymentTables(md) {
    const out = { A: null, B: null, month: null };
    const title = (String(md).match(/^Title:\s*(.+)$/m) || [])[1] || "";
    out.month = (title.match(/:\s*([A-Za-z]+ 20\d\d)\s*$/) || [])[1]
      || (title.match(/([A-Za-z]+ 20\d\d)/) || [])[1]
      || null;
    const re = /(Dates for Filing|Final Action(?: Dates)?) for Employment-Based Adjustment of Status Applications/gi;
    let m;
    while ((m = re.exec(md))) {
      const kind = /final action/i.test(m[1]) ? "A" : "B";
      const slice = md.slice(m.index, m.index + 2200);
      const rows = {};
      slice.split("\n").forEach(function (line) {
        if (!line.startsWith("|") || line.indexOf("---") !== -1) return;
        const cells = line.split("|").slice(1, -1).map(function (s) { return s.trim(); });
        if (cells.length < 6) return;
        const name = cells[0].toLowerCase();
        let key = null;
        if (/^1st\b/.test(name)) key = "eb1";
        else if (/^2nd\b/.test(name)) key = "eb2";
        else if (/^3rd\b/.test(name)) key = "eb3";
        else if (/^other workers\b/.test(name)) key = "ew";
        if (!key) return;
        const parsed = cells.slice(1, 6).map(parseCell);
        if (parsed.some(function (v) { return !v; })) return;
        rows[key] = parsed;
      });
      if (rows.eb1 && rows.eb2 && rows.eb3 && rows.ew) out[kind] = rows;
    }
    return out;
  }

  function monthValue(name) {
    const match = String(name || "").match(/^([A-Za-z]+)\s+(20\d\d)$/);
    if (!match) return 0;
    const index = MONTH_NAMES.findIndex(function (item) { return item.toLowerCase() === match[1].toLowerCase(); });
    if (index < 0) return 0;
    return Number(match[2]) * 12 + index;
  }

  function previousMonthName(month) {
    const full = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const m = String(month || "").match(/^([A-Za-z]+)\s+(20\d\d)$/);
    if (!m) return null;
    const i = full.findIndex(function (name) { return name.toLowerCase() === m[1].toLowerCase(); });
    if (i < 0) return null;
    const year = Number(m[2]);
    if (i === 0) return "December " + (year - 1);
    return full[i - 1] + " " + year;
  }

  function parseChartsIndex(md) {
    const start = String(md).search(/For Employment-Based Preference Filings/i);
    if (start < 0) throw new Error("The USCIS filing-charts page did not name an employment chart.");
    const block = md.slice(start, start + 1400);
    const use = block.match(/you must use the\s*\[?\s*([^.\n]+)/i);
    const phrase = use ? use[1] : "";
    let chart = null;
    if (/final action/i.test(phrase)) chart = "A";
    else if (/dates for filing/i.test(phrase)) chart = "B";
    const month = (block.match(/Visa Bulletin for ([A-Za-z]+ 20\d\d)/) || [])[1] || null;
    const page = (block.match(/\]\((https:\/\/(?:www|edit)\.uscis\.gov\/[^)\s]*when-to-file[^)\s]*)\)/) || [])[1] || null;
    const bulletin = (block.match(/\]\((https:\/\/travel\.state\.gov\/[^)\s]+)\)/) || [])[1] || null;
    const prevName = previousMonthName(month);
    let previous = null;
    if (prevName) {
      const found = md.match(new RegExp("\\[" + prevName.replace(/ /g, "\\s+") + "\\]\\((https?:\\/\\/[^)\\s]+)\\)", "i"));
      if (found) previous = found[1].replace("https://edit.uscis.gov", "https://www.uscis.gov");
    }
    if (!chart || !month || !page) throw new Error("The USCIS filing-charts page was missing the current employment chart.");
    return {
      chart: chart,
      month: month,
      page: page.replace("https://edit.uscis.gov", "https://www.uscis.gov"),
      bulletin: bulletin,
      previous: previous
    };
  }

  function formatDate(iso) {
    if (iso === "C") return "Current";
    if (iso === "U") return "Unavailable";
    const p = String(iso).split("-");
    if (p.length !== 3) return iso;
    return MONTH[Number(p[1]) - 1] + " " + Number(p[2]) + ", " + p[0];
  }

  function movement(current, previous) {
    if (!previous) return "";
    if (current === previous) return "unchanged";
    return "was " + formatDate(previous);
  }

  function daysSince(iso) {
    if (!iso) return null;
    const released = new Date(iso + "T00:00:00");
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.max(0, Math.round((today - released) / 86400000));
  }

  function bulletinLine(state) {
    const n = daysSince(state.released);
    let line = state.month || "Latest bulletin";
    if (state.released) {
      line += " · released " + formatDate(state.released);
      if (n === 0) line += ", today";
      else if (n === 1) line += ", 1 day ago";
      else line += ", " + n + " days ago";
    }
    return line;
  }

  function judge(pd, a, b) {
    if (!pd) return { state: "wait", label: "Enter a priority date", why: "Choose the category, the priority date, and the country. The result uses those three against the bulletin dates below." };
    if (a === "U") return { state: "wait", label: "Unavailable", why: "The final action chart lists this category as unavailable." };
    if (a === "C" || (a && pd < a)) {
      const why = a === "C"
        ? "The final action chart lists this category as Current."
        : formatDate(pd) + " is earlier than the final action date, " + formatDate(a) + ".";
      return { state: "current", label: "Final action date reached", why: why };
    }
    if (b === "C" || (b && pd < b)) {
      const filing = b === "C" ? "The filing chart lists this category as Current." : formatDate(pd) + " is earlier than the filing date, " + formatDate(b) + ".";
      return {
        state: "canfile",
        label: "Filing date reached",
        why: filing + " The final action date has not reached it yet. Approval still waits on Table A."
      };
    }
    const wall = b || a;
    const why = pd === wall
      ? formatDate(pd) + " falls on the cutoff. A priority date on the cutoff day is not earlier than the cutoff."
      : formatDate(pd) + " is later than the filing date, " + formatDate(wall) + ", so the chart has not reached this priority date.";
    return { state: "wait", label: "Waiting for priority date", why: why };
  }

  function cell(table, cat, country) {
    if (!table || !table.rows || !table.rows[cat]) return null;
    return table.rows[cat][COL[country]];
  }

  function prevCell(table, cat, country) {
    if (!table || !table.previous || !table.previous[cat]) return null;
    return table.previous[cat][COL[country]];
  }

  function withMove(iso, prev) {
    const move = movement(iso, prev);
    return formatDate(iso) + (move ? " (" + move + ")" : "");
  }

  async function readPublic(url) {
    const res = await fetch(READER + url, { credentials: "omit" });
    if (!res.ok) throw new Error("USCIS page could not be read (" + res.status + ").");
    const text = await res.text();
    if (!text || /Just a moment|security verification/i.test(text.slice(0, 400))) {
      throw new Error("USCIS page could not be read.");
    }
    return text;
  }

  async function refresh(state) {
    const next = {
      month: state.month,
      released: state.released,
      chart: state.chart,
      page: state.page,
      charts: CHARTS,
      bulletin: state.bulletin,
      live: false,
      A: { rows: clone(state.A.rows), previous: clone(state.A.previous), live: state.A.live },
      B: { rows: clone(state.B.rows), previous: clone(state.B.previous), live: state.B.live }
    };
    const indexMd = await readPublic(CHARTS);
    const index = parseChartsIndex(indexMd);
    if (monthValue(index.month) < monthValue(state.month)) {
      next.live = true;
      next.uscisMonth = index.month;
      next.uscisChart = index.chart;
      return next;
    }
    const currentMd = await readPublic(index.page);
    const current = parseEmploymentTables(currentMd);
    let prior = null;
    if (index.previous) {
      try {
        prior = parseEmploymentTables(await readPublic(index.previous));
      } catch (err) {
        prior = null;
      }
    }
    next.month = index.month || current.month || next.month;
    next.uscisMonth = index.month;
    next.uscisChart = index.chart;
    next.released = RELEASED[next.month] || null;
    next.chart = index.chart;
    next.page = index.page;
    next.bulletin = index.bulletin || next.bulletin;
    next.live = true;
    if (current.B) {
      next.B.rows = current.B;
      next.B.previous = prior && prior.B ? prior.B : null;
      next.B.live = true;
    }
    if (current.A) {
      next.A.rows = current.A;
      next.A.previous = prior && prior.A ? prior.A : null;
      next.A.live = true;
    }
    if (index.chart === "B" && !current.B) throw new Error("The USCIS chart page had no employment Dates for Filing table.");
    if (index.chart === "A" && !current.A) throw new Error("The USCIS chart page had no employment Final Action table.");
    return next;
  }

  function readChoice() {
    const q = new URLSearchParams(location.search);
    if (!q.get("category") && !q.get("country") && !q.get("pd")) {
      return { category: "eb2", country: "row", pd: "2026-06-22" };
    }
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem("opendates-priority") || "{}") || {}; } catch (err) { saved = {}; }
    return {
      category: q.get("category") || saved.category || "eb2",
      country: q.get("country") || saved.country || "row",
      pd: q.get("pd") || saved.pd || "2026-06-22"
    };
  }

  function chosen(form, name) {
    const node = form.querySelector('[name="' + name + '"]:checked');
    return node ? node.value : "";
  }

  function mount() {
    const form = document.getElementById("case");
    const pd = document.getElementById("pd");
    const status = document.getElementById("pd-status");
    const why = document.getElementById("pd-why");
    const bulletin = document.getElementById("bulletin-age");
    const tableA = document.getElementById("table-a");
    const tableB = document.getElementById("table-b");
    const source = document.getElementById("source-note");
    const button = document.getElementById("refresh");
    const note = document.getElementById("refresh-note");
    const heroTitle = document.getElementById("hero-title");
    const heroPlace = document.getElementById("hero-place");
    const chosenDate = document.getElementById("chosen-date");
    let state = seed();

    const saved = readChoice();
    if (CAT[saved.category]) {
      const cat = form.querySelector('[name="category"][value="' + saved.category + '"]');
      if (cat) cat.checked = true;
    }
    if (COUNTRY[saved.country]) {
      const place = form.querySelector('[name="country"][value="' + saved.country + '"]');
      if (place) place.checked = true;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(saved.pd || "")) pd.value = saved.pd;

    function save() {
      const data = {
        category: chosen(form, "category"),
        country: chosen(form, "country"),
        pd: pd.value
      };
      try { localStorage.setItem("opendates-priority", JSON.stringify(data)); } catch (err) { /* private mode */ }
      const params = new URLSearchParams();
      if (data.category) params.set("category", data.category);
      if (data.country) params.set("country", data.country);
      if (data.pd) params.set("pd", data.pd);
      const next = location.pathname + (params.toString() ? "?" + params.toString() : "") + location.hash;
      if (next !== location.pathname + location.search + location.hash) history.replaceState(null, "", next);
    }

    function draw() {
      const cat = chosen(form, "category");
      const place = chosen(form, "country");
      const a = cell(state.A, cat, place);
      const b = cell(state.B, cat, place);
      const ready = cat && place && pd.value;
      const result = ready ? judge(pd.value, a, b) : {
        state: "wait",
        label: !cat || !place ? "Choose a category and a country" : "Enter a priority date",
        why: "Pick the category, the priority date, and the country. A choice from the first page is filled in here."
      };
      status.className = "badge " + result.state;
      status.textContent = result.label;
      why.textContent = result.why;
      if (heroTitle) heroTitle.textContent = CAT[cat] || "Category";
      if (heroPlace) heroPlace.textContent = COUNTRY[place] || "Country";
      if (chosenDate) chosenDate.textContent = pd.value ? "Priority date " + formatDate(pd.value) : "Enter a priority date to see whether it is before these cutoffs.";
      bulletin.textContent = bulletinLine(state);
      tableA.textContent = cat && place ? withMove(a, prevCell(state.A, cat, place)) : "—";
      tableB.textContent = cat && place ? withMove(b, prevCell(state.B, cat, place)) : "—";
      const bits = [];
      if (state.uscisMonth && state.uscisMonth !== state.month) {
        bits.push("These dates are the " + state.month + " Visa Bulletin, posted " + formatDate(state.released) + ".");
        bits.push("USCIS has not designated the " + state.month + " filing chart yet. It still lists " + state.uscisMonth + ", " + (state.uscisChart === "A" ? "Final Action Dates" : "Dates for Filing") + ".");
      } else {
        bits.push("USCIS designated " + (state.chart === "A" ? "Final Action Dates" : "Dates for Filing") + " for employment-based adjustment in " + state.month + ".");
        if (state.B.live) bits.push("Table B was read from the USCIS chart.");
        if (!state.A.live) bits.push("Table A is the Visa Bulletin final action date. This month’s USCIS filing page does not reprint it.");
      }
      source.innerHTML = bits.join(" ") + " <a href=\"" + state.page + "\">USCIS chart</a> · <a href=\"" + state.charts + "\">Which chart to use</a> · <a href=\"" + state.bulletin + "\">Visa Bulletin</a>.";
    }

    form.addEventListener("change", function () { save(); draw(); });
    pd.addEventListener("input", function () { save(); draw(); });
    save();
    let busy = false;
    async function runRefresh() {
      if (busy) return;
      busy = true;
      button.disabled = true;
      note.textContent = "Checking the USCIS filing chart…";
      try {
        const live = (typeof globalThis !== "undefined" ? globalThis : window).OpenDatesLive;
        state = live ? await live.bulletin(true) : await refresh(state);
        note.textContent = "Rechecked the USCIS filing chart for " + state.month + ".";
      } catch (err) {
        note.textContent = "The live USCIS read failed. Showing the dates saved with this page. " + (err && err.message ? err.message : "");
      }
      draw();
      button.disabled = false;
      busy = false;
    }
    button.addEventListener("click", runRefresh);
    draw();
    runRefresh();
  }

  return {
    seed: seed,
    parseCell: parseCell,
    parseEmploymentTables: parseEmploymentTables,
    parseChartsIndex: parseChartsIndex,
    previousMonthName: previousMonthName,
    judge: judge,
    formatDate: formatDate,
    movement: movement,
    refresh: refresh,
    mount: mount
  };
});
