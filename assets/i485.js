/* Employment-based I-485 packing list. Checks stay in this browser. */
(function (root) {
  const KEY = "opendates-i485";
  const COL = { row: 0, china: 1, india: 2, mexico: 3, philippines: 4 };
  const NAMES = { eb1: "EB-1", eb2: "EB-2", eb3: "EB-3", ew: "Other Workers" };
  const PLACES = {
    row: "Other Countries and Regions",
    china: "China-mainland born",
    india: "India",
    mexico: "Mexico",
    philippines: "Philippines"
  };
  const GROUPS = [
      {
        title: "The form",
        items: [
          ["edition", "Current Form I-485, signed", "Use the edition on uscis.gov/i-485. A signature is required. USCIS says not to send this checklist with the form."],
          ["fee", "Filing fee for this form edition", "Read the fee on the form page. A fee from an older copy of the instructions can be rejected."],
          ["address", "Filing address or online path for this category", "Take the lockbox or online instructions from the current form page, for an employment-based filing."]
        ]
      },
      {
        title: "Initial evidence",
        note: "This follows the USCIS employment-based list. A line that says “if this applies” stays unchecked when it does not.",
        items: [
          ["photos", "Two passport-style photographs", "Follow the photo instructions on the form."],
          ["id", "Copy of a government-issued photo identity document", ""],
          ["birth", "Copy of the birth certificate", "If it is unavailable or does not exist, use other evidence of birth and proof of that fact. Add a full English translation and a translator’s certification when the document is not in English."],
          ["entry", "Proof of inspection and admission, or inspection and parole", "Unless the filing is under INA 245(i). Examples are in the form instructions."],
          ["i140", "I-140 approval or receipt, or the I-140 filed with this I-485", "A copy of Form I-797 for the immigrant petition, unless Form I-485 is filed together with Form I-140."],
          ["status", "Evidence of continuous lawful status since arrival, or of a 245(k) exemption", "Employment-based applicants submit one or the other. The form instructions describe what counts."],
          ["j", "Supplement J, if a job offer is required", "Confirmation of a valid job offer, or a request for portability under INA 204(j). Not required at filing when the I-140 is filed together with the I-485 or is still pending."],
          ["intent", "Signed statement of intent to work in the I-140 field, if a self-petitioner", "Only for a self-petitioner."],
          ["medical", "Form I-693 medical examination, or a partial I-693 if that is what applies", "USCIS says a required I-693 must be submitted with Form I-485, or the application may be rejected."],
          ["i864", "Form I-864 or I-864EZ, if required", "Many employment-based applicants do not file an affidavit of support. Use it only when the instructions require it."],
          ["police", "Certified police and court records, if there were charges, arrests, or convictions", "All of them, regardless of the final disposition."],
          ["waivers", "I-601, I-212, J-1 or J-2 212(e) evidence, I-508, I-566, or Supplement A, if any of those apply", "Inadmissibility waiver, permission to reapply, two-year foreign residence compliance or waiver, diplomatic waiver, A/G/NATO form, or 245(i)."]
        ]
      },
      {
        title: "Derivative spouse or child",
        note: "Each derivative files a separate I-485. Skip this group when there is no derivative.",
        items: [
          ["deriv-own", "The principal items above, except Supplement J and the self-petitioner statement", ""],
          ["relationship", "Marriage certificate, or proof of the parent-child relationship", "If a marriage certificate is unavailable or does not exist, submit other evidence and proof of that fact, plus an English translation when needed."],
          ["prior", "Evidence each previous marriage ended, if that applies", ""],
          ["principal-category", "Proof of the principal applicant’s immigrant category", "Unless this I-485 is filed together with the principal’s I-485."],
          ["principal-485", "Proof of the principal’s I-485, or a copy of the principal’s green card", "Only when this application is not filed together with the principal’s I-485."]
        ]
      },
      {
        title: "Often filed in the same packet",
        note: "These are separate forms. The I-485 can be filed without them.",
        items: [
          ["i765", "Form I-765, if you want an employment authorization document", "Use the current form, fee, and instructions."],
          ["i131", "Form I-131, if you want a travel document", "Use the current form, fee, and instructions."]
        ]
      }
  ];

  let onChange = function () {};

  function loadChecks() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; }
    catch (err) { return {}; }
  }

  function showDate(iso) {
    const date = new Date(iso + "T00:00:00");
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function choiceLine() {
    const node = document.getElementById("using-choice");
    if (!node) return;
    const q = new URLSearchParams(location.search);
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem("opendates-priority") || "null") || {}; }
    catch (err) { saved = {}; }
    const category = q.get("category") || saved.category || "";
    const country = q.get("country") || saved.country || "";
    const pd = q.get("pd") || saved.pd || "";
    if (!NAMES[category] && !PLACES[country] && !/^\d{4}-\d{2}-\d{2}$/.test(pd)) {
      node.textContent = "Nothing is selected on the first page yet.";
      return;
    }
    const bits = [];
    if (NAMES[category]) bits.push(NAMES[category]);
    if (/^\d{4}-\d{2}-\d{2}$/.test(pd)) bits.push(showDate(pd));
    if (PLACES[country]) bits.push(PLACES[country]);
    let status = "";
    if (root.OpenDates && NAMES[category] && PLACES[country] && /^\d{4}-\d{2}-\d{2}$/.test(pd)) {
      const bulletin = root.OpenDates.seed();
      const column = COL[country];
      status = " " + root.OpenDates.judge(pd, bulletin.A.rows[category][column], bulletin.B.rows[category][column]).label + ".";
    }
    node.textContent = "From the first page: " + bits.join(" · ") + "." + status;
  }

  function formLink(name, slug) {
    return [name, "https://www.uscis.gov/" + slug, "https://www.uscis.gov/sites/default/files/document/forms/" + slug + "instr.pdf"];
  }

  const LINKS = {
    edition: [formLink("I-485", "i-485")],
    fee: [formLink("I-485", "i-485")],
    address: [formLink("I-485", "i-485")],
    photos: [formLink("I-485", "i-485")],
    id: [formLink("I-485", "i-485")],
    birth: [formLink("I-485", "i-485")],
    entry: [formLink("I-485", "i-485")],
    i140: [formLink("I-140", "i-140")],
    status: [formLink("I-485", "i-485")],
    j: [formLink("Supplement J", "i-485supj")],
    intent: [formLink("I-485", "i-485")],
    medical: [formLink("I-693", "i-693")],
    i864: [formLink("I-864", "i-864"), formLink("I-864EZ", "i-864ez")],
    police: [formLink("I-485", "i-485")],
    waivers: [formLink("I-601", "i-601"), formLink("I-212", "i-212"), formLink("I-612", "i-612"), formLink("I-508", "i-508"), formLink("I-566", "i-566"), formLink("Supplement A", "i-485supa")],
    "deriv-own": [formLink("I-485", "i-485")],
    relationship: [formLink("I-485", "i-485")],
    prior: [formLink("I-485", "i-485")],
    "principal-category": [formLink("I-485", "i-485")],
    "principal-485": [formLink("I-485", "i-485")],
    i765: [formLink("I-765", "i-765")],
    i131: [formLink("I-131", "i-131")]
  };

  function addLinks(li, id) {
    const forms = LINKS[id];
    if (!forms) return;
    const row = document.createElement("div");
    row.className = "form-links";
    forms.forEach(function (form) {
      const bit = document.createElement("span");
      const name = document.createElement("b");
      name.textContent = form[0];
      const req = document.createElement("a");
      req.href = form[1];
      req.target = "_blank";
      req.rel = "noopener";
      req.textContent = "Requirements";
      const instr = document.createElement("a");
      instr.href = form[2];
      instr.target = "_blank";
      instr.rel = "noopener";
      instr.textContent = "Instructions";
      bit.appendChild(name);
      bit.appendChild(req);
      bit.appendChild(instr);
      row.appendChild(bit);
    });
    li.appendChild(row);
  }

  function renderLists() {
    const box = document.getElementById("checks");
    if (!box) return;
    const saved = loadChecks();
    box.innerHTML = "";
    GROUPS.forEach(function (group) {
      const block = document.createElement("section");
      block.className = "sheet";
      const pad = document.createElement("div");
      pad.className = "sheet-pad";
      const title = document.createElement("h2");
      title.textContent = group.title;
      pad.appendChild(title);
      if (group.note) {
        const note = document.createElement("p");
        note.className = "note";
        note.textContent = group.note;
        pad.appendChild(note);
      }
      const list = document.createElement("ul");
      list.className = "check-list";
      group.items.forEach(function (item) {
        const li = document.createElement("li");
        const label = document.createElement("label");
        const input = document.createElement("input");
        input.type = "checkbox";
        input.dataset.id = item[0];
        input.checked = !!saved[item[0]];
        const span = document.createElement("span");
        span.appendChild(document.createTextNode(item[1]));
        if (item[2]) {
          const small = document.createElement("small");
          small.textContent = item[2];
          span.appendChild(small);
        }
        label.appendChild(input);
        label.appendChild(span);
        li.appendChild(label);
        addLinks(li, item[0]);
        list.appendChild(li);
      });
      pad.appendChild(list);
      block.appendChild(pad);
      box.appendChild(block);
    });
    count();
  }

  function count() {
    const node = document.getElementById("check-count");
    const boxes = document.querySelectorAll("#checks input[type=checkbox]");
    if (!node || !boxes.length) return;
    let on = 0;
    boxes.forEach(function (box) { if (box.checked) on += 1; });
    node.textContent = on + " of " + boxes.length + " checked";
  }

  function paint() {
    choiceLine();
    renderLists();
    onChange();
  }

  try { localStorage.removeItem("opendates-lang"); } catch (err) { /* private mode */ }

  const checks = document.getElementById("checks");
  if (checks) {
    checks.addEventListener("change", function (event) {
      if (!event.target.dataset || !event.target.dataset.id) return;
      const next = loadChecks();
      next[event.target.dataset.id] = event.target.checked;
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (err) { /* private mode */ }
      count();
    });
  }
  const clear = document.getElementById("clear-checks");
  if (clear) {
    clear.addEventListener("click", function () {
      try { localStorage.removeItem(KEY); } catch (err) { /* private mode */ }
      document.querySelectorAll("#checks input[type=checkbox]").forEach(function (box) { box.checked = false; });
      count();
    });
  }
  root.OpenDatesPack = {
    showDate: showDate,
    onChange: function (fn) { onChange = fn; },
    refreshChoice: choiceLine
  };
  paint();
})(typeof globalThis !== "undefined" ? globalThis : this);
