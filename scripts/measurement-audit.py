"""Audit the actual public sitemap, not an assumed list of source pages."""
import json
from pathlib import Path
from html.parser import HTMLParser
import sys
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET

class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.tracker = 0
        self.starter = 0
        self.blocked = False
        self.feed(text)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'script':
            self.tracker += a.get('src') == '/js/measurement.js'
            self.starter += (a.get('data-suppressedsrc') == '/js/measurement-start.js'
                             and a.get('type') == 'text/plain' and a.get('data-iub-purposes') == '4')
        if tag == 'meta' and a.get('name') in ('robots', 'googlebot'):
            self.blocked |= 'noindex' in a.get('content', '').lower()

root = Path(sys.argv[1]).resolve()
urls = [e.text for e in ET.parse(root / 'sitemap.xml').getroot().iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
for url in urls:
    name = unquote(urlsplit(url).path).lstrip('/')
    if not name or name.endswith('/'):
        name += 'index.html'
    f = (root / name).resolve()
    assert f.is_relative_to(root)
    page = Page(f.read_text(encoding='utf-8'))
    assert not page.blocked and page.tracker == 1 and page.starter == 1, name
excluded = 0
for f in root.rglob('*.html'):
    page = Page(f.read_text(encoding='utf-8'))
    if page.blocked or 'anteprima-sportello' in f.parts or f.name == 'facsimile.html':
        assert page.tracker == 0, str(f)
        excluded += 1
print(json.dumps({'public_pages_with_consent_gated_ga4': len(urls), 'excluded_pages_untracked': excluded}))
