/* Re-read the USCIS filing chart and the employment inventory workbooks in the browser. */
(function (root) {
  const READER = "https://r.jina.ai/";
  const LIBRARY = "https://www.uscis.gov/tools/reports-and-studies/immigration-and-citizenship-data";
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const SHEETS = [
    ["Rest of the World", "row"],
    ["China", "china"],
    ["India (EB1 EW3 EB4 CRW EB5)", "india"],
    ["India (EB2 EB3)", "india"],
    ["Mexico", "mexico"],
    ["Philippines", "philippines"]
  ];
  const CATS = ["eb1", "eb2", "eb3", "ew"];
  const COL = { row: 0, china: 1, india: 2, mexico: 3, philippines: 4 };

  function wantsFresh() {
    const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    return !nav || nav.type === "reload";
  }

  function cacheGet(key) {
    if (wantsFresh()) return null;
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) || "null");
      if (saved && Date.now() - saved.at < 30 * 60 * 1000) return saved;
    } catch (err) { /* ignore */ }
    return null;
  }

  function cacheSet(key, value) {
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* private mode or quota */ }
  }

  async function readPublic(url) {
    const res = await fetch(READER + url, { credentials: "omit" });
    if (!res.ok) throw new Error("USCIS page could not be read (" + res.status + ").");
    const text = await res.text();
    if (!text || /Just a moment|security verification/i.test(text.slice(0, 500))) throw new Error("USCIS page could not be read.");
    return text;
  }

  function merge(a, b) {
    if (a == null && b == null) return null;
    if (a == null) return b === 0 ? null : b;
    if (b == null) return a === 0 ? null : a;
    return a + b;
  }

  function cellval(raw) {
    if (raw === "D") return null;
    if (raw === "-") return 0;
    return Number(String(raw).replace(/,/g, ""));
  }

  function cellsOf(after) {
    const out = [];
    const re = /(\d{1,3}(?:,\d{3})*|D|-)/g;
    let match;
    while ((match = re.exec(after))) out.push(match[1]);
    return out;
  }

  function categoryOf(line) {
    if (line.indexOf("Other Worker") !== -1) return "ew";
    if (line.indexOf("(EB1)") !== -1) return "eb1";
    if (line.indexOf("(EB2)") !== -1) return "eb2";
    if (line.indexOf("(EB3)") !== -1) return "eb3";
    return "";
  }

  function parseWorkbook(md, file) {
    const asofMatch = String(md).match(/As of ([A-Za-z]+) (\d+), (\d{4})/);
    if (!asofMatch) throw new Error("The inventory workbook had no as-of date.");
    const month = MONTHS.indexOf(asofMatch[1]) + 1;
    const asof = asofMatch[3] + "-" + String(month).padStart(2, "0") + "-" + String(Number(asofMatch[2])).padStart(2, "0");
    const short = asofMatch[1].slice(0, 3) + " " + Number(asofMatch[2]);
    const parts = String(md).split(/\n# \[Sheet \d+: _/);
    const areas = {};
    parts.slice(1).forEach(function (part) {
      const name = (part.match(/^([^_\]]+)_\]/) || [])[1] || "";
      const found = SHEETS.find(function (item) { return item[0] === name; });
      if (!found) return;
      const area = found[1];
      const years = [];
      const seenYear = {};
      const yearRe = /Priority Date Year - (Prior Years|20\d\d)/g;
      let yearMatch;
      const header = part.slice(0, 5000);
      while ((yearMatch = yearRe.exec(header))) {
        const year = yearMatch[1] === "Prior Years" ? "prior" : Number(yearMatch[1]);
        if (seenYear[year]) continue;
        seenYear[year] = true;
        years.push(year);
      }
      if (!years.length) return;
      if (!areas[area]) areas[area] = {};
      CATS.forEach(function (cat) { if (!areas[area][cat]) areas[area][cat] = {}; });
      part.split("\n").forEach(function (line) {
        const cat = categoryOf(line);
        if (!cat) return;
        const monthName = MONTHS.find(function (item) { return line.indexOf(item) !== -1; });
        if (!monthName) return;
        const after = line.slice(line.indexOf(monthName) + monthName.length);
        const cells = cellsOf(after);
        if (cells.length < years.length - 1) return;
        const mi = MONTHS.indexOf(monthName);
        years.forEach(function (year, index) {
          const key = year === "prior" ? "prior" : "y" + year;
          if (!areas[area][cat][key]) areas[area][cat][key] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
          const next = index < cells.length ? cellval(cells[index]) : 0;
          areas[area][cat][key][mi] = merge(areas[area][cat][key][mi], next);
        });
      });
    });
    return { asof: asof, short: short, file: file, areas: areas };
  }

  function discover(md) {
    const found = [];
    const re = /https:\/\/www\.uscis\.gov\/sites\/default\/files\/document\/data\/eb_inventory_[a-z0-9_]+\.xlsx/g;
    let match;
    while ((match = re.exec(md))) {
      if (found.indexOf(match[0]) === -1) found.push(match[0]);
    }
    return found.slice(0, 3).reverse();
  }

  function numericYears(block) {
    return Object.keys(block).filter(function (key) { return key.charAt(0) === "y"; }).map(function (key) { return Number(key.slice(1)); }).sort(function (a, b) { return a - b; });
  }

  function chartWindow(fad, dff, years) {
    const first = years[0];
    const last = years[years.length - 1];
    if (!fad) {
      const start = Math.max(first, last - 2);
      return [[start, 1], [last, last === 2026 ? 10 : 12]];
    }
    const endYear = Math.min(last, Math.max(fad[0], dff ? dff[0] : fad[0]) + 1);
    const start = Math.max(first, fad[0] - 1);
    const end = endYear < start ? start : endYear;
    return [[start, 1], [end, end === 2026 ? 10 : 12]];
  }

  function parts(iso) {
    if (!iso || iso === "C") return null;
    if (iso === "U") return [2999, 1, 1];
    const match = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    return [Number(match[1]), Number(match[2]), Number(match[3])];
  }

  function completeThrough(asof, years) {
    const last = years[years.length - 1];
    const bits = asof.split("-").map(Number);
    if (years.indexOf(bits[0]) === -1) return [last, 12];
    let month = bits[1] - 1;
    let year = bits[0];
    if (month < 1) { month = 12; year -= 1; }
    return [year, month];
  }

  function applyParsed(inventory, books, bulletin) {
    const latest = books[books.length - 1];
    Object.keys(inventory).forEach(function (area) {
      const block = inventory[area];
      if (!block || !block.categories) return;
      block.snaps = books.map(function (book) {
        return { asof: book.asof, short: book.short, file: book.file, d: book.areas[area] || block.snaps[0].d };
      });
      if (bulletin) {
        block.bulletin.label = bulletin.month || block.bulletin.label;
        block.bulletin.filingChart = bulletin.chart === "A" ? "Final Action" : "Dates for Filing";
        if (bulletin.bulletin) block.bulletin.url = bulletin.bulletin;
      }
      CATS.forEach(function (cat) {
        const meta = block.categories[cat];
        const years = numericYears((latest.areas[area] && latest.areas[area][cat]) || {});
        if (!years.length) return;
        if (bulletin && bulletin.A && bulletin.A.rows && bulletin.A.rows[cat] && bulletin.B && bulletin.B.rows && bulletin.B.rows[cat]) {
          meta.fad = parts(bulletin.A.rows[cat][COL[area]]);
          meta.dff = parts(bulletin.B.rows[cat][COL[area]]);
        }
        const span = chartWindow(meta.fad, meta.dff, years);
        meta.chartFrom = span[0];
        meta.chartTo = span[1];
        meta.completeThrough = completeThrough(latest.asof, years);
      });
    });
  }

  async function bulletin(force) {
    if (!root.OpenDates) throw new Error("The bulletin reader is not loaded.");
      const cached = !force && cacheGet("opendates-bulletin-jan2027");
    if (cached) return cached.state;
    const state = await root.OpenDates.refresh(root.OpenDates.seed());
    cacheSet("opendates-bulletin-jan2027", { at: Date.now(), state: state });
    return state;
  }

  async function workbooks(force) {
    const cached = !force && cacheGet("opendates-inventory-jan2027");
    if (cached) return cached.books;
    const library = await readPublic(LIBRARY);
    const urls = discover(library);
    if (urls.length < 1) throw new Error("The USCIS data library did not list an employment inventory workbook.");
    const books = [];
    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      const file = url.slice(url.lastIndexOf("/") + 1);
      books.push(parseWorkbook(await readPublic(url), file));
    }
    cacheSet("opendates-inventory-jan2027", { at: Date.now(), books: books });
    return books;
  }

  async function pull(inventory) {
    const force = wantsFresh();
    const books = await workbooks(force);
    let state = null;
    try { state = await bulletin(force); } catch (err) { state = null; }
    applyParsed(inventory, books, state);
    const latest = books[books.length - 1];
    return { message: "Rechecked USCIS. Inventory as of " + latest.short + ", " + latest.asof.slice(0, 4) + (state && state.month ? ". Bulletin " + state.month + "." : ".") };
  }

  root.OpenDatesLive = { pull: pull, bulletin: bulletin, parseWorkbook: parseWorkbook };
})(typeof window !== "undefined" ? window : globalThis);
