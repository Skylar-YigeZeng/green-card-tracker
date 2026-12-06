/* I-485 queue for the USCIS Rest of the World inventory. */
(function (root) {
  const N = null;
  const YEARS = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];

  function v(x, mode) {
    if (x === N) return mode === "lo" ? 1 : mode === "hi" ? 9 : 5;
    return x;
  }
  function sum(arr, mode) {
    return arr.reduce((a, x) => a + v(x, mode), 0);
  }
  function rowOf(snap, cat, year) {
    const block = snap.d[cat];
    if (year === "prior") return block.prior;
    return block["y" + year];
  }
  function cell(snap, cat, y, m) {
    const row = rowOf(snap, cat, y);
    return row ? row[m - 1] : 0;
  }
  function sumBefore(snap, cat, y, m, mode) {
    let t = sum(rowOf(snap, cat, "prior"), mode);
    for (const yy of YEARS) {
      const row = rowOf(snap, cat, yy);
      if (yy < y) t += sum(row, mode);
      else if (yy === y) t += sum(row.slice(0, m - 1), mode);
    }
    return t;
  }
  function sumAll(snap, cat, mode) {
    let t = sum(rowOf(snap, cat, "prior"), mode);
    for (const yy of YEARS) t += sum(rowOf(snap, cat, yy), mode);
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

    function compute(y, m, day) {
      const dim = new Date(y, m, 0).getDate();
      const frac = day ? Math.min(Math.max(day - 1, 0), dim - 1) / dim : 0.5;
      const own = cell(latest, catId, y, m);
      const ahead = {};
      const total = {};
      for (const mode of ["est", "lo", "hi"]) {
        ahead[mode] = sumBefore(latest, catId, y, m, mode) + frac * v(own, mode);
        total[mode] = sumAll(latest, catId, mode);
      }
      const pd = [y, m, day || 15];
      let state = "wait";
      if (!cat.fad || cmp(pd, cat.fad) < 0) state = "current";
      else if (!cat.dff || cmp(pd, cat.dff) < 0) state = "canfile";
      const incomplete = cmp([y, m], cat.completeThrough) > 0;
      return {
        y, m, day, own, ahead, total, state, incomplete,
        pct: total.est ? ahead.est / total.est * 100 : 0,
        cohort: snaps.map(s => ({ short: s.short, asof: s.asof, n: cell(s, catId, y, m) }))
      };
    }

    return { cat, snaps, latest, compute, sumAll, sumBefore, cell, cmp, fmt, longDate, monthName, quarter, bulletinText, YEARS };
  }

  root.RowQueue = { createEngine, YEARS };

  if (typeof document === "undefined") return;

  const catId = document.body.dataset.cat;
  if (!catId || !root.ROW) return;
  const $ = id => document.getElementById(id);
  const engine = createEngine(root.ROW, catId);
  const { cat, snaps, latest } = engine;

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

  function tableBCutoff(by, bm) {
    const key = by * 12 + bm;
    const series = root.EB1_TABLE_B;
    for (const span of series.limited) {
      const a = span.from[0] * 12 + span.from[1];
      const b = span.to[0] * 12 + span.to[1];
      if (key >= a && key <= b) return span.date;
    }
    return null;
  }
  function tableBTile(y, m, day) {
    const series = root.EB1_TABLE_B;
    const pd = [y, m, day];
    const pdTxt = engine.monthName(m) + " " + day + ", " + y;
    if (engine.cmp([y, m], series.end) > 0) {
      return '<div class="tile wide"><p class="lab">EB-1 Table B time</p><p class="sub" style="font-size:14.5px;color:var(--ink2)">This priority date is later than the December 2026 bulletin. That bulletin’s Table B is Current, so the chart itself is not what would hold the date back. A later bulletin is not in this file.</p></div>';
    }
    let yy = y;
    let mm = m;
    if (engine.cmp([yy, mm], series.start) < 0) { yy = series.start[0]; mm = series.start[1]; }
    let first = null;
    while (engine.cmp([yy, mm], series.end) <= 0) {
      const cut = tableBCutoff(yy, mm);
      if (!cut || engine.cmp(pd, cut) < 0) { first = { y: yy, m: mm, cut: cut }; break; }
      mm += 1;
      if (mm > 12) { mm = 1; yy += 1; }
    }
    const when = engine.monthName(first.m) + " " + first.y;
    const listed = first.cut ? engine.bulletinText(first.cut) : "Current";
    const gap = (first.y - y) * 12 + (first.m - m);
    let sentence;
    if (gap <= 0) {
      sentence = "No Table B wait. In the " + when + " Visa Bulletin, Dates for Filing was " + listed + ", which already covered " + pdTxt + ".";
    } else {
      sentence = when + " bulletin, " + gap + (gap === 1 ? " month" : " months") + " after this priority date. That was the first month Table B moved past " + pdTxt + " (it read " + listed + ").";
    }
    return '<div class="tile wide"><p class="lab">EB-1 Table B time</p>'
      + '<p class="big" style="font-size:28px">' + (gap <= 0 ? "No wait" : when) + "</p>"
      + '<p class="sub" style="font-size:14.5px;color:var(--ink2)">' + sentence + " Table B has been Current in every bulletin since December 2019, including December 2026.</p></div>";
  }

  function render() {
    const yv = $("y").value;
    const m = +$("m").value;
    const dRaw = $("d").value.trim();
    const day = dRaw ? Math.min(31, Math.max(1, parseInt(dRaw, 10) || 0)) || null : null;
    const out = $("out");
    if (yv === "prior") {
      const p = engine.sumAll(latest, catId, "est") - YEARS.reduce((a, y) => a + sum(rowOf(latest, catId, y), "est"), 0);
      out.innerHTML = '<span class="badge current">In the oldest bucket</span>'
        + '<p class="statusline">USCIS folds every priority date before 2017 into one column, split only by month. That whole bucket is about <b class="num">'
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
      h += '<span class="badge current">Visa number is available</span>';
      h += '<p class="statusline">Priority date ' + pdTxt + " is earlier than the " + root.ROW.bulletin.label
        + " final action date (" + fadTxt + "). A number can be used. Approval still waits on the field office, and it is not strictly priority-date order.</p>";
    } else if (r.state === "canfile") {
      h += '<span class="badge canfile">You can file. Approval waits.</span>';
      h += '<p class="statusline">Priority date ' + pdTxt + " is later than the final action date (" + fadTxt
        + ") and earlier than the dates-for-filing date (" + dffTxt + "). In a month when USCIS uses the filing chart, you can file the I-485 and request work and travel documents. Approval waits until the final action date passes your priority date.</p>";
    } else {
      h += '<span class="badge wait">Too late to file</span>';
      h += '<p class="statusline">Priority date ' + pdTxt + " is later than the " + root.ROW.bulletin.label
        + " dates-for-filing date (" + dffTxt + "). Filing waits until that chart reaches you.</p>";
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
    if (first.n !== null && last.n !== null) {
      const diff = last.n - first.n;
      if (first.n > 0 && diff < 0) delta = first.short + " to " + last.short + ": down " + engine.fmt(-diff) + " (" + (diff / first.n * 100).toFixed(0) + "%).";
      else if (diff > 0) delta = first.short + " to " + last.short + ": up " + engine.fmt(diff) + ", from new filings.";
      else delta = first.short + " to " + last.short + ": unchanged.";
    } else if (first.n === 0 && (last.n === null || last.n > 0)) delta = "This month only recently started showing filings.";
    else delta = "This priority-date month has no visible pending I-485s.";
    h += '<div class="tile wide"><p class="lab">Same priority-date month (' + monthName(m) + " " + y + "), still pending at each report</p>"
      + '<div class="trend num">' + c.map((s, i) => (i ? '<span class="arrow" aria-hidden="true">→</span>' : "") + "<span>" + s.short + "<b>" + showCell(s.n) + "</b></span>").join("") + "</div>"
      + '<p class="sub">Report dates are in 2026. ' + delta + "</p></div>";

    if (catId === "eb1" && root.EB1_TABLE_B) h += tableBTile(y, m, day || 15);
    if (r.state === "canfile") {
      h += '<div class="tile wide eta"><p class="lab">Rough timing, only if you supply an annual number</p>'
        + '<p class="sub" style="font-size:14.5px;color:var(--ink2)">Rest of World has no published quota of its own. Divide the ' + engine.fmt(r.ahead.est)
        + " filings ahead by a yearly number you choose. The result is a scale, not a prediction: it ignores denials, withdrawals, and demand from the four countries this sheet leaves out.</p>"
        + '<table><tbody><tr><td><label for="cs">Assumed Rest of World visa numbers per year</label><br><input id="cs" type="number" inputmode="numeric" min="500" max="80000" step="100" placeholder="for example 20000"></td><td id="csout">—</td></tr></tbody></table></div>';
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

  function init() {
    const ys = $("y");
    const msel = $("m");
    ys.innerHTML = '<option value="prior">2016 and earlier</option>' + YEARS.map(y => '<option value="' + y + '">' + y + "</option>").join("");
    msel.innerHTML = Array.from({ length: 12 }, (_, i) => '<option value="' + (i + 1) + '">' + monthName(i + 1) + "</option>").join("");
    ys.value = String(cat.defaultPd[0]);
    msel.value = String(cat.defaultPd[1]);
    $("asof1").textContent = engine.longDate(latest.asof);
    $("vb1").textContent = root.ROW.bulletin.label;
    $("fad1").textContent = engine.bulletinText(cat.fad);
    $("dff1").textContent = engine.bulletinText(cat.dff);
    let nd = 0;
    for (const key of ["prior", ...YEARS.map(y => "y" + y)]) nd += latest.d[catId][key].filter(x => x === null).length;
    $("dnote").textContent = "The latest report has " + nd + " suppressed cells in this category. Counting each as 5, the category total is about " + engine.fmt(engine.sumAll(latest, catId, "est")) + ".";
    ["y", "m", "d"].forEach(id => {
      $(id).addEventListener("input", render);
      $(id).addEventListener("change", render);
    });
    render();
  }

  init();
})(typeof window !== "undefined" ? window : globalThis);
