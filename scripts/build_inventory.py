#!/usr/bin/env python3
"""Build assets/inventory.js from the USCIS employment-based I-485 workbooks.

Rest of the World in these workbooks is every chargeability area except
mainland China, India, Mexico, and the Philippines. Available and Awaiting
Availability are added. A cell USCIS suppressed as "D" (1–9) stays unknown
when the other status is 0 or also suppressed. If the other status is a
published count, that count is kept: the hidden piece is at most 9.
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
    while r < 500:
        cat = grid.get((r, 2))
        month = grid.get((r, 4))
        if cat and token in str(cat) and month in MONTHS:
            hits += 1
            mi = MONTHS.index(month)
            for i, y in enumerate(years):
                data[y][mi] = merge(data[y][mi], cellval(grid.get((r, 5 + i))))
        r += 1
    if hits < 12:
        raise SystemExit(f"{token} matched only {hits} rows")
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


def main() -> None:
    snaps = []
    for name in FILES:
        grid = load_sheet(SRC / name, "Rest of the World")
        iso, short = asof_iso(grid)
        years = years_from(grid)
        cats = {key: extract(grid, token, years) for key, token in CATS.items()}
        snaps.append({"asof": iso, "short": short, "years": years, "cats": cats, "file": name})

    year_set = []
    for s in snaps:
        for y in s["years"]:
            if y not in year_set:
                year_set.append(y)
    lines = [
        "/* Generated by scripts/build_inventory.py. Do not edit by hand. */",
        "const ROW = {",
        '  chargeability: "Rest of the World",',
        '  excludes: ["mainland China", "India", "Mexico", "the Philippines"],',
        '  bulletin: {',
        '    label: "December 2026",',
        '    url: "https://travel.state.gov/content/travel/en/legal/visa-law0/visa-bulletin/2027/visa-bulletin-for-december-2026.html",',
        '    filingChart: "Dates for Filing"',
        "  },",
        "  categories: {",
        '    eb1: { id: "eb1", name: "EB-1", slug: "eb1",',
        '      lede: "Extraordinary ability, outstanding researchers, and multinational managers.",',
        "      fad: null, dff: null, defaultPd: [2025, 6],",
        "      chartFrom: [2024, 1], chartTo: [2026, 10], completeThrough: [2026, 10] },",
        '    eb2: { id: "eb2", name: "EB-2", slug: "eb2",',
        '      lede: "Advanced degrees and exceptional ability, including NIW.",',
        "      fad: [2025, 4, 1], dff: [2026, 3, 15], defaultPd: [2025, 8],",
        "      chartFrom: [2024, 1], chartTo: [2026, 9], completeThrough: [2026, 10] },",
        '    eb3: { id: "eb3", name: "EB-3", slug: "eb3",',
        '      lede: "Skilled workers and professionals. Other Workers is a separate line.",',
        "      fad: [2024, 6, 15], dff: [2024, 8, 1], defaultPd: [2024, 7],",
        "      chartFrom: [2023, 1], chartTo: [2025, 12], completeThrough: [2026, 10] },",
        '    ew: { id: "ew", name: "EB-3 Other Workers", slug: "ew",',
        '      lede: "The unskilled-worker subcategory. It has its own cutoff, separate from EB-3.",',
        "      fad: [2022, 6, 1], dff: [2022, 7, 1], defaultPd: [2022, 6],",
        "      chartFrom: [2021, 1], chartTo: [2022, 12], completeThrough: [2026, 10] }",
        "  },",
        "  snaps: [",
    ]
    for s in snaps:
        lines.append("    {")
        lines.append(f'      asof: "{s["asof"]}", short: "{s["short"]}", file: "{s["file"]}",')
        lines.append("      d: {")
        for key in CATS:
            lines.append(f"        {key}: {{")
            for y in year_set:
                row = s["cats"][key].get(y, [0] * 12)
                field = "prior" if y == "prior" else f"y{y}"
                lines.append(f"          {field}: {js_row(row)},")
            lines.append("        },")
        lines.append("      }")
        lines.append("    },")
    lines.append("  ]")
    lines.append("};")
    lines.append("if (typeof window !== 'undefined') window.ROW = ROW;")
    lines.append("if (typeof module !== 'undefined') module.exports = ROW;")
    OUT.write_text("\n".join(lines) + "\n")
    print(f"wrote {OUT}")
    for s in snaps:
        print(s["asof"], s["file"])


if __name__ == "__main__":
    main()
