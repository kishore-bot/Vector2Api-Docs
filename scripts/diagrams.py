"""Draws every ```mermaid block of content/ once, as content/diagrams/HASH.svg. The site
shows the pictures, so a reader loads no script. Run it after a diagram changed:
python scripts/diagrams.py [PATH_OF_EDGE_OR_CHROME]   (the library comes from jsdelivr.net)"""

import hashlib
import json
import pathlib
import re
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent / "content"
OUT = ROOT / "diagrams"
BROWSER = sys.argv[1] if len(sys.argv) > 1 else r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
PAGE = """<!doctype html><meta charset="utf-8"><body><script type="module">
import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";
mermaid.initialize({startOnLoad:false, theme:"neutral", htmlLabels:false, flowchart:{htmlLabels:false}, fontFamily:"Inter, Segoe UI, Arial, sans-serif"});
const all = %s, done = {};
for (const [name, text] of Object.entries(all)) done[name] = (await mermaid.render("d" + name, text)).svg;
document.body.innerHTML = ""; const out = document.createElement("pre"); out.id = "out"; out.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(done)))); document.body.append(out);
</script>"""


def name(text: str) -> str:
    return hashlib.sha256(text.strip().encode()).hexdigest()[:12]


blocks = {}
for page in sorted(ROOT.glob("*.md")):
    for text in re.findall(r"^```mermaid\n(.*?)^```", page.read_text(encoding="utf-8").replace("\r\n", "\n"), re.S | re.M):
        blocks[name(text)] = text
with tempfile.TemporaryDirectory() as folder:
    html = pathlib.Path(folder) / "all.html"
    html.write_text(PAGE % json.dumps(blocks).replace("</", "<\\/"), encoding="utf-8")
    dom = subprocess.run([BROWSER, "--headless", "--disable-gpu", f"--user-data-dir={folder}/profile", "--virtual-time-budget=30000",
                          "--dump-dom", html.as_uri()], capture_output=True, timeout=90).stdout.decode("utf-8", "replace")
found = re.search(r'<pre id="out">([A-Za-z0-9+/=]+)</pre>', dom)
if not found:
    sys.exit("no picture came back; is the network there?")
import base64
drawn = json.loads(base64.b64decode(found[1]))
OUT.mkdir(exist_ok=True)
for old in OUT.glob("*.svg"):
    if old.stem not in drawn:
        old.unlink()
for key, svg in drawn.items():
    (OUT / f"{key}.svg").write_text(svg, encoding="utf-8", newline="\n")
print(len(drawn), "diagrams")
