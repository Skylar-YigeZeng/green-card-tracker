/* I-485 queue for one USCIS chargeability sheet at a time. */
(function (root) {
  const N = null;

  function v(x, mode) {
    if (x === N) return mode === "lo" ? 1 : mode === "hi" ? 9 : 5;
    return x;
  }
  function sum(arr, mode) {
    return arr.reduce((a, x) => a + v(x, mode), 0);
  }
  function rowOf(snap, cat, year) {
    const block = (snap.d && snap.d[cat]) || {};
    const row = year === "prior" ? block.prior : block["y" + year];
    return row || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }
  function yearsOf(snap, cat) {
    const block = (snap.d && snap.d[cat]) || {};
    return Object.keys(block).filter(function (key) { return key.charAt(0) === "y"; })
      .map(function (key) { return Number(key.slice(1)); })
      .sort(function (a, b) { return a - b; });
  }
  function cell(snap, cat, y, m) {
    const row = rowOf(snap, cat, y);
    return row ? row[m - 1] : 0;
  }
  function sumBefore(snap, cat, y, m, mode) {
    let t = sum(rowOf(snap, cat, "prior"), mode);
    for (const yy of yearsOf(snap, cat)) {
      const row = rowOf(snap, cat, yy);
      if (yy < y) t += sum(row, mode);
      else if (yy === y) t += sum(row.slice(0, m - 1), mode);
    }
    return t;
  }
  function sumAll(snap, cat, mode) {
    let t = sum(rowOf(snap, cat, "prior"), mode);
    for (const yy of yearsOf(snap, cat)) t += sum(rowOf(snap, cat, yy), mode);
    return t;
  }
  function cmp(a, b) {
    return a[0] - b[0] || a[1] - b[1] || ((a[2] || 0) - (b[2] || 0));
  }
  function fmt(n) {
    return Math.round(n).toLocaleString("en-US");
  }
  function longDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const name = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1];
    return name + " " + d + ", " + y;
  }
  function monthName(m) {
    return ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1];
  }
  function quarter(base, months) {
    const d = new Date(base.getTime());
    d.setMonth(d.getMonth() + Math.round(months));
    return d.getFullYear() + " Q" + (Math.floor(d.getMonth() / 3) + 1);
  }
  function bulletinText(date) {
    if (!date) return "Current";
    return monthName(date[1]) + " " + date[2] + ", " + date[0];
  }

  function createEngine(data, catId) {
    const cat = data.categories[catId];
    const snaps = data.snaps;
    const latest = snaps[snaps.length - 1];

    const YEARS = yearsOf(latest, catId);

    function compute(y, m, day) {
      const dim = new Date(y, m, 0).getDate();
      const frac = day ? Math.min(Math.max(day - 1, 0), dim - 1) / dim : 0.5;
      const published = YEARS.indexOf(y) !== -1;
      const own = published ? cell(latest, catId, y, m) : 0;
      const ahead = {};
      const total = {};
      for (const mode of ["est", "lo", "hi"]) {
        ahead[mode] = sumBefore(latest, catId, y, m, mode) + (published ? frac * v(own, mode) : 0);
        total[mode] = sumAll(latest, catId, mode);
      }
      const pd = [y, m, day || 15];
      let state = "wait";
      if (!cat.fad || cmp(pd, cat.fad) < 0) state = "current";
      else if (!cat.dff || cmp(pd, cat.dff) < 0) state = "canfile";
      const outside = y > YEARS[YEARS.length - 1];
      const incomplete = outside || cmp([y, m], cat.completeThrough) > 0;
      return {
        y, m, day, own, ahead, total, state, incomplete, outside, published,
        pct: total.est ? ahead.est / total.est * 100 : 0,
        cohort: snaps.map(s => ({ short: s.short, asof: s.asof, n: published ? cell(s, catId, y, m) : null }))
      };
    }

    return { data, cat, snaps, latest, compute, sumAll, sumBefore, cell, cmp, fmt, longDate, monthName, quarter, bulletinText, YEARS };
  }

  root.RowQueue = { createEngine };

  if (typeof document === "undefined") return;

  const catId = document.body.dataset.cat;
  if (!catId || !root.INVENTORY) return;
  const $ = id => document.getElementById(id);
  let engine = null;
  let areaId = "";

  function showCell(x) {
    return x === null ? "<10" : engine.fmt(x);
  }
  function months(from, to) {
    const a = [];
    let [y, m] = from;
    while (engine.cmp([y, m], to) <= 0) {
      a.push([y, m]);
      m += 1;
      if (m > 12) { m = 1; y += 1; }
    }
    return a;
  }

  function render() {
    const out = $("out");
    if (!areaId || !engine) {
      out.innerHTML = '<p class="statusline">Choose a chargeability area, then a priority date.</p>';
      if ($("chart")) $("chart").innerHTML = "";
      if ($("xlab")) $("xlab").innerHTML = "";
      if ($("readout")) $("readout").textContent = "";
      if ($("tbl")) $("tbl").innerHTML = "";
      return;
    }
    const yv = $("y").value;
    const m = +$("m").value;
    const dRaw = $("d").value.trim();
    const day = dRaw ? Math.min(31, Math.max(1, parseInt(dRaw, 10) || 0)) || null : null;
    const { cat, snaps, latest } = engine;
    if (!yv || !m) {
      out.innerHTML = '<p class="statusline">Choose the year and month of the priority date.</p>';
      drawChart(null);
      return;
    }
    if (yv === "prior") {
      const p = engine.sumAll(latest, catId, "est") - engine.YEARS.reduce((a, y) => a + sum(rowOf(latest, catId, y), "est"), 0);
      out.innerHTML = '<span class="badge current">In the oldest bucket</span>'
        + '<p class="statusline">USCIS folds every priority date before ' + engine.YEARS[0] + ' into one column, split only by month. That whole bucket is about <b class="num">'
        + engine.fmt(p) + "</b> pending I-485s. The tool cannot place you inside it.</p>";
      drawChart(null);
      return;
    }
    const y = +yv;
    const r = engine.compute(y, m, day);
    const pdTxt = monthName(m) + (day ? " " + day + ", " : " ") + y;
    const fadTxt = engine.bulletinText(cat.fad);
    const dffTxt = engine.bulletinText(cat.dff);
    let h = "";
    if (r.state === "current") {
      h += '<span class="badge current">Inside Table A</span>';
      h += '<p class="statusline">Priority date ' + pdTxt + " is earlier than the " + engine.data.bulletin.label
        + " final action date, Table A (" + fadTxt + "), for " + engine.data.chargeability + ". A number can be used. Approval still waits on the field office, and it is not strictly priority-date order.</p>";
    } else if (r.state === "canfile") {
      h += '<span class="badge canfile">Inside Table B only</span>';
      h += '<p class="statusline">Priority date ' + pdTxt + " is later than Table A (" + fadTxt
        + ") and earlier than Table B, Dates for Filing (" + dffTxt + "), for " + engine.data.chargeability + ". In a month when USCIS uses Table B, you can file the I-485. Approval waits until Table A passes your priority date.</p>";
    } else {
      h += '<span class="badge wait">Later than Table B</span>';
      h += '<p class="statusline">Priority date ' + pdTxt + " is not earlier than the " + engine.data.bulletin.label
        + " Table B date (" + dffTxt + ") for " + engine.data.chargeability + ". Filing waits until Table B moves past it. Table A is " + fadTxt + ".</p>";
    }
    if (r.outside) {
      h += '<p class="note"><b>This sheet ends at ' + engine.YEARS[engine.YEARS.length - 1] + '.</b> Later priority-date years are not published here, so the count includes only the filings USCIS listed.</p>';
    }
    if (!day && cat.fad && y === cat.fad[0] && m === cat.fad[1] && cat.fad[2] > 1) {
      h += '<p class="note"><b>This month is split.</b> The final action date is ' + cat.fad[2]
        + ". With the day left blank, the estimate uses the 15th. Enter your day.</p>";
    }
    if (!day && cat.dff && y === cat.dff[0] && m === cat.dff[1] && cat.dff[2] > 1 && r.state !== "current") {
      h += '<p class="note"><b>This month is split.</b> The dates-for-filing date is ' + cat.dff[2]
        + ". With the day left blank, the estimate uses the 15th. Enter your day.</p>";
    }
    const lower = r.incomplete || r.state === "wait";
    h += '<div class="tiles">'
      + '<div class="tile"><p class="lab">Pending I-485s with an earlier priority date</p>'
      + '<p class="big num">' + (lower ? '<small>at least </small>' : "") + engine.fmt(r.ahead.est) + "<small> filings</small></p>"
      + '<p class="sub num">Range ' + engine.fmt(r.ahead.lo) + "–" + engine.fmt(r.ahead.hi) + ". Hidden cells are counted as 1–9.</p></div>"
      + '<div class="tile"><p class="lab">Share of the filed queue ahead of you</p>'
      + '<p class="big num">' + (r.pct >= 99.5 ? "100" : r.pct.toFixed(0)) + "<small>%</small></p>"
      + '<p class="sub num">About ' + engine.fmt(r.total.est) + " pending I-485s in this category</p></div>"
      + '<div class="tile wide"><p class="lab">Where that puts you among applications already filed</p>'
      + '<div class="meter" role="img" aria-label="Ahead: ' + r.pct.toFixed(0) + '%"><i style="width:' + Math.min(100, r.pct).toFixed(1) + '%"></i></div>'
      + '<div class="meterlab"><span>Earliest priority dates</span><span>Latest</span></div></div>';

    const c = r.cohort;
    const first = c[0];
    const last = c[c.length - 1];
    let delta = "";
    if (!r.published) delta = "This priority-date year is not a column on this sheet.";
    else if (first.n !== null && last.n !== null) {
      const diff = last.n - first.n;
      if (first.n > 0 && diff < 0) delta = first.short + " to " + last.short + ": down " + engine.fmt(-diff) + " (" + (diff / first.n * 100).toFixed(0) + "%).";
      else if (diff > 0) delta = first.short + " to " + last.short + ": up " + engine.fmt(diff) + ", from new filings.";
      else delta = first.short + " to " + last.short + ": unchanged.";
    } else if (first.n === 0 && (last.n === null || last.n > 0)) delta = "This month only recently started showing filings.";
    else delta = "This priority-date month has no visible pending I-485s.";
    const trend = r.published
      ? c.map((s, i) => (i ? '<span class="arrow" aria-hidden="true">→</span>' : "") + "<span>" + s.short + "<b>" + showCell(s.n) + "</b></span>").join("")
      : "<span>Not on this sheet</span>";
    h += '<div class="tile wide"><p class="lab">Same priority-date month (' + monthName(m) + " " + y + "), still pending at each report</p>"
      + '<div class="trend num">' + trend + "</div>"
      + '<p class="sub">Report dates are in 2026. ' + delta + "</p></div>";

    if (r.state === "canfile") {
      const quota = areaId === "row"
        ? "Rest of the World has no published quota of its own. Divide the " + engine.fmt(r.ahead.est) + " filings ahead by a yearly number you choose. The result is a scale, not a prediction."
        : "Divide the " + engine.fmt(r.ahead.est) + " filings on the " + engine.data.chargeability + " sheet by a yearly number you choose. The result is a scale, not a prediction.";
      h += '<div class="tile wide eta"><p class="lab">Rough timing, only if you supply an annual number</p>'
        + '<p class="sub" style="font-size:14.5px;color:var(--ink2)">' + quota + "</p>"
        + '<table><tbody><tr><td><label for="cs">Assumed visa numbers per year</label><br><input id="cs" type="number" inputmode="numeric" min="500" max="80000" step="100" placeholder="for example 20000"></td><td id="csout">—</td></tr></tbody></table></div>';
    } else if (r.state === "wait") {
      h += '<div class="tile wide"><p class="lab">Why there is no timing estimate</p>'
        + '<p class="sub" style="font-size:14.5px;color:var(--ink2)">The inventory only counts I-485s already filed. Everyone with an earlier priority date who has not filed is ahead of you and is missing from the ' + engine.fmt(r.ahead.est) + " figure. A date built from that figure would be too early.</p></div>";
    }
    h += "</div>";
    out.innerHTML = h;
    const cs = $("cs");
    if (cs) cs.addEventListener("input", () => {
      const a = parseFloat(cs.value);
      $("csout").textContent = (a >= 500 && a <= 80000)
        ? (r.incomplete ? "earliest " : "") + engine.quarter(new Date(latest.asof + "T00:00:00"), r.ahead.est / (a / 12))
        : "—";
    });
    drawChart([y, m]);
  }

  function drawChart(me) {
    const { cat, snaps, latest } = engine;
    const ms = months(cat.chartFrom, cat.chartTo);
    const ch = $("chart");
    const max = Math.max(1, ...ms.map(([y, m]) => v(engine.cell(latest, catId, y, m), "est")));
    ch.innerHTML = "";
    ch.style.gap = $("xlab").style.gap = ms.length > 40 ? "1px" : "2px";
    ms.forEach(([y, m]) => {
      const raw = engine.cell(latest, catId, y, m);
      const n = v(raw, "est");
      const b = document.createElement("button");
      b.type = "button";
      b.style.height = Math.max(2, n / max * 100) + "%";
      const txt = monthName(m) + " " + y + ": " + (raw === null ? "fewer than 10" : engine.fmt(raw)) + " filings";
      b.setAttribute("aria-label", txt);
      b.title = txt;
      if (me && me[0] === y && me[1] === m) {
        b.className = "me";
        b.innerHTML = '<span class="melab">you</span>';
      }
      const show = () => { $("readout").textContent = txt; };
      b.addEventListener("mouseenter", show);
      b.addEventListener("focus", show);
      b.addEventListener("click", show);
      ch.appendChild(b);
    });
    if (cat.fad) {
      const idx = ms.findIndex(([y, m]) => engine.cmp([y, m], [cat.fad[0], cat.fad[1]]) >= 0);
      if (idx > 0) {
        const pos = idx / ms.length * 100;
        const line = document.createElement("div");
        line.className = "fad";
        line.style.left = "calc(" + pos + "% - 1px)";
        ch.appendChild(line);
        const l1 = document.createElement("div");
        l1.className = "fadlab";
        l1.style.right = "calc(" + (100 - pos) + "% + 6px)";
        l1.textContent = "final action reached";
        ch.appendChild(l1);
        const l2 = document.createElement("div");
        l2.className = "fadlab";
        l2.style.left = "calc(" + pos + "% + 6px)";
        l2.textContent = "still waiting";
        ch.appendChild(l2);
      }
    }
    const groups = {};
    ms.forEach(([y]) => { groups[y] = (groups[y] || 0) + 1; });
    $("xlab").innerHTML = Object.entries(groups).map(([y, n]) => '<span style="flex:' + n + ' 1 0">' + y + "</span>").join("");
    if (me && engine.cmp(me, cat.chartFrom) >= 0 && engine.cmp(me, cat.chartTo) <= 0) {
      const raw = engine.cell(latest, catId, me[0], me[1]);
      $("readout").textContent = monthName(me[1]) + " " + me[0] + " (you): " + (raw === null ? "fewer than 10" : engine.fmt(raw)) + " filings";
    } else {
      $("readout").textContent = me ? "Your priority date is outside this chart." : "";
    }
    let t = "<thead><tr><th>Priority-date month</th>" + snaps.map(s => "<th>" + s.short + "</th>").join("") + "</tr></thead><tbody>";
    t += "<tr><td>Before " + cat.chartFrom[0] + " (estimate)</td>" + snaps.map(s => "<td>" + engine.fmt(engine.sumBefore(s, catId, cat.chartFrom[0], cat.chartFrom[1], "est")) + "</td>").join("") + "</tr>";
    ms.forEach(([y, m]) => {
      const mine = me && me[0] === y && me[1] === m;
      t += '<tr class="' + (mine ? "me" : "") + '"><td>' + y + "." + String(m).padStart(2, "0") + (mine ? " (you)" : "") + "</td>"
        + snaps.map(s => "<td>" + showCell(engine.cell(s, catId, y, m)) + "</td>").join("") + "</tr>";
    });
    t += "<tr><td><b>Total (estimate)</b></td>" + snaps.map(s => "<td><b>" + engine.fmt(engine.sumAll(s, catId, "est")) + "</b></td>").join("") + "</tr></tbody>";
    $("tbl").innerHTML = t;
  }

  function paint() {
    const data = engine.data;
    const cat = engine.cat;
    const place = data.chargeability;
    const lastYear = engine.YEARS[engine.YEARS.length - 1];
    const kicker = $("kicker");
    if (kicker) kicker.textContent = place + " · " + cat.name + " · I-485";
    const lede = document.querySelector("main > .lede");
    if (lede) {
      lede.textContent = "Enter your priority date. The count is pending I-485s on the USCIS " + place + " sheet for " + cat.name + ".";
      if (lastYear < 2026) lede.textContent += " This sheet publishes that category through " + lastYear + ".";
    }
    document.title = place + " · " + cat.name + " pending inventory · Open Dates";
    const who = $("who-line");
    if (who) who.innerHTML = "<b>One sheet at a time.</b> USCIS publishes Rest of the World, China, India, Mexico, and the Philippines separately. This count is the " + place + " sheet. Chargeability follows country of birth.";
    const source = $("source-line");
    if (source) source.innerHTML = '<b>Source.</b> USCIS <a href="https://www.uscis.gov/tools/reports-and-studies/immigration-and-citizenship-data">Pending Applications for Employment-Based Preference Categories</a>, ' + place + ", " + cat.name + ". Available and Awaiting Availability are added.";
    const floor = $("floor-note");
    if (floor) {
      floor.innerHTML = cat.completeThrough[0] === 2026
        ? "<b>Priority dates after October 2026</b> are only partly in the November 9 report, so a count there is a floor."
        : "<b>This sheet stops at " + lastYear + ".</b> Later priority-date years are not published for " + place + " " + cat.name + ".";
    }
    const cutoff = $("cutoff-line");
    if (cutoff) cutoff.innerHTML = "The cutoff is the State Department " + data.bulletin.label + " Visa Bulletin for " + place + ". Final action date: " + engine.bulletinText(cat.fad) + ". Dates for filing: " + engine.bulletinText(cat.dff) + ". Which chart USCIS is using this month is a separate announcement.";
    const chartNote = $("chart-note");
    if (chartNote) chartNote.textContent = place + " " + cat.name + ", report of " + engine.longDate(engine.latest.asof) + ". Select a bar to read the count.";
    const cardTitle = $("bulletin-title");
    const cardCopy = $("bulletin-copy");
    if (cardTitle && cardCopy) {
      cardTitle.textContent = "Table A " + engine.bulletinText(cat.fad) + " · Table B " + engine.bulletinText(cat.dff);
      cardCopy.textContent = data.bulletin.label + " for " + place + ". A priority date on the cutoff day is not early enough.";
    }
    let nd = 0;
    const block = engine.latest.d[catId];
    Object.keys(block).forEach(function (key) {
      nd += block[key].filter(function (x) { return x === null; }).length;
    });
    if ($("dnote")) $("dnote").textContent = "The latest report has " + nd + " suppressed cells in this category. Counting each as 5, the category total is about " + engine.fmt(engine.sumAll(engine.latest, catId, "est")) + ".";
  }

  function fillYears(selected) {
    const ys = $("y");
    const prev = selected != null ? String(selected) : ys.value;
    const years = engine.YEARS.slice();
    const extra = prev && prev !== "prior" ? Number(prev) : 0;
    if (extra && years.indexOf(extra) === -1) years.push(extra);
    years.sort(function (a, b) { return a - b; });
    ys.innerHTML = '<option value="">Year</option><option value="prior">Before ' + engine.YEARS[0] + "</option>" + years.map(function (y) {
      return '<option value="' + y + '">' + y + "</option>";
    }).join("");
    if (prev && Array.prototype.some.call(ys.options, function (o) { return o.value === prev; })) ys.value = prev;
    else ys.value = "";
  }

  function remember() {
    let data = {};
    try { data = JSON.parse(localStorage.getItem("opendates-priority") || "{}") || {}; } catch (err) { data = {}; }
    data.category = catId;
    if (areaId) data.country = areaId;
    const year = $("y").value;
    const month = $("m").value;
    const dayRaw = $("d").value.trim();
    if (/^\d{4}$/.test(year) && month) {
      const day = dayRaw ? Math.min(31, Math.max(1, parseInt(dayRaw, 10) || 1)) : 15;
      data.pd = year + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0");
    }
    try { localStorage.setItem("opendates-priority", JSON.stringify(data)); } catch (err) { /* private mode */ }
  }

  function applyDate(saved) {
    const parts = saved && String(saved.pd || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!parts || !engine) return;
    const year = Number(parts[1]);
    const month = Number(parts[2]);
    const day = Number(parts[3]);
    fillYears(year < engine.YEARS[0] ? "prior" : String(year));
    if (month >= 1 && month <= 12) $("m").value = String(month);
    if (day >= 1 && day <= 31) $("d").value = String(day);
  }

  function applyArea(id) {
    const keepYear = $("y").value;
    const keepMonth = $("m").value;
    const keepDay = $("d").value;
    areaId = root.INVENTORY[id] ? id : "";
    if (!areaId) return;
    engine = createEngine(root.INVENTORY[areaId], catId);
    fillYears(keepYear);
    if (keepMonth) $("m").value = keepMonth;
    $("d").value = keepDay;
    paint();
    render();
  }

  function init() {
    const msel = $("m");
    msel.innerHTML = '<option value="">Month</option>' + Array.from({ length: 12 }, (_, i) => '<option value="' + (i + 1) + '">' + monthName(i + 1) + "</option>").join("");
    $("y").innerHTML = '<option value="">Year</option>';
    msel.value = "";
    $("y").value = "";
    $("d").value = "";
    document.querySelectorAll('input[name="area"]').forEach(function (node) { node.checked = false; });
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem("opendates-priority") || "{}") || {}; } catch (err) { saved = {}; }
    const q = new URLSearchParams(location.search);
    if (q.get("country")) saved.country = q.get("country");
    if (q.get("pd")) saved.pd = q.get("pd");
    if (q.get("category")) saved.category = q.get("category");
    if (saved && root.INVENTORY[saved.country]) {
      const radio = document.querySelector('input[name="area"][value="' + saved.country + '"]');
      if (radio) radio.checked = true;
      applyArea(saved.country);
      applyDate(saved);
      render();
    }
    ["y", "m", "d"].forEach(id => {
      $(id).addEventListener("input", function () { render(); remember(); });
      $(id).addEventListener("change", function () { render(); remember(); });
    });
    document.querySelectorAll('input[name="area"]').forEach(function (node) {
      node.addEventListener("change", function () {
        if (!node.checked) return;
        applyArea(node.value);
        remember();
      });
    });
    render();
    if (!root.OpenDatesLive) return;
    let note = document.getElementById("live-note");
    if (!note) {
      note = document.createElement("p");
      note.id = "live-note";
      note.className = "note";
      const lede = document.querySelector("main > .lede");
      if (lede) lede.insertAdjacentElement("afterend", note);
    }
    note.textContent = "Checking USCIS for a newer inventory and bulletin…";
    root.OpenDatesLive.pull(root.INVENTORY).then(function (result) {
      if (areaId) applyArea(areaId);
      note.textContent = result.message;
    }).catch(function () {
      note.textContent = "The live USCIS read failed. Showing the inventory saved with this page.";
    });
  }

  init();
})(typeof window !== "undefined" ? window : globalThis);
