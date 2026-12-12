#!/usr/bin/env python3
"""Assemble and check the public static site for trainer.openkubes.org (the OpenKubes Operator Trainer).

  python3 tools/site.py build   # tools/academy.py build, then site/ = editions/web + CNAME + .nojekyll
  python3 tools/site.py check   # privacy and integrity checks on site/ (run in CI and before release)

The site is the same static app as the Claude Artifact; nothing is added except hosting metadata."""
import pathlib, re, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
DOMAIN = 'trainer.openkubes.org'
# Former public addresses. They must not be served by this site any more; config.json lists them so that a
# visitor still on one of them during the switch is asked to export progress (local storage is per origin).
RETIRED = ['academy.openkubes.org']
# Hosts a page may LINK to (plain <a href>, opened by the visitor). Nothing external may be LOADED.
LINK_ALLOW = {'openkubes.org', 'creativecommons.org'}
# Outbound links of the AI Tutor view (config.json tutorLinks) and the MCP endpoint host.
TUTOR_LINK_HOSTS = {'chatgpt.com', 'help.openai.com', 'claude.ai', 'support.claude.com'}
MCP_HOSTS = {'openkubes-academy-mcp.ak-c3b.workers.dev', 'mcp.openkubes.org'}
BLOCKED = ['googletagmanager.com', 'google-analytics.com', 'doubleclick.net', 'googleadservices.com', 'googlesyndication.com',
           'snap.licdn.com', 'px.ads.linkedin.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'i.ytimg.com', 'img.youtube.com']


def build():
    subprocess.run([sys.executable, str(ROOT / 'tools/academy.py'), 'build'], check=True)
    if SITE.exists():
        shutil.rmtree(SITE)
    shutil.copytree(ROOT / 'editions/web', SITE)
    (SITE / 'CNAME').write_text(DOMAIN + '\n')
    (SITE / '.nojekyll').write_text('')
    for name in ['LICENSE', 'LICENSE-CONTENT.txt']:
        shutil.copy(ROOT / name, SITE / name)
    print(f'site: ok -> {SITE.relative_to(ROOT)}/ for {DOMAIN}')


def check():
    errors = []
    if not SITE.exists():
        sys.exit('FAIL: site/ missing; run: python3 tools/site.py build')
    if (SITE / 'CNAME').read_text().strip() != DOMAIN:
        errors.append('CNAME is not ' + DOMAIN)
    import json
    site_cfg = json.loads((SITE / 'config.json').read_text()).get('site', {})
    if site_cfg.get('canonicalHost') != DOMAIN:
        errors.append(f'config.json site.canonicalHost is not {DOMAIN}')
    if sorted(site_cfg.get('retiredHosts', [])) != sorted(RETIRED) or DOMAIN in RETIRED:
        errors.append(f'config.json site.retiredHosts must be {RETIRED}')
    cfg = json.loads((SITE / 'config.json').read_text())
    from urllib.parse import urlsplit
    mcp = cfg.get('mcp', {})
    u = urlsplit(mcp.get('endpoint', ''))
    if u.scheme != 'https' or u.hostname not in MCP_HOSTS or u.path != '/mcp' or u.query or u.fragment:
        errors.append(f'config.json mcp.endpoint must be https://<{"|".join(sorted(MCP_HOSTS))}>/mcp without query')
    if mcp.get('stage') not in ('public-preview', 'production'):
        errors.append('config.json mcp.stage must be public-preview or production')
    for k, v in cfg.get('tutorLinks', {}).items():
        lu = urlsplit(v)
        if lu.scheme != 'https' or lu.hostname not in TUTOR_LINK_HOSTS:
            errors.append(f'config.json tutorLinks.{k}: only https links to {sorted(TUTOR_LINK_HOSTS)}')
    for f in [SITE / 'index.html', *SITE.rglob('*.js')]:
        for m in re.finditer(r'<a\s[^>]*target="_blank"[^>]*>', f.read_text(encoding='utf-8')):
            if 'rel="noopener noreferrer"' not in m.group(0):
                errors.append(f'{f.relative_to(SITE)}: target="_blank" link without rel="noopener noreferrer"')
    idx_html = (SITE / 'index.html').read_text(encoding='utf-8')
    if not re.search(r'<p class="note" id="moved"[^>]*\shidden>', idx_html):
        errors.append('index.html: address-change notice #moved missing or not hidden by default')
    text_files = [p for p in SITE.rglob('*') if p.suffix in {'.html', '.css', '.js', '.json'}]
    for p in text_files:
        s = p.read_text(encoding='utf-8')
        rel = p.relative_to(SITE)
        for host in BLOCKED:
            if host in s:
                errors.append(f'{rel}: blocked host {host}')
        if p.suffix in {'.html', '.css', '.js'}:
            # anything the browser would LOAD from another origin
            for m in re.finditer(r'''(?:<(?:script|img|iframe|source|video|audio|embed)[^>]*\ssrc|<link[^>]*\shref)=["'](https?:)?//([^/"']+)''', s, re.I):
                errors.append(f'{rel}: external resource load from {m.group(2)}')
            for m in re.finditer(r'''url\(\s*["']?(https?:)?//([^/)"']+)''', s, re.I):
                errors.append(f'{rel}: external url() from {m.group(2)}')
            for m in re.finditer(r'''fetch\(\s*[`"']https?://([^/`"']+)''', s):
                errors.append(f'{rel}: external fetch to {m.group(1)}')
            for m in re.finditer(r'''<a\s[^>]*href=["']https?://([^/"']+)''', s, re.I):
                if m.group(1).lower() not in LINK_ALLOW:
                    errors.append(f'{rel}: link to unexpected host {m.group(1)}')
            if re.search(r'document\.cookie\s*=', s):
                errors.append(f'{rel}: sets cookies')
    # every local reference in index.html and fonts.css exists
    idx = (SITE / 'index.html').read_text(encoding='utf-8')
    for ref in re.findall(r'''(?:src|href)=["']((?!https?:|#|//)[^"']+)["']''', idx):
        if not (SITE / ref).exists():
            errors.append(f'index.html: missing local file {ref}')
    for ref in re.findall(r'url\(\.\./([^)]+)\)', (SITE / 'app/fonts.css').read_text()):
        if not (SITE / ref).exists():
            errors.append(f'app/fonts.css: missing {ref}')
    # favicons: referenced in the head, present, local, and of the expected type and size
    icons = {'favicon.svg': ('icon', 'image/svg+xml', None), 'favicon-32.png': ('icon', 'image/png', (32, 32)),
             'apple-touch-icon.png': ('apple-touch-icon', None, (180, 180))}
    for name, (rel, mime, size) in icons.items():
        if not re.search(rf'<link rel="{rel}" href="{re.escape(name)}"' + (rf' type="{re.escape(mime)}"' if mime else ''), idx):
            errors.append(f'index.html: missing <link rel="{rel}" href="{name}">')
        f = SITE / name
        if not f.exists():
            errors.append(f'missing {name}')
        elif size:
            b = f.read_bytes()
            if b[:8] != b'\x89PNG\r\n\x1a\n' or (int.from_bytes(b[16:20], 'big'), int.from_bytes(b[20:24], 'big')) != size:
                errors.append(f'{name}: not a {size[0]}x{size[1]} PNG')
        else:
            svg = f.read_text(encoding='utf-8')
            if not svg.lstrip().startswith('<svg') or re.search(r'<(image|script|foreignObject)\b|(?:href|src)=["\']https?:', svg):
                errors.append(f'{name}: must be a self-contained SVG (no images, scripts or external references)')
    for f in SITE.rglob('*.svg'):
        if f.name == 'favicon.svg':
            continue
        svg = f.read_text(encoding='utf-8')
        if not svg.lstrip().startswith('<svg') or re.search(r'<(image|script|foreignObject)\b|(?:href|src)=["\']https?:', svg):
            errors.append(f'{f.relative_to(SITE)}: must be a self-contained SVG (no images, scripts or external references)')
    if not (SITE / 'assets/hero-cube.svg').exists():
        errors.append('missing assets/hero-cube.svg')
    for n in ['academy/academy.en.json', 'academy/academy.de.json', 'academy/manifest.json', 'config.json', 'i18n/en.json', 'i18n/de.json']:
        if not (SITE / n).exists():
            errors.append(f'missing {n}')
    if errors:
        print('FAIL site check:\n  ' + '\n  '.join(errors), file=sys.stderr)
        sys.exit(1)
    print(f'site check: ok ({len(text_files)} files, no third-party loads, no cookies, legal links present)'
          if 'openkubes.org/legal/imprint/' in idx and 'openkubes.org/legal/privacy/' in idx else 'FAIL: legal links missing')
    if 'openkubes.org/legal/' not in idx:
        sys.exit(1)


if __name__ == '__main__':
    {'build': build, 'check': check}[sys.argv[1] if len(sys.argv) > 1 else 'build']()
