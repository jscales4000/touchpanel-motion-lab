"""Package an explicit source manifest. No Git metadata or local timestamps."""
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
FILES = """
.gitattributes
.gitignore
.agents/skills/motion-benchmark/SKILL.md
.agents/skills/motion-benchmark/agents/openai.yaml
.agents/skills/touchpanel-gui/SKILL.md
.agents/skills/touchpanel-gui/agents/openai.yaml
AGENTS.md
README.md
USAGE.md
docs/findings.md
docs/glass.md
docs/gui.md
docs/protocol.md
docs/sharing.md
tests/browser.cjs
tests/lab.cjs
tools/compare.cjs
tools/package.py
web/app.js
web/control.js
web/glass.js
web/index.html
web/metrics.js
web/style.css
""".split()

SENSITIVE = re.compile(
    r"(?i)(?:[a-z]:[\\/]|/(?:users|home)/|\\\\[a-z0-9_-]+\\|https?://|"
    r"\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|"
    r"\b(?:\d{1,3}\.){3}\d{1,3}\b|"
    r"\b(?:gh[pousr]_|github_pat_|sk-)[a-z0-9_-]{16,}|"
    r"-----BEGIN [A-Z ]*PRIVATE KEY|"
    r"(?:password|token|secret|api_key)\s*[:=]\s*['\"][^'\"]{6,})"
)

def collect():
    for name in FILES:
        path = ROOT / name
        if path.resolve() != path or not path.is_file():
            raise SystemExit(f"Missing or linked source: {name}")
        source = path.read_text(encoding="utf-8")
        for number, line in enumerate(source.splitlines(), 1):
            if SENSITIVE.search(line):
                raise SystemExit(f"Review possible private content in {name} at line {number}")
        yield name, source.encode("utf-8")

if __name__ == "__main__":
    entries = list(collect())
    target = ROOT / "touchpanel-motion-lab.zip"
    if target.is_symlink():
        raise SystemExit("Refusing a linked output path")
    with ZipFile(target, "w") as archive:
        for name, data in entries:
            info = ZipInfo("touchpanel-motion-lab/" + name, (2000, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED)
    print(f"Packed {len(entries)} reviewed source paths into {target.name}")
