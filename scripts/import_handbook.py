"""Rebuild the bundled catalogue from the supplied handbook (requires PyMuPDF)."""
import json
import re
import sys
from pathlib import Path
import fitz

source = Path(sys.argv[1])
doc = fitz.open(source)
texts = [re.sub(r'([MT]-)\s*([A-Z]+-)\s*(\d+)', r'\1\2\3', page.get_text()) for page in doc]

def records(pattern):
    result = []
    current = None
    for page, text in enumerate(texts, 1):
        match = re.search(pattern, text, re.S)
        if match:
            if current:
                result.append(current)
            current = {'id': match[2], 'name': ' '.join(match[1].split()), 'page': page, 'text': text[match.end():]}
        elif current:
            # Omit running headers on continuation pages.
            body = text.split(f'\n{page}\n', 1)[-1]
            current['text'] += '\n' + body
    if current:
        result.append(current)
    return result

modules = records(r'\n4\.\d+ Modul: (.*?)\s+\[(M-[A-Z]+-\d+)\]')
# Stop the last module at the start of the assessment section.
modules[-1]['text'] = modules[-1]['text'].split('\n5 Teilleistungen')[0]
components = records(r'\n5\.\d+ Teilleistung: (.*?)\s+\[(T-[A-Z]+-\d+)\]')

def field(text, name):
    m = re.search(r'(?:^|\n)' + re.escape(name) + r'\n([^\n]+)', text)
    return m[1].strip() if m else ''

def section(text, start, ends):
    m = re.search(r'(?:^|\n)' + re.escape(start) + r'\n(.*?)(?=\n(?:' + '|'.join(map(re.escape, ends)) + r')\n|\Z)', text, re.S)
    return m[1].strip() if m else ''

assessment_fields = ['Voraussetzungen', 'Modellierte Voraussetzungen', 'Qualifikationsziele', 'Inhalt', 'Zusammensetzung der Modulnote', 'Anmerkungen', 'Arbeitsaufwand', 'Empfehlungen', 'Lehr- und Lernformen']
component_map = {}
for c in components:
    lp = field(c['text'], 'Leistungspunkte')
    if not re.fullmatch(r'\d+(?:,\d+)? LP', lp):
        raise ValueError((c['id'], lp))
    component_map[c['id']] = {k:c[k] for k in ['id','name','page']} | {
        'lp': float(lp.split()[0].replace(',', '.')), 'type': field(c['text'], 'Teilleistungsart'),
        'assessment': section(c['text'], 'Erfolgskontrolle(n)', assessment_fields),
        'prerequisites': section(c['text'], 'Voraussetzungen', assessment_fields[1:]),
        'modeledPrerequisites': section(c['text'], 'Modellierte Voraussetzungen', assessment_fields[2:]),
    }

# Chapter 3 defines which modules may fill each subject and selection block.
structure = {}
for page in range(15, 24):
    for line in texts[page - 1].splitlines():
        heading = re.fullmatch(r'3\.\d+ (.+)', line)
        if heading:
            area = heading[1]
            group = None
        elif '(Wahl:' in line or line == 'Pflichtbestandteile':
            group = line.strip()
        else:
            row = re.match(r'^(M-[A-Z]+-\d+)\b', line)
            if row:
                entry = structure.setdefault(row[1], {'area': area, 'groups': []})
                assert entry['area'] == area and group
                entry['groups'].append(group)

out = []
for m in modules:
    t = m['text']
    lp = field(t, 'Leistungspunkte')
    if not re.fullmatch(r'\d+(?:,\d+)? LP', lp):
        raise ValueError((m['id'], lp))
    membership = section(t, 'Bestandteil von:', ['Voraussetzung für:', 'Leistungspunkte'])
    table = section(t, 'Kennung', ['Erfolgskontrolle(n)', 'Voraussetzungen', 'Qualifikationsziele'])
    component_groups = {}
    group = ''
    for line in table.splitlines():
        if line == 'Pflichtbestandteile' or '(Wahl:' in line:
            group = line.strip()
        for code in re.findall(r'\bT-[A-Z]+-\d+\b', line):
            component_groups.setdefault(code, group)
    component_ids = list(component_groups)
    missing = [x for x in component_ids if x not in component_map]
    for component_id in missing:
        component_map[component_id] = {'id': component_id, 'name': component_id, 'page': m['page'], 'lp': None, 'type': '', 'assessment': 'Listed in the module table; no separate assessment description found in this edition.', 'prerequisites': '', 'modeledPrerequisites': ''}
        print('No separate assessment description:', component_id)
    area = structure[m['id']]['area']
    out.append({k:m[k] for k in ['id','name','page']} | {
        'lp': float(lp.split()[0].replace(',', '.')), 'category': area, 'membership': membership, 'groups': structure[m['id']]['groups'],
        'offering': ' '.join(section(t, 'Turnus', ['Dauer']).split()), 'duration': ' '.join(section(t, 'Dauer', ['Sprache', 'Level', 'Version']).split()),
        'language': ' '.join(section(t, 'Sprache', ['Level', 'Version']).split()), 'version': field(t, 'Version'),
        'assessment': section(t, 'Erfolgskontrolle(n)', assessment_fields),
        'prerequisites': section(t, 'Voraussetzungen', assessment_fields[1:]),
        'modeledPrerequisites': section(t, 'Modellierte Voraussetzungen', assessment_fields[2:]),
        'components': [component_map[x] | {'group': component_groups[x]} for x in component_ids],
    })
assert {m['id'] for m in out} == set(structure) and len(out) == len(structure)
Path('src/data/handbook.json').write_text(json.dumps(out, ensure_ascii=False, indent=2)+'\n')
print(f'Imported {len(out)} modules and {len(component_map)} assessment descriptions.')
print('Areas:', sorted({m['category'] for m in out}))
