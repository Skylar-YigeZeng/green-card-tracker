/* Employment-based I-485 packing list. Checks and the language stay in this browser. */
(function (root) {
  const KEY = "opendates-i485";
  const LANG_KEY = "opendates-lang";
  const COL = { row: 0, china: 1, india: 2, mexico: 3, philippines: 4 };
  const STATUS = {
    "Waiting for priority date": "仍在等候優先日",
    "Filing date reached": "已到遞件日",
    "Final action date reached": "已到最終裁定日",
    "Enter a priority date": "請填優先日",
    "Unavailable": "此類別目前無簽證名額"
  };
  const NAMES = {
    en: { eb1: "EB-1", eb2: "EB-2", eb3: "EB-3", ew: "Other Workers" },
    "zh-Hant": { eb1: "EB-1", eb2: "EB-2", eb3: "EB-3", ew: "其他勞工" }
  };
  const PLACES = {
    en: {
      row: "Other Countries and Regions",
      china: "China-mainland born",
      india: "India",
      mexico: "Mexico",
      philippines: "Philippines"
    },
    "zh-Hant": {
      row: "其他國家與地區",
      china: "中國大陸出生",
      india: "印度",
      mexico: "墨西哥",
      philippines: "菲律賓"
    }
  };
  const GROUPS = {
    en: [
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
    ],
    "zh-Hant": [
      {
        title: "表格本身",
        items: [
          ["edition", "現行版本的 I-485，並簽名", "請用 uscis.gov/i-485 上的版本，並親自簽名。USCIS 說明不要把這份清單隨表格寄出。"],
          ["fee", "此版本表格的申請費", "以表格頁上的費用為準。沿用舊版說明的金額可能被退件。"],
          ["address", "此類別的收件地址或線上遞交方式", "請依現行表格頁上、職業類案件的收件或線上說明。"]
        ]
      },
      {
        title: "初次證明文件",
        note: "以下依 USCIS 職業類清單。寫著「若適用」的項目，不適用就不要勾。",
        items: [
          ["photos", "兩張護照規格照片", "請依表格上的照片說明。"],
          ["id", "政府核發、附照片的身分證件影本", ""],
          ["birth", "出生證明影本", "若無法取得或不存在，改附其他出生證明，以及無法取得的說明。文件不是英文時，附完整英文譯本與譯者證明。"],
          ["entry", "經檢查入境或假釋入境的證明", "依 INA 245(i) 申請者除外。例子見表格說明。"],
          ["i140", "I-140 核准或收件通知，或與此 I-485 一併遞交的 I-140", "除非 I-485 與 I-140 同時遞交，否則附移民申請的 I-797 影本。"],
          ["status", "入境後持續維持合法身分的證明，或 245(k) 豁免證明", "職業類申請人須附其中之一。何者可作為證明，見表格說明。"],
          ["j", "若案件需要工作邀請，附 Supplement J", "用來確認有效工作邀請，或依 INA 204(j) 申請轉換雇主。I-140 與 I-485 同時遞交，或 I-140 仍在審理中時，遞件當下不必附。"],
          ["intent", "自請人簽署聲明：將在 I-140 所載職業領域工作", "僅自請人需要。"],
          ["medical", "I-693 體檢，或說明所要求的部分 I-693", "USCIS 說明：若必須附 I-693，就要與 I-485 一起遞交，否則申請可能被退件。"],
          ["i864", "若規定要求，附 I-864 或 I-864EZ", "許多職業類申請人不必附經濟擔保書。僅在說明要求時附上。"],
          ["police", "若曾被控、逮捕或定罪，附經認證的警察與法院紀錄", "不論最後結果，全部附上。"],
          ["waivers", "若適用，附 I-601、I-212、J-1 或 J-2 的 212(e) 證明、I-508、I-566 或 Supplement A", "包括不准入境豁免、再入境許可、兩年回國居住的履行或豁免、外交豁免、A/G/NATO 表格，或 245(i)。"]
        ]
      },
      {
        title: "眷屬（配偶或子女）",
        note: "每位眷屬各自遞交一份 I-485。沒有眷屬就略過這一段。",
        items: [
          ["deriv-own", "上面主申請人的項目，但不含 Supplement J 與自請人聲明", ""],
          ["relationship", "結婚證書，或父母子女關係證明", "結婚證書無法取得或不存在時，改附其他證明及無法取得的說明；需要時附英文譯本。"],
          ["prior", "若適用，每次先前婚姻已結束的證明", ""],
          ["principal-category", "主申請人移民類別的證明", "除非這份 I-485 與主申請人的 I-485 同時遞交。"],
          ["principal-485", "主申請人 I-485 的證明，或主申請人綠卡影本", "僅在沒有與主申請人的 I-485 同時遞交時需要。"]
        ]
      },
      {
        title: "常一併遞交",
        note: "這些是另外的表格。I-485 可以不附它們。",
        items: [
          ["i765", "若要工作許可，附 I-765", "請用現行表格、費用與說明。"],
          ["i131", "若要旅行證件，附 I-131", "請用現行表格、費用與說明。"]
        ]
      }
    ]
  };
  const UI = {
    en: {
      "lang-label": "Language",
      "page-kicker": "Employment-based tools",
      "page-title": "Priority date",
      "page-lede": "Choose the category, priority date, and country here. The checker, the case page, the I-485 checklist, and the pending inventory open with this same choice.",
      "lab-cat": "Category",
      "lab-date": "Priority date",
      "lab-country": "Country",
      "pill-ew": "Other Workers",
      "pill-row": "Other countries",
      "pill-china": "China-mainland",
      "pill-india": "India",
      "pill-mexico": "Mexico",
      "pill-philippines": "Philippines",
      "nav-tools": "Tools",
      "nav-check": "Check a date",
      "nav-case": "Case status",
      "nav-method": "Data and method",
      "nav-about": "About",
      "card-check-h": "Check a date",
      "card-check-p": "Table A, Table B, and the status for the category, date, and country you chose above.",
      "card-check-a": "Open the checker",
      "card-case-h": "Case status",
      "card-case-p": "Paste a case from myUSCIS. This page keeps the priority date you chose above beside it.",
      "card-case-a": "Read a case",
      "card-file-h": "I-485 checklist",
      "card-file-p": "A packing list for an employment-based adjustment filing. Checks stay in this browser.",
      "card-file-a": "Open the checklist",
      "card-inv-h": "Pending inventory",
      "card-inv-p": "Pending I-485s for this category and country, with this priority date already filled in.",
      "card-inv-empty": "Choose a category",
      "card-inv-open": "Open {name} inventory",
      "choice-empty": "Nothing is selected yet.",
      "choice-tail": "The checker, case status, checklist, and inventory use this.",
      "foot-note": "Public arithmetic. Not legal advice.",
      "foot-method": "Data and method",
      "foot-about": "About",
      "foot-privacy": "Disclaimer and privacy",
      "file-kicker": "Employment-based Form I-485",
      "file-title": "Filing checklist",
      "file-lede": "Pack the application from the current USCIS list. Checks stay in this browser. This is a packing list, not a decision that a case should be filed.",
      "hero-title": "Do not mail this list",
      "hero-body": "USCIS says its checklist is only a preparation tool and does not replace the form instructions. Send copies unless the instructions ask for an original.",
      "links": "USCIS initial-evidence checklist",
      "req": "Requirements",
      "instr": "Instructions",
      "clear": "Clear checks",
      "using-empty": "Nothing is selected on the first page yet.",
      "using-from": "From the first page: ",
      "file-foot": "Unofficial. Not affiliated with USCIS. Not legal advice.",
      "back-tools": "Tools",
      "back-check": "Check a date",
      "back-privacy": "Disclaimer and privacy",
      count: function (n, total) { return n + " of " + total + " checked"; }
    },
    "zh-Hant": {
      "lang-label": "語言",
      "page-kicker": "職業移民工具",
      "page-title": "優先日",
      "page-lede": "在這裡選擇類別、優先日和國家。查日期、案件狀態、I-485 清單和待審庫存都會用同一個選擇。",
      "lab-cat": "類別",
      "lab-date": "優先日",
      "lab-country": "國家",
      "pill-ew": "其他勞工",
      "pill-row": "其他國家",
      "pill-china": "中國大陸",
      "pill-india": "印度",
      "pill-mexico": "墨西哥",
      "pill-philippines": "菲律賓",
      "nav-tools": "工具",
      "nav-check": "查日期",
      "nav-case": "案件狀態",
      "nav-method": "資料與方法",
      "nav-about": "關於",
      "card-check-h": "查日期",
      "card-check-p": "查看 Table A、Table B，以及上面所選類別、日期和國家的狀態。",
      "card-check-a": "開啟查詢",
      "card-case-h": "案件狀態",
      "card-case-p": "貼上 myUSCIS 的案件。這一頁會把你選的優先日放在旁邊。",
      "card-case-a": "讀取案件",
      "card-file-h": "I-485 清單",
      "card-file-p": "職業類調整身分的備件清單。勾選留在這個瀏覽器。",
      "card-file-a": "看清單",
      "card-inv-h": "待審庫存",
      "card-inv-p": "此類別與國家的待審 I-485，並填入這個優先日。",
      "card-inv-empty": "請先選類別",
      "card-inv-open": "開啟 {name} 庫存",
      "choice-empty": "尚未選擇。",
      "choice-tail": "查日期、案件狀態、清單和庫存都會用這個選擇。",
      "foot-note": "公開的算術。不是法律意見。",
      "foot-method": "資料與方法",
      "foot-about": "關於",
      "foot-privacy": "免責與隱私",
      "file-kicker": "職業類 I-485",
      "file-title": "遞交清單",
      "file-lede": "依 USCIS 現行清單準備申請。勾選只存在這個瀏覽器。這是備件清單，不是建議你是否應該遞件。",
      "hero-title": "請勿寄出這份清單",
      "hero-body": "USCIS 說明這份清單只供準備使用，不能取代表格說明。除非說明要求正本，否則寄影本。",
      "links": "USCIS 初次證明清單",
      "req": "要求",
      "instr": "說明",
      "clear": "清除勾選",
      "using-empty": "首頁尚未選擇。",
      "using-from": "來自首頁：",
      "file-foot": "非官方。與 USCIS 無關。不是法律意見。",
      "back-tools": "工具",
      "back-check": "查日期",
      "back-privacy": "免責與隱私",
      count: function (n, total) { return "已勾 " + n + "／" + total; }
    }
  };

  let lang = "en";
  let onChange = function () {};

  function loadChecks() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; }
    catch (err) { return {}; }
  }

  function showDate(iso) {
    const parts = String(iso).split("-");
    if (parts.length !== 3) return iso;
    if (lang === "zh-Hant") return Number(parts[0]) + "年" + Number(parts[1]) + "月" + Number(parts[2]) + "日";
    const date = new Date(iso + "T00:00:00");
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function text(key) {
    return UI[lang][key];
  }

  function applyStatic() {
    document.documentElement.lang = lang === "zh-Hant" ? "zh-Hant" : "en";
    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      const value = text(node.getAttribute("data-i18n"));
      if (typeof value === "string") node.textContent = value;
    });
    document.querySelectorAll("[data-set-lang]").forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-set-lang") === lang ? "true" : "false");
    });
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
    const names = NAMES[lang];
    const places = PLACES[lang];
    if (!names[category] && !places[country] && !/^\d{4}-\d{2}-\d{2}$/.test(pd)) {
      node.textContent = text("using-empty");
      return;
    }
    const bits = [];
    if (names[category]) bits.push(names[category]);
    if (/^\d{4}-\d{2}-\d{2}$/.test(pd)) bits.push(showDate(pd));
    if (places[country]) bits.push(places[country]);
    let status = "";
    if (root.OpenDates && names[category] && places[country] && /^\d{4}-\d{2}-\d{2}$/.test(pd)) {
      const bulletin = root.OpenDates.seed();
      const column = COL[country];
      const label = root.OpenDates.judge(pd, bulletin.A.rows[category][column], bulletin.B.rows[category][column]).label;
      const shown = lang === "zh-Hant" ? (STATUS[label] || label) : label;
      status = lang === "zh-Hant" ? shown + "。" : " " + label + ".";
    }
    node.textContent = text("using-from") + bits.join(" · ") + (lang === "zh-Hant" ? "。" : ".") + status;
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
      req.textContent = text("req");
      const instr = document.createElement("a");
      instr.href = form[2];
      instr.target = "_blank";
      instr.rel = "noopener";
      instr.textContent = text("instr");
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
    GROUPS[lang].forEach(function (group) {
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
    node.textContent = text("count")(on, boxes.length);
  }

  function paint() {
    applyStatic();
    choiceLine();
    renderLists();
    onChange();
  }

  function setLang(next) {
    lang = next === "zh-Hant" ? "zh-Hant" : "en";
    try { localStorage.setItem(LANG_KEY, lang); } catch (err) { /* private mode */ }
    paint();
  }

  try {
    const savedLang = localStorage.getItem(LANG_KEY);
    if (savedLang === "zh-Hant") lang = "zh-Hant";
  } catch (err) { /* start in English */ }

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
  document.querySelectorAll("[data-set-lang]").forEach(function (button) {
    button.addEventListener("click", function () { setLang(button.getAttribute("data-set-lang")); });
  });

  root.OpenDatesPack = {
    lang: function () { return lang; },
    text: text,
    showDate: showDate,
    onChange: function (fn) { onChange = fn; },
    refreshChoice: choiceLine,
    setLang: setLang
  };
  paint();
})(typeof globalThis !== "undefined" ? globalThis : this);
