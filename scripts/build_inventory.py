#!/usr/bin/env python3
"""Build assets/inventory.js from the USCIS employment-based I-485 workbooks.

Each chargeability area is its own sheet: Rest of the World, China, India,
Mexico, and the Philippines. India splits EB-2/EB-3 (2006–2015) from the
other categories (2017–2026). Available and Awaiting Availability are added.
A cell USCIS suppressed as "D" (1–9) stays unknown when the other status is
0 or also suppressed. If the other status is a published count, that count
is kept: the hidden piece is at most 9.
"""

from __future__ import annotations

import re
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "data" / "uscis"
OUT = ROOT / "assets" / "inventory.js"
MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]
FILES = [
    "eb_inventory_september_2026_v1.xlsx",
    "eb_inventory_october_2026_v1.xlsx",
    "eb_inventory_november_2026_v1.xlsx",
]
CATS = {
    "eb1": "(EB1)",
    "eb2": "(EB2)",
    "eb3": "(EB3)",
    "ew": "Other Worker",
}
CAT_META = {
    "eb1": ("EB-1", "eb1", "Extraordinary ability, outstanding researchers, and multinational managers."),
    "eb2": ("EB-2", "eb2", "Advanced degrees and exceptional ability, including NIW."),
    "eb3": ("EB-3", "eb3", "Skilled workers and professionals. Other Workers is a separate line."),
    "ew": ("EB-3 Other Workers", "ew", "The unskilled-worker subcategory. It has its own cutoff, separate from EB-3."),
}
# December 2026 Table A, then Table B. None means Current.
CUTOFFS = {
    "row": {
        "eb1": (None, None),
        "eb2": ([2025, 4, 1], [2026, 3, 15]),
        "eb3": ([2024, 6, 15], [2024, 8, 1]),
        "ew": ([2022, 6, 1], [2022, 7, 1]),
    },
    "china": {
        "eb1": ([2023, 8, 1], [2024, 7, 1]),
        "eb2": ([2021, 10, 1], [2023, 1, 1]),
        "eb3": ([2022, 1, 22], [2024, 4, 1]),
        "ew": ([2019, 10, 1], [2020, 10, 1]),
    },
    "india": {
        "eb1": ([2023, 2, 1], [2024, 7, 1]),
        "eb2": ([2013, 11, 1], [2015, 1, 15]),
        "eb3": ([2014, 1, 22], [2015, 1, 15]),
        "ew": ([2014, 1, 22], [2015, 1, 15]),
    },
    "mexico": {
        "eb1": (None, None),
        "eb2": ([2025, 4, 1], [2026, 3, 15]),
        "eb3": ([2024, 6, 15], [2024, 8, 1]),
        "ew": ([2022, 6, 1], [2022, 7, 1]),
    },
    "philippines": {
        "eb1": (None, None),
        "eb2": ([2025, 4, 1], [2026, 3, 15]),
        "eb3": ([2023, 8, 15], [2024, 1, 1]),
        "ew": ([2022, 1, 1], [2022, 6, 1]),
    },
}
AREAS = [
    ("row", "Rest of the World", ["Rest of the World"]),
    ("china", "China-mainland born", ["China"]),
    ("india", "India", ["India (EB1 EW3 EB4 CRW EB5)", "India (EB2 EB3)"]),
    ("mexico", "Mexico", ["Mexico"]),
    ("philippines", "Philippines", ["Philippines"]),
]


def load_sheet(path: Path, sheet_name: str):
    z = zipfile.ZipFile(path)
    ss = []
    root = ET.fromstring(z.read("xl/sharedStrings.xml"))
    for si in root.findall("m:si", NS):
        ss.append("".join(t.text or "" for t in si.findall(".//m:t", NS)))
    wb = ET.fromstring(z.read("xl/workbook.xml"))
    sheets = wb.findall("m:sheets/m:sheet", NS)
    rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
    rid_to = {rel.attrib["Id"]: rel.attrib["Target"] for rel in rels}
    target = None
    for s in sheets:
        if s.attrib["name"] == sheet_name:
            target = rid_to[s.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]]
    if target is None:
        raise SystemExit(f"{path.name} has no sheet {sheet_name}")
    if not target.startswith("xl/"):
        target = "xl/" + target.lstrip("/")
    root = ET.fromstring(z.read(target))

    def colrow(cell: str):
        m = re.match(r"([A-Z]+)(\d+)", cell)
        return m.group(1), int(m.group(2))

    def colnum(col: str) -> int:
        n = 0
        for ch in col:
            n = n * 26 + ord(ch) - 64
        return n

    grid = {}
    for c in root.findall(".//m:c", NS):
        ref = c.attrib.get("r")
        if not ref:
            continue
        col, row = colrow(ref)
        t = c.attrib.get("t")
        v = c.find("m:v", NS)
        if t == "s" and v is not None and v.text:
            val = ss[int(v.text)]
        elif v is not None:
            val = v.text
        else:
            val = None
        grid[(row, colnum(col))] = val
    return grid


def years_from(grid) -> list:
    years = []
    c = 5
    while c < 40:
        h = grid.get((4, c))
        if not h:
            break
        h = str(h)
        if "Prior Years" in h:
            years.append("prior")
        else:
            m = re.search(r"(20\d\d)", h)
            if not m:
                break
            years.append(int(m.group(1)))
        c += 1
    return years


def cellval(raw):
    if raw is None or str(raw).strip() in ("", "-"):
        return 0
    if str(raw).strip() == "D":
        return None
    return int(float(raw))


def merge(a, b):
    if a is None and b is None:
        return None
    if a is None:
        return None if b == 0 else b
    if b is None:
        return None if a == 0 else a
    return a + b


def extract(grid, token: str, years: list):
    data = {y: [0] * 12 for y in years}
    r = 5
    hits = 0
    while r < 800:
        cat = grid.get((r, 2))
        month = grid.get((r, 4))
        if cat and token in str(cat) and month in MONTHS:
            hits += 1
            mi = MONTHS.index(month)
            for i, y in enumerate(years):
                data[y][mi] = merge(data[y][mi], cellval(grid.get((r, 5 + i))))
        r += 1
    if hits == 0:
        return None
    return data


def js_cell(v) -> str:
    return "null" if v is None else str(v)


def js_row(arr) -> str:
    return "[" + ",".join(js_cell(v) for v in arr) + "]"


def asof_iso(grid) -> str:
    text = str(grid.get((3, 1), ""))
    m = re.search(r"As of ([A-Za-z]+) (\d+), (\d{4})", text)
    if not m:
        raise SystemExit(f"no as-of date in {text!r}")
    month = MONTHS.index(m.group(1)) + 1
    return f"{m.group(3)}-{month:02d}-{int(m.group(2)):02d}", f"{m.group(1)[:3]} {int(m.group(2))}"


def js_date(value) -> str:
    if value is None:
        return "null"
    return "[" + ",".join(str(n) for n in value) + "]"


def chart_window(fad, dff, years: list):
    nums = [y for y in years if y != "prior"]
    first, last = min(nums), max(nums)
    if fad is None:
        start = max(first, last - 2)
        end_m = 10 if last == 2026 else 12
        return [start, 1], [last, end_m]
    end_y = fad[0]
    if dff:
        end_y = max(end_y, dff[0])
    start = max(first, fad[0] - 1)
    end = min(last, end_y + 1)
    if end < start:
        end = start
    end_m = 10 if end == 2026 else 12
    return [start, 1], [end, end_m]


def load_area(path: Path, sheet_names: list):
    cats = {key: {} for key in CATS}
    iso = short = None
    for sheet in sheet_names:
        grid = load_sheet(path, sheet)
        iso, short = asof_iso(grid)
        years = years_from(grid)
        for key, token in CATS.items():
            data = extract(grid, token, years)
            if data:
                cats[key].update(data)
    for key, data in cats.items():
        if not data:
            raise SystemExit(f"{path.name} {sheet_names} missing {key}")
    return {"asof": iso, "short": short, "cats": cats, "file": path.name}


def main() -> None:
    built = []
    for area_id, label, sheets in AREAS:
        snaps = [load_area(SRC / name, sheets) for name in FILES]
        built.append((area_id, label, sheets, snaps))

    lines = [
        "/* Generated by scripts/build_inventory.py. Do not edit by hand. */",
        "const INVENTORY = {",
    ]
    for area_id, label, sheets, snaps in built:
        lines.append(f"  {area_id}: {{")
        lines.append(f'    id: "{area_id}",')
        lines.append(f'    chargeability: {label!r},')
        lines.append("    bulletin: {")
        lines.append('      label: "December 2026",')
        lines.append('      url: "https://travel.state.gov/content/travel/en/legal/visa-law0/visa-bulletin/2027/visa-bulletin-for-december-2026.html",')
        lines.append('      filingChart: "Dates for Filing"')
        lines.append("    },")
        lines.append("    categories: {")
        for key in CATS:
            name, slug, lede = CAT_META[key]
            years = []
            for snap in snaps:
                for y in snap["cats"][key]:
                    if y not in years:
                        years.append(y)
            fad, dff = CUTOFFS[area_id][key]
            chart_from, chart_to = chart_window(fad, dff, years)
            nums = [y for y in years if y != "prior"]
            last = max(nums)
            complete = [2026, 10] if 2026 in nums else [last, 12]
            default = [fad[0], fad[1]] if fad else [max(nums[0], last - 1), 6]
            lines.append(f'      {key}: {{ id: "{key}", name: "{name}", slug: "{slug}",')
            lines.append(f"        lede: {lede!r},")
            lines.append(f"        fad: {js_date(fad)}, dff: {js_date(dff)}, defaultPd: {js_date(default)},")
            lines.append(f"        chartFrom: {js_date(chart_from)}, chartTo: {js_date(chart_to)}, completeThrough: {js_date(complete)} }},")
        lines.append("    },")
        lines.append("    snaps: [")
        for snap in snaps:
            lines.append("      {")
            lines.append(f'        asof: "{snap["asof"]}", short: "{snap["short"]}", file: "{snap["file"]}",')
            lines.append("        d: {")
            for key in CATS:
                year_set = []
                for item in snaps:
                    for y in item["cats"][key]:
                        if y not in year_set:
                            year_set.append(y)
                lines.append(f"          {key}: {{")
                for y in year_set:
                    row = snap["cats"][key].get(y, [0] * 12)
                    field = "prior" if y == "prior" else f"y{y}"
                    lines.append(f"            {field}: {js_row(row)},")
                lines.append("          },")
            lines.append("        }")
            lines.append("      },")
        lines.append("    ]")
        lines.append("  },")
    lines.append("};")
    lines.append("if (typeof window !== 'undefined') { window.INVENTORY = INVENTORY; window.ROW = INVENTORY.row; }")
    lines.append("if (typeof module !== 'undefined') module.exports = INVENTORY;")
    OUT.write_text("\n".join(lines) + "\n")
    print(f"wrote {OUT}")
    for area_id, label, sheets, snaps in built:
        last = snaps[-1]
        print(area_id, last["asof"], {k: sorted(v)[:3] for k, v in ((kk, [y for y in d if y != "prior"]) for kk, d in last["cats"].items())})


if __name__ == "__main__":
    main()
