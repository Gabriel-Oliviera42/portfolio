#!/usr/bin/env python3
"""Empacotador standalone das bancadas do Design Lab.

Embute CSS (<link>), JS (<script>) e imagens locais (.webp/.png/.jpg) como data-URI
para que os previews HTML funcionem 100% offline sem perder assets.

Uso:
  python3 design-lab/lab/bundle.py pages/03-desk-props.html /caminho/saida.html
  python3 design-lab/lab/bundle.py --all /diretorio/de/saida
"""

import base64
import mimetypes
import pathlib
import re
import sys

LAB_ROOT = pathlib.Path(__file__).resolve().parent.parent


def inline_local_assets(text: str, base_dir: pathlib.Path) -> str:
    """Substitui caminhos relativos '../.../*.webp|png|jpg' por data-URI base64."""
    pattern = re.compile(r'(["\'])(\.\./[^"\']+\.(?:webp|png|jpe?g))\1')

    def repl(match: re.Match) -> str:
        quote, rel = match.group(1), match.group(2)
        target = (base_dir / rel).resolve()
        if not target.exists():
            return match.group(0)
        mime, _ = mimetypes.guess_type(target.name)
        if not mime:
            mime = "image/webp" if target.suffix == ".webp" else "application/octet-stream"
        b64 = base64.b64encode(target.read_bytes()).decode("ascii")
        return f"{quote}data:{mime};base64,{b64}{quote}"

    return pattern.sub(repl, text)


def minify_css(css: str) -> str:
    """Remove comentários /* ... */ e espaços redundantes preservando strings e data-URIs."""
    tokens = re.findall(r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|/\*[\s\S]*?\*/|[^"\'/]+|/', css)
    out = []
    for tok in tokens:
        if tok.startswith("/*"):
            continue
        if tok.startswith(('"', "'")):
            out.append(tok)
        else:
            t = re.sub(r'\s+', ' ', tok)
            t = re.sub(r'\s*([{};,>~])\s*', r'\1', t)
            t = re.sub(r':\s+', ':', t)
            out.append(t)
    return "".join(out).strip()


def bundle_page(page_path: pathlib.Path, out_path: pathlib.Path) -> int:
    html = page_path.read_text(encoding="utf-8")

    def inline_css(match: re.Match) -> str:
        rel = match.group(1)
        target = (page_path.parent / rel).resolve()
        css = target.read_text(encoding="utf-8")
        css = inline_local_assets(css, target.parent)
        css = minify_css(css)
        return f"<style>{css}</style>"

    def inline_js(match: re.Match) -> str:
        rel = match.group(1)
        target = (page_path.parent / rel).resolve()
        js = target.read_text(encoding="utf-8")
        js = inline_local_assets(js, page_path.parent)
        return f"<script>/* {rel} */\n{js}\n</script>"

    html = re.sub(r'<link\s+rel="stylesheet"\s+href="(\.\./[^"]+)">', inline_css, html)
    html = re.sub(r'<script\s+src="(\.\./[^"]+)"></script>', inline_js, html)
    html = inline_local_assets(html, page_path.parent)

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
