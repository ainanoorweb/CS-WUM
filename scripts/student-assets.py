#!/usr/bin/env python3
"""
Student Area assets, built only from the official papers in source/Student/:

  * ClassWise_Timetable_Fall_2026_Updated_V1.pdf  -> one PDF + one preview image per class (page split, untouched)
  * Fall_2026_FINAL_DATESHEET.docx               -> converted to PDF with LibreOffice, then split per class
  * HEC_CURRICULUM_OF_COMPUTER_SCIENCE-2025.pdf   -> the CLO page(s) of each course taught this term + the scheme of studies

Nothing is retyped into the papers: students download the official pages. The JSON (src/data/student.json) only
carries what the page needs to let a student pick a class and a subject (codes, titles, credit hours, exam dates),
read from the same files.

Run: python3 scripts/student-assets.py   (needs pdftoppm, soffice, pypdf, pdfplumber, python-docx, Pillow)
"""
import json, os, re, shutil, subprocess, tempfile
from pathlib import Path

import docx, pdfplumber
from pypdf import PdfReader, PdfWriter
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'source' / 'Student'
TT = SRC / 'ClassWise_Timetable_Fall_2026_Updated_V1.pdf'
DS = SRC / 'Fall_2026_FINAL_DATESHEET.docx'
HEC = SRC / 'HEC_CURRICULUM_OF_COMPUTER_SCIENCE-2025.pdf'
OUT = ROOT / 'public' / 'docs' / 'fall-2026'
TERM = 'fall-2026'

ORD = {'3rd': 3, '5th': 5, '7th': 7}


def page_pdf(reader, pages, dest):
    w = PdfWriter()
    for p in pages:
        w.add_page(reader.pages[p - 1])
    dest.parent.mkdir(parents=True, exist_ok=True)
    with open(dest, 'wb') as f:
        w.write(f)


def preview(pdf, page, dest, width=1500):
    """Render one page of an official PDF to WebP (a screenshot of the paper, nothing redrawn)."""
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['pdftoppm', '-r', '170', '-png', '-f', str(page), '-l', str(page), str(pdf), f'{tmp}/p'], check=True)
        png = next(Path(tmp).glob('p*.png'))
        im = Image.open(png).convert('RGB')
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        dest.parent.mkdir(parents=True, exist_ok=True)
        im.save(dest, 'WEBP', quality=86, method=6)
        return im.width, im.height


def class_id(prog, sem, sec):
    return f'{prog.lower()}-{sem}-{sec.lower()}'


# ---------------------------------------------------------------- timetable
def timetable():
    reader = PdfReader(str(TT))
    classes = {}
    with pdfplumber.open(str(TT)) as pdf:
        for i, page in enumerate(pdf.pages, start=1):
            text = page.extract_text() or ''
            m = re.search(r'(BSCS|BSIT)\s+(\d)\w{2}\s+Semester\s+—\s+Section\s+([A-D])', text)
            if not m:
                continue  # trailing blank page
            prog, sem, sec = m.group(1), int(m.group(2)), m.group(3)
            cid = class_id(prog, sem, sec)
            courses = []
            for table in page.extract_tables():
                if table and table[0] and (table[0][0] or '').startswith('Course Code'):
                    for row in table[1:]:
                        code, subj, cr, fac = [(c or '').replace('\n', ' ').strip() for c in row[:4]]
                        if not code:
                            continue
                        abbr = re.search(r'\(([A-Za-z&]+)\)\s*$', subj)
                        fac = re.sub(r'\s*\(\d[\d\s-]{6,}\)', '', fac)  # drop phone numbers printed next to a name
                        courses.append({'code': code, 'title': re.sub(r'\s*\([A-Za-z&]+\)\s*$', '', subj).strip(),
                                        'abbr': abbr.group(1) if abbr else '', 'credits': cr, 'teacher': fac})
            base = OUT / 'timetable' / cid
            page_pdf(reader, [i], base.with_suffix('.pdf'))
            w, h = preview(TT, i, base.with_suffix('.webp'))
            classes[cid] = {'id': cid, 'program': prog, 'semester': sem, 'section': sec, 'courses': courses,
                            'timetable': {'page': i, 'w': w, 'h': h}}
    return classes


# ---------------------------------------------------------------- date sheet
def datesheet(classes):
    tmp = Path(tempfile.mkdtemp())
    subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', str(tmp), str(DS)], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    ds_pdf = tmp / (DS.stem + '.pdf')
    reader = PdfReader(str(ds_pdf))

    # rows, read in document order: a heading paragraph names the class, the next table with a "Date" column is its sheet
    d = docx.Document(str(DS))
    body = d.element.body
    from docx.table import Table
    W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
    HEAD = re.compile(r'BS\s*\(?(CS|IT)\)?[,\s]*(\d)(?:st|nd|rd|th).{0,45}?(?:section|Sec)[\s-]*([A-D])', re.I)
    rows_by = {}
    state = {'cur': None}

    def text_of(el):
        return ''.join(t.text or '' for t in el.iter(W + 't'))

    def heading(txt):
        m = HEAD.search(txt)
        if not m:
            return
        cid = class_id('BS' + m.group(1).upper(), int(m.group(2)), m.group(3).upper())
        state['cur'] = cid
        session = re.search(r'(20\d\d)\s*-\s*(20\d\d)', txt)
        if cid in classes and session:
            classes[cid]['session'] = f'{session.group(1)}–{session.group(2)}'

    def take(tbl_el):
        cur = state['cur']
        if not cur or cur in rows_by:
            return
        t = Table(tbl_el, d._body)
        head = [re.sub(r'\s+', ' ', c.text).strip() for c in t.rows[0].cells]
        if 'Date' not in head:
            return
        rows = []
        for r in t.rows[1:]:
            row = dict(zip(head, [c.text.strip() for c in r.cells]))
            subj = re.sub(r'\s+', ' ', row.get('Subject', '')).strip()
            if not subj or subj.lower() == 'practical':
                continue
            rows.append({'date': re.sub(r'\s+', '', row.get('Date', '')), 'subject': subj,
                         'time': re.sub(r'\s+', '', row.get('Time', '')), 'venue': row.get('Venue', '').strip()})
        rows_by[cur] = rows

    for el in d.element.body.iterchildren():
        if el.tag == W + 'tbl':
            take(el)
            continue
        if el.tag != W + 'p':
            continue
        inner = list(el.iter(W + 'tbl'))
        if not inner:
            heading(text_of(el))
            continue
        # a text box: its own paragraphs carry the heading, its tables the sheet
        for p_el in el.iter(W + 'p'):
            if not any(a.tag == W + 'tbl' for a in p_el.iterancestors()):
                heading(text_of(p_el))
        for t_el in inner:
            if not any(a.tag == W + 'tbl' for a in t_el.iterancestors()):
                take(t_el)

    # one page per class in the converted PDF
    for i, page in enumerate(reader.pages, start=1):
        txt = page.extract_text() or ''
        m = re.search(r'BS\s*\(?(CS|IT)\)?.*?(\d)(?:st|nd|rd|th).*?(?:section|Section|Sec)[\s-]*([A-D])', txt, re.I)
        if not m:
            continue
        cid = class_id('BS' + m.group(1).upper(), int(m.group(2)), m.group(3).upper())
        if cid not in classes:
            continue
        base = OUT / 'datesheet' / cid
        page_pdf(reader, [i], base.with_suffix('.pdf'))
        w, h = preview(ds_pdf, i, base.with_suffix('.webp'))
        classes[cid]['datesheet'] = {'page': i, 'w': w, 'h': h, 'exams': rows_by.get(cid, [])}
    shutil.copy(ds_pdf, OUT / 'Fall_2026_Date_Sheet.pdf')
    shutil.rmtree(tmp)


# ---------------------------------------------------------------- HEC outlines
# Course (by its abbreviation in the timetable) -> pages of the HEC booklet (PDF page numbers) that hold its CLOs.
HEC_PAGES = {
    'DS': ('Data Structures', [33]),
    'IS': ('Information Security', [33, 34]),
    'AI': ('Artificial Intelligence', [34]),
    'OS': ('Operating Systems', [34]),
    'CA': ('Computer Organization & Architecture', [34]),
    'AOA': ('Design and Analysis of Algorithms', [34, 35]),
    'TOA': ('Theory of Automata', [35]),
    'CC': ('Cloud Computing', [35]),
    'Calculus': ('Calculus and Analytical Geometry', [35]),
    'SRE': ('Software Requirement Engineering', [36]),
    'WT': ('Web Technologies', [47]),
    'DBA': ('DB Administration & Management', [47, 48]),
    'SNA': ('System & Network Administration', [48]),
    'HCI': ('Human Computer Interaction', [62]),
}
SCHEME = [17, 18, 19, 20]


def hec():
    reader = PdfReader(str(HEC))
    out = {}
    for abbr, (name, pages) in HEC_PAGES.items():
        slug = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
        base = OUT / 'hec' / slug
        page_pdf(reader, pages, base.with_suffix('.pdf'))
        shots = []
        for n, p in enumerate(pages):
            dest = OUT / 'hec' / f'{slug}-{n + 1}.webp'
            w, h = preview(HEC, p, dest, width=1100)
            shots.append({'src': f'docs/{TERM}/hec/{slug}-{n + 1}.webp', 'w': w, 'h': h})
        out[abbr] = {'name': name, 'pdf': f'docs/{TERM}/hec/{slug}.pdf', 'pages': [p - 9 for p in pages], 'shots': shots}
    page_pdf(reader, SCHEME, OUT / 'hec' / 'bscs-scheme-of-studies.pdf')
    w, h = preview(HEC, SCHEME[0], OUT / 'hec' / 'bscs-scheme-of-studies.webp', width=1100)
    return out, {'pdf': f'docs/{TERM}/hec/bscs-scheme-of-studies.pdf', 'src': f'docs/{TERM}/hec/bscs-scheme-of-studies.webp', 'w': w, 'h': h,
                 'pages': [p - 9 for p in SCHEME]}


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    classes = timetable()
    datesheet(classes)
    outlines, scheme = hec()
    shutil.copy(TT, OUT / 'Fall_2026_Class_Timetable.pdf')
    shutil.copy(DS, OUT / 'Fall_2026_Date_Sheet.docx')
    shutil.copy(HEC, OUT / 'HEC_Curriculum_Computer_Science_2025.pdf')

    ordered = sorted(classes.values(), key=lambda c: (c['program'], c['semester'], c['section']))
    data = {
        'term': 'Fall 2026',
        'shift': 'Morning',
        'files': {
            'timetable': f'docs/{TERM}/Fall_2026_Class_Timetable.pdf',
            'datesheetPdf': f'docs/{TERM}/Fall_2026_Date_Sheet.pdf',
            'datesheetDocx': f'docs/{TERM}/Fall_2026_Date_Sheet.docx',
            'curriculum': f'docs/{TERM}/HEC_Curriculum_Computer_Science_2025.pdf',
        },
        'scheme': scheme,
        'outlines': outlines,
        'classes': ordered,
    }
    (ROOT / 'src' / 'data' / 'student.json').write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n')
    missing = [c['id'] for c in ordered if 'datesheet' not in c]
    print(f'{len(ordered)} classes; date sheet missing for: {missing or "none"}')
    abbrs = sorted({x["abbr"] for c in ordered for x in c["courses"]})
    print('subjects:', abbrs)
    print('without HEC CLO pages:', [a for a in abbrs if a not in outlines])


if __name__ == '__main__':
    main()
