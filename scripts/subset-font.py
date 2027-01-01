"""Run with uv run scripts/subset-font.py after changing interface copy."""
# /// script
# dependencies = ["fonttools[woff]"]
# ///
from pathlib import Path
from fontTools import subset

root = Path(__file__).resolve().parents[1]
src = root / "src"
fonts = root / "node_modules/@fontsource-variable/noto-sans-sc/files"
chars = "".join(path.read_text() for path in src.glob("*.tsx"))
chars += (src / "config.ts").read_text()
chars += (src / "profile.ts").read_text()
subset.main([
    str(fonts / "noto-sans-sc-chinese-simplified-wght-normal.woff2"),
    "--text=" + chars,
    "--unicodes=U+0020-007E,U+00B7,U+2022,U+2026",
    "--flavor=woff2",
    "--output-file=" + str(src / "studio.woff2"),
])
