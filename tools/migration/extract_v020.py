#!/usr/bin/env python3
"""One-time extraction of the OpenKubes Operator Trainer v0.2.0 data (tests/fixtures/v0.2.0/{en,de})
into the language-neutral ok-academy repository format. Kept for provenance; re-running overwrites the
generated content files. Hand-maintained files (sources, provenance mapping, adapters' verification)
are defined in this script once and then maintained in the repository directly."""
import json, pathlib, re, sys
import yaml

ROOT = pathlib.Path(__file__).resolve().parents[2]
FIX = ROOT / 'tests/fixtures/v0.2.0'
LANGS = ['en', 'de']
MAT = {'qualifiziert': 'qualified', 'implementiert': 'implemented', 'experimentell': 'experimental', 'geplant': 'planned'}
PHASE = {'Management': 'management', 'Administrator': 'administrator', 'Workload': 'workload', 'Day-2': 'day2'}
ROLE = {'Operator': 'operator', 'Administrator': 'administrator', 'Operator + Administrator': 'operator-and-administrator'}
LETTERS = 'abcdefgh'

def load(lang, name):
    return json.loads((FIX / lang / f'{name}.json').read_text(encoding='utf-8'))

def dump_yaml(path, data, header=None):
    path.parent.mkdir(parents=True, exist_ok=True)
    text = yaml.safe_dump(data, allow_unicode=True, sort_keys=False, width=110)
    path.write_text((f'# {header}\n' if header else '') + text, encoding='utf-8')

def slug(s):
    s = s.lower()
    for a, b in (('ä', 'ae'), ('ö', 'oe'), ('ü', 'ue'), ('ß', 'ss')):
        s = s.replace(a, b)
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

# ---------- provenance (hand-maintained after extraction) ----------
SOURCES = [
    {'id': 'ok241-plan', 'kind': 'internal-doc', 'title': 'OK-241 Operator UX Plan (canonical Make interface, work packages)', 'location': 'Internal engineering record (not public)', 'asOf': '2026-12-07'},
    {'id': 'ok241-ux-contract', 'kind': 'repository', 'title': 'OpenKubes Operator UX Contract and Day-0 deployment guide', 'location': 'openkubes/ok-lab: operator-ux-contract.md, docs/day0-deployment.md', 'asOf': '2026-12-10', 'note': 'Not yet bound to a tagged, qualified release.'},
    {'id': 'ok241-wp1', 'kind': 'internal-doc', 'title': 'OK-241 WP-1 handoff: workspace kinds and receipt-derived pins', 'location': 'Internal engineering record (not public)', 'asOf': '2026-12-07'},
    {'id': 'ok241-wp2', 'kind': 'internal-doc', 'title': 'OK-241 WP-2 handoff: Guard UID checkpoints, nothing adopted', 'location': 'Internal engineering record (not public)', 'asOf': '2026-12-07'},
    {'id': 'ok241-wp3', 'kind': 'internal-doc', 'title': 'OK-241 WP-3 handoff: host key pinning, management host preparation', 'location': 'Internal engineering record (not public)', 'asOf': '2026-12-08'},
    {'id': 'ok241-wp4', 'kind': 'internal-doc', 'title': 'OK-241 WP-4 handoff: release locks, hash-locked venv, pinned tools', 'location': 'Internal engineering record (not public)', 'asOf': '2026-12-08'},
    {'id': 'ok241-wp5', 'kind': 'internal-doc', 'title': 'OK-241 WP-5 handoff: operator inputs from workspace files only', 'location': 'Internal engineering record (not public)', 'asOf': '2026-12-09'},
    {'id': 'ga-blocker-b1', 'kind': 'internal-doc', 'title': 'OK-241 GA blocker B-1: Workload Upgrade', 'location': 'Internal engineering record (not public)', 'asOf': '2026-12-10'},
    {'id': 'ga-blocker-s1', 'kind': 'internal-doc', 'title': 'OK-241 GA blocker S-1: scaled workload lifecycle', 'location': 'Internal engineering record (not public)', 'asOf': '2026-12-10'},
    {'id': 'scaleway-ops-gap', 'kind': 'internal-doc', 'title': 'Scaleway ops guide: inventory and gap analysis', 'location': 'Internal engineering record (not public)', 'asOf': '2026-12-10'},
    {'id': 'po-2026-11-release', 'kind': 'po-decision', 'title': 'Product Owner: CLI v1.0.x release plan and strategy', 'location': 'Product Owner decision record (not yet in a repository)', 'asOf': '2026-11-30'},
    {'id': 'po-2026-12-10', 'kind': 'po-decision', 'title': 'Product Owner: scale-out baseline, operator terminology, Scaleway lab decisions', 'location': 'Product Owner decision record (not yet in a repository)', 'asOf': '2026-12-10'},
    {'id': 'po-2026-12-11', 'kind': 'po-decision', 'title': 'Product Owner: one CLI for multiple infrastructure models, Universal Installer status, IG-13/IG-14', 'location': 'Product Owner decision record (not yet in a repository)', 'asOf': '2026-12-11'},
    {'id': 'po-academy-2026-12-12', 'kind': 'po-decision', 'title': 'Product Owner: OpenKubes Academy architecture decision and migration GO', 'location': 'Product Owner decision record (not yet in a repository)', 'asOf': '2026-12-12'},
]
LESSON_SOURCES = {
    '0.1': ['po-2026-12-11'], '0.2': ['po-2026-11-release', 'po-2026-12-11', 'ok241-ux-contract'], '0.3': ['ok241-plan'],
    '0.4': ['po-academy-2026-12-12'], '0.5': ['ok241-plan', 'ok241-wp2', 'ga-blocker-b1', 'po-2026-12-10'],
    '1.1': ['ok241-plan', 'scaleway-ops-gap'], '1.2': ['ok241-plan', 'ok241-wp3', 'po-2026-12-11'],
    '1.3': ['ok241-wp1', 'ok241-wp4', 'ok241-wp5'], '1.4': ['po-2026-12-10'], '1.5': ['ok241-plan', 'ok241-wp3'],
    '1.6': ['ok241-plan', 'ok241-wp2'], '1.7': ['ok241-wp4', 'po-2026-12-11'], '1.8': ['po-2026-12-10', 'po-2026-12-11'],
    '1.9': ['ok241-plan', 'ga-blocker-s1', 'ga-blocker-b1'],
}
ACTION_SOURCES = {'upgrade': ['ok241-plan', 'ga-blocker-b1'], 'scale-out': ['ok241-plan', 'ga-blocker-s1', 'po-2026-12-10'],
                  'mgmt-bootstrap': ['ok241-plan', 'ok241-wp2', 'ok241-wp3', 'ok241-wp4'], 'wl-init': ['ok241-plan', 'ok241-wp1'],
                  'enroll': ['ok241-plan', 'ok241-wp3']}
CAP_IDS = ['cli-talos-kubevirt-up', 'byoh-lifecycle-make', 'byoh-standalone-management', 'byoh-day0-workload', 'byoh-host-preparation',
           'byoh-scale-out', 'byoh-workload-upgrade', 'byoh-scale-in', 'byoh-management-reinstall', 'byoh-multi-workload',
           'byoh-ha-3-2', 'byoh-arm64-hosts', 'cli-byoh-commands', 'cli-universal-installer', 'ops-audit-collector', 'ops-clean-state']
CAP_SOURCES = ['po-2026-11-release', 'ok241-ux-contract', 'ok241-plan', 'ok241-plan', 'po-2026-12-11', 'ga-blocker-s1', 'ga-blocker-b1',
               'ok241-plan', 'po-2026-12-11', 'po-2026-12-10', 'po-2026-12-10', 'po-2026-12-11', 'po-2026-12-11', 'po-2026-12-11',
               'ok241-plan', 'po-2026-12-10']
OK_CLI_INTENDED = {'mgmt-init': 'ok init', 'wl-init': 'ok init', 'mgmt-status': 'ok status', 'lifecycle-status': 'ok status', 'destroy': 'ok down'}

def block_to_md(b):
    if b['t'] == 'p': return b['x']
    if b['t'] == 'h': return '### ' + b['x']
    if b['t'] == 'ul': return '\n'.join('- ' + x for x in b['x'])
    if b['t'] == 'fig': return f'![diagram](diagram:{b["x"]})'
    if b['t'] == 'note':
        kind = 'tip' if b.get('tip') else MAT[b['m']]
        return f'> [!{kind}]\n> ' + b['x']
    raise ValueError(b)

def main():
    data = {l: {n: load(l, n) for n in ['meta', 'chapters', 'actions', 'capabilities', 'cards', 'quiz', 'scenarios', 'ui']} for l in LANGS}
    en = data['en']

    # sources
    dump_yaml(ROOT / 'sources/references.yaml', {'sources': SOURCES}, 'Provenance registry. Every security-relevant item references at least one entry.')

    # curriculum (language-neutral)
    chapters = []
    for c in en['chapters']:
        ch = {'n': c['n'], 'id': f'ch{c["n"]}', 'status': 'complete' if c.get('lessons') else 'placeholder',
              'objectives': [f'ch{c["n"]}.o{i + 1}' for i in range(len(c['objectives']))],
              'topics': [f'ch{c["n"]}.t{i + 1}' for i in range(len(c['topics']))]}
        if c.get('lessons'):
            ch['lessons'] = [{'id': l['id'], 'minutes': l['min'], 'file': f'{l["id"]}-{slug(l["title"])}.md', 'sources': LESSON_SOURCES[l['id']]} for l in c['lessons']]
        chapters.append(ch)
    dump_yaml(ROOT / 'curriculum/curriculum.yaml', {'chapters': chapters}, 'Language-neutral curriculum structure. Texts: content/i18n/<lang>/curriculum.yaml')

    for lang in LANGS:
        d = data[lang]
        # curriculum texts
        tx = {}
        for c in d['chapters']:
            tx[f'ch{c["n"]}'] = {'title': c['title'],
                                 'objectives': {f'ch{c["n"]}.o{i + 1}': o for i, o in enumerate(c['objectives'])},
                                 'topics': {f'ch{c["n"]}.t{i + 1}': t for i, t in enumerate(c['topics'])}}
        dump_yaml(ROOT / f'content/i18n/{lang}/curriculum.yaml', tx)
        # lessons as markdown
        for c, cen in zip(d['chapters'], en['chapters']):
            for l, len_ in zip(c.get('lessons', []), cen.get('lessons', [])):
                fn = f'{len_["id"]}-{slug(len_["title"])}.md'
                body = '\n\n'.join(block_to_md(b) for b in l['blocks'])
                fm = yaml.safe_dump({'id': l['id'], 'title': l['title']}, allow_unicode=True, sort_keys=False)
                p = ROOT / f'content/lessons/{lang}/{fn}'
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(f'---\n{fm}---\n\n{body}\n', encoding='utf-8')
        # practice texts
        pr = {'cards': {c['id']: {'front': c['f'], 'back': c['b']} for c in d['cards']},
              'quiz': {q['id']: {'question': q['q'], 'options': {LETTERS[i]: o for i, o in enumerate(q['o'])}, 'explanation': q['e']} for q in d['quiz']},
              'scenarios': {s['id']: {'title': s['title'], 'situation': s['sit'], 'options': {LETTERS[i]: o for i, o in enumerate(s['o'])}, 'explanation': s['e']} for s in d['scenarios']}}
        dump_yaml(ROOT / f'content/i18n/{lang}/practice.yaml', pr)
        # contracts texts
        A = d['actions']
        ct = {'phases': {PHASE[p]: p for p in A['phases']},
              'roles': {v: k for k, v in ROLE.items()},
              'adapters': {}, 'actions': {}}
        for ad in A['adapters']:
            aid = 'make-oklab' if ad['id'] == 'make' else 'ok-cli'
            ct['adapters'][aid] = {'name': ad['name'], 'version': ad['version'], 'note': ad['note'], 'display': {}}
        for a in A['actions']:
            ct['actions'][a['id']] = {'title': a['title'], 'prerequisites': a['pre'], 'outcome': a['out'], 'invariants': a['inv'], 'validation': a['val']}
            ct['adapters']['make-oklab']['display'][a['id']] = a['cmd']['make']
            ct['adapters']['ok-cli']['display'][a['id']] = a['cmd']['ok']
        dump_yaml(ROOT / f'content/i18n/{lang}/contracts.yaml', ct)
        # capabilities, meta texts
        caps = {cid: {'area': c['area'], 'name': c['name'], 'note': c['note']} for cid, c in zip(CAP_IDS, d['capabilities'])}
        dump_yaml(ROOT / f'content/i18n/{lang}/capabilities.yaml', caps)
        m = d['meta']
        meta = {'maturity': {MAT[x['id']]: {'label': x['label'], 'text': x['text']} for x in m['maturity']},
                'labLevels': {x['id']: {'name': x['name'], 'text': x['text'], 'status': x['status']} for x in m['labLevels']},
                'releaseBinding': m['releaseBinding']}
        dump_yaml(ROOT / f'content/i18n/{lang}/meta.yaml', meta)
        dump_yaml(ROOT / f'content/i18n/{lang}/diagrams.yaml', {'labels': d['ui']['fig']})
        ui = {k: v for k, v in d['ui'].items() if k != 'fig'}
        ui['audience'] = m['audience']
        p = ROOT / f'editions/web/i18n/{lang}.json'
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(ui, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    # practice structure (language-neutral, answers by option id)
    pst = {'cards': [{'id': c['id'], 'chapter': c['ch']} for c in en['cards']],
           'quiz': [{'id': q['id'], 'chapter': q['ch'], 'options': list(LETTERS[:len(q['o'])]), 'answer': LETTERS[q['a']]} for q in en['quiz']],
           'scenarios': [{'id': s['id'], 'chapter': s['ch'], 'options': list(LETTERS[:len(s['o'])]), 'answer': LETTERS[s['a']]} for s in en['scenarios']]}
    dump_yaml(ROOT / 'content/practice/practice.yaml', pst, 'Language-neutral practice structure. Answers are option ids. Texts: content/i18n/<lang>/practice.yaml')

    # contracts (language-neutral)
    A = en['actions']
    acts = [{'id': a['id'], 'phase': PHASE[a['phase']], 'role': ROLE[a['role']], 'maturity': MAT[a['maturity']],
             'sources': ACTION_SOURCES.get(a['id'], ['ok241-plan'])} for a in A['actions']]
    dump_yaml(ROOT / 'contracts/actions.yaml', {'phases': [PHASE[p] for p in A['phases']], 'actions': acts},
              'Action contracts: what an operator does, independent of the command that does it. Texts: content/i18n/<lang>/contracts.yaml')
    make_cmds = {}
    for a in A['actions']:
        cmd = a['cmd']['make']
        bare = cmd.split(' (')[0]
        make_cmds[a['id']] = {'command': bare, 'interface': 'ok-lab Make operator interface (OK-241)', 'sources': ['ok241-plan', 'ok241-ux-contract'], 'verifiedRelease': None}
    dump_yaml(ROOT / 'contracts/adapters/make-oklab.yaml', {
        'adapter': 'make-oklab', 'adapterVersion': '0.1.0', 'maturity': 'implemented',
        'interface': {'repository': 'openkubes/ok-lab', 'ref': 'OK-241 candidate (pre-GA)', 'qualifiedRelease': None},
        'commands': make_cmds}, 'Command mapping for the OKLab Make interface. verifiedRelease stays null until a qualified release is recorded in releases/compatibility.yaml.')
    dump_yaml(ROOT / 'contracts/adapters/ok-cli.yaml', {
        'adapter': 'ok-cli', 'adapterVersion': '0.0.0', 'maturity': 'planned',
        'interface': {'repository': 'openkubes/ok-cluster', 'ref': None, 'qualifiedRelease': None},
        'commands': {},
        'intended': {k: {'command': v, 'sources': ['po-2026-12-11']} for k, v in OK_CLI_INTENDED.items()}},
        'Planned adapter. No command mappings until the CLI interface exists and is verified; "intended" records stated product direction only.')
    dump_yaml(ROOT / 'maturity/capabilities.yaml', {'capabilities': [
        {'id': cid, 'maturity': MAT[c['m']], 'sources': [src]} for cid, c, src in zip(CAP_IDS, en['capabilities'], CAP_SOURCES)]},
        'Maturity register. Changes require Product Owner approval (CODEOWNERS).')
    dump_yaml(ROOT / 'maturity/lab-levels.yaml', {'levels': [{'id': x['id']} for x in en['meta']['labLevels']]})
    dump_yaml(ROOT / 'diagrams/diagrams.yaml', {'diagrams': [
        {'id': 'arch', 'kind': 'architecture', 'labels': list(en['ui']['fig'].keys())},
        {'id': 'flow', 'kind': 'flow', 'adapter': 'make-oklab', 'lanes': [
            {'phase': 'management', 'steps': ['mgmt-init', 'mgmt-bootstrap', 'mgmt-status']},
            {'phase': 'administrator', 'steps': ['commission', 'authorize']},
            {'phase': 'workload', 'steps': ['wl-init', 'reserve', 'enroll', 'provision', 'register-guard', 'protect', 'lifecycle-status']},
            {'phase': 'day2', 'steps': ['scale-out', 'upgrade', 'reset', 'destroy']}]}]},
        'Diagram definitions. Labels: content/i18n/<lang>/diagrams.yaml. The flow shows adapter command names derived from contracts/adapters.')
    cfg = {'dailyGoal': en['meta']['dailyGoal'], 'points': en['meta']['points'], 'defaultLanguage': 'en', 'languages': LANGS}
    (ROOT / 'editions/web/config.json').write_text(json.dumps(cfg, indent=1) + '\n', encoding='utf-8')
    print('extracted')

if __name__ == '__main__':
    sys.exit(main())
