#!/usr/bin/env python3
"""Empacotador standalone das bancadas do Design Lab.

Uso:
  python3 design-lab/lab/bundle.py pages/02-tipografia.html /caminho/saida.html
  python3 design-lab/lab/bundle.py --all /diretorio/de/saida
"""

import pathlib
import re
import sys

LAB_ROOT = pathlib.Path(__file__).resolve().parent.parent


def bundle_page(page_path: pathlib.Path, out_path: pathlib.Path) -> int:
    html = page_path.read_text(encoding="utf-8")

    def inline_css(match: re.Match) -> str:
        rel = match.group(1)
        target = (page_path.parent / rel).resolve()
        css = target.read_text(encoding="utf-8")
        return f"<style>/* {rel} */\n{css}\n</style>"

    def inline_js(match: re.Match) -> str:
        rel = match.group(1)
        target = (page_path.parent / rel).resolve()
        js = target.read_text(encoding="utf-8")
        return f"<script>/* {rel} */\n{js}\n</script>"

    html = re.sub(r'<link\s+rel="stylesheet"\s+href="(\.\./[^"]+)">', inline_css, html)
    html = re.sub(r'<script\s+src="(\.\./[^"]+)"></script>', inline_js, html)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(html, encoding="utf-8")
    return len(html)


def main() -> int:
    args = sys.argv[1:]
    if len(args) == 2 and args[0] == "--all":
        out_dir = pathlib.Path(args[1]).resolve()
        for page in sorted((LAB_ROOT / "pages").glob("*.html")):
            stem = page.stem.replace("-", "_")
            out = out_dir / f"lab_{stem}.html"
            size = bundle_page(page, out)
            print(f"Bundled {page.name} -> {out} ({size} bytes)")
        return 0

    if len(args) == 2:
        page = pathlib.Path(args[0])
        if not page.is_absolute():
            page = (LAB_ROOT / page).resolve()
        out = pathlib.Path(args[1]).resolve()
        size = bundle_page(page, out)
        print(f"Bundled {page.name} -> {out} ({size} bytes)")
        return 0

    print(__doc__)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
