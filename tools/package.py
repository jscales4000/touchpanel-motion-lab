"""Package an explicit source manifest. No Git metadata or local timestamps."""
from pathlib import Path
import re
import subprocess
import argparse
import hashlib
import io
from zipfile import ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
FILES = """
.gitattributes
.gitignore
.agents/skills/ch5-project/SKILL.md
.agents/skills/ch5-project/agents/openai.yaml
.agents/skills/ch5-signals/SKILL.md
.agents/skills/ch5-signals/agents/openai.yaml
.agents/skills/ch5-motion-review/SKILL.md
.agents/skills/ch5-motion-review/agents/openai.yaml
.agents/skills/motion-benchmark/SKILL.md
.agents/skills/motion-benchmark/agents/openai.yaml
.agents/skills/touchpanel-gui/SKILL.md
.agents/skills/touchpanel-gui/agents/openai.yaml
AGENTS.md
CONTRIBUTING.md
SECURITY.md
tests/test_guard.py
tools/publish_guard.py
README.md
USAGE.md
build.mjs
package.json
package-lock.json
contracts/MotionLab.cce
panel/appui/manifest
panel/ch5-components.js
panel/Apache-2.0.txt
panel/MotionLab.ch5z
docs/ch5.md
docs/findings.md
docs/glass.md
docs/gui.md
docs/protocol.md
docs/sharing.md
tests/browser.cjs
tests/lab.cjs
tools/compare.cjs
tools/check-archive.cjs
tools/sources.cjs
tools/validate.cjs
tools/package.py
web/app.js
web/control.js
web/glass.js
web/index.html
web/metrics.js
web/meters.js
web/meter-renderer.js
web/meters.css
web/style.css
docs/studio.png
docs/gui.png
docs/reuse.md
tools/studio.cjs
tools/project.cjs
web/effects.js
web/studio.js
web/studio.css
web/studio.html
starter/index.html
starter/room.css
starter/room.js
studio/components/room-plan/RoomStudio.tsx
studio/components/room-plan/geometry.ts
studio/components/room-plan/index.ts
studio/components/room-plan/motion.ts
studio/components/room-plan/room-motion.css
studio/components/room-plan/room-plan.css
studio/entry.tsx
studio/host.css
studio/room-plan/RoomPlan.tsx
studio/room-plan/model.ts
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
    subprocess.run(["node", "tools/studio.cjs", "--check"], cwd=ROOT, check=True)
    for name in FILES:
        path = ROOT / name
        if path.resolve() != path or not path.is_file():
            raise SystemExit(f"Missing or linked source: {name}")
        if name == "panel/MotionLab.ch5z":
            subprocess.run(["node", "tools/check-archive.cjs", name], cwd=ROOT, check=True)
            yield name, path.read_bytes()
            continue
        if name.endswith(".png"):
            data = path.read_bytes()
            if not data.startswith(b"\x89PNG\r\n\x1a\n"):
                raise SystemExit("Invalid PNG")
            offset = 8
            while offset < len(data):
                chunk = data[offset + 4:offset + 8]
                if chunk not in (b"IHDR", b"sRGB", b"IDAT", b"IEND", b"gAMA", b"cHRM"):
                    raise SystemExit(f"Review metadata in {name}")
                offset += 12 + int.from_bytes(data[offset:offset + 4], "big")
            if offset != len(data) or data[-8:-4] != b"IEND":
                raise SystemExit("Unexpected image data")
            yield name, data
            continue
        source = path.read_text(encoding="utf-8")
        if name in ("web/studio.js", "web/studio.css"):
            # Checked against a fresh bundle above. Vendor code includes public namespace URLs.
            yield name, source.encode("utf-8")
            continue
        for number, line in enumerate(source.splitlines(), 1):
            if name == "contracts/MotionLab.cce" and line.strip() == '"version": "1.' + '0.0.0",':
                continue
            if name == "package-lock.json":
                line = re.sub(r"https[:]//registry\.npmjs\.org/", "", line)
                if line.strip() in ('"url": "https:'+'//sponsors.nolimits4web.com"',
                                    '"url": "https:'+'//github.com/sponsors/nolimits4web"'):
                    continue
            if name == "panel/Apache-2.0.txt":
                line = line.replace("http" + "://www.apache.org/licenses/", "")
            if SENSITIVE.search(line):
                raise SystemExit(f"Review possible private content in {name} at line {number}")
        yield name, source.encode("utf-8")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true', help='verify committed digests without updating them')
    parser.add_argument('--terms', type=Path, help='local exclusion file outside the project')
    args = parser.parse_args()
    entries = list(collect())
    target = ROOT / "touchpanel-motion-lab.zip"
    sums = ROOT / "SHA256SUMS"
    if target.resolve() != target or sums.resolve() != sums:
        raise SystemExit("Refusing a linked output path")
    # Stored entries avoid platform-specific compressor differences.
    buf = io.BytesIO()
    with ZipFile(buf, "w") as archive:
        for name, data in entries:
            info = ZipInfo("touchpanel-motion-lab/" + name, (2000, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data)
    raw = buf.getvalue()
    from publish_guard import Review, Blocked
    terms = []
    if args.terms:
        if args.terms.resolve().is_relative_to(ROOT):
            raise SystemExit("Keep private terms outside the project")
        terms = [t.strip() for t in args.terms.read_text("utf-8-sig").splitlines() if t.strip()]
        if not terms:
            raise SystemExit("Empty private terms")
    try:
        Review(terms).scan(target.name, raw)
    except Exception as err:
        raise SystemExit(str(err) if isinstance(err, Blocked) else "Archive review incomplete") from None
    panel = "panel/MotionLab.ch5z"
    checksums = "".join(hashlib.sha256(data).hexdigest()+"  "+name+"\n"
                        for name, data in [(panel,dict(entries)[panel]),(target.name,raw)])
    if args.check:
        if sums.read_text(encoding="ascii") != checksums:
            raise SystemExit("Release digests differ. Review changes before rebuilding SHA256SUMS.")
    else:
        sums.write_text(checksums, encoding="ascii", newline="\n")
    target.write_bytes(raw)
    print(f"Packed {len(entries)} reviewed source paths into {target.name}")
