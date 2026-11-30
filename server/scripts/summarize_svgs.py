import re

with open('server/src/svgs_extracted.html', 'r', encoding='utf-8') as f:
    text = f.read()

# Split by <!-- SVG X -->
parts = re.split(r'<!-- SVG \d+ -->', text)
for i, part in enumerate(parts[1:]):
    # find viewBox, width, height, and inner tags
    vb = re.search(r'viewBox="([^"]+)"', part)
    w = re.search(r'width="([^"]+)"', part)
    h = re.search(r'height="([^"]+)"', part)
    inner = re.findall(r'<(path|circle|rect|line|polyline)[^>]*>', part)
    inner_clean = []
    for tag in inner:
        # get d, cx, cy, r, x, y
        d = re.search(r'd="([^"]+)"', tag)
        r = re.search(r'r="([^"]+)"', tag)
        cx = re.search(r'cx="([^"]+)"', tag)
        inner_clean.append(f"{tag[:5]} d={d.group(1)[:20] if d else ''} r={r.group(1) if r else ''}")
    print(f"SVG {i}: {w.group(1) if w else ''}x{h.group(1) if h else ''} vb={vb.group(1) if vb else ''} elements={inner_clean}")
