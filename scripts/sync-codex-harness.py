#!/usr/bin/env python3
"""Generate the Codex entry points from the Claude harness sources."""

import argparse
from pathlib import Path
import re
from runpy import run_path


ROOT = Path(__file__).resolve().parents[1]
COMMON_COMMANDS = ("leash", "ticket", "triage", "unleash")
MANUAL_POLICY = "policy:\n  allow_implicit_invocation: false\n"


def generated_files():
    source = ROOT / ".claude"
    converter = run_path(str(source / "sync-codex-skills.py"))
    convert = converter["convert"]
    pattern = re.compile(
        rf"(?<![\w./-])/({'|'.join(COMMON_COMMANDS)})(?![A-Za-z0-9_./-])"
    )
    yield (
        ROOT / "AGENTS.md",
        "<!-- Generated from CLAUDE.md by scripts/sync-codex-harness.py. -->\n\n"
        + (ROOT / "CLAUDE.md").read_text(encoding="utf-8"),
    )
    for name in sorted((*converter["SKILL_NAMES"], *COMMON_COMMANDS)):
        original = (source / "skills" / name / "SKILL.md").read_text(encoding="utf-8")
        converted = pattern.sub(r"$\1", convert(name, original))
        directory = ROOT / ".agents" / "skills" / name
        yield directory / "SKILL.md", converted
        frontmatter = original.split("---", 2)[1]
        manual = re.search(r"^disable-model-invocation: *true *$", frontmatter, re.M)
        yield directory / "agents" / "openai.yaml", MANUAL_POLICY if manual else None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="report drift without writing files")
    args = parser.parse_args()

    drift = []
    for path, expected in generated_files():
        current = path.read_text(encoding="utf-8") if path.is_file() else None
        if current == expected:
            continue
        if args.check:
            drift.append(str(path.relative_to(ROOT)))
        elif expected is None:
            path.unlink()
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(expected, encoding="utf-8", newline="\n")

    if drift:
        print("Regenerate Codex harness with python3 scripts/sync-codex-harness.py:")
        print("\n".join(drift))
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
