"""Bundle this game's static ES modules and images for offline play in a modern browser."""
import base64
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
imports = {}


def uri(content, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode(content).decode()


def embed(source):
    def image(match):
        path = ROOT / match[1]
        return uri(path.read_bytes(), 'image/jpeg')
    return re.sub(r'(?:\.\./|\./)(assets/[\w/.-]+\.jpg)', image, source)


def module(path):
    key = 'koe/' + path.relative_to(ROOT).as_posix()
    if key in imports:
        return key
    imports[key] = ''  # Handle cyclic imports.

    def replace(match):
        dep = (path.parent / match[2]).resolve()
        return match[1] + module(dep) + match[3]

    source = re.sub(r"""(from\s*['"])(\.[^'"]+\.js)(['"])""", replace,
                    path.read_text(encoding='utf-8'))
    imports[key] = uri(embed(source).encode(), 'text/javascript')
    return key


if __name__ == '__main__':
    entry = module(ROOT / 'js/ui/main.js')
    css = embed((ROOT / 'css/styles.css').read_text(encoding='utf-8'))
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    html = html.replace('<link rel="stylesheet" href="./css/styles.css" />',
                        '<style>' + css + '</style>')
    scripts = ('<script type="importmap">' + json.dumps(dict(imports=imports)) +
               '</script><script type="module">import "' + entry + '"</script>')
    html = html.replace('<script type="module" src="./js/ui/main.js"></script>', scripts)
    output = Path(sys.argv[1] if len(sys.argv) > 1 else 'Kingdoms.html')
    output.write_text(html, encoding='utf-8')
    print(output, len(imports), 'modules')
