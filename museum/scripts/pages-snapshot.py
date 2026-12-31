# Rewrites root-absolute paths in a copy of museum/dist so it can be served from the
# GitHub Pages subpath /sheikh-ammar-horology-gallery/ (branch gh-pages-preview).
# Run it on the snapshot, never on museum/dist itself:
#   python3 -I museum/scripts/pages-snapshot.py <snapshot-dir>
import re, sys, pathlib

root = pathlib.Path(sys.argv[1])
prefix = "/sheikh-ammar-horology-gallery"

names = r"(admin|owner|assets|images|fonts|vendor|collection|vision|exhibition|watchmaking|his-highness|app\.js|royal\.js|hour\.js|gongs\.js|guide\.js|majlis\.js|living\.js|watch3d\.js|styles\.css|favicon\.svg|site\.webmanifest|watches\.json|og-cover\.jpg|vitrine3d\.js|vitrine\.js|lessons\.js|hall\.js|hall3d\.js|museum-plus\.js|archive\.js|vitrine)"
# a root path starts after a quote, a backtick, a paren, or a srcset comma
pattern = re.compile(r"([\"'(`]|,\s?)/" + names)

exts = {".html", ".js", ".json", ".webmanifest", ".css"}
changed = []
for p in root.rglob("*"):
    if p.is_file() and p.suffix in exts and ".git" not in p.parts:
        text = p.read_text(encoding="utf-8")
        new = pattern.sub(lambda m: m.group(1) + prefix + "/" + m.group(2), text)
        new = new.replace('href="/"', f'href="{prefix}/"').replace('"start_url": "/"', f'"start_url": "{prefix}/"')
        if new != text:
            p.write_text(new, encoding="utf-8")
            changed.append(str(p.relative_to(root)))

print(f"{len(changed)} files changed:", ", ".join(sorted(changed)))
