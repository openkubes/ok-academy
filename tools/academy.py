#!/usr/bin/env python3
"""OpenKubes Academy: validate the repository and build the versioned bundles.

  python3 tools/academy.py validate   # schemas + consistency rules
  python3 tools/academy.py build      # validate, then write dist/ and editions/web/academy/
  python3 tools/academy.py check      # build into a temp dir and fail if dist/ is not up to date

Output is deterministic: same repository state -> byte-identical files (no timestamps)."""
import hashlib, json, pathlib, re, shutil, sys, tempfile
import yaml
from jsonschema import Draft202012Validator

ROOT = pathlib.Path(__file__).resolve().parents[1]
MAT_ORDER = ['qualified', 'implemented', 'experimental', 'planned']
EXEC_RE = re.compile(r'^(ok|make)\s[^()]*$')


class Fail(Exception):
    pass


def y(path):
    return yaml.safe_load((ROOT / path).read_text(encoding='utf-8'))


def j(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8'))


# ---------------------------------------------------------------- load
def load():
    R = {
        'versions': y('versions.yaml'),
        'curriculum': y('curriculum/curriculum.yaml'),
        'practice': y('content/practice/practice.yaml'),
        'actions': y('contracts/actions.yaml'),
        'adapters': {p.stem: yaml.safe_load(p.read_text(encoding='utf-8')) for p in sorted((ROOT / 'contracts/adapters').glob('*.yaml'))},
        'capabilities': y('maturity/capabilities.yaml'),
        'labLevels': y('maturity/lab-levels.yaml'),
        'compat': y('releases/compatibility.yaml'),
        'sources': y('sources/references.yaml'),
        'diagrams': y('diagrams/diagrams.yaml'),
        'labs': {p.stem: yaml.safe_load(p.read_text(encoding='utf-8')) for p in sorted((ROOT / 'labs').glob('*.yaml'))},
        'config': j('editions/web/config.json'),
    }
    R['langs'] = R['config']['languages']
    R['i18n'] = {l: {n: y(f'content/i18n/{l}/{n}.yaml') for n in ['curriculum', 'practice', 'contracts', 'capabilities', 'meta', 'diagrams']} for l in R['langs']}
    R['ui'] = {l: j(f'editions/web/i18n/{l}.json') for l in R['langs']}
    return R


def lesson_file(lang, fname):
    p = ROOT / f'content/lessons/{lang}/{fname}'
    if not p.exists():
        raise Fail(f'missing lesson file content/lessons/{lang}/{fname}')
    text = p.read_text(encoding='utf-8')
    m = re.match(r'^---\n(.*?)\n---\n\n?(.*)$', text, re.S)
    if not m:
        raise Fail(f'{p}: missing front matter')
    return yaml.safe_load(m.group(1)), m.group(2).strip('\n')


def parse_blocks(md, where):
    # Fenced ```sh blocks hold exact commands; they are kept verbatim (blank lines included).
    blocks = []
    for i, part in enumerate(re.split(r'^```[a-z]*\n(.*?)^```$', md.strip(), flags=re.S | re.M)):
        if i % 2:
            blocks.append({'t': 'code', 'x': part.rstrip('\n')})
        elif part.strip():
            blocks += parse_text_blocks(part, where)
    return blocks


def parse_text_blocks(md, where):
    blocks = []
    for chunk in re.split(r'\n\s*\n', md.strip()):
        lines = chunk.split('\n')
        if chunk.startswith('### '):
            blocks.append({'t': 'h', 'x': chunk[4:].strip()})
        elif all(l.startswith('- ') for l in lines):
            blocks.append({'t': 'ul', 'x': [l[2:] for l in lines]})
        elif chunk.startswith('> [!'):
            m = re.match(r'^> \[!([a-z]+)\]$', lines[0])
            if not m:
                raise Fail(f'{where}: bad callout {lines[0]!r}')
            kind = m.group(1)
            if kind not in MAT_ORDER + ['tip']:
                raise Fail(f'{where}: unknown callout kind {kind}')
            text = ' '.join(l[2:] if l.startswith('> ') else l for l in lines[1:])
            blocks.append({'t': 'note', 'kind': kind, 'x': text})
        elif re.match(r'^!\[diagram\]\(diagram:([a-z0-9-]+)\)$', chunk):
            blocks.append({'t': 'fig', 'x': re.match(r'^!\[diagram\]\(diagram:([a-z0-9-]+)\)$', chunk).group(1)})
        else:
            blocks.append({'t': 'p', 'x': ' '.join(lines)})
    return blocks


# ---------------------------------------------------------------- validate
def schema_check(name, data, where):
    v = Draft202012Validator(json.loads((ROOT / f'schemas/{name}.schema.json').read_text()))
    errs = sorted(v.iter_errors(data), key=lambda e: list(e.path))
    if errs:
        raise Fail(f'{where}: ' + '; '.join(f'{"/".join(map(str, e.path))}: {e.message}' for e in errs[:5]))


def keyset(d, where, expected):
    got = set(d or {})
    if got != set(expected):
        raise Fail(f'{where}: missing {sorted(set(expected) - got)}, extra {sorted(got - set(expected))}')


def validate(R):
    schema_check('curriculum', R['curriculum'], 'curriculum/curriculum.yaml')
    schema_check('practice', R['practice'], 'content/practice/practice.yaml')
    schema_check('actions', R['actions'], 'contracts/actions.yaml')
    for k, a in R['adapters'].items():
        schema_check('adapter', a, f'contracts/adapters/{k}.yaml')
    schema_check('capabilities', R['capabilities'], 'maturity/capabilities.yaml')
    schema_check('compatibility', R['compat'], 'releases/compatibility.yaml')
    schema_check('sources', R['sources'], 'sources/references.yaml')
    for k, lab in R['labs'].items():
        schema_check('lab', lab, f'labs/{k}.yaml')

    src = [s['id'] for s in R['sources']['sources']]
    if len(src) != len(set(src)):
        raise Fail('duplicate source ids')
    src = set(src)

    def refs(lst, where):
        for s in lst:
            if s not in src:
                raise Fail(f'{where}: unknown source {s}')

    # unique ids
    chapters = R['curriculum']['chapters']
    lessons = [l for c in chapters for l in c.get('lessons', [])]
    P = R['practice']
    for kind, ids in [('chapter', [c['id'] for c in chapters]), ('lesson', [l['id'] for l in lessons]),
                      ('card', [x['id'] for x in P['cards']]), ('quiz', [x['id'] for x in P['quiz']]),
                      ('scenario', [x['id'] for x in P['scenarios']]), ('action', [a['id'] for a in R['actions']['actions']]),
                      ('capability', [c['id'] for c in R['capabilities']['capabilities']])]:
        if len(ids) != len(set(ids)):
            raise Fail(f'duplicate {kind} ids')
    chap_n = {c['n'] for c in chapters}
    for x in P['cards'] + P['quiz'] + P['scenarios']:
        if x['chapter'] not in chap_n:
            raise Fail(f'{x["id"]}: unknown chapter {x["chapter"]}')
    for x in P['quiz'] + P['scenarios']:
        if x['answer'] not in x['options']:
            raise Fail(f'{x["id"]}: answer {x["answer"]} is not an option')
    for c in chapters:
        if c['status'] == 'complete' and not c.get('lessons'):
            raise Fail(f'{c["id"]}: complete chapter without lessons')
    for l in lessons:
        refs(l['sources'], f'lesson {l["id"]}')
    phases = set(R['actions']['phases'])
    action_ids = [a['id'] for a in R['actions']['actions']]
    for a in R['actions']['actions']:
        if a['phase'] not in phases:
            raise Fail(f'action {a["id"]}: unknown phase')
        refs(a['sources'], f'action {a["id"]}')
    for c in R['capabilities']['capabilities']:
        refs(c['sources'], f'capability {c["id"]}')

    # releases and verified command mappings
    rel = {r['id']: r for r in R['compat']['runtime']}
    for r in rel.values():
        refs(r['sources'], f'release {r["id"]}')
        for ad in r['adapters']:
            if ad not in R['adapters']:
                raise Fail(f'release {r["id"]}: unknown adapter {ad}')
    for k, a in R['adapters'].items():
        cmds = a.get('commands', {})
        if cmds and a['maturity'] not in ('implemented', 'qualified'):
            raise Fail(f'adapter {k}: maturity {a["maturity"]} may not carry command mappings')
        if cmds and not re.fullmatch(r'[0-9a-f]{40}', str(a['interface'].get('ref') or '')):
            raise Fail(f'adapter {k}: command mappings need interface.ref = a full 40-hex commit of the verified interface')
        qr = a['interface']['qualifiedRelease']
        if qr is not None and not rel.get(qr, {}).get('qualified'):
            raise Fail(f'adapter {k}: qualifiedRelease {qr} is not a qualified release')
        for aid, m in cmds.items():
            if aid not in action_ids:
                raise Fail(f'adapter {k}: unknown action {aid}')
            refs(m['sources'], f'adapter {k}/{aid}')
            vr = m['verifiedRelease']
            if vr is not None and not rel.get(vr, {}).get('qualified'):
                raise Fail(f'adapter {k}/{aid}: verifiedRelease {vr} is not qualified')
        for aid, m in a.get('intended', {}).items():
            if aid not in action_ids:
                raise Fail(f'adapter {k}: intended for unknown action {aid}')
            refs(m['sources'], f'adapter {k}/intended/{aid}')
    for k, lab in R['labs'].items():
        if not rel.get(lab['release'], {}).get('qualified'):
            raise Fail(f'lab {k}: release {lab["release"]} is not qualified; labs are only allowed for qualified releases')
        refs(lab['sources'], f'lab {k}')

    if str(R['config'].get('webEdition')) != str(R['versions']['webEdition']):
        raise Fail('editions/web/config.json webEdition differs from versions.yaml')

    # languages: full coverage, no extras
    ref_ui = None
    for lang in R['langs']:
        T = R['i18n'][lang]
        keyset(T['curriculum'], f'{lang}/curriculum', [c['id'] for c in chapters])
        for c in chapters:
            t = T['curriculum'][c['id']]
            if not t.get('title'):
                raise Fail(f'{lang}/{c["id"]}: missing title')
            keyset(t.get('objectives'), f'{lang}/{c["id"]}/objectives', c['objectives'])
            keyset(t.get('topics'), f'{lang}/{c["id"]}/topics', c['topics'])
            for l in c.get('lessons', []):
                fm, body = lesson_file(lang, l['file'])
                if str(fm.get('id')) != l['id'] or not fm.get('title'):
                    raise Fail(f'{lang}/{l["file"]}: front matter id/title')
                for b in parse_blocks(body, f'{lang}/{l["file"]}'):
                    if b['t'] == 'fig' and b['x'] not in {d['id'] for d in R['diagrams']['diagrams']}:
                        raise Fail(f'{lang}/{l["file"]}: unknown diagram {b["x"]}')
        tp = T['practice']
        for kind in ['cards', 'quiz', 'scenarios']:
            keyset(tp.get(kind), f'{lang}/practice/{kind}', [x['id'] for x in P[kind]])
        for x in P['quiz'] + P['scenarios']:
            kind = 'quiz' if x in P['quiz'] else 'scenarios'
            keyset(tp[kind][x['id']].get('options'), f'{lang}/practice/{x["id"]}/options', x['options'])
        tc = T['contracts']
        keyset(tc.get('phases'), f'{lang}/contracts/phases', R['actions']['phases'])
        keyset(tc.get('actions'), f'{lang}/contracts/actions', action_ids)
        keyset(tc.get('adapters'), f'{lang}/contracts/adapters', R['adapters'])
        en_t = R['i18n'][R['langs'][0]]['contracts']['actions']
        for aid in action_ids:
            for f in ['prerequisites', 'outcome', 'invariants', 'validation']:
                if len(tc['actions'][aid][f]) != len(en_t[aid][f]):
                    raise Fail(f'{lang}/contracts/{aid}/{f}: item count differs from {R["langs"][0]}')
        for k, a in R['adapters'].items():
            disp = tc['adapters'][k].get('display', {})
            keyset(disp, f'{lang}/contracts/adapters/{k}/display', action_ids)
            for aid, d in disp.items():
                m = a.get('commands', {}).get(aid)
                if m is None and EXEC_RE.match(d):
                    raise Fail(f'{lang}/{k}/{aid}: display "{d}" looks like a command but no verified mapping exists')
                if m is not None and not d.startswith(m['command']):
                    raise Fail(f'{lang}/{k}/{aid}: display does not start with the mapped command')
        keyset(T['capabilities'], f'{lang}/capabilities', [c['id'] for c in R['capabilities']['capabilities']])
        keyset(T['meta'].get('maturity'), f'{lang}/meta/maturity', MAT_ORDER)
        keyset(T['meta'].get('labLevels'), f'{lang}/meta/labLevels', [x['id'] for x in R['labLevels']['levels']])
        keyset(T['diagrams'].get('labels'), f'{lang}/diagrams', next(d['labels'] for d in R['diagrams']['diagrams'] if d['id'] == 'arch'))
        ui_keys = flat_keys(R['ui'][lang])
        if ref_ui is None:
            ref_ui = ui_keys
        elif ui_keys != ref_ui:
            raise Fail(f'editions/web/i18n/{lang}.json: keys differ ({sorted(ui_keys ^ ref_ui)[:5]})')
    return True


def flat_keys(d, p=''):
    out = set()
    for k, v in d.items():
        out |= flat_keys(v, p + k + '.') if isinstance(v, dict) else {p + k}
    return out


# ---------------------------------------------------------------- build
def bundle(R, lang):
    T, V = R['i18n'][lang], R['versions']
    srcmap = {s['id']: s for s in R['sources']['sources']}
    chapters = []
    for c in R['curriculum']['chapters']:
        t = T['curriculum'][c['id']]
        ch = {'n': c['n'], 'id': c['id'], 'status': c['status'], 'title': t['title'],
              'objectives': [{'id': o, 'text': t['objectives'][o]} for o in c['objectives']],
              'topics': [{'id': o, 'text': t['topics'][o]} for o in c['topics']]}
        if c.get('lessons'):
            ch['lessons'] = []
            for l in c['lessons']:
                fm, body = lesson_file(lang, l['file'])
                ch['lessons'].append({'id': l['id'], 'title': fm['title'], 'minutes': l['minutes'], 'sources': l['sources'],
                                      'markdown': body, 'blocks': parse_blocks(body, l['file'])})
        chapters.append(ch)
    P, tp = R['practice'], T['practice']
    practice = {
        'cards': [{'id': x['id'], 'chapter': x['chapter'], 'front': tp['cards'][x['id']]['front'], 'back': tp['cards'][x['id']]['back']} for x in P['cards']],
        'quiz': [{'id': x['id'], 'chapter': x['chapter'], 'question': tp['quiz'][x['id']]['question'],
                  'options': [{'id': o, 'text': tp['quiz'][x['id']]['options'][o]} for o in x['options']],
                  'answer': x['answer'], 'explanation': tp['quiz'][x['id']]['explanation']} for x in P['quiz'] if not x.get('retired')],
        'scenarios': [{'id': x['id'], 'chapter': x['chapter'], 'title': tp['scenarios'][x['id']]['title'], 'situation': tp['scenarios'][x['id']]['situation'],
                       'options': [{'id': o, 'text': tp['scenarios'][x['id']]['options'][o]} for o in x['options']],
                       'answer': x['answer'], 'explanation': tp['scenarios'][x['id']]['explanation']} for x in P['scenarios']]}
    tc = T['contracts']
    rel = {r['id']: r for r in R['compat']['runtime']}
    adapters = [{'id': k, 'name': tc['adapters'][k]['name'], 'version': tc['adapters'][k]['version'], 'note': tc['adapters'][k]['note'],
                 'adapterVersion': a['adapterVersion'], 'maturity': a['maturity'], 'interface': a['interface']} for k, a in R['adapters'].items()]
    actions = []
    for a in R['actions']['actions']:
        t = tc['actions'][a['id']]
        cmds = {}
        for k, ad in R['adapters'].items():
            m = ad.get('commands', {}).get(a['id'])
            cmds[k] = {'display': tc['adapters'][k]['display'][a['id']], 'command': m['command'] if m else None,
                       'verified': bool(m), 'verifiedRelease': m['verifiedRelease'] if m else None,
                       'labEligible': bool(m and m['verifiedRelease'] and rel.get(m['verifiedRelease'], {}).get('qualified')),
                       'sources': m['sources'] if m else ad.get('intended', {}).get(a['id'], {}).get('sources', [])}
        actions.append({'id': a['id'], 'phase': a['phase'], 'role': a['role'], 'roleLabel': tc['roles'][a['role']], 'maturity': a['maturity'],
                        'title': t['title'], 'prerequisites': t['prerequisites'], 'outcome': t['outcome'], 'invariants': t['invariants'],
                        'validation': t['validation'], 'sources': a['sources'], 'commands': cmds})
    caps = [{'id': c['id'], 'maturity': c['maturity'], 'sources': c['sources'], **T['capabilities'][c['id']]} for c in R['capabilities']['capabilities']]
    make = R['adapters']['make-oklab']['commands']
    diagrams = {}
    for d in R['diagrams']['diagrams']:
        if d['kind'] == 'architecture':
            diagrams[d['id']] = {'kind': d['kind'], 'labels': T['diagrams']['labels']}
        else:
            diagrams[d['id']] = {'kind': d['kind'], 'adapter': d['adapter'], 'lanes': [
                {'phase': ln['phase'], 'label': tc['phases'][ln['phase']], 'steps': [make[s]['command'].split()[1] for s in ln['steps']]} for ln in d['lanes']]}
    return {
        'format': 'openkubes.academy/bundle/v1', 'lang': lang,
        'versions': {'curriculum': V['curriculum'], 'bundleFormat': V['bundleFormat'], 'progressSchema': V['progressSchema'], 'evidenceSchema': V['evidenceSchema']},
        'asOf': str(V['asOf']), 'license': {'content': 'CC-BY-4.0', 'code': 'Apache-2.0'},
        'maturityLevels': [{'id': m, **T['meta']['maturity'][m]} for m in MAT_ORDER],
        'labLevels': [{'id': x['id'], **T['meta']['labLevels'][x['id']]} for x in R['labLevels']['levels']],
        'releaseBinding': T['meta']['releaseBinding'],
        'chapters': chapters, 'practice': practice,
        'contracts': {'phases': [{'id': p, 'label': tc['phases'][p]} for p in R['actions']['phases']], 'adapters': adapters, 'actions': actions},
        'capabilities': caps, 'releases': R['compat']['runtime'], 'diagrams': diagrams,
        'sources': [srcmap[k] for k in sorted(srcmap)],
    }


def md_export(B):
    de = B['lang'] == 'de'
    L = (lambda d, e: d if de else e)
    mat = {m['id']: m['label'] for m in B['maturityLevels']}
    out = [f'# OpenKubes Academy – Operator Curriculum ({B["lang"]})', '',
           f'Curriculum {B["versions"]["curriculum"]} · {L("Stand", "As of")} {B["asOf"]} · bundle format {B["versions"]["bundleFormat"]} · '
           f'{L("Inhalte", "Content")} CC BY 4.0', '',
           L('> Maschinenlesbare Quelle: academy.de.json. Diese Datei ist eine Lesefassung für KI-Tutoren und Menschen. Befehle nur aus dem Abschnitt „Aktionen“ verwenden; für die ok-CLI gibt es noch keine Befehlszuordnungen.',
             '> Machine-readable source: academy.en.json. This file is a reading copy for AI tutors and people. Use commands only from the “Actions” section; the ok CLI has no command mappings yet.'), '',
           f'## {L("Reifegrade", "Maturity levels")}', '']
    out += [f'- **{m["label"]}** – {m["text"]}' for m in B['maturityLevels']]
    out += ['', B['releaseBinding'], '']
    for c in B['chapters']:
        out += [f'## {L("Kapitel", "Chapter")} {c["n"]}: {c["title"]}' + ('' if c['status'] == 'complete' else f' ({L("Platzhalter", "placeholder")})'), '',
                f'**{L("Lernziele", "Learning objectives")}:**', ''] + [f'- {o["text"]}' for o in c['objectives']] + ['']
        for l in c.get('lessons', []):
            out += [f'### {l["id"]} {l["title"]}', '']
            for b in l['blocks']:
                if b['t'] == 'p':
                    out += [b['x'], '']
                elif b['t'] == 'h':
                    out += [f'#### {b["x"]}', '']
                elif b['t'] == 'ul':
                    out += [f'- {x}' for x in b['x']] + ['']
                elif b['t'] == 'note':
                    lab = L('Merksatz', 'Remember') if b['kind'] == 'tip' else f'{L("Reife", "Maturity")}: {mat[b["kind"]]}'
                    out += [f'> **{lab}:** {b["x"]}', '']
                elif b['t'] == 'fig':
                    out += diagram_text(B, b['x']) + ['']
                elif b['t'] == 'code':
                    out += ['```sh', b['x'], '```', '']
            out += [f'*{L("Quellen", "Sources")}: {", ".join(l["sources"])}*', '']
    P = B['practice']
    out += [f'## {L("Karteikarten", "Flashcards")}', ''] + [f'- **{x["id"]}** ({L("Kap.", "ch.")} {x["chapter"]}) {x["front"]} → {x["back"]}' for x in P['cards']] + ['']
    out += [f'## Quiz', '']
    for q in P['quiz']:
        out += [f'**{q["id"]}** ({L("Kap.", "ch.")} {q["chapter"]}) {q["question"]}', ''] + [f'- ({o["id"]}) {o["text"]}' for o in q['options']] + \
               ['', f'{L("Antwort", "Answer")}: ({q["answer"]}). {q["explanation"]}', '']
    out += [f'## {L("Szenarien", "Scenarios")}', '']
    for s in P['scenarios']:
        out += [f'**{s["id"]} – {s["title"]}** ({L("Kap.", "ch.")} {s["chapter"]}) {s["situation"]}', ''] + [f'- ({o["id"]}) {o["text"]}' for o in s['options']] + \
               ['', f'{L("Sichere Reaktion", "Safe response")}: ({s["answer"]}). {s["explanation"]}', '']
    out += [f'## {L("Aktionen", "Actions")}', '']
    for ad in B['contracts']['adapters']:
        out += [f'- **{ad["name"]}** – {mat[ad["maturity"]]}, {ad["version"]}. {ad["note"]}']
    out += ['']
    for a in B['contracts']['actions']:
        cm = '; '.join(f'{k}: `{v["display"]}`' + ('' if v['verified'] else f' ({L("keine verifizierte Zuordnung", "no verified mapping")})') for k, v in a['commands'].items())
        out += [f'### {a["title"]} ({a["id"]})', '', f'{L("Phase", "Phase")}: {a["phase"]} · {L("Rolle", "Role")}: {a["roleLabel"]} · {L("Reife", "Maturity")}: {mat[a["maturity"]]}', '',
                f'{L("Befehle", "Commands")}: {cm}', '']
        for f, lab in [('prerequisites', L('Voraussetzungen', 'Prerequisites')), ('outcome', L('Ergebnis', 'Outcome')), ('invariants', L('Invarianten', 'Invariants')), ('validation', L('Prüfvertrag', 'Validation'))]:
            if a[f]:
                out += [f'{lab}:'] + [f'- {x}' for x in a[f]] + ['']
        out += [f'*{L("Quellen", "Sources")}: {", ".join(a["sources"])}*', '']
    out += [f'## {L("Reife-Register", "Maturity register")}', '', f'| {L("Bereich", "Area")} | {L("Fähigkeit", "Capability")} | {L("Reife", "Maturity")} | {L("Hinweis", "Note")} |', '| --- | --- | --- | --- |']
    out += [f'| {c["area"]} | {c["name"]} | {mat[c["maturity"]]} | {c["note"]} |' for c in B['capabilities']] + ['']
    out += [f'## {L("Lab-Stufen", "Lab levels")}', ''] + [f'- **{x["id"]} {x["name"]}** ({x["status"]}): {x["text"]}' for x in B['labLevels']] + ['']
    out += [f'## {L("Quellen", "Sources")}', ''] + [f'- **{s["id"]}** – {s["title"]} ({s["location"]}, {s["asOf"]})' for s in B['sources']] + ['']
    return '\n'.join(out)


def diagram_text(B, did):
    d = B['diagrams'][did]
    if d['kind'] == 'flow':
        return ['```text'] + [f'{ln["label"]:<14} ' + ' → '.join(ln['steps']) for ln in d['lanes']] + ['```']
    f = d['labels']
    return ['```text',
            f'{f["ws"]} ({f["wsMake"]}, {f["wsOk"]}, {f["wsWs"]})',
            f'  ── {f["ssh"]} ──► {f["mgmtHost"]}: {f["mgmtCluster"]} = {f["capi"]}, {f["byoh"]}, {f["guard"]}, {f["audit"]}',
            f'                    └─► {f["collector"]} ({f["collectorSub"]})',
            f'  ── {f["life"]} ──► {f["wl"]}: {f["cp"]}, {f["worker"]} (Ubuntu · AMD64, {f["agent"]})',
            '```', f'*{f["archCap"]}*']


def dumps(o):
    return json.dumps(o, ensure_ascii=False, indent=1) + '\n'


def build(R, out_dir):
    out_dir.mkdir(parents=True, exist_ok=True)
    files = {}
    for lang in R['langs']:
        B = bundle(R, lang)
        schema_check('bundle', B, f'bundle {lang}')
        files[f'academy.{lang}.json'] = dumps(B)
        files[f'academy.{lang}.md'] = md_export(B)
    manifest = {'format': 'openkubes.academy/manifest/v1', 'versions': {k: str(v) for k, v in R['versions'].items()},
                'files': {k: {'sha256': hashlib.sha256(v.encode()).hexdigest(), 'bytes': len(v.encode())} for k, v in sorted(files.items())}}
    files['manifest.json'] = dumps(manifest)
    for name, text in files.items():
        (out_dir / name).write_text(text, encoding='utf-8')
    return files


def main(argv):
    cmd = argv[1] if len(argv) > 1 else 'build'
    try:
        R = load()
        validate(R)
        if cmd == 'validate':
            print('validate: ok')
        elif cmd == 'build':
            files = build(R, ROOT / 'dist')
            web = ROOT / 'editions/web/academy'
            if web.exists():
                shutil.rmtree(web)
            web.mkdir(parents=True)
            for n in files:
                if n.endswith('.json'):
                    shutil.copy(ROOT / 'dist' / n, web / n)
            print('build: ok ->', ', '.join(sorted(files)))
        elif cmd == 'check':
            with tempfile.TemporaryDirectory() as td:
                files = build(R, pathlib.Path(td))
                stale = [n for n, t in files.items() if not (ROOT / 'dist' / n).exists() or (ROOT / 'dist' / n).read_text(encoding='utf-8') != t]
                stale += [n for n in files if n.endswith('.json') and (ROOT / 'dist' / n).exists() and
                          (not (ROOT / 'editions/web/academy' / n).exists() or (ROOT / 'editions/web/academy' / n).read_bytes() != (ROOT / 'dist' / n).read_bytes())]
            if stale:
                raise Fail(f'dist/ is out of date: {sorted(set(stale))}; run: python3 tools/academy.py build')
            print('check: ok (dist/ is reproducible and up to date)')
        else:
            raise Fail(f'unknown command {cmd}')
    except Fail as e:
        print('FAIL:', e, file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
