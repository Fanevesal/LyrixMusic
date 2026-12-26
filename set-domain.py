"""Run once you know your address: python set-domain.py https://yourdomain.com"""
import datetime, pathlib, re, sys

if len(sys.argv) != 2 or not sys.argv[1].startswith('https://'):
    sys.exit('Usage: python set-domain.py https://yourdomain.com')
base = sys.argv[1].rstrip('/') + '/'
root = pathlib.Path(__file__).parent
page = root / 'index.html'
tags = (f'<!--domain--><link rel="canonical" href="{base}"><meta property="og:url" content="{base}">'
        f'<meta property="og:image" content="{base}assets/icon.png"><!--/domain-->')
html = re.sub(r'<!--domain-->.*?<!--/domain-->', lambda m: tags, page.read_text(encoding='utf-8'), flags=re.S)
html = re.sub(r'("@type":"(?:WebSite|SoftwareApplication)",)(?:"url":"[^"]*",)?', lambda m: m[1] + f'"url":"{base}",', html)
page.write_text(html, encoding='utf-8')
(root / 'sitemap.xml').write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    f'<url><loc>{base}</loc><lastmod>{datetime.date.today()}</lastmod></url></urlset>\n', encoding='utf-8')
(root / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {base}sitemap.xml\n', encoding='utf-8')
print('Done:', base)
