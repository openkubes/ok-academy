#!/usr/bin/env python3
"""Negative tests: each mutation of a repository copy must make `validate` fail."""
import json, pathlib, re, shutil, subprocess, sys, tempfile
import yaml
ROOT = pathlib.Path(__file__).resolve().parents[1]

def mutate(path, old, new):
    def f(r):
        p = r / path; s = p.read_text(encoding='utf-8')
        assert old in s, (path, old); p.write_text(s.replace(old, new, 1), encoding='utf-8')
    return f

def add(path, text):
    def f(r):
        p = r / path; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(text, encoding='utf-8')
    return f

CASES = {
    'invented ok-cli command shown as executable': mutate('content/i18n/en/contracts.yaml', '    scale-out: not part of the beginner CLI path', '    scale-out: ok scale-out'),
    'command mappings on an experimental adapter': mutate('contracts/adapters/ok-cli.yaml', 'maturity: implemented', 'maturity: experimental'),
    'ok-cli mapping bound to an unqualified release': mutate('contracts/adapters/ok-cli.yaml', 'verifiedRelease: ok-byoh-v1.2.4', 'verifiedRelease: ok-cli-v1.2.0'),
    'mapping bound to an unqualified release': mutate('contracts/adapters/make-oklab.yaml', 'verifiedRelease: null', 'verifiedRelease: ok-lab-a651bf3'),
    'missing German practice text': mutate('content/i18n/de/practice.yaml', '  c36:', '  c99:'),
    'missing lesson translation file': lambda r: (r / 'content/lessons/de/1.9-the-byoh-lifecycle-at-a-glance.md').unlink(),
    'lab on an unqualified release': add('labs/l1.yaml', 'id: l1\nchapter: 5\nrelease: ok-lab-a651bf3\nactions: [protect]\nvalidation: [{id: v1, check: guard-denial}]\nsources: [ok241-plan]\n'),
    'unknown provenance source': mutate('contracts/actions.yaml', '  - ga-blocker-b1', '  - nowhere'),
    'answer that is not an option': mutate('content/practice/practice.yaml', 'answer: c', 'answer: z'),
    'duplicate id': mutate('content/practice/practice.yaml', '- id: c02', '- id: c01'),
    'unknown maturity in lesson callout': mutate('content/lessons/en/0.1-what-is-openkubes.md', '> [!experimental]', '> [!beta]'),
    'maturity register without source': mutate('maturity/capabilities.yaml', "  sources:\n  - po-2026-11-release", '  sources: []'),
    'command mappings without a commit reference': mutate('contracts/adapters/make-oklab.yaml', 'ref: a651bf345744df148cfb7f6dc88de6dc4e3e4f59', 'ref: OK-241 candidate'),
    'edition texts out of parity': mutate('editions/web/i18n/de.json', '"tip":', '"tipp":'),
}
# Retired questions must remain reserved in the source even though exports omit them.
practice = yaml.safe_load((ROOT / 'content/practice/practice.yaml').read_text(encoding='utf-8'))
reserved = {'quiz.' + q['id'] for q in practice['quiz'] if q.get('retired')}
fixture = json.loads((ROOT / 'tests/fixtures/content-changes.json').read_text(encoding='utf-8'))
if reserved != {k for k in fixture['retired'] if k.startswith('quiz.')}:
    sys.exit('Retired quiz IDs differ between practice and the retirement fixture')
failed = 0
for name, fn in CASES.items():
    with tempfile.TemporaryDirectory() as td:
        r = pathlib.Path(td) / 'repo'
        shutil.copytree(ROOT, r, ignore=shutil.ignore_patterns('.git', 'dist', 'node_modules'))
        fn(r)
        res = subprocess.run([sys.executable, str(r / 'tools/academy.py'), 'validate'], capture_output=True, text=True)
        good = res.returncode != 0
        failed += not good
        print(('ok   ' if good else 'MISS ') + name + ('' if good else '  (validate passed!)') + (f'  -> {res.stderr.strip()[:110]}' if good else ''))
print(f'rules: {len(CASES) - failed}/{len(CASES)} mutations rejected')
sys.exit(1 if failed else 0)
